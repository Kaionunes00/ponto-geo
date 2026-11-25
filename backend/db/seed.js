/**
 * Seed de demonstração (CONTEXTO, seção 19).
 *
 * Roda só com o banco vazio. Para recriar: `npm run db:reset`.
 * As batidas são geradas para as 3 semanas ANTERIORES ao dia em que o seed roda,
 * então rode o reset na manhã da apresentação para o painel ficar atual.
 *
 * Acessos (senha de todos: demo1234):
 *   rh@demo.com     Gestor/RH  → módulo web
 *   ana@demo.com    Funcionária, só a Sede                     → app
 *   bruno@demo.com  Funcionário, Sede + Casa (home office)     → app
 *
 * Situações geradas para a Ana: 1 falta, 1 dia incompleto (sem SAÍDA) e
 * 1 tentativa recusada (~450 m da Sede) seguida da batida aceita.
 * O Bruno faz home office às terças e quintas e tem 1 dia com hora extra.
 *
 * O seed grava data_hora_servidor explicitamente porque cria histórico passado.
 * A API NUNCA faz isso: em produção o horário é sempre o NOW() do servidor (RNF002).
 */
import bcrypt from 'bcrypt';
import { conectarAdmin } from './conexao-admin.js';
import { haversine, deslocar } from '../src/utils/geo.js';
import { hojeFortaleza, somarDias, diaDaSemana } from '../src/utils/datas.js';

const banco = process.env.DB_NAME ?? 'ponto_geo';
const SENHA_DEMO = 'demo1234';
const num = (valor, padrao) => (valor !== undefined && valor !== '' ? Number(valor) : padrao);

// Coordenadas configuráveis pelo .env (SEDE_LAT, SEDE_LNG, ...).
// Os padrões da Sede são APROXIMADOS (Sobral-CE): confirme no Google Maps antes da demo.
const SEDE = {
  nome: 'Sede – UFC Sobral',
  endereco: 'Campus da UFC em Sobral, Sobral - CE',
  latitude: num(process.env.SEDE_LAT, -3.6936),
  longitude: num(process.env.SEDE_LNG, -40.3547),
  raio: num(process.env.SEDE_RAIO, 100),
};
const CASA = {
  nome: 'Casa – Bruno',
  endereco: 'Endereço fictício para demonstração, Sobral - CE',
  latitude: num(process.env.CASA_LAT, -3.683),
  longitude: num(process.env.CASA_LNG, -40.348),
  raio: num(process.env.CASA_RAIO, 80),
};

const conn = await conectarAdmin(banco);

try {
  const [[{ total }]] = await conn.query('SELECT COUNT(*) AS total FROM empresa');
  if (total > 0) {
    console.log('Seed ignorado: o banco já tem dados. Para recriar, rode `npm run db:reset`.');
  } else {
    await conn.beginTransaction();
    await semear();
    await conn.commit();
  }
} catch (err) {
  await conn.rollback().catch(() => {});
  throw err;
} finally {
  await conn.end();
}

async function inserir(sql, params) {
  const [r] = await conn.query(sql, params);
  return r.insertId;
}

async function semear() {
  const empresaId = await inserir(
    'INSERT INTO empresa (nome, cnpj, endereco_sede) VALUES (?, ?, ?)',
    ['Empresa Demo', '11222333000181', SEDE.endereco],
  );

  const hash = await bcrypt.hash(SENHA_DEMO, 10);
  const novoUsuario = (nome, email, perfil) =>
    inserir(
      'INSERT INTO usuario (empresa_id, nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?, ?)',
      [empresaId, nome, email, hash, perfil],
    );

  await novoUsuario('Regina Holanda', 'rh@demo.com', 'GESTOR_RH');
  const uAna = await novoUsuario('Ana Clara Sousa', 'ana@demo.com', 'FUNCIONARIO');
  const uBruno = await novoUsuario('Bruno Lima', 'bruno@demo.com', 'FUNCIONARIO');

  const novoFuncionario = (usuarioId, matricula, cargo) =>
    inserir(
      `INSERT INTO funcionario (usuario_id, matricula, cargo, carga_horaria_diaria, dias_trabalho)
       VALUES (?, ?, ?, 8.00, 'SEG,TER,QUA,QUI,SEX')`,
      [usuarioId, matricula, cargo],
    );
  const ana = await novoFuncionario(uAna, 'F001', 'Analista de Suporte');
  const bruno = await novoFuncionario(uBruno, 'F002', 'Desenvolvedor');

  const novoLocal = async (l, tipo) => ({
    ...l,
    id: await inserir(
      `INSERT INTO local_autorizado (empresa_id, nome, tipo, endereco, latitude, longitude, raio_metros)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [empresaId, l.nome, tipo, l.endereco, l.latitude, l.longitude, l.raio],
    ),
  });
  const sede = await novoLocal(SEDE, 'SEDE');
  const casa = await novoLocal(CASA, 'HOME_OFFICE');

  const locaisDe = { [ana]: [sede], [bruno]: [sede, casa] };
  for (const [funcId, locais] of Object.entries(locaisDe)) {
    for (const l of locais) {
      await conn.query('INSERT INTO funcionario_local (funcionario_id, local_id) VALUES (?, ?)', [
        funcId,
        l.id,
      ]);
    }
  }

  // ─── Batidas ──────────────────────────────────────────────────────────
  const hoje = hojeFortaleza();
  const diasUteis = [];
  for (let i = 21; i >= 1; i--) {
    const d = somarDias(hoje, -i);
    const w = diaDaSemana(d);
    if (w >= 1 && w <= 5) diasUteis.push(d);
  }
  const n = diasUteis.length;
  const FALTA_ANA = n - 4;
  const RECUSA_ANA = n - 2;
  const INCOMPLETO_ANA = n - 7;
  const EXTRA_BRUNO = n - 5;

  const registros = [];
  let seq = 0;
  // Variação determinística (o seed gera sempre o mesmo padrão).
  const variar = (amplitude) => ((seq++ * 7919) % (2 * amplitude + 1)) - amplitude;

  /** Gera uma batida a `metros` de `ponto` e decide a situação pela regra real. */
  function batida(funcId, data, minutosDoDia, tipo, ponto, metros = 20) {
    const total = minutosDoDia + variar(6);
    const hh = String(Math.floor(total / 60)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    const ss = String(Math.abs(variar(29)) * 2).padStart(2, '0');
    const coord = deslocar(ponto.latitude, ponto.longitude, variar(metros), variar(metros));

    const candidatos = locaisDe[funcId].map((l) => ({
      l,
      dist: haversine(coord.latitude, coord.longitude, l.latitude, l.longitude),
    }));
    const maisProximo = candidatos.reduce((a, b) => (b.dist < a.dist ? b : a));

    registros.push([
      funcId,
      tipo,
      `${data} ${hh}:${mm}:${ss}`,
      coord.latitude.toFixed(7),
      coord.longitude.toFixed(7),
      (6 + Math.abs(variar(10))).toFixed(2),
      maisProximo.l.id,
      maisProximo.dist.toFixed(2),
      maisProximo.dist <= maisProximo.l.raio ? 'ACEITO' : 'RECUSADO',
    ]);
  }

  function diaCompleto(funcId, data, ponto, { saida = 17 * 60, semSaida = false } = {}) {
    batida(funcId, data, 8 * 60, 'ENTRADA', ponto);
    batida(funcId, data, 12 * 60, 'INICIO_INTERVALO', ponto);
    batida(funcId, data, 13 * 60, 'FIM_INTERVALO', ponto);
    if (!semSaida) batida(funcId, data, saida, 'SAIDA', ponto);
  }

  diasUteis.forEach((data, i) => {
    // Ana — só a Sede.
    if (i === RECUSA_ANA) {
      const longe = deslocar(SEDE.latitude, SEDE.longitude, 450, 0);
      batida(ana, data, 7 * 60 + 40, 'ENTRADA', longe, 5); // recusada, antes da aceita
    }
    if (i !== FALTA_ANA) diaCompleto(ana, data, sede, { semSaida: i === INCOMPLETO_ANA });

    // Bruno — home office às terças e quintas.
    const w = diaDaSemana(data);
    const ponto = w === 2 || w === 4 ? casa : sede;
    diaCompleto(bruno, data, ponto, { saida: i === EXTRA_BRUNO ? 18 * 60 + 40 : 17 * 60 });
  });

  await conn.query(
    `INSERT INTO registro_ponto
       (funcionario_id, tipo, data_hora_servidor, latitude, longitude,
        precisao_metros, local_id, distancia_metros, situacao)
     VALUES ?`,
    [registros],
  );

  const recusadas = registros.filter((r) => r[8] === 'RECUSADO').length;
  console.log(
    `Seed OK: empresa, 3 usuários, 2 locais, ${registros.length} batidas ` +
      `(${recusadas} recusada(s)) de ${diasUteis[0]} a ${diasUteis[n - 1]}.`,
  );
}
