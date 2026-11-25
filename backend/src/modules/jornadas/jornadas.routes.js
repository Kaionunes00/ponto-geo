import { Router } from 'express';
import { autenticar, exigirPerfil, escopoEmpresa } from '../../middlewares/autenticacao.js';
import { quadro } from './jornadas.service.js';

const router = Router();
router.use(autenticar, exigirPerfil('GESTOR_RH'), escopoEmpresa);

router.get('/', async (req, res) => {
  res.json(await quadro(req.empresaId, req.query));
});

export default router;
