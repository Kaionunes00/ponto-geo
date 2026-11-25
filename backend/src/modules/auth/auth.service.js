import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool } from '../../config/db.js';
import { AppError, naoEncontrado } from '../../utils/erros.js';
import { gerarToken } from './token.js';

/** Cada perfil entra por um único canal (CONTEXTO §7). */
const CANAL_DO_PERFIL = { FUNCIONARIO: 'app', GESTOR_RH: 'web' };
const MSG_CANAL = {
  FUNCIONARIO: 'Funcionários registram o ponto pelo aplicativo no celular.',
  GESTOR_RH: 'O perfil Gestor/RH acessa pelo módulo web, no navegador.',
};

// Hash usado quando o e-mail não existe, para o tempo de resposta não revelar quais e-mails existem.
const HASH_FICTICIO = bcrypt.hashSync('senha-que-nunca-confere', 10);

export const loginSchema = z.object({
  email: z.string({ error: 'Informe o e-mail.' }).trim().toLowerCase().min(1, { error: 'Informe o e-mail.' }),
  senha: z.string({ error: 'Informe a senha.' }).min(1, { error: 'Informe a senha.' }),
  canal: z.enum(['app', 'web'], { error: 'O canal deve ser "app" ou "web".' }),
});

const SQL_USUARIO = `
  SELECT u.id, u.nome, u.email, u.senha_hash, u.perfil, u.ativo, u.empresa_id,
         e.nome AS empresa, e.ativo AS empresa_ativa,
         f.id AS funcionario_id, f.cargo
    FROM usuario u
    JOIN empresa e ON e.id = u.empresa_id
    LEFT JOIN funcionario f ON f.usuario_id = u.id`;

/** Formato de `usuario` nas respostas (o app lê id, nome, email, empresa, cargo). */
function usuarioPublico(u) {
  return {
    id: u.id,
    nome: u.nome,
    email: u.email,
    empresa: u.empresa,
    cargo: u.cargo ?? null,
    perfil: u.perfil,
  };
}

/** POST /auth/login */
export async function login(dados) {
  const { email, senha, canal } = loginSchema.parse(dados ?? {});

  const [[u]] = await pool.query(`${SQL_USUARIO} WHERE u.email = ?`, [email]);
  const senhaConfere = await bcrypt.compare(senha, u?.senha_hash ?? HASH_FICTICIO);
  if (!u || !senhaConfere) {
    throw new AppError(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha incorretos.');
  }
  if (!u.ativo || !u.empresa_ativa) {
    throw new AppError(403, 'USUARIO_INATIVO', 'Seu acesso está desativado. Fale com o RH.');
  }
  if (CANAL_DO_PERFIL[u.perfil] !== canal) {
    throw new AppError(403, 'PERFIL_CANAL_INCOMPATIVEL', MSG_CANAL[u.perfil]);
  }

  const token = gerarToken({
    usuarioId: u.id,
    perfil: u.perfil,
    empresaId: u.empresa_id,
    funcionarioId: u.funcionario_id,
  });
  return { token, usuario: usuarioPublico(u) };
}

/** GET /auth/me */
export async function buscarUsuario(usuarioId) {
  const [[u]] = await pool.query(`${SQL_USUARIO} WHERE u.id = ?`, [usuarioId]);
  if (!u) throw naoEncontrado('Usuário não encontrado.');
  return usuarioPublico(u);
}
