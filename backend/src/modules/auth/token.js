import jwt from 'jsonwebtoken';
import { config } from '../../config/env.js';

function segredo() {
  if (!config.jwt.segredo) throw new Error('JWT_SECRET não definido.');
  return config.jwt.segredo;
}

/**
 * Gera o JWT da sessão. Carrega só o necessário para autorizar:
 * sub (usuario.id), perfil, empresa_id e funcionario_id (null para Gestor/RH).
 */
export function gerarToken({ usuarioId, perfil, empresaId, funcionarioId }) {
  return jwt.sign(
    { sub: String(usuarioId), perfil, empresa_id: empresaId, funcionario_id: funcionarioId ?? null },
    segredo(),
    { algorithm: 'HS256', expiresIn: config.jwt.expiraEm },
  );
}

/** Valida assinatura e expiração. Lança erro do jsonwebtoken se inválido. */
export function verificarToken(token) {
  return jwt.verify(token, segredo(), { algorithms: ['HS256'] });
}
