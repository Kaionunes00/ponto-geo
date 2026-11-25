import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from './config/env.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';
import healthRoutes from './modules/health/health.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
// O app móvel não envia Origin; o CORS só afeta o módulo web no navegador.
app.use(cors({ origin: config.corsOrigin.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '100kb' }));

app.use('/api/health', healthRoutes);
// Fase 1+: app.use('/api/auth', ...), app.use('/api/ponto', ...)

app.use(rotaNaoEncontrada);
app.use(tratarErros);
