/**
 * Datas e horários do sistema.
 *
 * Decisão (docs/decisoes.md): tudo é guardado no horário de America/Fortaleza,
 * que é UTC−3 fixo (sem horário de verão). A API devolve ISO 8601 com o fuso,
 * ex.: "2026-11-25T08:02:13-03:00", para o app converter com DateTime.parse().
 */
export const FUSO = '-03:00';
const OFFSET_MS = -3 * 60 * 60 * 1000;

const doisDigitos = (n) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD HH:MM:SS' (MySQL) → 'YYYY-MM-DDTHH:MM:SS-03:00'. */
export function paraIsoComFuso(dataHoraMysql) {
  if (dataHoraMysql == null) return null;
  return `${String(dataHoraMysql).replace(' ', 'T').slice(0, 19)}${FUSO}`;
}

/** Data de hoje em Fortaleza, 'YYYY-MM-DD', independente do fuso da máquina. */
export function hojeFortaleza(agora = new Date()) {
  return new Date(agora.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** Soma dias a uma data 'YYYY-MM-DD' (aritmética de calendário, sem fuso). */
export function somarDias(dataIso, dias) {
  const [a, m, d] = dataIso.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + dias));
  return `${dt.getUTCFullYear()}-${doisDigitos(dt.getUTCMonth() + 1)}-${doisDigitos(dt.getUTCDate())}`;
}

/** Dia da semana de uma data 'YYYY-MM-DD': 0 = domingo … 6 = sábado. */
export function diaDaSemana(dataIso) {
  const [a, m, d] = dataIso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

/** Sigla usada em funcionario.dias_trabalho ('SEG,TER,QUA,QUI,SEX'). */
export const SIGLAS_DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'];

/** Agora em Fortaleza, 'YYYY-MM-DD HH:MM:SS' (mesmo formato do DATETIME do MySQL). */
export function agoraFortaleza(agora = new Date()) {
  return new Date(agora.getTime() + OFFSET_MS).toISOString().slice(0, 19).replace('T', ' ');
}

/** Segundos de um 'YYYY-MM-DD HH:MM:SS' — só para calcular diferenças entre horários. */
export function segundos(dataHora) {
  return Date.parse(`${String(dataHora).replace(' ', 'T').slice(0, 19)}Z`) / 1000;
}

/** Segunda-feira da semana de uma data 'YYYY-MM-DD'. */
export function segundaDaSemana(dataIso) {
  const w = diaDaSemana(dataIso);
  return somarDias(dataIso, w === 0 ? -6 : 1 - w);
}

/** Primeiro dia do mês seguinte a 'YYYY-MM'. */
export function proximoMes(anoMes) {
  const [a, m] = anoMes.split('-').map(Number);
  return m === 12 ? `${a + 1}-01-01` : `${a}-${doisDigitos(m + 1)}-01`;
}
