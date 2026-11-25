import { z } from 'zod';
import { pool } from '../../config/db.js';
import { AppError } from '../../utils/erros.js';
import { paraIsoComFuso } from '../../utils/datas.js';
import { intervaloDatas } from '../../utils/validacao.js';
import { TIPOS_MARCACAO, validarLocalizacao, proximoTipo } from './ponto.regras.js';

/**
 * Corpo do POST /ponto. Campos desconhecidos são descartados: se o cliente mandar
 * um horário, ele é ignorado — o horário é sempre o do servidor (RNF002).
 */
export const registroSchema = z.object({
  tipo: z.enum(TIPOS_MARCACAO, {
    error: 'O tipo deve ser ENTRADA, INICIO_INTERVALO, FIM_INTERVALO ou SAIDA.',
  }),
  latitude: z
    .number({ error: 'A latitude deve ser um número.' })
    .min(-90, { error: 'A latitude deve estar entre -90 e 90.' })
    .max(90, { error: 'A latitude deve estar entre -90 e 90.' }),
  longitude: z
    .number({ error: 'A longitude deve ser um número.' })
    .min(-180, { error: 'A longitude deve estar entre -180 e 180.' })
    .max(180, { error: 'A longitude deve estar entre -180 e 180.' }),
  precisao_metros: z
    .number({ error: 'A precisão deve ser um número.' })
    .min(0, { error: 'A precisão não pode ser negativa.' })
    .max(999999, { error: 'Precisão inválida.' })
    .nullish(),
});

const COLUNAS_REGISTRO = `
  r.id, r.tipo, r.data_hora_servidor, r.situacao,
  r.latitude, r.longitude, r.precisao_metros,
  r.local_id, l.nome AS local_nome, r.distancia_metros`;

/** Formato de um registro na API (o app lê id, tipo, data_hora_servidor, situacao, local_nome, distancia_metros). */
export function formatarRegistro(r) {
  return {
    id: r.id,
    tipo: r.tipo,
    data_hora_servidor: paraIsoComFuso(r.data_hora_servidor),
    situacao: r.situacao,
    local_id: r.local_id,
    local_nome: r.local_nome ?? null,
    distancia_metros: r.distancia_metros,
    latitude: r.latitude,
    longitude: r.longitude,
    precisao_metros: r.precisao_metros,
  };
}

function exigirFuncionario(usuario) {
  if (!usuario.funcionarioId) {
    throw new AppError(403, 'ACESSO_NEGADO', 'Você não tem permissão para acessar este recurso.');
  }
  return usuario.funcionarioId;
}

/** Locais ativos vinculados ao funcionário, sempre dentro da empresa do token. */
async function locaisDoFuncionario(funcionarioId, empresaId) {
  const [locais] = await pool.query(
    `SELECT l.id, l.nome, l.tipo, l.endereco, l.latitude, l.longitude, l.raio_metros
       FROM funcionario_local fl
       JOIN local_autorizado l ON l.id = fl.local_id
      WHERE fl.funcionario_id = ? AND l.empresa_id = ? AND l.ativo = TRUE
      ORDER BY l.nome`,
    [funcionarioId, empresaId],
  );
  return locais;
}

/**
 * POST /ponto — registra a batida (UC05/UC06).
 * Aceita ou recusada, a batida é gravada; o horário é o NOW() do MySQL.
 */
export async function registrar(usuario, empresaId, dados) {
  const funcionarioId = exigirFuncionario(usuario);
  const { tipo, latitude, longitude, precisao_metros } = registroSchema.parse(dados ?? {});

  const locais = await locaisDoFuncionario(funcionarioId, empresaId);
  if (!locais.length) {
    throw new AppError(
      422,
      'SEM_LOCAL_VINCULADO',
      'Você não tem nenhum local autorizado. Fale com o RH.',
    );
  }

  const { local, distancia_metros, situacao } = validarLocalizacao({ latitude, longitude }, locais);

  // data_hora_servidor fica de fora de propósito: o DEFAULT CURRENT_TIMESTAMP do banco preenche.
  const [r] = await pool.query(
    `INSERT INTO registro_ponto
       (funcionario_id, tipo, latitude, longitude, precisao_metros, local_id, distancia_metros, situacao)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [funcionarioId, tipo, latitude, longitude, precisao_metros ?? null, local.id, distancia_metros, situacao],
  );

  const [[gravado]] = await pool.query(
    `SELECT ${COLUNAS_REGISTRO}
       FROM registro_ponto r LEFT JOIN local_autorizado l ON l.id = r.local_id
      WHERE r.id = ?`,
    [r.insertId],
  );
  return { ...formatarRegistro(gravado), raio_metros: local.raio_metros };
}

/** GET /ponto/proximo-tipo */
export async function sugerirProximoTipo(usuario) {
  const funcionarioId = exigirFuncionario(usuario);
  const [[ultima]] = await pool.query(
    `SELECT tipo FROM registro_ponto
      WHERE funcionario_id = ? AND situacao = 'ACEITO'
        AND data_hora_servidor >= CURDATE() AND data_hora_servidor < CURDATE() + INTERVAL 1 DAY
      ORDER BY data_hora_servidor DESC, id DESC
      LIMIT 1`,
    [funcionarioId],
  );
  return { tipo: proximoTipo(ultima?.tipo) };
}

/** GET /ponto/historico?inicio=&fim= — só as batidas do próprio funcionário, mais recente primeiro. */
export async function historico(usuario, query) {
  const funcionarioId = exigirFuncionario(usuario);
  const { inicio, fim } = intervaloDatas(query);
  const [linhas] = await pool.query(
    `SELECT ${COLUNAS_REGISTRO}
       FROM registro_ponto r LEFT JOIN local_autorizado l ON l.id = r.local_id
      WHERE r.funcionario_id = ? AND r.data_hora_servidor >= ? AND r.data_hora_servidor < ?
      ORDER BY r.data_hora_servidor DESC, r.id DESC`,
    [funcionarioId, inicio, fim],
  );
  return linhas.map(formatarRegistro);
}

/** GET /ponto/locais — locais autorizados do próprio funcionário. */
export async function meusLocais(usuario, empresaId) {
  const funcionarioId = exigirFuncionario(usuario);
  return locaisDoFuncionario(funcionarioId, empresaId);
}
