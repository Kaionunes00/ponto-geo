import { conectarAdmin } from '../../db/conexao-admin.js';

const banco = process.env.DB_NAME ?? 'ponto_geo_test';

if (!/test/i.test(banco)) {
  // Proteção: os testes apagam dados. Nunca rodar contra o banco da demo.
  throw new Error(`Os testes só rodam em um banco de teste (DB_NAME atual: ${banco}).`);
}

const TABELAS = [
  'registro_ponto',
  'funcionario_local',
  'funcionario',
  'local_autorizado',
  'usuario',
  'empresa',
];

/** Conexão root no banco de teste, para preparar e limpar dados. */
export const admin = () => conectarAdmin(banco);

/** Esvazia todas as tabelas do banco de teste (só a conexão admin pode). */
export async function limparBanco(conn) {
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of TABELAS) await conn.query(`TRUNCATE TABLE ${t}`);
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');
}

/** Cria empresa, um funcionário e um local vinculado. Devolve os ids. */
export async function criarCenarioBasico(conn) {
  const [e] = await conn.query(
    "INSERT INTO empresa (nome, cnpj, endereco_sede) VALUES ('Empresa Teste', '11222333000181', 'Rua A, 1')",
  );
  const [u] = await conn.query(
    `INSERT INTO usuario (empresa_id, nome, email, senha_hash, perfil)
     VALUES (?, 'Func Teste', 'func@teste.com', 'x', 'FUNCIONARIO')`,
    [e.insertId],
  );
  const [f] = await conn.query(
    `INSERT INTO funcionario (usuario_id, matricula, cargo, carga_horaria_diaria, dias_trabalho)
     VALUES (?, 'T001', 'Testador', 8, 'SEG,TER,QUA,QUI,SEX')`,
    [u.insertId],
  );
  const [l] = await conn.query(
    `INSERT INTO local_autorizado (empresa_id, nome, tipo, endereco, latitude, longitude, raio_metros)
     VALUES (?, 'Sede', 'SEDE', 'Rua A, 1', -3.6936, -40.3547, 100)`,
    [e.insertId],
  );
  await conn.query('INSERT INTO funcionario_local VALUES (?, ?)', [f.insertId, l.insertId]);
  return { empresaId: e.insertId, usuarioId: u.insertId, funcionarioId: f.insertId, localId: l.insertId };
}
