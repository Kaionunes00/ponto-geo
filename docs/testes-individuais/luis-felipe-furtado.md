# Testes unitários — Luis Felipe Pereira Furtado

| | |
|---|---|
| **Membro** | Luis Felipe Pereira Furtado (Líder técnico Back-End) |
| **Projeto** | Sistema de Ponto por Geolocalização (PontoFlex) — Engenharia de Software, UFC Sobral, 2026.2 |
| **Módulo escolhido** | Validação da localização |
| **Arquivos testados** | `backend/src/modules/ponto/ponto.regras.js`<br>`backend/src/utils/geo.js` |
| **Ferramenta** | Jest 30 (JavaScript) |
| **Arquivo dos testes** | [`backend/tests/individuais/luis-felipe-furtado.test.js`](../../backend/tests/individuais/luis-felipe-furtado.test.js) |
| **Quantidade** | **13 testes unitários** — todos passando |

## Por que este módulo
É o coração do sistema: decide se a batida é aceita ou recusada, medindo a distância (Haversine) até cada local autorizado do funcionário (RF010, RF011, RNF001).

## Os testes
| Nº | O que o teste verifica |
|---|---|
| 1 | a distância de um ponto até ele mesmo é zero |
| 2 | 0,001 grau de latitude vale cerca de 111 metros |
| 3 | um grau de longitude encurta longe do Equador (60° ≈ metade) |
| 4 | deslocar 50 m para leste e medir de volta dá 50 m |
| 5 | sem nenhum local (lista vazia ou ausente) devolve null |
| 6 | no centro exato do local: ACEITO com distância 0 |
| 7 | raio de 80 m: a 79 m aceita e a 81 m recusa |
| 8 | fora de três locais: recusa e informa o mais próximo dos três |
| 9 | devolve o local inteiro (id, nome e raio) para o comprovante |
| 10 | a distância devolvida tem no máximo 2 casas decimais |
| 11 | arredondar2 arredonda para 2 casas |
| 12 | os 4 tipos de marcação estão na ordem do dia |
| 13 | tipo desconhecido como última batida volta a sugerir ENTRADA |

Cada teste segue o padrão **preparar → executar → verificar**: monta os dados de entrada, chama a função do módulo e confere o resultado com `expect`. Nenhum deles depende de banco de dados, rede ou celular.

## Como rodar
### Pré-requisitos
- **Git**
- **Docker Desktop** (opção A, a mesma usada no projeto) **ou** **Node.js 20+** (opção B)

### 1. Baixar o projeto
```powershell
git clone https://github.com/Kaionunes00/ponto-geo.git
cd ponto-geo
```

### 2A. Rodar com Docker (recomendado)
```powershell
Copy-Item .env.example .env
docker compose --profile test run --rm test npm test -- --verbose tests/individuais/luis-felipe-furtado.test.js
```
Na primeira vez o Docker baixa as imagens e cria o banco de teste (cerca de 1 a 2 minutos).

### 2B. Rodar sem Docker (estes testes não usam o banco)
```powershell
cd backend
npm install
$env:JWT_SECRET = "segredo-de-teste"; $env:NODE_ENV = "test"
npm test -- tests/individuais/luis-felipe-furtado.test.js
```

### 3. Resultado esperado
A saída termina com **`Tests: N passed, N total`** e nenhuma linha `FAIL`.

### Rodar todos os testes do back-end (227)
```powershell
docker compose --profile test run --rm test
```

## Resultado da execução
```text
PASS tests/individuais/luis-felipe-furtado.test.js
  Luis Felipe — Haversine e deslocamento (geo.js)
    ✓ 1. a distância de um ponto até ele mesmo é zero
    ✓ 2. 0,001 grau de latitude vale cerca de 111 metros
    ✓ 3. um grau de longitude encurta longe do Equador (60° ≈ metade)
    ✓ 4. deslocar 50 m para leste e medir de volta dá 50 m
  Luis Felipe — validarLocalizacao (ponto.regras.js)
    ✓ 5. sem nenhum local (lista vazia ou ausente) devolve null
    ✓ 6. no centro exato do local: ACEITO com distância 0
    ✓ 7. raio de 80 m: a 79 m aceita e a 81 m recusa
    ✓ 8. fora de três locais: recusa e informa o mais próximo dos três
    ✓ 9. devolve o local inteiro (id, nome e raio) para o comprovante
    ✓ 10. a distância devolvida tem no máximo 2 casas decimais
  Luis Felipe — arredondamento e tipos de marcação
    ✓ 11. arredondar2 arredonda para 2 casas
    ✓ 12. os 4 tipos de marcação estão na ordem do dia
    ✓ 13. tipo desconhecido como última batida volta a sugerir ENTRADA
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
Snapshots:   0 total
Time: (varia a cada execução)
Ran all test suites matching tests/individuais/luis-felipe-furtado.test.js.
npm notice
npm notice New major version of npm available! 10.8.2 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

## Código dos testes
Arquivo `backend/tests/individuais/luis-felipe-furtado.test.js`:

```javascript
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
```
