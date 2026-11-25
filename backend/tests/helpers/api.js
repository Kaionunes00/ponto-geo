import request from 'supertest';
import { app } from '../../src/app.js';
import { SENHA } from './db.js';

export const api = () => request(app);

/** Faz login e devolve o token. */
export async function tokenDe(email, canal = 'app') {
  const res = await api().post('/api/auth/login').send({ email, senha: SENHA, canal });
  if (res.status !== 200) throw new Error(`Login de ${email} falhou: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.token;
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });
