import type { SiglaDia, Situacao, StatusDia, TipoLocal, TipoMarcacao } from '../api/tipos';

/**
 * Datas: a API devolve ISO com -03:00 (horário de Fortaleza). Formatamos sempre
 * no fuso America/Fortaleza, independente do fuso do computador do gestor.
 */
const FUSO = 'America/Fortaleza';

export const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO });

export const dataCurta = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: FUSO });

/** 'YYYY-MM-DD' → 'qua., 25/11' (sem conversão de fuso: é uma data de calendário). */
export function diaSemana(data: string) {
  const [a, m, d] = data.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d, 12));
  const sem = dt.toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'UTC' });
  return `${sem} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

/** 'YYYY-MM-DD' → 'dd/mm/aaaa'. */
export const dataBr = (data: string) => data.split('-').reverse().join('/');

/** Hoje em Fortaleza, 'YYYY-MM-DD'. */
export function hojeIso() {
  return new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
}

export function somarDias(data: string, dias: number) {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

export const inicioDoMes = (data: string) => `${data.slice(0, 8)}01`;

/** 495 → '8h15'; 52 → '52min'; 0 → '0h'. */
export function duracao(min: number | null | undefined) {
  if (min == null) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0 && m) return `${m}min`;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

export const metros = (m: number | null | undefined) =>
  m == null ? '—' : `${m.toLocaleString('pt-BR', { maximumFractionDigits: m < 100 ? 1 : 0 })} m`;

export function cnpjMascara(cnpj: string) {
  const d = cnpj.replace(/\D/g, '').slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export const ROTULO_TIPO: Record<TipoMarcacao, string> = {
  ENTRADA: 'Entrada',
  INICIO_INTERVALO: 'Início do intervalo',
  FIM_INTERVALO: 'Fim do intervalo',
  SAIDA: 'Saída',
};

export const ROTULO_SITUACAO: Record<Situacao, string> = { ACEITO: 'Aceito', RECUSADO: 'Recusado' };

export const ROTULO_LOCAL: Record<TipoLocal, string> = {
  SEDE: 'Sede',
  UNIDADE: 'Unidade',
  HOME_OFFICE: 'Home office',
};

export const ROTULO_STATUS: Record<StatusDia, string> = {
  OK: 'Completo',
  FALTA: 'Falta',
  INCOMPLETO: 'Incompleto',
  EM_ANDAMENTO: 'Em andamento',
  FOLGA: 'Folga',
};

export const DIAS: { sigla: SiglaDia; rotulo: string }[] = [
  { sigla: 'SEG', rotulo: 'Seg' },
  { sigla: 'TER', rotulo: 'Ter' },
  { sigla: 'QUA', rotulo: 'Qua' },
  { sigla: 'QUI', rotulo: 'Qui' },
  { sigla: 'SEX', rotulo: 'Sex' },
  { sigla: 'SAB', rotulo: 'Sáb' },
  { sigla: 'DOM', rotulo: 'Dom' },
];
