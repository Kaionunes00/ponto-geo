import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool, emTransacao } from '../../config/db.js';
import { naoEncontrado, traduzirDuplicado, validacao } from '../../utils/erros.js';
import { SIGLAS_DIAS } from '../../utils/datas.js';
import { texto } from '../../utils/validacao.js';

const MSG_NAO_ENCONTRADO = 'Funcionário não encontrado.';

const DUPLICADOS = {
  'usuario.email': { campo: 'email', mensagem: 'Já existe um usuário com este e-mail.' },
  'funcionario.matricula': { campo: 'matricula', mensagem: 'Já existe um funcionário com esta matrícula.' },
};

/** RF004 + RF006. dias_trabalho chega como lista (['SEG','TER',...]) e é guardado como 'SEG,TER,...'. */
const camposBase = {
  nome: texto('o nome', 2, 150),
  email: z
    .string({ error: 'Informe o e-mail.' })
    .trim()
    .toLowerCase()
    .max(150, { error: 'E-mail: máximo de 150 caracteres.' })
    .pipe(z.email({ error: 'E-mail inválido.' })),
  matricula: texto('a matrícula', 1, 30),
  cargo: texto('o cargo', 2, 100),
  carga_horaria_diaria: z
    .number({ error: 'A carga horária deve ser um número de horas (ex.: 8 ou 6.5).' })
    .min(0.5, { error: 'A carga horária mínima é de 0,5 h.' })
    .max(24, { error: 'A carga horária máxima é de 24 h.' })
    .nullish(),
  dias_trabalho: z
    .array(z.enum(SIGLAS_DIAS, { error: 'Dia inválido. Use DOM, SEG, TER, QUA, QUI, SEX ou SAB.' }), {
      error: 'Informe os dias de trabalho.',
    })
    .min(1, { error: 'Selecione pelo menos um dia de trabalho.' })
    .transform((dias) => SIGLAS_DIAS.filter((s) => dias.includes(s))),
  locais: z
    .array(z.number().int().positive(), { error: 'Informe os locais autorizados.' })
    .min(1, { error: 'Vincule pelo menos um local autorizado.' }),
};

export const criarSchema = z.object({
  ...camposBase,
  senha: z
    .string({ error: 'Informe a senha inicial.' })
    .min(6, { error: 'A senha inicial deve ter pelo menos 6 caracteres.' })
    .max(72, { error: 'A senha pode ter no máximo 72 caracteres.' }),
});
export const atualizarSchema = z.object(camposBase);

const SQL_FUNCIONARIO = `
  SELECT f.id, f.usuario_id, u.nome, u.email, f.matricula, f.cargo,
         f.carga_horaria_diaria, f.dias_trabalho, u.ativo
    FROM funcionario f
    JOIN usuario u ON u.id = f.usuario_id`;

const formatar = (f, locais = []) => ({
  id: f.id,
  usuario_id: f.usuario_id,
  nome: f.nome,
  email: f.email,
  matricula: f.matricula,
  cargo: f.cargo,
  carga_horaria_diaria: f.carga_horaria_diaria,
  dias_trabalho: f.dias_trabalho ? f.dias_trabalho.split(',') : [],
  ativo: Boolean(f.ativo),
  locais,
});

/** Locais ATIVOS vinculados a cada funcionário: { [funcionarioId]: [{id, nome, tipo}] }. */
async function locaisPorFuncionario(ids) {
  if (!ids.length) return {};
  const [linhas] = await pool.query(
    `SELECT fl.funcionario_id, l.id, l.nome, l.tipo
       FROM funcionario_local fl JOIN local_autorizado l ON l.id = fl.local_id
      WHERE fl.funcionario_id IN (?) AND l.ativo = TRUE
      ORDER BY l.nome`,
    [ids],
  );
  const mapa = {};
  for (const { funcionario_id, ...local } of linhas) (mapa[funcionario_id] ??= []).push(local);
  return mapa;
}

const escaparLike = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** GET /funcionarios?q=&incluir_inativos= */
export async function listar(empresaId, { q, incluirInativos = false } = {}) {
  const filtros = ['u.empresa_id = ?'];
  const params = [empresaId];
  if (!incluirInativos) filtros.push('u.ativo = TRUE');
  const busca = typeof q === 'string' ? q.trim() : '';
  if (busca) {
    const like = `%${escaparLike(busca)}%`;
    filtros.push('(u.nome LIKE ? OR u.email LIKE ? OR f.matricula LIKE ?)');
    params.push(like, like, like);
  }
  const [linhas] = await pool.query(
    `${SQL_FUNCIONARIO} WHERE ${filtros.join(' AND ')} ORDER BY u.ativo DESC, u.nome`,
    params,
  );
  const locais = await locaisPorFuncionario(linhas.map((f) => f.id));
  return linhas.map((f) => formatar(f, locais[f.id]));
}

/** Busca um funcionário da empresa do token (404 se for de outra empresa). */
export async function buscar(empresaId, id) {
  const [[f]] = await pool.query(`${SQL_FUNCIONARIO} WHERE f.id = ? AND u.empresa_id = ?`, [id, empresaId]);
  if (!f) throw naoEncontrado(MSG_NAO_ENCONTRADO);
  return f;
}

/** GET /funcionarios/:id */
export async function detalhar(empresaId, id) {
  const f = await buscar(empresaId, id);
  const locais = await locaisPorFuncionario([id]);
  return formatar(f, locais[id]);
}

/** Confere que todos os locais existem, são da empresa e estão ativos. */
async function validarLocais(conn, ids, empresaId) {
  const unicos = [...new Set(ids)];
  const [linhas] = await conn.query(
    'SELECT id FROM local_autorizado WHERE id IN (?) AND empresa_id = ? AND ativo = TRUE',
    [unicos, empresaId],
  );
  if (linhas.length !== unicos.length) {
    const mensagem = 'Há local inexistente ou desativado na lista de locais.';
    throw validacao(mensagem, [{ campo: 'locais', mensagem }]);
  }
  return unicos;
}

async function vincularLocais(conn, funcionarioId, locais) {
  await conn.query('DELETE FROM funcionario_local WHERE funcionario_id = ?', [funcionarioId]);
  await conn.query('INSERT INTO funcionario_local (funcionario_id, local_id) VALUES ?', [
    locais.map((l) => [funcionarioId, l]),
  ]);
}

/** POST /funcionarios — cria o usuário (perfil FUNCIONARIO), o funcionário e os vínculos. */
export async function criar(empresaId, dados) {
  const d = criarSchema.parse(dados ?? {});
  const hash = await bcrypt.hash(d.senha, 10);
  try {
    const id = await emTransacao(async (conn) => {
      const locais = await validarLocais(conn, d.locais, empresaId);
      const [u] = await conn.query(
        `INSERT INTO usuario (empresa_id, nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?, 'FUNCIONARIO')`,
        [empresaId, d.nome, d.email, hash],
      );
      const [f] = await conn.query(
        `INSERT INTO funcionario (usuario_id, matricula, cargo, carga_horaria_diaria, dias_trabalho)
         VALUES (?, ?, ?, ?, ?)`,
        [u.insertId, d.matricula, d.cargo, d.carga_horaria_diaria ?? null, d.dias_trabalho.join(',')],
      );
      await vincularLocais(conn, f.insertId, locais);
      return f.insertId;
    });
    return detalhar(empresaId, id);
  } catch (err) {
    throw traduzirDuplicado(err, DUPLICADOS);
  }
}

/** PUT /funcionarios/:id — edita dados e substitui os locais vinculados. */
export async function atualizar(empresaId, id, dados) {
  const atual = await buscar(empresaId, id);
  const d = atualizarSchema.parse(dados ?? {});
  try {
    await emTransacao(async (conn) => {
      const locais = await validarLocais(conn, d.locais, empresaId);
      await conn.query('UPDATE usuario SET nome = ?, email = ? WHERE id = ?', [d.nome, d.email, atual.usuario_id]);
      await conn.query(
        `UPDATE funcionario SET matricula = ?, cargo = ?, carga_horaria_diaria = ?, dias_trabalho = ? WHERE id = ?`,
        [d.matricula, d.cargo, d.carga_horaria_diaria ?? null, d.dias_trabalho.join(','), id],
      );
      await vincularLocais(conn, id, locais);
    });
  } catch (err) {
    throw traduzirDuplicado(err, DUPLICADOS);
  }
  return detalhar(empresaId, id);
}

/** DELETE /funcionarios/:id — exclusão lógica: perde o acesso na hora, os registros ficam. */
export async function desativar(empresaId, id) {
  const f = await buscar(empresaId, id);
  await pool.query('UPDATE usuario SET ativo = FALSE WHERE id = ?', [f.usuario_id]);
}
