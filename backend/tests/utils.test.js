import { haversine, deslocar } from '../src/utils/geo.js';
import { paraIsoComFuso, hojeFortaleza, somarDias, diaDaSemana } from '../src/utils/datas.js';

describe('haversine', () => {
  test('mesmo ponto → 0 m', () => {
    expect(haversine(-3.6936, -40.3547, -3.6936, -40.3547)).toBe(0);
  });

  test('1 grau de latitude ≈ 111,195 km (R = 6.371 km)', () => {
    expect(haversine(0, 0, 1, 0)).toBeCloseTo(111194.93, 1);
  });

  test('Sobral → Fortaleza (centros) ≈ 204 km', () => {
    const d = haversine(-3.6880, -40.3497, -3.7319, -38.5267);
    expect(d / 1000).toBeGreaterThan(200);
    expect(d / 1000).toBeLessThan(206);
  });

  test('é simétrica', () => {
    const a = haversine(-3.69, -40.35, -3.70, -40.36);
    const b = haversine(-3.70, -40.36, -3.69, -40.35);
    expect(a).toBeCloseTo(b, 6);
  });

  test('deslocar 100 m ao norte e medir de volta dá ~100 m', () => {
    const p = deslocar(-3.6936, -40.3547, 100, 0);
    expect(haversine(-3.6936, -40.3547, p.latitude, p.longitude)).toBeCloseTo(100, 0);
  });
});

describe('datas (America/Fortaleza, UTC−3)', () => {
  test('paraIsoComFuso', () => {
    expect(paraIsoComFuso('2026-11-25 08:02:13')).toBe('2026-11-25T08:02:13-03:00');
    expect(paraIsoComFuso(null)).toBeNull();
  });

  test('hojeFortaleza vira o dia às 03:00 UTC', () => {
    expect(hojeFortaleza(new Date('2026-11-26T02:59:00Z'))).toBe('2026-11-25');
    expect(hojeFortaleza(new Date('2026-11-26T03:00:00Z'))).toBe('2026-11-26');
  });

  test('somarDias atravessa mês e ano', () => {
    expect(somarDias('2026-11-30', 1)).toBe('2026-12-01');
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2026-12-01', -1)).toBe('2026-11-30');
  });

  test('diaDaSemana (25/11/2026 é quarta)', () => {
    expect(diaDaSemana('2026-11-25')).toBe(3);
  });
});
