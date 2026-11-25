/**
 * Cadastros do Gestor/RH: empresa, locais e funcionários (RF003–RF006).
 */
import { fecharPool } from '../src/config/db.js';
import { admin, limparBanco, criarCenario, SENHA } from './helpers/db.js';
import { api, tokenDe, bearer } from './helpers/api.js';

let conn;
let c;
let rh;
let ana;
let rhOutra;

beforeAll(async () => {
  conn = await admin();
  await limparBanco(conn);
  c = await criarCenario(conn);
  // Gestor da empresa 2, para testar isolamento entre empresas.
  await conn.query(
    `INSERT INTO usuario (empresa_id, nome, email, senha_hash, perfil)
     SELECT ?, 'RH Outra', 'rh2@t.com', senha_hash, 'GESTOR_RH' FROM usuario WHERE email = 'rh@t.com'`,
    [c.empresas.e2],
  );
  rh = await tokenDe('rh@t.com', 'web');
  rhOutra = await tokenDe('rh2@t.com', 'web');
  ana = await tokenDe('ana@t.com');
});

afterAll(async () => {
  await limparBanco(conn);
  await conn.end();
  await fecharPool();
});

const como = (token) => ({
  get: (url) => api().get(url).set(bearer(token)),
  post: (url, corpo) => api().post(url).set(bearer(token)).send(corpo),
  put: (url, corpo) => api().put(url).set(bearer(token)).send(corpo),
  del: (url) => api().delete(url).set(bearer(token)),
});

// ─── Acesso ─────────────────────────────────────────────────────────────
describe('Acesso às rotas do Gestor/RH', () => {
  test.each([
    ['get', '/api/empresa'],
    ['get', '/api/locais'],
    ['get', '/api/funcionarios'],
    ['get', '/api/registros'],
    ['get', '/api/jornadas'],
  ])('Funcionário em %s %s → 403', async (metodo, url) => {
    const res = await como(ana)[metodo](url);
    expect(res.status).toBe(403);
    expect(res.body.erro).toBe('ACESSO_NEGADO');
  });

  test('Funcionário tentando ver os dados de outro funcionário → 403', async () => {
    const detalhe = await como(ana).get(`/api/funcionarios/${c.funcionarios.bruno}`);
    const registros = await como(ana).get(`/api/funcionarios/${c.funcionarios.bruno}/registros`);
    expect(detalhe.status).toBe(403);
    expect(registros.status).toBe(403);
  });

  test('sem token → 401', async () => {
    expect((await api().get('/api/funcionarios')).status).toBe(401);
  });
});

// ─── Empresa ────────────────────────────────────────────────────────────
describe('/api/empresa', () => {
  test('GET → dados da empresa do token', async () => {
    const res = await como(rh).get('/api/empresa');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: c.empresas.e1,
      nome: 'Empresa Teste',
      cnpj: '11222333000181',
      endereco_sede: 'Rua A, 1',
      ativo: true,
    });
  });

  test('PUT aceita CNPJ com máscara e guarda só os dígitos', async () => {
    const res = await como(rh).put('/api/empresa', {
      nome: 'Empresa Teste Ltda',
      cnpj: '11.222.333/0001-81',
      endereco_sede: 'Av. Principal, 100, Sobral - CE',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ nome: 'Empresa Teste Ltda', cnpj: '11222333000181' });
  });

  test('PUT com CNPJ inválido → 400 VALIDACAO', async () => {
    const res = await como(rh).put('/api/empresa', { nome: 'X Ltda', cnpj: '11222333000100', endereco_sede: 'Rua B, 2' });
    expect(res.status).toBe(400);
    expect(res.body.detalhes).toContainEqual({ campo: 'cnpj', mensagem: 'CNPJ inválido.' });
  });

  test('PUT com CNPJ de outra empresa → 409 DUPLICADO', async () => {
    const res = await como(rh).put('/api/empresa', { nome: 'X Ltda', cnpj: '11444777000161', endereco_sede: 'Rua B, 2' });
    expect(res.status).toBe(409);
    expect(res.body.erro).toBe('DUPLICADO');
    expect(res.body.detalhes[0].campo).toBe('cnpj');
  });

  test('cada gestor vê só a própria empresa', async () => {
    const res = await como(rhOutra).get('/api/empresa');
    expect(res.body.id).toBe(c.empresas.e2);
  });
});

// ─── Locais ─────────────────────────────────────────────────────────────
describe('/api/locais', () => {
  const novoLocal = {
    nome: 'Unidade Centro',
    tipo: 'UNIDADE',
    endereco: 'Rua do Centro, 50',
    latitude: -3.6885,
    longitude: -40.3495,
    raio_metros: 150,
  };
  let criadoId;

  test('GET lista só os ativos da empresa, com contagem de vínculos', async () => {
    const res = await como(rh).get('/api/locais');
    expect(res.status).toBe(200);
    const nomes = res.body.map((l) => l.nome);
    expect(nomes).toEqual(expect.arrayContaining(['Sede Teste', 'Casa Bruno']));
    expect(nomes).not.toContain('Unidade Antiga'); // inativo
    expect(nomes).not.toContain('Sede da Outra'); // outra empresa
    const sede = res.body.find((l) => l.nome === 'Sede Teste');
    expect(sede.funcionarios_vinculados).toBe(2); // ana e bruno (o inativo não conta)
  });

  test('GET ?incluir_inativos=true traz também os desativados', async () => {
    const res = await como(rh).get('/api/locais?incluir_inativos=true');
    expect(res.body.find((l) => l.nome === 'Unidade Antiga')).toMatchObject({ ativo: false });
  });

  test('POST cria → 201', async () => {
    const res = await como(rh).post('/api/locais', novoLocal);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ...novoLocal, ativo: true, funcionarios_vinculados: 0, funcionarios: [] });
    criadoId = res.body.id;
  });

  test.each([
    [{ raio_metros: 0 }, 'raio_metros'],
    [{ raio_metros: 50.5 }, 'raio_metros'],
    [{ latitude: -91 }, 'latitude'],
    [{ tipo: 'FILIAL' }, 'tipo'],
    [{ nome: '' }, 'nome'],
  ])('POST inválido %j → 400 no campo %s', async (alteracao, campo) => {
    const res = await como(rh).post('/api/locais', { ...novoLocal, ...alteracao });
    expect(res.status).toBe(400);
    expect(res.body.detalhes.map((d) => d.campo)).toContain(campo);
  });

  test('GET /:id traz os funcionários vinculados', async () => {
    const res = await como(rh).get(`/api/locais/${c.locais.sede}`);
    expect(res.status).toBe(200);
    expect(res.body.funcionarios.map((f) => f.nome)).toEqual(['Ana Teste', 'Bruno Teste']);
  });

  test('local de outra empresa → 404', async () => {
    expect((await como(rh).get(`/api/locais/${c.locais.outraSede}`)).status).toBe(404);
    expect((await como(rh).put(`/api/locais/${c.locais.outraSede}`, novoLocal)).status).toBe(404);
    expect((await como(rh).del(`/api/locais/${c.locais.outraSede}`)).status).toBe(404);
  });

  test('id que não é número → 404', async () => {
    expect((await como(rh).get('/api/locais/abc')).status).toBe(404);
  });

  test('PUT altera o raio', async () => {
    const res = await como(rh).put(`/api/locais/${criadoId}`, { ...novoLocal, raio_metros: 200 });
    expect(res.status).toBe(200);
    expect(res.body.raio_metros).toBe(200);
  });

  test('DELETE de local com funcionário vinculado → 409 LOCAL_EM_USO listando quem desvincular', async () => {
    const res = await como(rh).del(`/api/locais/${c.locais.sede}`);
    expect(res.status).toBe(409);
    expect(res.body.erro).toBe('LOCAL_EM_USO');
    expect(res.body.detalhes.map((f) => f.nome)).toEqual(['Ana Teste', 'Bruno Teste']);
    const [[l]] = await conn.query('SELECT ativo FROM local_autorizado WHERE id = ?', [c.locais.sede]);
    expect(l.ativo).toBe(1);
  });

  test('DELETE de local livre → 204, exclusão lógica', async () => {
    const res = await como(rh).del(`/api/locais/${criadoId}`);
    expect(res.status).toBe(204);
    const [[l]] = await conn.query('SELECT ativo FROM local_autorizado WHERE id = ?', [criadoId]);
    expect(l.ativo).toBe(0); // continua no banco
    const lista = await como(rh).get('/api/locais');
    expect(lista.body.map((x) => x.id)).not.toContain(criadoId);
  });
});

// ─── Funcionários ───────────────────────────────────────────────────────
describe('/api/funcionarios', () => {
  const novo = () => ({
    nome: 'Carla Nova',
    email: 'Carla@T.com',
    senha: 'inicial123',
    matricula: 'T-CARLA',
    cargo: 'Assistente',
    carga_horaria_diaria: 6,
    dias_trabalho: ['SEX', 'SEG', 'QUA'],
    locais: [c.locais.sede],
  });
  let carlaId;

  test('GET lista os ativos da empresa, com locais', async () => {
    const res = await como(rh).get('/api/funcionarios');
    expect(res.status).toBe(200);
    const nomes = res.body.map((f) => f.nome);
    expect(nomes).toEqual(['Ana Teste', 'Bruno Teste', 'Sem Local']);
    const bruno = res.body.find((f) => f.nome === 'Bruno Teste');
    expect(bruno.locais.map((l) => l.nome)).toEqual(['Casa Bruno', 'Sede Teste']);
    expect(bruno).not.toHaveProperty('senha_hash');
  });

  test('GET ?q= busca por nome, e-mail ou matrícula', async () => {
    expect((await como(rh).get('/api/funcionarios?q=bruno')).body.map((f) => f.nome)).toEqual(['Bruno Teste']);
    expect((await como(rh).get('/api/funcionarios?q=T-ANA')).body.map((f) => f.nome)).toEqual(['Ana Teste']);
    expect((await como(rh).get('/api/funcionarios?q=%25')).body).toEqual([]); // "%" literal, não curinga
  });

  test('GET ?incluir_inativos=true traz os desativados', async () => {
    const res = await como(rh).get('/api/funcionarios?incluir_inativos=true');
    expect(res.body.find((f) => f.nome === 'Inativo Teste')).toMatchObject({ ativo: false });
  });

  test('POST cria usuário + funcionário + vínculos → 201, e ele entra no app', async () => {
    const res = await como(rh).post('/api/funcionarios', novo());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      nome: 'Carla Nova',
      email: 'carla@t.com',
      matricula: 'T-CARLA',
      carga_horaria_diaria: 6,
      dias_trabalho: ['SEG', 'QUA', 'SEX'],
      ativo: true,
      locais: [{ id: c.locais.sede, nome: 'Sede Teste', tipo: 'SEDE' }],
    });
    carlaId = res.body.id;

    const login = await api().post('/api/auth/login').send({ email: 'carla@t.com', senha: 'inicial123', canal: 'app' });
    expect(login.status).toBe(200);
    const [[u]] = await conn.query("SELECT senha_hash FROM usuario WHERE email = 'carla@t.com'");
    expect(u.senha_hash).toMatch(/^\$2[aby]\$10\$/); // bcrypt
  });

  test('e-mail duplicado → 409 DUPLICADO (campo email), nada gravado', async () => {
    const res = await como(rh).post('/api/funcionarios', { ...novo(), email: 'ana@t.com', matricula: 'T-X1' });
    expect(res.status).toBe(409);
    expect(res.body.detalhes).toEqual([{ campo: 'email', mensagem: 'Já existe um usuário com este e-mail.' }]);
    const [[{ n }]] = await conn.query("SELECT COUNT(*) AS n FROM funcionario WHERE matricula = 'T-X1'");
    expect(n).toBe(0);
  });

  test('matrícula duplicada → 409 DUPLICADO (campo matricula), sem deixar usuário órfão', async () => {
    const res = await como(rh).post('/api/funcionarios', { ...novo(), email: 'x2@t.com', matricula: 'T-ANA' });
    expect(res.status).toBe(409);
    expect(res.body.detalhes[0].campo).toBe('matricula');
    const [[{ n }]] = await conn.query("SELECT COUNT(*) AS n FROM usuario WHERE email = 'x2@t.com'");
    expect(n).toBe(0); // a transação desfez o INSERT do usuário
  });

  test.each([
    [{ locais: [] }, 'locais'],
    [{ dias_trabalho: [] }, 'dias_trabalho'],
    [{ dias_trabalho: ['SEGUNDA'] }, 'dias_trabalho.0'],
    [{ senha: '123' }, 'senha'],
    [{ email: 'nao-e-email' }, 'email'],
    [{ carga_horaria_diaria: 30 }, 'carga_horaria_diaria'],
  ])('POST inválido %j → 400 no campo %s', async (alteracao, campo) => {
    const res = await como(rh).post('/api/funcionarios', { ...novo(), email: 'y@t.com', matricula: 'T-Y', ...alteracao });
    expect(res.status).toBe(400);
    expect(res.body.detalhes.map((d) => d.campo)).toContain(campo);
  });

  test('POST com local de outra empresa ou desativado → 400', async () => {
    for (const local of [c.locais.outraSede, c.locais.antiga]) {
      const res = await como(rh).post('/api/funcionarios', { ...novo(), email: 'z@t.com', matricula: 'T-Z', locais: [local] });
      expect(res.status).toBe(400);
      expect(res.body.detalhes[0].campo).toBe('locais');
    }
  });

  test('carga horária pode ficar vazia (cadastro incompleto)', async () => {
    const res = await como(rh).post('/api/funcionarios', {
      ...novo(),
      email: 'semcarga@t.com',
      matricula: 'T-SEMCARGA',
      carga_horaria_diaria: null,
    });
    expect(res.status).toBe(201);
    expect(res.body.carga_horaria_diaria).toBeNull();
  });

  test('GET /:id → detalhe; de outra empresa → 404', async () => {
    expect((await como(rh).get(`/api/funcionarios/${carlaId}`)).body.nome).toBe('Carla Nova');
    expect((await como(rh).get(`/api/funcionarios/${c.funcionarios.outra}`)).status).toBe(404);
    expect((await como(rhOutra).get(`/api/funcionarios/${carlaId}`)).status).toBe(404);
  });

  test('PUT edita dados e troca os locais', async () => {
    const { senha, ...dados } = novo();
    const res = await como(rh).put(`/api/funcionarios/${carlaId}`, {
      ...dados,
      cargo: 'Coordenadora',
      locais: [c.locais.casa, c.locais.sede],
    });
    expect(res.status).toBe(200);
    expect(res.body.cargo).toBe('Coordenadora');
    expect(res.body.locais.map((l) => l.nome)).toEqual(['Casa Bruno', 'Sede Teste']);
  });

  test('PUT com e-mail de outro → 409', async () => {
    const { senha, ...dados } = novo();
    const res = await como(rh).put(`/api/funcionarios/${carlaId}`, { ...dados, email: 'bruno@t.com' });
    expect(res.status).toBe(409);
  });

  test('DELETE → 204, exclusão lógica: perde o acesso e os registros ficam', async () => {
    const entrada = await api().post('/api/auth/login').send({ email: 'carla@t.com', senha: 'inicial123', canal: 'app' });
    const { token } = entrada.body;
    expect((await como(rh).del(`/api/funcionarios/${carlaId}`)).status).toBe(204);

    const [[f]] = await conn.query('SELECT u.ativo FROM funcionario f JOIN usuario u ON u.id = f.usuario_id WHERE f.id = ?', [carlaId]);
    expect(f.ativo).toBe(0);
    expect((await api().get('/api/auth/me').set(bearer(token))).status).toBe(401);
    const login = await api().post('/api/auth/login').send({ email: 'carla@t.com', senha: 'inicial123', canal: 'app' });
    expect(login.body.erro).toBe('USUARIO_INATIVO');
  });

  test('depois de desativar o funcionário, o local pode ser desativado', async () => {
    // A Casa do Bruno: desativa o Bruno e o local fica livre (vínculo de inativo não conta).
    await conn.query('UPDATE usuario SET ativo = FALSE WHERE id = ?', [c.usuarios.bruno]);
    try {
      expect((await como(rh).del(`/api/locais/${c.locais.casa}`)).status).toBe(204);
    } finally {
      await conn.query('UPDATE usuario SET ativo = TRUE WHERE id = ?', [c.usuarios.bruno]);
      await conn.query('UPDATE local_autorizado SET ativo = TRUE WHERE id = ?', [c.locais.casa]);
    }
  });
});

// Por último: desativar a empresa tira o acesso de todos.
describe('DELETE /api/empresa', () => {
  test('exclusão lógica: gestor e funcionários perdem o acesso', async () => {
    expect((await como(rh).del('/api/empresa')).status).toBe(204);
    expect((await como(rh).get('/api/empresa')).status).toBe(401);
    expect((await como(ana).get('/api/ponto/locais')).status).toBe(401);
    const login = await api().post('/api/auth/login').send({ email: 'ana@t.com', senha: SENHA, canal: 'app' });
    expect(login.body.erro).toBe('USUARIO_INATIVO');
    // A outra empresa não é afetada.
    expect((await como(rhOutra).get('/api/empresa')).status).toBe(200);
  });
});
