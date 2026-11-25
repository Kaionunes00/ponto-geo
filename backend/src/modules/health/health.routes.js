import { Router } from 'express';
import { pool } from '../../config/db.js';
import { paraIsoComFuso } from '../../utils/datas.js';

const router = Router();

/** GET /api/health — confere a API e o banco, e mostra o relógio do servidor. */
router.get('/', async (req, res) => {
  try {
    const [[linha]] = await pool.query('SELECT NOW() AS agora');
    res.json({ status: 'ok', db: 'ok', hora_servidor: paraIsoComFuso(linha.agora) });
  } catch {
    res.status(503).json({ status: 'erro', db: 'indisponivel', hora_servidor: null });
  }
});

export default router;
