import { fecharPool } from '../src/config/db.js';
import { deslocar } from '../src/utils/geo.js';
import { hojeFortaleza, somarDias } from '../src/utils/datas.js';
import { admin, limparBanco, criarCenario, SEDE, CASA } from './helpers/db.js';
import { api, tokenDe, bearer } from './helpers/api.js';

let conn;
let c;
const tokens = {};

beforeAll(async () => {
  conn = await admin();
  await limparBanco(conn);
  c = await criarCenario(conn);
  tokens.ana = await tokenDe('ana@t.com');
  tokens.bruno = await tokenDe('bruno@t.com');
  tokens.semLocal = await tokenDe('semlocal@t.com');
  tokens.outra = await tokenDe('outra@t.com');
  tokens.rh = await tokenDe('rh@t.com', 'web');
});

afterAll(async () => {
  await limparBanco(conn);
  await conn.end();
  await fecharPool();
});

const contarRegistros = async (funcionarioId) =>
  (await conn.query('SELECT COUNT(*) AS n FROM registro_ponto WHERE funcionario_id = ?', [funcionarioId]))[0][0].n;

const bater = (token, corpo) => api().post('/api/ponto').set(bearer(token)).send(corpo);
const naSede = (norte, leste = 0) => deslocar(SEDE.latitude, SEDE.longitude, norte, leste);

describe('POST /api/ponto', () => {
  beforeEach(() => conn.query('TRUNCATE TABLE registro_ponto'));

  test('dentro do raio → 201 ACEITO, gravado com o horário do servidor', async () => {
    const res = await bater(tokens.ana, { tipo: 'ENTRADA', ...naSede(30), precisao_metros: 8.5 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      tipo: 'ENTRADA',
      situacao: 'ACEITO',
      local_id: c.locais.sede,
      local_nome: 'Sede Teste',
      raio_metros: 100,
      precisao_metros: 8.5,
    });
    expect(res.body.distancia_metros).toBeCloseTo(30, 0);
    expect(res.body.data_hora_servidor).toMatch(/-03:00$/);
    expect(Math.abs(new Date(res.body.data_hora_servidor) - Date.now())).toBeLessThan(10_000);

    const [[reg]] = await conn.query('SELECT * FROM registro_ponto WHERE id = ?', [res.body.id]);
    expect(reg).toMatchObject({ funcionario_id: c.funcionarios.ana, situacao: 'ACEITO', local_id: c.locais.sede });
  });

  test('fora do raio → 201 RECUSADO, também gravado, com a distância', async () => {
    const res = await bater(tokens.ana, { tipo: 'ENTRADA', ...naSede(450), precisao_metros: 12 });
    expect(res.status).toBe(201);
    expect(res.body.situacao).toBe('RECUSADO');
    expect(res.body.local_nome).toBe('Sede Teste');
    expect(res.body.distancia_metros).toBeCloseTo(450, 0);
    expect(res.body.raio_metros).toBe(100);

    const [[reg]] = await conn.query('SELECT situacao, distancia_metros FROM registro_ponto WHERE id = ?', [res.body.id]);
    expect(reg.situacao).toBe('RECUSADO');
    expect(reg.distancia_metros).toBeCloseTo(450, 0);
  });

  test('horário enviado pelo cliente é ignorado (RNF002)', async () => {
    const res = await bater(tokens.ana, {
      tipo: 'ENTRADA',
      ...naSede(10),
      data_hora_servidor: '2020-01-01T08:00:00-03:00',
      data_hora: '2020-01-01 08:00:00',
    });
    expect(res.status).toBe(201);
    expect(res.body.data_hora_servidor.startsWith('2020')).toBe(false);
  });

  test('precisão é opcional', async () => {
    const res = await bater(tokens.ana, { tipo: 'SAIDA', ...naSede(5) });
    expect(res.status).toBe(201);
    expect(res.body.precisao_metros).toBeNull();
  });

  test('funcionário com 2 locais: em casa → ACEITO no HOME_OFFICE', async () => {
    const casa = deslocar(CASA.latitude, CASA.longitude, 20, -15);
    const res = await bater(tokens.bruno, { tipo: 'ENTRADA', ...casa, precisao_metros: 6 });
    expect(res.status).toBe(201);
    expect(res.body.situacao).toBe('ACEITO');
    expect(res.body.local_nome).toBe('Casa Bruno');
    expect(res.body.raio_metros).toBe(80);
  });

  test('a Casa do Bruno não vale para a Ana → RECUSADO na Sede', async () => {
    const res = await bater(tokens.ana, { tipo: 'ENTRADA', latitude: CASA.latitude, longitude: CASA.longitude });
    expect(res.body.situacao).toBe('RECUSADO');
    expect(res.body.local_nome).toBe('Sede Teste');
  });

  test('só tem local desativado → 422 SEM_LOCAL_VINCULADO, sem gravar', async () => {
    const res = await bater(tokens.semLocal, { tipo: 'ENTRADA', ...naSede(0) });
    expect(res.status).toBe(422);
    expect(res.body.erro).toBe('SEM_LOCAL_VINCULADO');
    expect(await contarRegistros(c.funcionarios.semLocal)).toBe(0);
  });

  test.each([
    [{ tipo: 'ENTRADA', latitude: 91, longitude: -40 }, 'latitude'],
    [{ tipo: 'ENTRADA', latitude: -3.69, longitude: -181 }, 'longitude'],
    [{ tipo: 'ENTRADA', latitude: '-3.69', longitude: -40.35 }, 'latitude'],
    [{ tipo: 'ALMOCO', latitude: -3.69, longitude: -40.35 }, 'tipo'],
    [{ latitude: -3.69, longitude: -40.35 }, 'tipo'],
    [{ tipo: 'ENTRADA', latitude: -3.69, longitude: -40.35, precisao_metros: -1 }, 'precisao_metros'],
  ])('corpo inválido %j → 400 no campo %s, sem gravar', async (corpo, campo) => {
    const res = await bater(tokens.ana, corpo);
    expect(res.status).toBe(400);
    expect(res.body.erro).toBe('VALIDACAO');
    expect(res.body.detalhes.map((d) => d.campo)).toContain(campo);
    expect(await contarRegistros(c.funcionarios.ana)).toBe(0);
  });

  test('sem token → 401, sem gravar', async () => {
    const res = await api().post('/api/ponto').send({ tipo: 'ENTRADA', ...naSede(0) });
    expect(res.status).toBe(401);
    expect(await contarRegistros(c.funcionarios.ana)).toBe(0);
  });

  test('Gestor/RH não bate ponto → 403', async () => {
    const res = await bater(tokens.rh, { tipo: 'ENTRADA', ...naSede(0) });
    expect(res.status).toBe(403);
    expect(res.body.erro).toBe('ACESSO_NEGADO');
  });
});

describe('GET /api/ponto/proximo-tipo', () => {
  beforeEach(() => conn.query('TRUNCATE TABLE registro_ponto'));

  const proximo = async (token) => (await api().get('/api/ponto/proximo-tipo').set(bearer(token))).body.tipo;

  test('segue a sequência do dia pelas batidas aceitas', async () => {
    expect(await proximo(tokens.ana)).toBe('ENTRADA');
    await bater(tokens.ana, { tipo: 'ENTRADA', ...naSede(5) });
    expect(await proximo(tokens.ana)).toBe('INICIO_INTERVALO');
    await bater(tokens.ana, { tipo: 'INICIO_INTERVALO', ...naSede(5) });
    expect(await proximo(tokens.ana)).toBe('FIM_INTERVALO');
    await bater(tokens.ana, { tipo: 'FIM_INTERVALO', ...naSede(5) });
    expect(await proximo(tokens.ana)).toBe('SAIDA');
    await bater(tokens.ana, { tipo: 'SAIDA', ...naSede(5) });
    expect(await proximo(tokens.ana)).toBe('ENTRADA');
  });

  test('batida recusada não avança a sequência', async () => {
    await bater(tokens.ana, { tipo: 'ENTRADA', ...naSede(500) });
    expect(await proximo(tokens.ana)).toBe('ENTRADA');
  });

  test('batidas de ontem não contam', async () => {
    const ontem = somarDias(hojeFortaleza(), -1);
    await conn.query(
      `INSERT INTO registro_ponto (funcionario_id, tipo, data_hora_servidor, latitude, longitude, local_id, distancia_metros, situacao)
       VALUES (?, 'ENTRADA', ?, -3.6936, -40.3547, ?, 1, 'ACEITO')`,
      [c.funcionarios.ana, `${ontem} 08:00:00`, c.locais.sede],
    );
    expect(await proximo(tokens.ana)).toBe('ENTRADA');
  });

  test('não mistura funcionários', async () => {
    await bater(tokens.bruno, { tipo: 'ENTRADA', ...naSede(5) });
    expect(await proximo(tokens.ana)).toBe('ENTRADA');
    expect(await proximo(tokens.bruno)).toBe('INICIO_INTERVALO');
  });
});

describe('GET /api/ponto/historico', () => {
  beforeAll(async () => {
    await conn.query('TRUNCATE TABLE registro_ponto');
    const ins = (f, tipo, quando, situacao = 'ACEITO') =>
      conn.query(
        `INSERT INTO registro_ponto (funcionario_id, tipo, data_hora_servidor, latitude, longitude, precisao_metros, local_id, distancia_metros, situacao)
         VALUES (?, ?, ?, -3.6936, -40.3547, 7, ?, 12.5, ?)`,
        [f, tipo, quando, c.locais.sede, situacao],
      );
    await ins(c.funcionarios.ana, 'ENTRADA', '2026-11-09 08:00:00');
    await ins(c.funcionarios.ana, 'ENTRADA', '2026-11-10 07:50:00', 'RECUSADO');
    await ins(c.funcionarios.ana, 'ENTRADA', '2026-11-10 08:01:00');
    await ins(c.funcionarios.ana, 'SAIDA', '2026-11-10 17:00:00');
    await ins(c.funcionarios.ana, 'ENTRADA', '2026-11-11 00:00:00');
    await ins(c.funcionarios.bruno, 'ENTRADA', '2026-11-10 08:05:00');
  });

  const historico = (token, q) => api().get(`/api/ponto/historico${q}`).set(bearer(token));

  test('intervalo [inicio, fim): fim é exclusivo, mais recente primeiro', async () => {
    const res = await historico(tokens.ana, '?inicio=2026-11-10&fim=2026-11-11');
    expect(res.status).toBe(200);
    expect(res.body.map((r) => r.data_hora_servidor)).toEqual([
      '2026-11-10T17:00:00-03:00',
      '2026-11-10T08:01:00-03:00',
      '2026-11-10T07:50:00-03:00',
    ]);
  });

  test('traz recusadas e os dados de auditoria', async () => {
    const res = await historico(tokens.ana, '?inicio=2026-11-10&fim=2026-11-11');
    const recusada = res.body.find((r) => r.situacao === 'RECUSADO');
    expect(recusada).toMatchObject({
      tipo: 'ENTRADA',
      local_nome: 'Sede Teste',
      distancia_metros: 12.5,
      latitude: -3.6936,
      longitude: -40.3547,
      precisao_metros: 7,
    });
  });

  test('só as batidas do próprio funcionário', async () => {
    const res = await historico(tokens.bruno, '?inicio=2026-11-01&fim=2026-12-01');
    expect(res.body).toHaveLength(1);
    const outra = await historico(tokens.outra, '?inicio=2026-11-01&fim=2026-12-01');
    expect(outra.body).toHaveLength(0);
  });

  test.each([
    ['?inicio=2026-11-31&fim=2026-12-01', 'data inexistente'],
    ['?inicio=10/11/2026&fim=2026-12-01', 'formato errado'],
    ['?inicio=2026-11-10&fim=2026-11-10', 'inicio igual ao fim'],
    ['?inicio=2024-01-01&fim=2026-01-01', 'mais de 366 dias'],
  ])('%s (%s) → 400 VALIDACAO', async (q) => {
    const res = await historico(tokens.ana, q);
    expect(res.status).toBe(400);
    expect(res.body.erro).toBe('VALIDACAO');
  });

  test('sem parâmetros → últimos 30 dias (200)', async () => {
    expect((await historico(tokens.ana, '')).status).toBe(200);
  });
});

describe('GET /api/ponto/locais', () => {
  test('lista só os locais ativos vinculados ao funcionário', async () => {
    const bruno = await api().get('/api/ponto/locais').set(bearer(tokens.bruno));
    expect(bruno.status).toBe(200);
    expect(bruno.body.map((l) => l.nome).sort()).toEqual(['Casa Bruno', 'Sede Teste']);
    expect(bruno.body[0]).toEqual({
      id: expect.any(Number),
      nome: expect.any(String),
      tipo: expect.stringMatching(/SEDE|HOME_OFFICE/),
      endereco: expect.any(String),
      latitude: expect.any(Number),
      longitude: expect.any(Number),
      raio_metros: expect.any(Number),
    });

    const semLocal = await api().get('/api/ponto/locais').set(bearer(tokens.semLocal));
    expect(semLocal.body).toEqual([]);
  });

  test('Gestor/RH → 403', async () => {
    expect((await api().get('/api/ponto/locais').set(bearer(tokens.rh))).status).toBe(403);
  });
});
