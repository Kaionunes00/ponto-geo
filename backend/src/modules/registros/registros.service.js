import { z } from 'zod';
import { pool } from '../../config/db.js';
import { hojeFortaleza, somarDias } from '../../utils/datas.js';
import { dataIso, intervaloDatas } from '../../utils/validacao.js';
import { formatarRegistro } from '../ponto/ponto.service.js';
import { buscar as buscarFuncionario } from '../funcionarios/funcionarios.service.js';

const LIMITE = 5000;

const filtroSchema = z.object({
  data: dataIso.optional(),
  situacao: z.enum(['ACEITO', 'RECUSADO'], { error: 'A situação deve ser ACEITO ou RECUSADO.' }).optional(),
  funcionario_id: z.coerce
    .number({ error: 'funcionario_id inválido.' })
    .int({ error: 'funcionario_id inválido.' })
    .positive({ error: 'funcionario_id inválido.' })
    .optional(),
});

async function consultar(empresaId, { inicio, fim, situacao, funcionarioId }) {
  const filtros = ['u.empresa_id = ?', 'r.data_hora_servidor >= ?', 'r.data_hora_servidor < ?'];
  const params = [empresaId, inicio, fim];
  if (situacao) {
    filtros.push('r.situacao = ?');
    params.push(situacao);
  }
  if (funcionarioId) {
    filtros.push('f.id = ?');
    params.push(funcionarioId);
  }
  const [linhas] = await pool.query(
    `SELECT r.id, r.tipo, r.data_hora_servidor, r.situacao,
            r.latitude, r.longitude, r.precisao_metros,
            r.local_id, l.nome AS local_nome, r.distancia_metros,
            f.id AS funcionario_id, u.nome AS funcionario_nome, f.matricula
       FROM registro_ponto r
       JOIN funcionario f ON f.id = r.funcionario_id
       JOIN usuario u ON u.id = f.usuario_id
       LEFT JOIN local_autorizado l ON l.id = r.local_id
      WHERE ${filtros.join(' AND ')}
      ORDER BY r.data_hora_servidor DESC, r.id DESC
      LIMIT ${LIMITE}`,
    params,
  );
  return linhas.map((r) => ({
    ...formatarRegistro(r),
    funcionario_id: r.funcionario_id,
    funcionario_nome: r.funcionario_nome,
    matricula: r.matricula,
  }));
}

/**
 * GET /registros?data=&inicio=&fim=&situacao=&funcionario_id= — batidas da equipe (RF016).
 * `data` filtra um dia; senão vale [inicio, fim); sem nada, mostra o dia de hoje.
 */
export async function listarRegistros(empresaId, query) {
  const { data, situacao, funcionario_id } = filtroSchema.parse(query ?? {});
  let periodo;
  if (data) periodo = { inicio: data, fim: somarDias(data, 1) };
  else if (query?.inicio || query?.fim) periodo = intervaloDatas(query);
  else periodo = { inicio: hojeFortaleza(), fim: somarDias(hojeFortaleza(), 1) };
  return consultar(empresaId, { ...periodo, situacao, funcionarioId: funcionario_id });
}

/** GET /funcionarios/:id/registros?inicio=&fim= — histórico individual (RF017), padrão 30 dias. */
export async function registrosDoFuncionario(empresaId, funcionarioId, query) {
  await buscarFuncionario(empresaId, funcionarioId);
  const periodo = intervaloDatas(query);
  return consultar(empresaId, { ...periodo, funcionarioId });
}
