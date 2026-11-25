import { Router } from 'express';
import { autenticar, exigirPerfil, escopoEmpresa } from '../../middlewares/autenticacao.js';
import { listarRegistros } from './registros.service.js';

const router = Router();
router.use(autenticar, exigirPerfil('GESTOR_RH'), escopoEmpresa);

// Só leitura. Não existe rota de alteração ou exclusão de registro de ponto (RNF003).
router.get('/', async (req, res) => {
  res.json(await listarRegistros(req.empresaId, req.query));
});

export default router;
