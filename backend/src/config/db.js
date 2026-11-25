import mysql from 'mysql2/promise';
import { config } from './env.js';

/**
 * Pool de conexões com o usuário restrito da aplicação.
 *
 * - O MySQL roda com fuso fixo -03:00 (America/Fortaleza não tem horário de verão).
 * - dateStrings: DATETIME volta como texto 'YYYY-MM-DD HH:MM:SS' no horário de Fortaleza;
 *   quem formata para a API é utils/datas.js (ISO 8601 com -03:00).
 * - decimalNumbers: DECIMAL (latitude, distância...) volta como number, não string.
 */
export const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.porta,
  database: config.db.nome,
  user: config.db.usuario,
  password: config.db.senha,
  charset: 'utf8mb4',
  timezone: '-03:00',
  dateStrings: true,
  decimalNumbers: true,
  connectionLimit: 10,
  waitForConnections: true,
});

export async function fecharPool() {
  await pool.end();
}

/** Executa `fn(conn)` numa transação: commit no sucesso, rollback em qualquer erro. */
export async function emTransacao(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const resultado = await fn(conn);
    await conn.commit();
    return resultado;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
