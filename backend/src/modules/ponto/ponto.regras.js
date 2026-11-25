/**
 * Regras puras do registro de ponto (sem banco) — fáceis de testar.
 */
import { haversine } from '../../utils/geo.js';

export const TIPOS_MARCACAO = ['ENTRADA', 'INICIO_INTERVALO', 'FIM_INTERVALO', 'SAIDA'];

/** Arredonda para 2 casas, a mesma precisão de registro_ponto.distancia_metros. */
export const arredondar2 = (n) => Math.round(n * 100) / 100;

/**
 * Validação da localização (UC06, RF010, RF011).
 *
 * - Mede a distância (Haversine) até cada local vinculado e ativo.
 * - ACEITO se a distância for <= raio de AO MENOS UM local (RF010). Entre os que aceitam,
 *   registra o mais próximo. Na borda exata (distância == raio) aceita.
 * - RECUSADO se estiver fora de todos; registra o local mais próximo e a distância até ele (RF011).
 * - A comparação usa a distância já arredondada a 2 casas, a mesma que é gravada e exibida,
 *   para nunca mostrar "100,00 m de 100 m" numa batida recusada.
 *
 * @param {{latitude:number, longitude:number}} posicao
 * @param {Array<{id:number, nome:string, latitude:number, longitude:number, raio_metros:number}>} locais
 * @returns {{ local: object, distancia_metros: number, situacao: 'ACEITO'|'RECUSADO' } | null}
 */
export function validarLocalizacao(posicao, locais) {
  if (!locais?.length) return null;

  const medidas = locais
    .map((local) => ({
      local,
      distancia_metros: arredondar2(
        haversine(posicao.latitude, posicao.longitude, local.latitude, local.longitude),
      ),
    }))
    .sort((a, b) => a.distancia_metros - b.distancia_metros);

  const dentro = medidas.find((m) => m.distancia_metros <= m.local.raio_metros);
  if (dentro) return { ...dentro, situacao: 'ACEITO' };
  return { ...medidas[0], situacao: 'RECUSADO' };
}

/**
 * Próximo tipo sugerido (RF009), a partir da última batida ACEITA do dia.
 * Sem batida aceita no dia → ENTRADA. Depois da SAÍDA, volta para ENTRADA.
 */
export function proximoTipo(ultimoTipoAceito) {
  if (!ultimoTipoAceito) return 'ENTRADA';
  const i = TIPOS_MARCACAO.indexOf(ultimoTipoAceito);
  return TIPOS_MARCACAO[(i + 1) % TIPOS_MARCACAO.length];
}
