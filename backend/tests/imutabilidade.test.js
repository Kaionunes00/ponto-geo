/**
 * RNF003 garantido também pelo banco: o usuário MySQL da aplicação
 * consegue ler e inserir em registro_ponto, mas não alterar nem apagar.
 */
import { pool, fecharPool } from '../src/config/db.js';
import { admin, limparBanco, criarCenarioBasico } from './helpers/db.js';

let conn;
let ids;

beforeAll(async () => {
  conn = await admin();
  await limparBanco(conn);
  ids = await criarCenarioBasico(conn);
});

afterAll(async () => {
  await limparBanco(conn);
  await conn.end();
  await fecharPool();
});

const inserirRegistro = () =>
  pool.query(
    `INSERT INTO registro_ponto
       (funcionario_id, tipo, latitude, longitude, precisao_metros, local_id, distancia_metros, situacao)
     VALUES (?, 'ENTRADA', -3.6936, -40.3547, 8, ?, 3.2, 'ACEITO')`,
    [ids.funcionarioId, ids.localId],
  );

describe('Usuário da aplicação em registro_ponto', () => {
  test('pode inserir, e o horário vem do relógio do banco', async () => {
    const [r] = await inserirRegistro();
    const [[reg]] = await pool.query(
      'SELECT data_hora_servidor, TIMESTAMPDIFF(SECOND, data_hora_servidor, NOW()) AS idade FROM registro_ponto WHERE id = ?',
      [r.insertId],
    );
    expect(reg.data_hora_servidor).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(Math.abs(reg.idade)).toBeLessThan(5);
  });

  test('NÃO pode fazer UPDATE', async () => {
    await expect(
      pool.query("UPDATE registro_ponto SET situacao = 'ACEITO' WHERE funcionario_id = ?", [ids.funcionarioId]),
    ).rejects.toMatchObject({ code: 'ER_TABLEACCESS_DENIED_ERROR' });
  });

  test('NÃO pode fazer DELETE', async () => {
    await expect(
      pool.query('DELETE FROM registro_ponto WHERE funcionario_id = ?', [ids.funcionarioId]),
    ).rejects.toMatchObject({ code: 'ER_TABLEACCESS_DENIED_ERROR' });
  });

  test('NÃO pode apagar a tabela', async () => {
    await expect(pool.query('TRUNCATE TABLE registro_ponto')).rejects.toMatchObject({
      code: expect.stringMatching(/DENIED/),
    });
  });
});

describe('Exclusões lógicas nos cadastros', () => {
  test('pode desativar um local (UPDATE ativo = false), mas não apagá-lo', async () => {
    await expect(pool.query('UPDATE local_autorizado SET ativo = FALSE WHERE id = ?', [ids.localId])).resolves.toBeDefined();
    await expect(pool.query('DELETE FROM local_autorizado WHERE id = ?', [ids.localId])).rejects.toMatchObject({
      code: 'ER_TABLEACCESS_DENIED_ERROR',
    });
  });

  test('pode remover um vínculo funcionário ↔ local', async () => {
    const [r] = await pool.query('DELETE FROM funcionario_local WHERE funcionario_id = ?', [ids.funcionarioId]);
    expect(r.affectedRows).toBe(1);
  });
});
