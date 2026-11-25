import { pool } from '../config/db.js';
import { AppError } from '../utils/erros.js';
import { verificarToken } from '../modules/auth/token.js';

const MSG_INATIVO = 'Seu acesso está desativado. Fale com o RH.';

/**
 * Valida o JWT (`Authorization: Bearer <token>`) e confere no banco se o usuário
 * e a empresa continuam ativos, para que um desativado perca o acesso na hora (D-010).
 * Preenche req.usuario = { id, perfil, empresaId, funcionarioId }.
 */
export async function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    throw new AppError(401, 'NAO_AUTENTICADO', 'Faça login para continuar.');
  }

  let payload;
  try {
    payload = verificarToken(token);
  } catch (err) {
    const expirou = err.name === 'TokenExpiredError';
    throw new AppError(
      401,
      'NAO_AUTENTICADO',
      expirou ? 'Sua sessão expirou. Entre novamente.' : 'Sessão inválida. Entre novamente.',
    );
  }

  const [[u]] = await pool.query(
    `SELECT u.ativo, e.ativo AS empresa_ativa
       FROM usuario u JOIN empresa e ON e.id = u.empresa_id
      WHERE u.id = ?`,
    [payload.sub],
  );
  if (!u || !u.ativo || !u.empresa_ativa) throw new AppError(401, 'USUARIO_INATIVO', MSG_INATIVO);

  req.usuario = {
    id: Number(payload.sub),
    perfil: payload.perfil,
    empresaId: payload.empresa_id,
    funcionarioId: payload.funcionario_id ?? null,
  };
  next();
}

/** Restringe a rota a um ou mais perfis ('FUNCIONARIO', 'GESTOR_RH'). */
export function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
      throw new AppError(403, 'ACESSO_NEGADO', 'Você não tem permissão para acessar este recurso.');
    }
    next();
  };
}

/**
 * Fixa o escopo da empresa do token em req.empresaId.
 * Toda consulta dos serviços DEVE filtrar por esse valor (RNF004/RNF005).
 */
export function escopoEmpresa(req, res, next) {
  if (!req.usuario?.empresaId) {
    throw new AppError(403, 'ACESSO_NEGADO', 'Você não tem permissão para acessar este recurso.');
  }
  req.empresaId = req.usuario.empresaId;
  next();
}
