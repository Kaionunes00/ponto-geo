# Testes unitários — Vitória Emilly Santos Melo

| | |
|---|---|
| **Membro** | Vitória Emilly Santos Melo (Analista de Qualidade e Testes) |
| **Projeto** | Sistema de Ponto por Geolocalização (PontoFlex) — Engenharia de Software, UFC Sobral, 2026.2 |
| **Módulo escolhido** | Utilitários de datas, validação de entrada e erros |
| **Arquivos testados** | `backend/src/utils/datas.js`<br>`backend/src/utils/validacao.js`<br>`backend/src/utils/erros.js` |
| **Ferramenta** | Jest 30 (JavaScript) |
| **Arquivo dos testes** | [`backend/tests/individuais/vitoria-melo.test.js`](../../backend/tests/individuais/vitoria-melo.test.js) |
| **Quantidade** | **14 testes unitários** — todos passando |

## Por que este módulo
Mantém o horário do servidor no fuso de Fortaleza, valida os períodos e ids que chegam pela URL e transforma erros do banco em mensagens em português (RNF002, RF013, RF016).

## Os testes
| Nº | O que o teste verifica |
|---|---|
| 1 | sem horário, paraIsoComFuso devolve null |
| 2 | paraIsoComFuso descarta milissegundos e acrescenta -03:00 |
| 3 | somarDias respeita o ano bissexto (28/02/2028 + 1 = 29/02) |
| 4 | a semana começa na segunda-feira (domingo volta 6 dias) |
| 5 | o mês seguinte a dezembro é janeiro do ano seguinte |
| 6 | 02:30 UTC ainda é o dia anterior em Fortaleza (23:30) |
| 7 | a diferença entre 08:00 e 09:30 é de 5.400 segundos |
| 8 | dataIso recusa 30 de fevereiro e aceita 28 de fevereiro |
| 9 | intervaloDatas mantém início e fim válidos como vieram |
| 10 | só com o fim, o início fica 30 dias antes |
| 11 | idDaRota aceita inteiro positivo e recusa 0 ou decimal com 404 |
| 12 | flag entende "true" e "1"; qualquer outro texto é falso |
| 13 | erro que não é de duplicidade passa sem alteração |
| 14 | e-mail duplicado no MySQL vira 409 DUPLICADO no campo email |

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
docker compose --profile test run --rm test npm test -- --verbose tests/individuais/vitoria-melo.test.js
```
Na primeira vez o Docker baixa as imagens e cria o banco de teste (cerca de 1 a 2 minutos).

### 2B. Rodar sem Docker (estes testes não usam o banco)
```powershell
cd backend
npm install
$env:JWT_SECRET = "segredo-de-teste"; $env:NODE_ENV = "test"
npm test -- tests/individuais/vitoria-melo.test.js
```

### 3. Resultado esperado
A saída termina com **`Tests: N passed, N total`** e nenhuma linha `FAIL`.

### Rodar todos os testes do back-end (227)
```powershell
docker compose --profile test run --rm test
```

## Resultado da execução
```text
PASS tests/individuais/vitoria-melo.test.js
  Vitória — datas no fuso de Fortaleza
    ✓ 1. sem horário, paraIsoComFuso devolve null
    ✓ 2. paraIsoComFuso descarta milissegundos e acrescenta -03:00
    ✓ 3. somarDias respeita o ano bissexto (28/02/2028 + 1 = 29/02)
    ✓ 4. a semana começa na segunda-feira (domingo volta 6 dias)
    ✓ 5. o mês seguinte a dezembro é janeiro do ano seguinte
    ✓ 6. 02:30 UTC ainda é o dia anterior em Fortaleza (23:30)
    ✓ 7. a diferença entre 08:00 e 09:30 é de 5.400 segundos
  Vitória — validação de entrada
    ✓ 8. dataIso recusa 30 de fevereiro e aceita 28 de fevereiro
    ✓ 9. intervaloDatas mantém início e fim válidos como vieram
    ✓ 10. só com o fim, o início fica 30 dias antes
    ✓ 11. idDaRota aceita inteiro positivo e recusa 0 ou decimal com 404
    ✓ 12. flag entende "true" e "1"; qualquer outro texto é falso
  Vitória — erros de duplicidade
    ✓ 13. erro que não é de duplicidade passa sem alteração
    ✓ 14. e-mail duplicado no MySQL vira 409 DUPLICADO no campo email
Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Snapshots:   0 total
Time: (varia a cada execução)
Ran all test suites matching tests/individuais/vitoria-melo.test.js.
npm notice
npm notice New major version of npm available! 10.8.2 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

## Código dos testes
Arquivo `backend/tests/individuais/vitoria-melo.test.js`:

```javascript
/**
 * Testes unitários — Vitória Emilly Santos Melo
 * Módulo: utilitários de datas, validação de entrada e erros
 *   backend/src/utils/datas.js      (fuso de Fortaleza, calendário)
 *   backend/src/utils/validacao.js  (datas da URL, ids, flags)
 *   backend/src/utils/erros.js      (tradução de duplicidade do MySQL)
 * Ferramenta: Jest
 *
 * Esses utilitários garantem o horário do servidor no fuso certo (RNF002), os filtros
 * de período das consultas (RF013, RF016) e as mensagens de erro em português.
 */
import {
  paraIsoComFuso,
  somarDias,
  segundaDaSemana,
  proximoMes,
  agoraFortaleza,
  segundos,
} from '../../src/utils/datas.js';
import { dataIso, intervaloDatas, idDaRota, flag } from '../../src/utils/validacao.js';
import { traduzirDuplicado } from '../../src/utils/erros.js';

describe('Vitória — datas no fuso de Fortaleza', () => {
  test('1. sem horário, paraIsoComFuso devolve null', () => {
    expect(paraIsoComFuso(undefined)).toBeNull();
  });

  test('2. paraIsoComFuso descarta milissegundos e acrescenta -03:00', () => {
    expect(paraIsoComFuso('2026-11-25 08:02:13.000')).toBe('2026-11-25T08:02:13-03:00');
  });

  test('3. somarDias respeita o ano bissexto (28/02/2028 + 1 = 29/02)', () => {
    expect(somarDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(somarDias('2027-02-28', 1)).toBe('2027-03-01');
  });

  test('4. a semana começa na segunda-feira (domingo volta 6 dias)', () => {
    expect(segundaDaSemana('2026-11-29')).toBe('2026-11-23'); // domingo
    expect(segundaDaSemana('2026-11-23')).toBe('2026-11-23'); // a própria segunda
  });

  test('5. o mês seguinte a dezembro é janeiro do ano seguinte', () => {
    expect(proximoMes('2026-12')).toBe('2027-01-01');
  });

  test('6. 02:30 UTC ainda é o dia anterior em Fortaleza (23:30)', () => {
    expect(agoraFortaleza(new Date('2026-01-01T02:30:00Z'))).toBe('2025-12-31 23:30:00');
  });

  test('7. a diferença entre 08:00 e 09:30 é de 5.400 segundos', () => {
    expect(segundos('2026-11-25 09:30:00') - segundos('2026-11-25 08:00:00')).toBe(5400);
  });
});

describe('Vitória — validação de entrada', () => {
  test('8. dataIso recusa 30 de fevereiro e aceita 28 de fevereiro', () => {
    expect(dataIso.safeParse('2026-02-30').success).toBe(false);
    expect(dataIso.safeParse('2026-02-28').success).toBe(true);
  });

  test('9. intervaloDatas mantém início e fim válidos como vieram', () => {
    expect(intervaloDatas({ inicio: '2026-11-01', fim: '2026-11-15' })).toEqual({
      inicio: '2026-11-01',
      fim: '2026-11-15',
    });
  });

  test('10. só com o fim, o início fica 30 dias antes', () => {
    expect(intervaloDatas({ fim: '2026-12-01' })).toEqual({ inicio: '2026-11-01', fim: '2026-12-01' });
  });

  test('11. idDaRota aceita inteiro positivo e recusa 0 ou decimal com 404', () => {
    expect(idDaRota('12')).toBe(12);
    expect(() => idDaRota('0')).toThrow(expect.objectContaining({ status: 404, erro: 'NAO_ENCONTRADO' }));
    expect(() => idDaRota('1.5')).toThrow(expect.objectContaining({ status: 404 }));
  });

  test('12. flag entende "true" e "1"; qualquer outro texto é falso', () => {
    expect(flag('true')).toBe(true);
    expect(flag('1')).toBe(true);
    expect(flag('sim')).toBe(false);
    expect(flag(undefined)).toBe(false);
  });
});

describe('Vitória — erros de duplicidade', () => {
  const mapa = { 'usuario.email': { campo: 'email', mensagem: 'Já existe um usuário com este e-mail.' } };

  test('13. erro que não é de duplicidade passa sem alteração', () => {
    const outro = new Error('conexão caiu');
    expect(traduzirDuplicado(outro, mapa)).toBe(outro);
  });

  test('14. e-mail duplicado no MySQL vira 409 DUPLICADO no campo email', () => {
    const dup = { code: 'ER_DUP_ENTRY', sqlMessage: "Duplicate entry 'ana@demo.com' for key 'usuario.email'" };
    const e = traduzirDuplicado(dup, mapa);
    expect(e).toMatchObject({ status: 409, erro: 'DUPLICADO' });
    expect(e.detalhes).toEqual([{ campo: 'email', mensagem: 'Já existe um usuário com este e-mail.' }]);
  });
});
```
