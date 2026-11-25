import { Router } from 'express';
import { autenticar, exigirPerfil, escopoEmpresa } from '../../middlewares/autenticacao.js';
import { registrar, sugerirProximoTipo, historico, meusLocais } from './ponto.service.js';
import { painel } from '../jornadas/jornadas.service.js';

const router = Router();

// Todas as rotas do ponto são do Funcionário (app) e só enxergam os dados dele.
router.use(autenticar, exigirPerfil('FUNCIONARIO'), escopoEmpresa);

/** POST /api/ponto — 201 mesmo quando RECUSADO (o registro foi gravado). */
router.post('/', async (req, res) => {
  res.status(201).json(await registrar(req.usuario, req.empresaId, req.body));
});

router.get('/proximo-tipo', async (req, res) => {
  res.json(await sugerirProximoTipo(req.usuario));
});

router.get('/historico', async (req, res) => {
  res.json(await historico(req.usuario, req.query));
});

/** GET /api/ponto/painel?mes=YYYY-MM — horas, extras, faltas e inconsistências do próprio funcionário. */
router.get('/painel', async (req, res) => {
  res.json(await painel(req.usuario, req.query));
});

router.get('/locais', async (req, res) => {
  res.json(await meusLocais(req.usuario, req.empresaId));
});

export default router;
