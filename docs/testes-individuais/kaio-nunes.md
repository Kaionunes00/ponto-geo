# Testes unitários — Kaio Vieira Nunes

| | |
|---|---|
| **Membro** | Kaio Vieira Nunes (Dev Node/Express e DBA) |
| **Projeto** | Sistema de Ponto por Geolocalização (PontoFlex) — Engenharia de Software, UFC Sobral, 2026.2 |
| **Módulo escolhido** | Cálculo de jornada |
| **Arquivos testados** | `backend/src/modules/jornadas/jornadas.regras.js` |
| **Ferramenta** | Jest 30 (JavaScript) |
| **Arquivo dos testes** | [`backend/tests/individuais/kaio-nunes.test.js`](../../backend/tests/individuais/kaio-nunes.test.js) |
| **Quantidade** | **13 testes unitários** — todos passando |

## Por que este módulo
Calcula horas trabalhadas, hora extra, falta e inconsistência usando só as batidas aceitas (RF014, RF015, RF018, RF019).

## Os testes
| Nº | O que o teste verifica |
|---|---|
| 1 | converte a carga em horas para minutos (inclusive texto vindo do banco) |
| 2 | carga ausente (cadastro incompleto) vira null |
| 3 | meio período: 4h trabalhadas com carga de 4h não gera extra |
| 4 | um minuto além da carga já é 1 minuto de extra |
| 5 | segundos incompletos não viram minuto (arredonda para baixo) |
| 6 | batida em dia de folga conta as horas e fica OK |
| 7 | hoje com a sequência já fechada fica OK, não "em andamento" |
| 8 | sem o horário atual, período aberto de hoje não soma tempo |
| 9 | começar pelo intervalo (sem ENTRADA) é inconsistência |
| 10 | só tentativas recusadas num dia útil passado contam como falta |
| 11 | período vazio (início igual ao fim) não tem dias nem totais |
| 12 | não passa de hoje, mesmo com o fim do período no futuro |
| 13 | quem trabalha só às segundas tem 1 falta numa semana sem batidas |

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
docker compose --profile test run --rm test npm test -- --verbose tests/individuais/kaio-nunes.test.js
```
Na primeira vez o Docker baixa as imagens e cria o banco de teste (cerca de 1 a 2 minutos).

### 2B. Rodar sem Docker (estes testes não usam o banco)
```powershell
cd backend
npm install
$env:JWT_SECRET = "segredo-de-teste"; $env:NODE_ENV = "test"
npm test -- tests/individuais/kaio-nunes.test.js
```

### 3. Resultado esperado
A saída termina com **`Tests: N passed, N total`** e nenhuma linha `FAIL`.

### Rodar todos os testes do back-end (227)
```powershell
docker compose --profile test run --rm test
```

## Resultado da execução
```text
PASS tests/individuais/kaio-nunes.test.js
  Kaio — carga horária
    ✓ 1. converte a carga em horas para minutos (inclusive texto vindo do banco)
    ✓ 2. carga ausente (cadastro incompleto) vira null
  Kaio — resumirDia
    ✓ 3. meio período: 4h trabalhadas com carga de 4h não gera extra
    ✓ 4. um minuto além da carga já é 1 minuto de extra
    ✓ 5. segundos incompletos não viram minuto (arredonda para baixo)
    ✓ 6. batida em dia de folga conta as horas e fica OK
    ✓ 7. hoje com a sequência já fechada fica OK, não "em andamento"
    ✓ 8. sem o horário atual, período aberto de hoje não soma tempo
    ✓ 9. começar pelo intervalo (sem ENTRADA) é inconsistência
    ✓ 10. só tentativas recusadas num dia útil passado contam como falta
  Kaio — resumirPeriodo
    ✓ 11. período vazio (início igual ao fim) não tem dias nem totais
    ✓ 12. não passa de hoje, mesmo com o fim do período no futuro
    ✓ 13. quem trabalha só às segundas tem 1 falta numa semana sem batidas
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
Snapshots:   0 total
Time: (varia a cada execução)
Ran all test suites matching tests/individuais/kaio-nunes.test.js.
npm notice
npm notice New major version of npm available! 10.8.2 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

## Código dos testes
Arquivo `backend/tests/individuais/kaio-nunes.test.js`:

```javascript
/**
 * Testes unitários — Kaio Vieira Nunes
 * Módulo: cálculo de jornada (backend/src/modules/jornadas/jornadas.regras.js)
 * Ferramenta: Jest
 *
 * O módulo calcula horas trabalhadas, hora extra, falta e inconsistência (RF014, RF015,
 * RF018, RF019), usando só as batidas ACEITAS de cada dia.
 */
import { resumirDia, resumirPeriodo, cargaEmMinutos } from '../../src/modules/jornadas/jornadas.regras.js';

const DIA = '2026-11-18'; // quarta-feira, já passado
const HOJE = '2026-11-25';
const bat = (hora, tipo, situacao = 'ACEITO', data = DIA) => ({
  tipo,
  situacao,
  data_hora_servidor: `${data} ${hora}`,
});
const dia = (batidas, extra = {}) =>
  resumirDia({ data: DIA, batidas, diaDeTrabalho: true, cargaMin: 480, hoje: HOJE, ...extra });

describe('Kaio — carga horária', () => {
  test('1. converte a carga em horas para minutos (inclusive texto vindo do banco)', () => {
    expect(cargaEmMinutos(7.5)).toBe(450);
    expect(cargaEmMinutos('8.00')).toBe(480);
  });

  test('2. carga ausente (cadastro incompleto) vira null', () => {
    expect(cargaEmMinutos(undefined)).toBeNull();
    expect(cargaEmMinutos(null)).toBeNull();
  });
});

describe('Kaio — resumirDia', () => {
  test('3. meio período: 4h trabalhadas com carga de 4h não gera extra', () => {
    const r = dia([bat('08:00:00', 'ENTRADA'), bat('12:00:00', 'SAIDA')], { cargaMin: 240 });
    expect(r).toMatchObject({ trabalhado_min: 240, extra_min: 0, status: 'OK' });
  });

  test('4. um minuto além da carga já é 1 minuto de extra', () => {
    const r = dia([bat('08:00:00', 'ENTRADA'), bat('16:01:00', 'SAIDA')]);
    expect(r).toMatchObject({ trabalhado_min: 481, extra_min: 1 });
  });

  test('5. segundos incompletos não viram minuto (arredonda para baixo)', () => {
    const r = dia([bat('08:00:30', 'ENTRADA'), bat('08:01:29', 'SAIDA')]);
    expect(r.trabalhado_min).toBe(0);
  });

  test('6. batida em dia de folga conta as horas e fica OK', () => {
    const r = dia([bat('09:00:00', 'ENTRADA'), bat('11:30:00', 'SAIDA')], { diaDeTrabalho: false });
    expect(r).toMatchObject({ status: 'OK', trabalhado_min: 150 });
  });

  test('7. hoje com a sequência já fechada fica OK, não "em andamento"', () => {
    const r = dia([bat('08:00:00', 'ENTRADA', 'ACEITO', HOJE), bat('12:00:00', 'SAIDA', 'ACEITO', HOJE)], {
      data: HOJE,
      agora: `${HOJE} 15:00:00`,
    });
    expect(r.status).toBe('OK');
    expect(r.trabalhado_min).toBe(240);
  });

  test('8. sem o horário atual, período aberto de hoje não soma tempo', () => {
    const r = dia([bat('08:00:00', 'ENTRADA', 'ACEITO', HOJE)], { data: HOJE });
    expect(r).toMatchObject({ status: 'EM_ANDAMENTO', trabalhado_min: 0 });
  });

  test('9. começar pelo intervalo (sem ENTRADA) é inconsistência', () => {
    const r = dia([bat('12:00:00', 'INICIO_INTERVALO'), bat('13:00:00', 'FIM_INTERVALO'), bat('17:00:00', 'SAIDA')]);
    expect(r.status).toBe('INCOMPLETO');
    expect(r.inconsistente).toBe(true);
  });

  test('10. só tentativas recusadas num dia útil passado contam como falta', () => {
    const r = dia([bat('07:50:00', 'ENTRADA', 'RECUSADO'), bat('07:55:00', 'ENTRADA', 'RECUSADO')]);
    expect(r).toMatchObject({ status: 'FALTA', recusadas: 2, trabalhado_min: 0 });
  });
});

describe('Kaio — resumirPeriodo', () => {
  const base = { diasTrabalho: ['SEG', 'TER', 'QUA', 'QUI', 'SEX'], cargaMin: 480, hoje: HOJE };

  test('11. período vazio (início igual ao fim) não tem dias nem totais', () => {
    const { dias, totais } = resumirPeriodo({ ...base, inicio: DIA, fim: DIA });
    expect(dias).toEqual([]);
    expect(totais).toEqual({ trabalhado_min: 0, extras_min: 0, faltas: 0, inconsistencias: 0, dias_trabalhados: 0 });
  });

  test('12. não passa de hoje, mesmo com o fim do período no futuro', () => {
    const { dias } = resumirPeriodo({ ...base, inicio: '2026-11-24', fim: '2026-12-31' });
    expect(dias.map((d) => d.data)).toEqual(['2026-11-24', '2026-11-25']);
  });

  test('13. quem trabalha só às segundas tem 1 falta numa semana sem batidas', () => {
    const { totais, dias } = resumirPeriodo({
      ...base,
      diasTrabalho: ['SEG'],
      inicio: '2026-11-16', // segunda
      fim: '2026-11-23',
    });
    expect(totais.faltas).toBe(1);
    expect(dias).toHaveLength(1);
    expect(dias[0]).toMatchObject({ data: '2026-11-16', status: 'FALTA' });
  });
});
```
