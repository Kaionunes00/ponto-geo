import { Router } from 'express';
import { autenticar } from '../../middlewares/autenticacao.js';
import { login, buscarUsuario } from './auth.service.js';

const router = Router();

/** POST /api/auth/login  { email, senha, canal: "app" | "web" } → { token, usuario } */
router.post('/login', async (req, res) => {
  res.json(await login(req.body));
});

/**
 * POST /api/auth/logout — sessão sem estado (D-010): o cliente descarta o token.
 * Exige token válido só para manter a rota coerente com as demais.
 */
router.post('/logout', autenticar, (req, res) => {
  res.status(204).end();
});

/** GET /api/auth/me */
router.get('/me', autenticar, async (req, res) => {
  res.json(await buscarUsuario(req.usuario.id));
});

export default router;
