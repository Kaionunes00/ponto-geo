import { Router } from 'express';
import { autenticar, exigirPerfil, escopoEmpresa } from '../../middlewares/autenticacao.js';
import { flag, idDaRota } from '../../utils/validacao.js';
import { listar, detalhar, criar, atualizar, desativar } from './locais.service.js';

const router = Router();
router.use(autenticar, exigirPerfil('GESTOR_RH'), escopoEmpresa);

const id = (req) => idDaRota(req.params.id, 'Local não encontrado.');

router.get('/', async (req, res) => {
  res.json(await listar(req.empresaId, { incluirInativos: flag(req.query.incluir_inativos) }));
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

export default router;
