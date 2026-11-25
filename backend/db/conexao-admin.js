import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config({ quiet: true });

/**
 * Conexão administrativa (root), usada SÓ por migrations, seed e testes.
 * A API nunca usa estas credenciais: ela roda com o usuário restrito (DB_USER).
 */
export const adminConfig = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_ADMIN_USER ?? 'root',
  password: process.env.DB_ADMIN_PASSWORD ?? '',
};

export function conectarAdmin(database) {
  return mysql.createConnection({
    ...adminConfig,
    database,
    charset: 'utf8mb4',
    timezone: '-03:00',
    dateStrings: true,
    decimalNumbers: true,
    multipleStatements: true,
  });
}
