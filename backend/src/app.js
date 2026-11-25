import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from './config/env.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import pontoRoutes from './modules/ponto/ponto.routes.js';
import empresaRoutes from './modules/empresa/empresa.routes.js';
import funcionariosRoutes from './modules/funcionarios/funcionarios.routes.js';
import locaisRoutes from './modules/locais/locais.routes.js';
import registrosRoutes from './modules/registros/registros.routes.js';
import jornadasRoutes from './modules/jornadas/jornadas.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
// O app móvel não envia Origin; o CORS só afeta o módulo web no navegador.
app.use(cors({ origin: config.corsOrigin.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '100kb' }));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/ponto', pontoRoutes);
app.use('/api/empresa', empresaRoutes);
app.use('/api/funcionarios', funcionariosRoutes);
app.use('/api/locais', locaisRoutes);
app.use('/api/registros', registrosRoutes);
app.use('/api/jornadas', jornadasRoutes);

app.use(rotaNaoEncontrada);
app.use(tratarErros);
