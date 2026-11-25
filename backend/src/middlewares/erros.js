import { ZodError } from 'zod';
import { AppError } from '../utils/erros.js';
import { ehTeste } from '../config/env.js';

/** Rota inexistente → 404 no formato padrão. */
export function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: 'NAO_ENCONTRADO', mensagem: 'Rota não encontrada.' });
}

/** Converte qualquer erro na resposta `{ erro, mensagem }`. */
// eslint-disable-next-line no-unused-vars
export function tratarErros(err, req, res, next) {
  if (err instanceof AppError) {
    const corpo = { erro: err.erro, mensagem: err.message };
    if (err.detalhes) corpo.detalhes = err.detalhes;
    return res.status(err.status).json(corpo);
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      erro: 'VALIDACAO',
      mensagem: 'Dados inválidos.',
      detalhes: err.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message })),
    });
  }

  // JSON malformado no corpo da requisição.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'VALIDACAO', mensagem: 'JSON inválido no corpo da requisição.' });
  }

  if (!ehTeste) console.error(err);
  return res.status(500).json({ erro: 'ERRO_INTERNO', mensagem: 'Erro interno. Tente novamente.' });
}
