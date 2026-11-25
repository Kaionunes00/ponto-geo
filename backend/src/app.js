import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from './config/env.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import pontoRoutes from './modules/ponto/ponto.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
// O app móvel não envia Origin; o CORS só afeta o módulo web no navegador.
app.use(cors({ origin: config.corsOrigin.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '100kb' }));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/ponto', pontoRoutes);

app.use(rotaNaoEncontrada);
app.use(tratarErros);
