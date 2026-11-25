import request from 'supertest';
import { app } from '../src/app.js';
import { fecharPool } from '../src/config/db.js';

afterAll(fecharPool);

describe('GET /api/health', () => {
  test('responde ok, com o banco conectado e o relógio do servidor em -03:00', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('ok');
    expect(res.body.hora_servidor).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-03:00$/);
  });

  test('o relógio do banco está em UTC−3 (diferença menor que 1 minuto)', async () => {
    const res = await request(app).get('/api/health');
    const servidor = new Date(res.body.hora_servidor).getTime();
    expect(Math.abs(servidor - Date.now())).toBeLessThan(60_000);
  });
});

describe('Formato de erro', () => {
  test('rota inexistente → 404 { erro, mensagem }', async () => {
    const res = await request(app).get('/api/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ erro: 'NAO_ENCONTRADO', mensagem: expect.any(String) });
  });

  test('JSON malformado → 400 VALIDACAO', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"quebrado":');
    expect(res.status).toBe(400);
    expect(res.body.erro).toBe('VALIDACAO');
  });
});
