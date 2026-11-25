/**
 * Regras puras de jornada (CONTEXTO §10.2–10.4) — sem banco, fáceis de testar.
 *
 * Batida: { tipo, situacao, data_hora_servidor: 'YYYY-MM-DD HH:MM:SS' } (horário de Fortaleza).
 */
import { SIGLAS_DIAS, diaDaSemana, segundos, somarDias } from '../../utils/datas.js';

const ABRE_PERIODO = new Set(['ENTRADA', 'FIM_INTERVALO']);

// Máquina de estados da sequência ENTRADA → INICIO_INTERVALO → FIM_INTERVALO → SAIDA.
// O intervalo é opcional (ENTRADA → SAIDA vale) e o dia pode ter mais de um turno.
const TRANSICOES = {
  FORA: { ENTRADA: 'TRABALHANDO' },
  TRABALHANDO: { INICIO_INTERVALO: 'INTERVALO', SAIDA: 'FORA' },
  INTERVALO: { FIM_INTERVALO: 'TRABALHANDO' },
};

/** Carga diária em minutos (DECIMAL de horas → minutos); null quando não cadastrada. */
export const cargaEmMinutos = (horas) => (horas == null ? null : Math.round(Number(horas) * 60));

/**
 * Resume um dia.
 *
 * - trabalhado_min = (INICIO_INTERVALO − ENTRADA) + (SAIDA − FIM_INTERVALO), só com ACEITAS.
 *   Período aberto hoje conta até `agora` (dia em andamento).
 * - status:
 *     FOLGA        não é dia de trabalho e não tem batida aceita
 *     FALTA        dia de trabalho, já passado, sem nenhuma batida aceita
 *     EM_ANDAMENTO hoje, com a sequência ainda aberta (ou sem batida ainda)
 *     INCOMPLETO   sequência aberta num dia passado, ou batidas fora de ordem
 *     OK           sequência completa e na ordem
 * - extra_min: trabalhado − carga, se positivo, só em dia OK e com carga cadastrada.
 * - inconsistente: INCOMPLETO ou com tentativa recusada.
 */
export function resumirDia({ data, batidas = [], diaDeTrabalho, cargaMin, hoje, agora }) {
  const ordenadas = [...batidas].sort((a, b) => a.data_hora_servidor.localeCompare(b.data_hora_servidor));
  const aceitas = ordenadas.filter((b) => b.situacao === 'ACEITO');
  const recusadas = ordenadas.length - aceitas.length;
  const ehHoje = data === hoje;

  let seg = 0;
  let abertura = null;
  for (const b of aceitas) {
    const t = segundos(b.data_hora_servidor);
    if (ABRE_PERIODO.has(b.tipo)) {
      if (abertura === null) abertura = t;
    } else if (abertura !== null) {
      seg += t - abertura;
      abertura = null;
    }
  }
  if (abertura !== null && ehHoje && agora) seg += Math.max(0, segundos(agora) - abertura);
  const trabalhado_min = Math.floor(seg / 60);

  let estado = 'FORA';
  let foraDeOrdem = false;
  for (const b of aceitas) {
    const proximo = TRANSICOES[estado][b.tipo];
    if (proximo) estado = proximo;
    else foraDeOrdem = true;
  }

  let status;
  if (!aceitas.length) {
    if (!diaDeTrabalho) status = 'FOLGA';
    else status = ehHoje ? 'EM_ANDAMENTO' : 'FALTA';
  } else if (foraDeOrdem) status = 'INCOMPLETO';
  else if (estado !== 'FORA') status = ehHoje ? 'EM_ANDAMENTO' : 'INCOMPLETO';
  else status = 'OK';

  const extra_min = status === 'OK' && cargaMin != null ? Math.max(0, trabalhado_min - cargaMin) : 0;

  return {
    data,
    trabalhado_min,
    extra_min,
    status,
    recusadas,
    inconsistente: status === 'INCOMPLETO' || recusadas > 0,
  };
}

/**
 * Resume um período [inicio, fim), sem passar de hoje.
 * Só conta falta a partir de `inicioContagem` (quando o funcionário começou).
 * `dias` traz os dias que não são FOLGA ou que têm alguma batida, em ordem crescente.
 */
export function resumirPeriodo({ inicio, fim, batidasPorDia = {}, diasTrabalho, cargaMin, hoje, agora, inicioContagem }) {
  const trabalha = new Set(diasTrabalho);
  const dias = [];
  const totais = { trabalhado_min: 0, extras_min: 0, faltas: 0, inconsistencias: 0, dias_trabalhados: 0 };

  for (let d = inicio; d < fim && d <= hoje; d = somarDias(d, 1)) {
    const batidas = batidasPorDia[d] ?? [];
    const diaDeTrabalho = trabalha.has(SIGLAS_DIAS[diaDaSemana(d)]) && (!inicioContagem || d >= inicioContagem);
    const r = resumirDia({ data: d, batidas, diaDeTrabalho, cargaMin, hoje, agora });

    totais.trabalhado_min += r.trabalhado_min;
    totais.extras_min += r.extra_min;
    if (r.status === 'FALTA') totais.faltas++;
    if (r.inconsistente) totais.inconsistencias++;
    if (batidas.some((b) => b.situacao === 'ACEITO')) totais.dias_trabalhados++;
    if (r.status !== 'FOLGA' || batidas.length) dias.push(r);
  }
  return { dias, totais };
}
