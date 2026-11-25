import { validarLocalizacao, proximoTipo, arredondar2 } from '../src/modules/ponto/ponto.regras.js';
import { haversine, deslocar } from '../src/utils/geo.js';

const SEDE = { id: 1, nome: 'Sede', latitude: -3.6936, longitude: -40.3547, raio_metros: 100 };
const CASA = { id: 2, nome: 'Casa', latitude: -3.683, longitude: -40.348, raio_metros: 80 };
const perto = (local, norte, leste = 0) => deslocar(local.latitude, local.longitude, norte, leste);

describe('validarLocalizacao (UC06)', () => {
  test('dentro do raio → ACEITO, com o local e a distância', () => {
    const r = validarLocalizacao(perto(SEDE, 30), [SEDE]);
    expect(r.situacao).toBe('ACEITO');
    expect(r.local.id).toBe(SEDE.id);
    expect(r.distancia_metros).toBeCloseTo(30, 0);
  });

  test('fora do raio → RECUSADO, com a distância até o local mais próximo', () => {
    const r = validarLocalizacao(perto(SEDE, 450), [SEDE]);
    expect(r.situacao).toBe('RECUSADO');
    expect(r.local.id).toBe(SEDE.id);
    expect(r.distancia_metros).toBeCloseTo(450, 0);
  });

  test('na borda exata (distância == raio) → ACEITO', () => {
    const p = perto(SEDE, 100);
    const d = arredondar2(haversine(p.latitude, p.longitude, SEDE.latitude, SEDE.longitude));
    expect(validarLocalizacao(p, [{ ...SEDE, raio_metros: d }]).situacao).toBe('ACEITO');
  });

  test('1 cm além da borda → RECUSADO', () => {
    const p = perto(SEDE, 100);
    const d = arredondar2(haversine(p.latitude, p.longitude, SEDE.latitude, SEDE.longitude));
    expect(validarLocalizacao(p, [{ ...SEDE, raio_metros: d - 0.01 }]).situacao).toBe('RECUSADO');
  });

  test('raio inteiro de 100 m: 99 m aceita, 101 m recusa', () => {
    expect(validarLocalizacao(perto(SEDE, 99), [SEDE]).situacao).toBe('ACEITO');
    expect(validarLocalizacao(perto(SEDE, 101), [SEDE]).situacao).toBe('RECUSADO');
  });

  test('funcionário com 2 locais, dentro só da Casa → ACEITO na Casa', () => {
    const r = validarLocalizacao(perto(CASA, 20, 10), [SEDE, CASA]);
    expect(r.situacao).toBe('ACEITO');
    expect(r.local.id).toBe(CASA.id);
  });

  test('funcionário com 2 locais, fora dos dois → RECUSADO no mais próximo', () => {
    const r = validarLocalizacao(perto(CASA, 300), [SEDE, CASA]);
    expect(r.situacao).toBe('RECUSADO');
    expect(r.local.id).toBe(CASA.id);
    expect(r.distancia_metros).toBeCloseTo(300, 0);
  });

  test('raios sobrepostos: aceita se estiver dentro de ao menos um (RF010)', () => {
    // A Unidade é a mais próxima (90 m), mas tem raio de 50 m; a Sede (raio 500) está a ~190 m e contém o ponto.
    const unidade = { id: 3, nome: 'Unidade', latitude: -3.6936, longitude: -40.3547, raio_metros: 50 };
    const sedeGrande = { id: 4, nome: 'Sede grande', ...perto(unidade, 100), raio_metros: 500 };
    const p = perto(unidade, -90);
    const r = validarLocalizacao(p, [unidade, sedeGrande]);
    expect(r.situacao).toBe('ACEITO');
    expect(r.local.id).toBe(4);
  });

  test('dentro de dois locais → registra o mais próximo', () => {
    const vizinho = { id: 5, nome: 'Vizinho', ...perto(SEDE, 60), raio_metros: 100 };
    const r = validarLocalizacao(perto(SEDE, 10), [vizinho, SEDE]);
    expect(r.situacao).toBe('ACEITO');
    expect(r.local.id).toBe(SEDE.id);
  });

  test('sem locais → null (o serviço responde SEM_LOCAL_VINCULADO)', () => {
    expect(validarLocalizacao({ latitude: 0, longitude: 0 }, [])).toBeNull();
  });
});

describe('proximoTipo (RF009)', () => {
  test.each([
    [undefined, 'ENTRADA'],
    ['ENTRADA', 'INICIO_INTERVALO'],
    ['INICIO_INTERVALO', 'FIM_INTERVALO'],
    ['FIM_INTERVALO', 'SAIDA'],
    ['SAIDA', 'ENTRADA'],
  ])('última aceita %s → sugere %s', (ultima, esperado) => {
    expect(proximoTipo(ultima)).toBe(esperado);
  });
});
