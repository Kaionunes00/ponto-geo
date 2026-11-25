import bcrypt from 'bcrypt';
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

// ─── Cenário completo para os testes de API ─────────────────────────────

export const SENHA = 'senha123';
export const SEDE = { latitude: -3.6936, longitude: -40.3547, raio: 100 };
export const CASA = { latitude: -3.683, longitude: -40.348, raio: 80 };

/**
 * Empresa 1:
 *   rh@t.com (GESTOR_RH) · ana@t.com (só Sede) · bruno@t.com (Sede + Casa)
 *   inativo@t.com (desativado) · semlocal@t.com (só um local desativado)
 * Empresa 2:
 *   outra@t.com (funcionária com local próprio, para testar isolamento)
 */
export async function criarCenario(conn) {
  const hash = await bcrypt.hash(SENHA, 4);
  const ins = async (sql, p) => (await conn.query(sql, p))[0].insertId;

  const empresa = (nome, cnpj) =>
    ins('INSERT INTO empresa (nome, cnpj, endereco_sede) VALUES (?, ?, ?)', [nome, cnpj, 'Rua A, 1']);
  const usuario = (empresaId, nome, email, perfil, ativo = true) =>
    ins(
      'INSERT INTO usuario (empresa_id, nome, email, senha_hash, perfil, ativo) VALUES (?, ?, ?, ?, ?, ?)',
      [empresaId, nome, email, hash, perfil, ativo],
    );
  const funcionario = (usuarioId, matricula) =>
    ins(
      `INSERT INTO funcionario (usuario_id, matricula, cargo, carga_horaria_diaria, dias_trabalho)
       VALUES (?, ?, 'Analista', 8, 'SEG,TER,QUA,QUI,SEX')`,
      [usuarioId, matricula],
    );
  const local = (empresaId, nome, tipo, l, ativo = true) =>
    ins(
      `INSERT INTO local_autorizado (empresa_id, nome, tipo, endereco, latitude, longitude, raio_metros, ativo)
       VALUES (?, ?, ?, 'Endereço teste', ?, ?, ?, ?)`,
      [empresaId, nome, tipo, l.latitude, l.longitude, l.raio, ativo],
    );
  const vincular = (f, l) => conn.query('INSERT INTO funcionario_local VALUES (?, ?)', [f, l]);

  const e1 = await empresa('Empresa Teste', '11222333000181');
  const e2 = await empresa('Outra Empresa', '11444777000161');

  const u = {
    rh: await usuario(e1, 'Gestora RH', 'rh@t.com', 'GESTOR_RH'),
    ana: await usuario(e1, 'Ana Teste', 'ana@t.com', 'FUNCIONARIO'),
    bruno: await usuario(e1, 'Bruno Teste', 'bruno@t.com', 'FUNCIONARIO'),
    inativo: await usuario(e1, 'Inativo Teste', 'inativo@t.com', 'FUNCIONARIO', false),
    semLocal: await usuario(e1, 'Sem Local', 'semlocal@t.com', 'FUNCIONARIO'),
    outra: await usuario(e2, 'Outra Pessoa', 'outra@t.com', 'FUNCIONARIO'),
  };
  const f = {
    ana: await funcionario(u.ana, 'T-ANA'),
    bruno: await funcionario(u.bruno, 'T-BRUNO'),
    inativo: await funcionario(u.inativo, 'T-INATIVO'),
    semLocal: await funcionario(u.semLocal, 'T-SEMLOCAL'),
    outra: await funcionario(u.outra, 'T-OUTRA'),
  };
  const l = {
    sede: await local(e1, 'Sede Teste', 'SEDE', SEDE),
    casa: await local(e1, 'Casa Bruno', 'HOME_OFFICE', CASA),
    antiga: await local(e1, 'Unidade Antiga', 'UNIDADE', SEDE, false),
    outraSede: await local(e2, 'Sede da Outra', 'SEDE', { latitude: -3.70, longitude: -40.36, raio: 100 }),
  };

  await vincular(f.ana, l.sede);
  await vincular(f.bruno, l.sede);
  await vincular(f.bruno, l.casa);
  await vincular(f.inativo, l.sede);
  await vincular(f.semLocal, l.antiga);
  await vincular(f.outra, l.outraSede);

  return { empresas: { e1, e2 }, usuarios: u, funcionarios: f, locais: l };
}
