import { z } from 'zod';
import { hojeFortaleza, somarDias } from './datas.js';
import { validacao, naoEncontrado } from './erros.js';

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
export function intervaloDatas(query, { padraoDias = 30, padraoInicio, maxDias = 366 } = {}) {
  const q = z.object({ inicio: dataIso.optional(), fim: dataIso.optional() }).parse(query ?? {});
  const fim = q.fim ?? somarDias(hojeFortaleza(), 1);
  const inicio = q.inicio ?? (q.fim ? somarDias(fim, -padraoDias) : padraoInicio) ?? somarDias(fim, -padraoDias);

  if (inicio >= fim) throw validacao('A data de início deve ser anterior à data de fim.');
  if (diasEntre(inicio, fim) > maxDias) throw validacao(`O período pode ter no máximo ${maxDias} dias.`);
  return { inicio, fim };
}

/** Texto obrigatório, sem espaços nas pontas, com limites de tamanho e mensagens em português. */
export const texto = (rotulo, min, max) =>
  z
    .string({ error: `Informe ${rotulo}.` })
    .trim()
    .min(min, { error: min <= 1 ? `Informe ${rotulo}.` : `${rotulo[0].toUpperCase()}${rotulo.slice(1)}: mínimo de ${min} caracteres.` })
    .max(max, { error: `${rotulo[0].toUpperCase()}${rotulo.slice(1)}: máximo de ${max} caracteres.` });

/** Latitude/longitude com mensagens em português. */
export const latitude = z
  .number({ error: 'A latitude deve ser um número.' })
  .min(-90, { error: 'A latitude deve estar entre -90 e 90.' })
  .max(90, { error: 'A latitude deve estar entre -90 e 90.' });
export const longitude = z
  .number({ error: 'A longitude deve ser um número.' })
  .min(-180, { error: 'A longitude deve estar entre -180 e 180.' })
  .max(180, { error: 'A longitude deve estar entre -180 e 180.' });

/** Lê :id da rota; valor que não é inteiro positivo vira 404. */
export function idDaRota(valor, mensagem) {
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id <= 0) throw naoEncontrado(mensagem);
  return id;
}

/** Interpreta ?flag=true|1 como booleano. */
export const flag = (valor) => valor === 'true' || valor === '1';
