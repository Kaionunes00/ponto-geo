/**
 * Jornadas e Consultas (só leitura): painel do funcionário e quadro do Gestor/RH.
 */
import { z } from 'zod';
import { pool } from '../../config/db.js';
import { AppError } from '../../utils/erros.js';
import { agoraFortaleza, hojeFortaleza, proximoMes, segundaDaSemana, somarDias } from '../../utils/datas.js';
import { flag, intervaloDatas } from '../../utils/validacao.js';
import { cargaEmMinutos, resumirPeriodo } from './jornadas.regras.js';

const SQL_FUNCIONARIOS = `
  SELECT f.id, u.nome, f.matricula, f.cargo, f.carga_horaria_diaria, f.dias_trabalho,
         LEAST(DATE(u.criado_em),
               COALESCE((SELECT DATE(MIN(r.data_hora_servidor)) FROM registro_ponto r WHERE r.funcionario_id = f.id),
                        DATE(u.criado_em))) AS inicio_contagem
    FROM funcionario f
    JOIN usuario u ON u.id = f.usuario_id`;

/** { [funcionarioId]: { 'YYYY-MM-DD': [batidas] } } no intervalo [inicio, fim). */
async function batidasAgrupadas(funcionarioIds, inicio, fim) {
  const mapa = {};
  if (!funcionarioIds.length) return mapa;
  const [linhas] = await pool.query(
    `SELECT funcionario_id, tipo, situacao, data_hora_servidor
       FROM registro_ponto
      WHERE funcionario_id IN (?) AND data_hora_servidor >= ? AND data_hora_servidor < ?
      ORDER BY data_hora_servidor, id`,
    [funcionarioIds, inicio, fim],
  );
  for (const b of linhas) {
    const dia = b.data_hora_servidor.slice(0, 10);
    ((mapa[b.funcionario_id] ??= {})[dia] ??= []).push(b);
  }
  return mapa;
}

const paramsDoFuncionario = (f) => ({
  diasTrabalho: f.dias_trabalho ? f.dias_trabalho.split(',') : [],
  cargaMin: cargaEmMinutos(f.carga_horaria_diaria),
  inicioContagem: f.inicio_contagem,
});

const diaParaApi = ({ data, trabalhado_min, extra_min, status, recusadas }) => ({
  data,
  trabalhado_min,
  extra_min,
  status,
  recusadas,
});

const mesSchema = z
  .string({ error: 'Use o formato AAAA-MM.' })
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, { error: 'Use o formato AAAA-MM.' })
  .optional();

/**
 * GET /ponto/painel?mes=YYYY-MM — painel do funcionário (RF014, RF015).
 * hoje_min e semana_min (segunda a hoje) não dependem do mês escolhido (D-011).
 */
export async function painel(usuario, query) {
  if (!usuario.funcionarioId) {
    throw new AppError(403, 'ACESSO_NEGADO', 'Você não tem permissão para acessar este recurso.');
  }
  const hoje = hojeFortaleza();
  const agora = agoraFortaleza();
  const mes = mesSchema.parse(query?.mes) ?? hoje.slice(0, 7);
  const inicioMes = `${mes}-01`;
  const fimMes = proximoMes(mes);
  const segunda = segundaDaSemana(hoje);
  const amanha = somarDias(hoje, 1);

  const [[f]] = await pool.query(`${SQL_FUNCIONARIOS} WHERE f.id = ?`, [usuario.funcionarioId]);
  const p = paramsDoFuncionario(f);

  const inicioBusca = inicioMes < segunda ? inicioMes : segunda;
  const fimBusca = fimMes > amanha ? fimMes : amanha;
  const batidasPorDia = (await batidasAgrupadas([f.id], inicioBusca, fimBusca))[f.id] ?? {};
  const base = { ...p, batidasPorDia, hoje, agora };

  const doMes = resumirPeriodo({ ...base, inicio: inicioMes, fim: fimMes });
  const daSemana = resumirPeriodo({ ...base, inicio: segunda, fim: amanha });
  const deHoje = resumirPeriodo({ ...base, inicio: hoje, fim: amanha });

  return {
    mes,
    hoje_min: deHoje.totais.trabalhado_min,
    semana_min: daSemana.totais.trabalhado_min,
    mes_min: doMes.totais.trabalhado_min,
    extras_mes_min: doMes.totais.extras_min,
    faltas_mes: doMes.totais.faltas,
    inconsistencias_mes: doMes.totais.inconsistencias,
    carga_diaria_min: p.cargaMin,
    cadastro_incompleto: p.cargaMin == null,
    dias: doMes.dias.reverse().map(diaParaApi),
  };
}

/**
 * GET /jornadas?inicio=&fim=&so_pendencias=true&funcionario_id= — quadro do Gestor/RH (RF018, RF019).
 * Padrão: do dia 1º do mês atual até hoje. Só funcionários ativos.
 * Pendência = falta, inconsistência ou cadastro sem carga horária.
 */
export async function quadro(empresaId, query) {
  const hoje = hojeFortaleza();
  const agora = agoraFortaleza();
  const { inicio, fim } = intervaloDatas(query, { padraoInicio: `${hoje.slice(0, 7)}-01` });
  const soPendencias = flag(query?.so_pendencias);
  const funcionarioId = query?.funcionario_id ? Number(query.funcionario_id) : null;

  const filtros = ['u.empresa_id = ?', 'u.ativo = TRUE'];
  const params = [empresaId];
  if (Number.isSafeInteger(funcionarioId) && funcionarioId > 0) {
    filtros.push('f.id = ?');
    params.push(funcionarioId);
  }
  const [funcionarios] = await pool.query(
    `${SQL_FUNCIONARIOS} WHERE ${filtros.join(' AND ')} ORDER BY u.nome`,
    params,
  );
  const batidas = await batidasAgrupadas(funcionarios.map((f) => f.id), inicio, fim);

  const linhas = funcionarios.map((f) => {
    const p = paramsDoFuncionario(f);
    const { dias, totais } = resumirPeriodo({
      ...p,
      batidasPorDia: batidas[f.id] ?? {},
      inicio,
      fim,
      hoje,
      agora,
    });
    const cadastroIncompleto = p.cargaMin == null;
    return {
      funcionario_id: f.id,
      nome: f.nome,
      matricula: f.matricula,
      cargo: f.cargo,
      carga_diaria_min: p.cargaMin,
      cadastro_incompleto: cadastroIncompleto,
      ...totais,
      pendente: totais.faltas > 0 || totais.inconsistencias > 0 || cadastroIncompleto,
      dias: dias.reverse().map((d) => ({ ...diaParaApi(d), inconsistente: d.inconsistente })),
    };
  });

  return { inicio, fim, funcionarios: soPendencias ? linhas.filter((l) => l.pendente) : linhas };
}
