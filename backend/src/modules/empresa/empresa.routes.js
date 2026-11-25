import { Router } from 'express';
import { autenticar, exigirPerfil, escopoEmpresa } from '../../middlewares/autenticacao.js';
import { obter, atualizar, desativar } from './empresa.service.js';

const router = Router();
router.use(autenticar, exigirPerfil('GESTOR_RH'), escopoEmpresa);

router.get('/', async (req, res) => {
  res.json(await obter(req.empresaId));
});

router.put('/', async (req, res) => {
  res.json(await atualizar(req.empresaId, req.body));
});

router.delete('/', async (req, res) => {
  await desativar(req.empresaId);
  res.status(204).end();
});

export default router;
