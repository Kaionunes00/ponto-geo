/**
 * Testes unitários — Luis Felipe Pereira Furtado
 * Módulo: validação da localização (backend/src/modules/ponto/ponto.regras.js e backend/src/utils/geo.js)
 * Ferramenta: Jest
 *
 * O módulo decide se uma batida é ACEITA ou RECUSADA (RF010, RF011): mede a distância
 * (fórmula de Haversine) entre o celular e cada local autorizado do funcionário e aceita
 * se estiver dentro do raio de ao menos um deles.
 */
import { haversine, deslocar } from '../../src/utils/geo.js';
import {
  validarLocalizacao,
  proximoTipo,
  arredondar2,
  TIPOS_MARCACAO,
} from '../../src/modules/ponto/ponto.regras.js';

// Locais de exemplo (coordenadas em Sobral-CE)
const CAMPUS = { id: 10, nome: 'Campus Mucambinho', latitude: -3.6936, longitude: -40.3547, raio_metros: 80 };
const CENTRO = { id: 11, nome: 'Unidade Centro', latitude: -3.6885, longitude: -40.3495, raio_metros: 150 };
const DERBY = { id: 12, nome: 'Campus Derby', latitude: -3.6807, longitude: -40.3398, raio_metros: 120 };
const aMetros = (local, norte, leste = 0) => deslocar(local.latitude, local.longitude, norte, leste);

describe('Luis Felipe — Haversine e deslocamento (geo.js)', () => {
  test('1. a distância de um ponto até ele mesmo é zero', () => {
    expect(haversine(-3.6936, -40.3547, -3.6936, -40.3547)).toBe(0);
  });

  test('2. 0,001 grau de latitude vale cerca de 111 metros', () => {
    expect(haversine(-3.6936, -40.3547, -3.6926, -40.3547)).toBeCloseTo(111.19, 1);
  });

  test('3. um grau de longitude encurta longe do Equador (60° ≈ metade)', () => {
    const noEquador = haversine(0, 0, 0, 1);
    const em60graus = haversine(60, 0, 60, 1);
    expect(em60graus / noEquador).toBeCloseTo(0.5, 2);
  });

  test('4. deslocar 50 m para leste e medir de volta dá 50 m', () => {
    const p = aMetros(CAMPUS, 0, 50);
    expect(haversine(CAMPUS.latitude, CAMPUS.longitude, p.latitude, p.longitude)).toBeCloseTo(50, 1);
  });
});

describe('Luis Felipe — validarLocalizacao (ponto.regras.js)', () => {
  test('5. sem nenhum local (lista vazia ou ausente) devolve null', () => {
    expect(validarLocalizacao({ latitude: 0, longitude: 0 }, [])).toBeNull();
    expect(validarLocalizacao({ latitude: 0, longitude: 0 }, undefined)).toBeNull();
  });

  test('6. no centro exato do local: ACEITO com distância 0', () => {
    const r = validarLocalizacao({ latitude: CAMPUS.latitude, longitude: CAMPUS.longitude }, [CAMPUS]);
    expect(r).toMatchObject({ situacao: 'ACEITO', distancia_metros: 0 });
  });

  test('7. raio de 80 m: a 79 m aceita e a 81 m recusa', () => {
    expect(validarLocalizacao(aMetros(CAMPUS, 79), [CAMPUS]).situacao).toBe('ACEITO');
    expect(validarLocalizacao(aMetros(CAMPUS, 81), [CAMPUS]).situacao).toBe('RECUSADO');
  });

  test('8. fora de três locais: recusa e informa o mais próximo dos três', () => {
    const longe = aMetros(DERBY, 400, 300); // ~500 m do Derby, mais longe dos outros
    const r = validarLocalizacao(longe, [CAMPUS, CENTRO, DERBY]);
    expect(r.situacao).toBe('RECUSADO');
    expect(r.local.nome).toBe('Campus Derby');
    expect(r.distancia_metros).toBeCloseTo(500, 0);
  });

  test('9. devolve o local inteiro (id, nome e raio) para o comprovante', () => {
    const r = validarLocalizacao(aMetros(CENTRO, 30), [CAMPUS, CENTRO]);
    expect(r.local).toEqual(CENTRO);
  });

  test('10. a distância devolvida tem no máximo 2 casas decimais', () => {
    const r = validarLocalizacao(aMetros(CAMPUS, 33.3333, 12.3456), [CAMPUS]);
    expect(Number.isInteger(Math.round(r.distancia_metros * 100))).toBe(true);
    expect(r.distancia_metros).toBe(arredondar2(r.distancia_metros));
  });
});

describe('Luis Felipe — arredondamento e tipos de marcação', () => {
  test('11. arredondar2 arredonda para 2 casas', () => {
    expect(arredondar2(99.999)).toBe(100);
    expect(arredondar2(12.346)).toBe(12.35);
    expect(arredondar2(7.001)).toBe(7);
  });

  test('12. os 4 tipos de marcação estão na ordem do dia', () => {
    expect(TIPOS_MARCACAO).toEqual(['ENTRADA', 'INICIO_INTERVALO', 'FIM_INTERVALO', 'SAIDA']);
  });

  test('13. tipo desconhecido como última batida volta a sugerir ENTRADA', () => {
    expect(proximoTipo('ALMOCO')).toBe('ENTRADA');
  });
});
