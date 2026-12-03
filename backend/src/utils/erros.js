/**
 * Erro de negócio ou de requisição que vira a resposta `{ erro, mensagem }`.
 *
 * Códigos usados pela API: CREDENCIAIS_INVALIDAS, PERFIL_CANAL_INCOMPATIVEL,
 * USUARIO_INATIVO, SEM_LOCAL_VINCULADO, DUPLICADO, LOCAL_EM_USO, VALIDACAO,
 * NAO_ENCONTRADO, NAO_AUTENTICADO, ACESSO_NEGADO, ERRO_INTERNO.
 */
export class AppError extends Error {
  constructor(status, erro, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.erro = erro;
    this.detalhes = detalhes;
  }
}

export const naoEncontrado = (mensagem = 'Recurso não encontrado.') =>
  new AppError(404, 'NAO_ENCONTRADO', mensagem);

export const validacao = (mensagem = 'Dados inválidos.', detalhes) =>
  new AppError(400, 'VALIDACAO', mensagem, detalhes);

/**
 * Converte ER_DUP_ENTRY do MySQL em 409 DUPLICADO.
 * `mapa` liga o nome da chave única ('usuario.email') ao campo e à mensagem.
 * Qualquer outro erro é devolvido como veio.
 */
export function traduzirDuplicado(err, mapa) {
  if (err?.code !== 'ER_DUP_ENTRY') return err;
  const chave = Object.keys(mapa).find((k) => err.sqlMessage?.includes(`'${k}'`));
  if (!chave) return new AppError(409, 'DUPLICADO', 'Já existe um cadastro com estes dados.');
  const { campo, mensagem } = mapa[chave];
  return new AppError(409, 'DUPLICADO', mensagem, [{ campo, mensagem }]);
}

/** 403 padrão para quem não pode acessar o recurso (perfil, empresa ou funcionário ausente no token). */
export const acessoNegado = () =>
  new AppError(403, 'ACESSO_NEGADO', 'Você não tem permissão para acessar este recurso.');
