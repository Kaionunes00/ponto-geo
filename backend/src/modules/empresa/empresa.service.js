import { z } from 'zod';
import { pool } from '../../config/db.js';
import { naoEncontrado, traduzirDuplicado } from '../../utils/erros.js';
import { cnpjValido, somenteDigitos } from '../../utils/cnpj.js';
import { texto } from '../../utils/validacao.js';

/** RF003: nome/razão social, CNPJ (com ou sem máscara; guardado só com dígitos) e endereço da sede. */
export const empresaSchema = z.object({
  nome: texto('o nome da empresa', 2, 150),
  cnpj: z
    .string({ error: 'Informe o CNPJ.' })
    .transform(somenteDigitos)
    .refine(cnpjValido, { error: 'CNPJ inválido.' }),
  endereco_sede: texto('o endereço da sede', 5, 255),
});

const DUPLICADOS = { 'empresa.cnpj': { campo: 'cnpj', mensagem: 'Já existe uma empresa com este CNPJ.' } };

const formatar = (e) => ({
  id: e.id,
  nome: e.nome,
  cnpj: e.cnpj,
  endereco_sede: e.endereco_sede,
  ativo: Boolean(e.ativo),
});

/** GET /empresa — a empresa do token. */
export async function obter(empresaId) {
  const [[e]] = await pool.query(
    'SELECT id, nome, cnpj, endereco_sede, ativo FROM empresa WHERE id = ?',
    [empresaId],
  );
  if (!e) throw naoEncontrado('Empresa não encontrada.');
  return formatar(e);
}

/** PUT /empresa */
export async function atualizar(empresaId, dados) {
  const { nome, cnpj, endereco_sede } = empresaSchema.parse(dados ?? {});
  try {
    await pool.query('UPDATE empresa SET nome = ?, cnpj = ?, endereco_sede = ? WHERE id = ?', [
      nome,
      cnpj,
      endereco_sede,
      empresaId,
    ]);
  } catch (err) {
    throw traduzirDuplicado(err, DUPLICADOS);
  }
  return obter(empresaId);
}

/**
 * DELETE /empresa — exclusão lógica. Todos os usuários da empresa perdem o acesso
 * na próxima requisição (o middleware autenticar confere empresa.ativo). Os registros ficam.
 */
export async function desativar(empresaId) {
  await pool.query('UPDATE empresa SET ativo = FALSE WHERE id = ?', [empresaId]);
}
