import { z } from 'zod';
import { pool } from '../../config/db.js';
import { AppError, naoEncontrado } from '../../utils/erros.js';
import { texto, latitude, longitude } from '../../utils/validacao.js';

export const TIPOS_LOCAL = ['SEDE', 'UNIDADE', 'HOME_OFFICE'];

/** RF005 / RNF009: nome, tipo, endereço, latitude, longitude e raio configurável. */
export const localSchema = z.object({
  nome: texto('o nome do local', 2, 100),
  tipo: z.enum(TIPOS_LOCAL, { error: 'O tipo deve ser SEDE, UNIDADE ou HOME_OFFICE.' }),
  endereco: texto('o endereço', 3, 255),
  latitude,
  longitude,
  raio_metros: z
    .number({ error: 'O raio deve ser um número.' })
    .int({ error: 'O raio deve ser um número inteiro de metros.' })
    .min(1, { error: 'O raio deve ser maior que zero.' })
    .max(10000, { error: 'O raio máximo é de 10.000 m.' }),
});

const MSG_NAO_ENCONTRADO = 'Local não encontrado.';

// Só contam vínculos de funcionários ATIVOS: um desativado não deve travar o local para sempre.
const SQL_VINCULADOS_ATIVOS = `
  SELECT f.id, u.nome, f.matricula
    FROM funcionario_local fl
    JOIN funcionario f ON f.id = fl.funcionario_id
    JOIN usuario u ON u.id = f.usuario_id
   WHERE fl.local_id = ? AND u.ativo = TRUE
   ORDER BY u.nome`;

const formatar = (l) => ({
  id: l.id,
  nome: l.nome,
  tipo: l.tipo,
  endereco: l.endereco,
  latitude: l.latitude,
  longitude: l.longitude,
  raio_metros: l.raio_metros,
  ativo: Boolean(l.ativo),
  funcionarios_vinculados: Number(l.funcionarios_vinculados ?? 0),
});

/** GET /locais — ativos (ou todos com ?incluir_inativos=true), com a contagem de vínculos. */
export async function listar(empresaId, { incluirInativos = false } = {}) {
  const [linhas] = await pool.query(
    `SELECT l.*,
            (SELECT COUNT(*) FROM funcionario_local fl
               JOIN funcionario f ON f.id = fl.funcionario_id
               JOIN usuario u ON u.id = f.usuario_id
              WHERE fl.local_id = l.id AND u.ativo = TRUE) AS funcionarios_vinculados
       FROM local_autorizado l
      WHERE l.empresa_id = ? ${incluirInativos ? '' : 'AND l.ativo = TRUE'}
      ORDER BY l.ativo DESC, l.nome`,
    [empresaId],
  );
  return linhas.map(formatar);
}

async function buscar(empresaId, id) {
  const [[l]] = await pool.query('SELECT * FROM local_autorizado WHERE id = ? AND empresa_id = ?', [
    id,
    empresaId,
  ]);
  if (!l) throw naoEncontrado(MSG_NAO_ENCONTRADO);
  return l;
}

/** GET /locais/:id — com a lista de funcionários ativos vinculados. */
export async function detalhar(empresaId, id) {
  const l = await buscar(empresaId, id);
  const [funcionarios] = await pool.query(SQL_VINCULADOS_ATIVOS, [id]);
  return { ...formatar({ ...l, funcionarios_vinculados: funcionarios.length }), funcionarios };
}

/** POST /locais */
export async function criar(empresaId, dados) {
  const d = localSchema.parse(dados ?? {});
  const [r] = await pool.query(
    `INSERT INTO local_autorizado (empresa_id, nome, tipo, endereco, latitude, longitude, raio_metros)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [empresaId, d.nome, d.tipo, d.endereco, d.latitude, d.longitude, d.raio_metros],
  );
  return detalhar(empresaId, r.insertId);
}

/** PUT /locais/:id — mudar o raio vale só para as batidas seguintes (as antigas não são recalculadas). */
export async function atualizar(empresaId, id, dados) {
  await buscar(empresaId, id);
  const d = localSchema.parse(dados ?? {});
  await pool.query(
    `UPDATE local_autorizado
        SET nome = ?, tipo = ?, endereco = ?, latitude = ?, longitude = ?, raio_metros = ?
      WHERE id = ? AND empresa_id = ?`,
    [d.nome, d.tipo, d.endereco, d.latitude, d.longitude, d.raio_metros, id, empresaId],
  );
  return detalhar(empresaId, id);
}

/**
 * DELETE /locais/:id — exclusão lógica. Bloqueada (409 LOCAL_EM_USO) se houver funcionário
 * ativo vinculado; `detalhes` lista quem precisa ser desvinculado antes (CONTEXTO §10.5).
 */
export async function desativar(empresaId, id) {
  await buscar(empresaId, id);
  const [funcionarios] = await pool.query(SQL_VINCULADOS_ATIVOS, [id]);
  if (funcionarios.length) {
    throw new AppError(
      409,
      'LOCAL_EM_USO',
      `Este local está vinculado a ${funcionarios.length} funcionário(s). Desvincule-os antes de excluir.`,
      funcionarios,
    );
  }
  await pool.query('UPDATE local_autorizado SET ativo = FALSE WHERE id = ? AND empresa_id = ?', [id, empresaId]);
}
