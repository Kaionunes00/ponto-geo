/**
 * Aplica as migrations SQL de db/migrations em ordem, uma única vez cada
 * (controle na tabela schema_migrations).
 *
 * Bancos: DB_NAME (aplicação) e, se definido, DB_TEST_NAME (testes Jest).
 *   node db/migrate.js           → aplica o que falta
 *   node db/migrate.js --reset   → apaga os bancos e recria do zero
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { conectarAdmin } from './conexao-admin.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');
const reset = process.argv.includes('--reset');

const bancos = [process.env.DB_NAME ?? 'ponto_geo', process.env.DB_TEST_NAME].filter(Boolean);
const appUser = process.env.DB_APP_USER ?? process.env.DB_USER ?? 'ponto_app';
const appPassword = process.env.DB_APP_PASSWORD ?? process.env.DB_PASSWORD;

if (!appPassword) {
  console.error('Defina DB_APP_PASSWORD (senha do usuário MySQL da aplicação).');
  process.exit(1);
}

async function esperarBanco(tentativas = 30) {
  for (let i = 1; ; i++) {
    try {
      return await conectarAdmin();
    } catch (err) {
      if (i >= tentativas) throw err;
      console.log(`Aguardando o MySQL... (${i}/${tentativas})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function migrar(conn, banco, arquivos) {
  const db = conn.escapeId(banco);
  if (reset) {
    await conn.query(`DROP DATABASE IF EXISTS ${db}`);
    console.log(`[${banco}] banco apagado (--reset)`);
  }
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS ${db} CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
  );
  await conn.query(`USE ${db}`);
  await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    arquivo     VARCHAR(255) PRIMARY KEY,
    aplicado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);

  const [linhas] = await conn.query('SELECT arquivo FROM schema_migrations');
  const aplicadas = new Set(linhas.map((l) => l.arquivo));

  for (const arquivo of arquivos) {
    if (aplicadas.has(arquivo)) continue;
    const sql = (await readFile(path.join(dir, arquivo), 'utf8'))
      .replaceAll('{{DB}}', db)
      .replaceAll('{{APP_USER}}', conn.escape(appUser))
      .replaceAll('{{APP_PASSWORD}}', conn.escape(appPassword));
    await conn.query(sql);
    await conn.query('INSERT INTO schema_migrations (arquivo) VALUES (?)', [arquivo]);
    console.log(`[${banco}] aplicada ${arquivo}`);
  }
}

const arquivos = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
const conn = await esperarBanco();
try {
  for (const banco of bancos) await migrar(conn, banco, arquivos);
  console.log('Migrations em dia.');
} finally {
  await conn.end();
}
