import { Router } from 'express';
import { autenticar, exigirPerfil, escopoEmpresa } from '../../middlewares/autenticacao.js';
import { flag, idDaRota } from '../../utils/validacao.js';
import { listar, detalhar, criar, atualizar, desativar } from './funcionarios.service.js';
import { registrosDoFuncionario } from '../registros/registros.service.js';

const router = Router();
// Só o Gestor/RH. Um Funcionário que tente ver dados de outro recebe 403 aqui.
router.use(autenticar, exigirPerfil('GESTOR_RH'), escopoEmpresa);

const id = (req) => idDaRota(req.params.id, 'Funcionário não encontrado.');

router.get('/', async (req, res) => {
  res.json(await listar(req.empresaId, { q: req.query.q, incluirInativos: flag(req.query.incluir_inativos) }));
});

router.post('/', async (req, res) => {
  res.status(201).json(await criar(req.empresaId, req.body));
});

router.get('/:id', async (req, res) => {
  res.json(await detalhar(req.empresaId, id(req)));
});

router.put('/:id', async (req, res) => {
  res.json(await atualizar(req.empresaId, id(req), req.body));
});

router.delete('/:id', async (req, res) => {
  await desativar(req.empresaId, id(req));
  res.status(204).end();
});

/** GET /api/funcionarios/:id/registros?inicio=&fim= — histórico individual (RF017). */
router.get('/:id/registros', async (req, res) => {
  res.json(await registrosDoFuncionario(req.empresaId, id(req), req.query));
});

export default router;
