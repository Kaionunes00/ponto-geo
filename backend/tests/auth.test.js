import jwt from 'jsonwebtoken';
import { fecharPool } from '../src/config/db.js';
import { config } from '../src/config/env.js';
import { admin, limparBanco, criarCenario, SENHA } from './helpers/db.js';
import { api, tokenDe, bearer } from './helpers/api.js';

let conn;
let c;

beforeAll(async () => {
  conn = await admin();
  await limparBanco(conn);
  c = await criarCenario(conn);
});

afterAll(async () => {
  await limparBanco(conn);
  await conn.end();
  await fecharPool();
});

const login = (email, canal, senha = SENHA) => api().post('/api/auth/login').send({ email, senha, canal });

describe('POST /api/auth/login', () => {
  test('Funcionário no app → 200 com token e usuário', async () => {
    const res = await login('ana@t.com', 'app');
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toEqual({
      id: c.usuarios.ana,
      nome: 'Ana Teste',
      email: 'ana@t.com',
      empresa: 'Empresa Teste',
      cargo: 'Analista',
      perfil: 'FUNCIONARIO',
    });
    expect(res.body.usuario).not.toHaveProperty('senha_hash');
  });

  test('o token carrega perfil, empresa e funcionário, e expira', async () => {
    const { body } = await login('ana@t.com', 'app');
    const p = jwt.decode(body.token);
    expect(p).toMatchObject({
      sub: String(c.usuarios.ana),
      perfil: 'FUNCIONARIO',
      empresa_id: c.empresas.e1,
      funcionario_id: c.funcionarios.ana,
    });
    expect(p.exp).toBeGreaterThan(p.iat);
  });

  test('Gestor/RH no web → 200', async () => {
    const res = await login('rh@t.com', 'web');
    expect(res.status).toBe(200);
    expect(res.body.usuario.perfil).toBe('GESTOR_RH');
  });

  test('e-mail com maiúsculas e espaços é normalizado', async () => {
    expect((await login('  ANA@t.com ', 'app')).status).toBe(200);
  });

  test('Funcionário no web → 403 PERFIL_CANAL_INCOMPATIVEL', async () => {
    const res = await login('ana@t.com', 'web');
    expect(res.status).toBe(403);
    expect(res.body.erro).toBe('PERFIL_CANAL_INCOMPATIVEL');
    expect(res.body.mensagem).toMatch(/aplicativo/);
  });

  test('Gestor/RH no app → 403 PERFIL_CANAL_INCOMPATIVEL', async () => {
    const res = await login('rh@t.com', 'app');
    expect(res.status).toBe(403);
    expect(res.body.erro).toBe('PERFIL_CANAL_INCOMPATIVEL');
    expect(res.body.mensagem).toMatch(/web/);
  });

  test('senha errada → 401 CREDENCIAIS_INVALIDAS', async () => {
    const res = await login('ana@t.com', 'app', 'errada');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ erro: 'CREDENCIAIS_INVALIDAS', mensagem: 'E-mail ou senha incorretos.' });
  });

  test('e-mail inexistente → mesma resposta 401 (não revela quem existe)', async () => {
    const res = await login('ninguem@t.com', 'app');
    expect(res.status).toBe(401);
    expect(res.body.erro).toBe('CREDENCIAIS_INVALIDAS');
  });

  test('usuário desativado → 403 USUARIO_INATIVO', async () => {
    const res = await login('inativo@t.com', 'app');
    expect(res.status).toBe(403);
    expect(res.body.erro).toBe('USUARIO_INATIVO');
  });

  test.each([
    [{ email: 'ana@t.com', senha: SENHA }, 'canal'],
    [{ email: 'ana@t.com', senha: SENHA, canal: 'desktop' }, 'canal'],
    [{ senha: SENHA, canal: 'app' }, 'email'],
    [{ email: 'ana@t.com', canal: 'app' }, 'senha'],
  ])('corpo inválido %j → 400 VALIDACAO no campo %s', async (corpo, campo) => {
    const res = await api().post('/api/auth/login').send(corpo);
    expect(res.status).toBe(400);
    expect(res.body.erro).toBe('VALIDACAO');
    expect(res.body.detalhes.map((d) => d.campo)).toContain(campo);
  });

  test('sem corpo → 400 VALIDACAO', async () => {
    const res = await api().post('/api/auth/login');
    expect(res.status).toBe(400);
    expect(res.body.erro).toBe('VALIDACAO');
  });
});

describe('Token: GET /api/auth/me e POST /api/auth/logout', () => {
  test('/me com token válido → dados do usuário logado', async () => {
    const token = await tokenDe('bruno@t.com');
    const res = await api().get('/api/auth/me').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('bruno@t.com');
  });

  test('sem token → 401', async () => {
    const res = await api().get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.erro).toBe('NAO_AUTENTICADO');
  });

  test('token expirado → 401 com mensagem de sessão expirada', async () => {
    const agora = Math.floor(Date.now() / 1000);
    const expirado = jwt.sign(
      { sub: String(c.usuarios.ana), perfil: 'FUNCIONARIO', empresa_id: c.empresas.e1, funcionario_id: c.funcionarios.ana, iat: agora - 7200, exp: agora - 60 },
      config.jwt.segredo,
    );
    const res = await api().get('/api/auth/me').set(bearer(expirado));
    expect(res.status).toBe(401);
    expect(res.body.mensagem).toMatch(/expirou/);
  });

  test('token assinado com outro segredo → 401', async () => {
    const falso = jwt.sign({ sub: String(c.usuarios.rh), perfil: 'GESTOR_RH', empresa_id: c.empresas.e1 }, 'outro-segredo');
    expect((await api().get('/api/auth/me').set(bearer(falso))).status).toBe(401);
  });

  test('token sem "Bearer" → 401', async () => {
    const token = await tokenDe('ana@t.com');
    expect((await api().get('/api/auth/me').set({ Authorization: token })).status).toBe(401);
  });

  test('usuário desativado depois do login perde o acesso na hora → 401 USUARIO_INATIVO', async () => {
    const token = await tokenDe('bruno@t.com');
    await conn.query('UPDATE usuario SET ativo = FALSE WHERE id = ?', [c.usuarios.bruno]);
    try {
      const res = await api().get('/api/auth/me').set(bearer(token));
      expect(res.status).toBe(401);
      expect(res.body.erro).toBe('USUARIO_INATIVO');
    } finally {
      await conn.query('UPDATE usuario SET ativo = TRUE WHERE id = ?', [c.usuarios.bruno]);
    }
  });

  test('logout → 204', async () => {
    const token = await tokenDe('ana@t.com');
    expect((await api().post('/api/auth/logout').set(bearer(token))).status).toBe(204);
  });
});
