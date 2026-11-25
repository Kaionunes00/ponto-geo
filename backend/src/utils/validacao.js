import { z } from 'zod';
import { hojeFortaleza, somarDias } from './datas.js';
import { validacao } from './erros.js';

const ehDataValida = (s) => {
  const [a, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

/** Data 'YYYY-MM-DD' válida no calendário. */
export const dataIso = z
  .string({ error: 'Use o formato AAAA-MM-DD.' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Use o formato AAAA-MM-DD.' })
  .refine(ehDataValida, { error: 'Data inválida.' });

const diasEntre = (a, b) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;

/**
 * Lê ?inicio=&fim= da query como intervalo [inicio, fim) — `fim` é EXCLUSIVO (D-003).
 * Sem parâmetros: os últimos `padraoDias` dias, incluindo hoje.
 */
export function intervaloDatas(query, { padraoDias = 30, maxDias = 366 } = {}) {
  const q = z.object({ inicio: dataIso.optional(), fim: dataIso.optional() }).parse(query ?? {});
  const fim = q.fim ?? somarDias(hojeFortaleza(), 1);
  const inicio = q.inicio ?? somarDias(fim, -padraoDias);

  if (inicio >= fim) throw validacao('A data de início deve ser anterior à data de fim.');
  if (diasEntre(inicio, fim) > maxDias) throw validacao(`O período pode ter no máximo ${maxDias} dias.`);
  return { inicio, fim };
}
