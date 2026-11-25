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
