/**
 * Consultas: registros da equipe, histórico individual, painel do app e quadro de jornadas.
 * Usa outubro/2026 (mês inteiro no passado) para ter resultados determinísticos.
 */
import { fecharPool } from '../src/config/db.js';
import { admin, limparBanco, criarCenario } from './helpers/db.js';
import { api, tokenDe, bearer } from './helpers/api.js';

let conn;
let c;
let rh;
let ana;
let bruno;

const inserir = (funcionarioId, localId, quando, tipo, situacao = 'ACEITO', distancia = 10) =>
  conn.query(
    `INSERT INTO registro_ponto
       (funcionario_id, tipo, data_hora_servidor, latitude, longitude, precisao_metros, local_id, distancia_metros, situacao)
     VALUES (?, ?, ?, -3.6936, -40.3547, 8, ?, ?, ?)`,
    [funcionarioId, tipo, quando, localId, distancia, situacao],
  );

beforeAll(async () => {
  conn = await admin();
  await limparBanco(conn);
  c = await criarCenario(conn);
  const A = c.funcionarios.ana;
  const S = c.locais.sede;

  // Ana — outubro/2026 (01 = quinta). Depois do dia 06, nenhuma batida → faltas.
  // 01: completo 8h
  await inserir(A, S, '2026-10-01 08:00:00', 'ENTRADA');
  await inserir(A, S, '2026-10-01 12:00:00', 'INICIO_INTERVALO');
  await inserir(A, S, '2026-10-01 13:00:00', 'FIM_INTERVALO');
  await inserir(A, S, '2026-10-01 17:00:00', 'SAIDA');
  // 02: completo 9h30 → 1h30 extra
  await inserir(A, S, '2026-10-02 08:00:00', 'ENTRADA');
  await inserir(A, S, '2026-10-02 12:00:00', 'INICIO_INTERVALO');
  await inserir(A, S, '2026-10-02 13:00:00', 'FIM_INTERVALO');
  await inserir(A, S, '2026-10-02 18:30:00', 'SAIDA');
  // 05: incompleto (sem SAIDA) → 4h
  await inserir(A, S, '2026-10-05 08:00:00', 'ENTRADA');
  await inserir(A, S, '2026-10-05 12:00:00', 'INICIO_INTERVALO');
  await inserir(A, S, '2026-10-05 13:00:00', 'FIM_INTERVALO');
  // 06: uma recusa + dia sem intervalo de 8h
  await inserir(A, S, '2026-10-06 07:40:00', 'ENTRADA', 'RECUSADO', 450);
  await inserir(A, S, '2026-10-06 08:00:00', 'ENTRADA');
  await inserir(A, S, '2026-10-06 16:00:00', 'SAIDA');

  // Bruno — um dia na Casa, só para os filtros de registros.
  await inserir(c.funcionarios.bruno, c.locais.casa, '2026-10-06 09:00:00', 'ENTRADA');
  // Funcionária de outra empresa, no mesmo dia.
  await inserir(c.funcionarios.outra, c.locais.outraSede, '2026-10-06 09:00:00', 'ENTRADA');

  rh = await tokenDe('rh@t.com', 'web');
  ana = await tokenDe('ana@t.com');
  bruno = await tokenDe('bruno@t.com');
});

afterAll(async () => {
  await limparBanco(conn);
  await conn.end();
  await fecharPool();
});

const get = (token, url) => api().get(url).set(bearer(token));

// ─── Registros da equipe (RF016) ────────────────────────────────────────
describe('GET /api/registros', () => {
  test('?data= traz as batidas do dia de toda a equipe da empresa, mais recente primeiro', async () => {
    const res = await get(rh, '/api/registros?data=2026-10-06');
    expect(res.status).toBe(200);
    expect(res.body.map((r) => [r.funcionario_nome, r.tipo, r.situacao])).toEqual([
      ['Ana Teste', 'SAIDA', 'ACEITO'],
      ['Bruno Teste', 'ENTRADA', 'ACEITO'],
      ['Ana Teste', 'ENTRADA', 'ACEITO'],
      ['Ana Teste', 'ENTRADA', 'RECUSADO'],
    ]); // a funcionária da outra empresa não aparece
    expect(res.body[0]).toMatchObject({
      funcionario_id: c.funcionarios.ana,
      matricula: 'T-ANA',
      local_nome: 'Sede Teste',
      data_hora_servidor: '2026-10-06T16:00:00-03:00',
      latitude: -3.6936,
      longitude: -40.3547,
      precisao_metros: 8,
    });
  });

  test('?situacao=RECUSADO', async () => {
    const res = await get(rh, '/api/registros?inicio=2026-10-01&fim=2026-11-01&situacao=RECUSADO');
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ funcionario_nome: 'Ana Teste', distancia_metros: 450 });
  });

  test('?funcionario_id= e período [inicio, fim)', async () => {
    const res = await get(rh, `/api/registros?inicio=2026-10-01&fim=2026-10-02&funcionario_id=${c.funcionarios.ana}`);
    expect(res.body).toHaveLength(4);
    expect(res.body.every((r) => r.data_hora_servidor.startsWith('2026-10-01'))).toBe(true);
  });

  test('sem filtros → dia de hoje (200)', async () => {
    const res = await get(rh, '/api/registros');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('filtros inválidos → 400', async () => {
    expect((await get(rh, '/api/registros?situacao=TALVEZ')).status).toBe(400);
    expect((await get(rh, '/api/registros?data=06/10/2026')).status).toBe(400);
  });
});

// ─── Histórico individual (RF017) ───────────────────────────────────────
describe('GET /api/funcionarios/:id/registros', () => {
  test('traz o histórico do funcionário com coordenadas e distância', async () => {
    const res = await get(rh, `/api/funcionarios/${c.funcionarios.ana}/registros?inicio=2026-10-01&fim=2026-11-01`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(14);
    expect(res.body.every((r) => r.funcionario_id === c.funcionarios.ana)).toBe(true);
  });

  test('funcionário de outra empresa → 404', async () => {
    expect((await get(rh, `/api/funcionarios/${c.funcionarios.outra}/registros`)).status).toBe(404);
  });
});

// ─── Painel do funcionário (RF014, RF015) ───────────────────────────────
describe('GET /api/ponto/painel', () => {
  test('outubro/2026: horas, extras, faltas, inconsistências e dias', async () => {
    const res = await get(ana, '/api/ponto/painel?mes=2026-10');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      mes: '2026-10',
      mes_min: 480 + 570 + 240 + 480,
      extras_mes_min: 90,
      faltas_mes: 18, // dias úteis de 07 a 30/10
      inconsistencias_mes: 2, // 05 (incompleto) e 06 (recusa)
      carga_diaria_min: 480,
      cadastro_incompleto: false,
    });
    expect(res.body.hoje_min).toEqual(expect.any(Number));
    expect(res.body.semana_min).toEqual(expect.any(Number));

    const dias = res.body.dias;
    expect(dias).toHaveLength(22); // 4 dias com batida + 18 faltas; fins de semana vazios ficam fora
    expect(dias[0]).toEqual({ data: '2026-10-30', trabalhado_min: 0, extra_min: 0, status: 'FALTA', recusadas: 0 });
    expect(dias.slice(-4)).toEqual([
      { data: '2026-10-06', trabalhado_min: 480, extra_min: 0, status: 'OK', recusadas: 1 },
      { data: '2026-10-05', trabalhado_min: 240, extra_min: 0, status: 'INCOMPLETO', recusadas: 0 },
      { data: '2026-10-02', trabalhado_min: 570, extra_min: 90, status: 'OK', recusadas: 0 },
      { data: '2026-10-01', trabalhado_min: 480, extra_min: 0, status: 'OK', recusadas: 0 },
    ]);
  });

  test('antes da primeira batida não há falta (setembro vazio)', async () => {
    const res = await get(ana, '/api/ponto/painel?mes=2026-09');
    expect(res.body).toMatchObject({ mes_min: 0, faltas_mes: 0, dias: [] });
  });

  test('cada funcionário vê só o próprio painel', async () => {
    const res = await get(bruno, '/api/ponto/painel?mes=2026-10');
    expect(res.body.mes_min).toBe(0); // Bruno só tem uma ENTRADA sem saída
    expect(res.body.inconsistencias_mes).toBe(1);
  });

  test('sem ?mes → mês atual', async () => {
    const res = await get(ana, '/api/ponto/painel');
    expect(res.status).toBe(200);
    expect(res.body.mes).toMatch(/^\d{4}-\d{2}$/);
  });

  test('?mes inválido → 400; Gestor/RH → 403', async () => {
    expect((await get(ana, '/api/ponto/painel?mes=2026-13')).status).toBe(400);
    expect((await get(rh, '/api/ponto/painel')).status).toBe(403);
  });
});

// ─── Quadro de jornadas (RF018, RF019) ──────────────────────────────────
describe('GET /api/jornadas', () => {
  test('resumo por funcionário ativo no período', async () => {
    const res = await get(rh, '/api/jornadas?inicio=2026-10-01&fim=2026-11-01');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ inicio: '2026-10-01', fim: '2026-11-01' });
    expect(res.body.funcionarios.map((f) => f.nome)).toEqual(['Ana Teste', 'Bruno Teste', 'Sem Local']);

    const a = res.body.funcionarios[0];
    expect(a).toMatchObject({
      funcionario_id: c.funcionarios.ana,
      matricula: 'T-ANA',
      carga_diaria_min: 480,
      cadastro_incompleto: false,
      trabalhado_min: 1770,
      extras_min: 90,
      faltas: 18,
      inconsistencias: 2,
      dias_trabalhados: 4,
      pendente: true,
    });
    expect(a.dias.find((d) => d.data === '2026-10-06')).toMatchObject({ status: 'OK', recusadas: 1, inconsistente: true });
  });

  test('?so_pendencias=true deixa de fora quem está em dia', async () => {
    // "Sem Local" não tem batidas nem faltas no período (começou depois); vira cadastro sem carga para testar.
    await conn.query('UPDATE funcionario SET carga_horaria_diaria = NULL WHERE id = ?', [c.funcionarios.semLocal]);
    const res = await get(rh, '/api/jornadas?inicio=2026-09-01&fim=2026-10-01&so_pendencias=true');
    expect(res.body.funcionarios.map((f) => [f.nome, f.cadastro_incompleto])).toEqual([['Sem Local', true]]);
    await conn.query('UPDATE funcionario SET carga_horaria_diaria = 8 WHERE id = ?', [c.funcionarios.semLocal]);
  });

  test('?funcionario_id= filtra um funcionário', async () => {
    const res = await get(rh, `/api/jornadas?inicio=2026-10-01&fim=2026-11-01&funcionario_id=${c.funcionarios.bruno}`);
    expect(res.body.funcionarios).toHaveLength(1);
    expect(res.body.funcionarios[0]).toMatchObject({ nome: 'Bruno Teste', inconsistencias: 1 });
  });

  test('sem parâmetros → do dia 1º do mês atual até hoje', async () => {
    const res = await get(rh, '/api/jornadas');
    expect(res.status).toBe(200);
    expect(res.body.inicio).toMatch(/^\d{4}-\d{2}-01$/);
  });
});
