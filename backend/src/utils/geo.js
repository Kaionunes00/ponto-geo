/** Raio médio da Terra em metros (o mesmo do CONTEXTO, seção 10.1). */
export const RAIO_TERRA_M = 6371000;

const paraRad = (graus) => (graus * Math.PI) / 180;

/** Distância em metros entre duas coordenadas, pela fórmula de Haversine. */
export function haversine(lat1, lon1, lat2, lon2) {
  const dLat = paraRad(lat2 - lat1);
  const dLon = paraRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(paraRad(lat1)) * Math.cos(paraRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * RAIO_TERRA_M * Math.asin(Math.sqrt(a));
}

/**
 * Desloca uma coordenada alguns metros para norte/leste (aproximação plana,
 * boa para distâncias pequenas). Usado no seed para gerar batidas realistas.
 */
export function deslocar(lat, lon, metrosNorte, metrosLeste) {
  // Metros por grau com o MESMO raio da Terra do haversine, para as duas funções baterem.
  const metrosPorGrau = (RAIO_TERRA_M * Math.PI) / 180;
  const dLat = metrosNorte / metrosPorGrau;
  const dLon = metrosLeste / (metrosPorGrau * Math.cos(paraRad(lat)));
  return { latitude: lat + dLat, longitude: lon + dLon };
}
