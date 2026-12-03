# Testes unitários — Gerard Tércio Linhares de Sousa

| | |
|---|---|
| **Membro** | Gerard Tércio Linhares de Sousa (Gerente do Projeto e Analista de Requisitos) |
| **Projeto** | Sistema de Ponto por Geolocalização (PontoFlex) — Engenharia de Software, UFC Sobral, 2026.2 |
| **Módulo escolhido** | Autenticação e autorização |
| **Arquivos testados** | `backend/src/modules/auth/token.js`<br>`backend/src/middlewares/autenticacao.js`<br>`backend/src/modules/auth/auth.service.js (loginSchema)`<br>`backend/src/utils/cnpj.js` |
| **Ferramenta** | Jest 30 (JavaScript) |
| **Arquivo dos testes** | [`backend/tests/individuais/gerard-sousa.test.js`](../../backend/tests/individuais/gerard-sousa.test.js) |
| **Quantidade** | **14 testes unitários** — todos passando |

## Por que este módulo
Garante que cada pessoa só entra pelo seu canal e só faz o que o seu perfil permite: token JWT com validade, perfis, empresa e validação do login e do CNPJ (RF001, RF003, RNF004, RNF005).

## Os testes
| Nº | O que o teste verifica |
|---|---|
| 1 | o token gerado tem as 3 partes do JWT (cabeçalho.dados.assinatura) |
| 2 | o token carrega usuário, perfil, empresa e funcionário |
| 3 | Gestor/RH (sem funcionário) recebe funcionario_id nulo |
| 4 | token com a assinatura adulterada é rejeitado |
| 5 | token vencido é rejeitado com TokenExpiredError |
| 6 | token assinado com outro segredo é rejeitado |
| 7 | exigirPerfil deixa passar o perfil permitido |
| 8 | exigirPerfil barra outro perfil com 403 ACESSO_NEGADO |
| 9 | exigirPerfil barra requisição sem usuário autenticado |
| 10 | escopoEmpresa copia a empresa do token para a requisição |
| 11 | escopoEmpresa sem empresa no token responde 403 |
| 12 | o login normaliza o e-mail (espaços e maiúsculas) |
| 13 | o login só aceita os canais "app" e "web" |
| 14 | CNPJ: aceita com ou sem máscara e recusa dígito errado |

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
docker compose --profile test run --rm test npm test -- --verbose tests/individuais/gerard-sousa.test.js
```
Na primeira vez o Docker baixa as imagens e cria o banco de teste (cerca de 1 a 2 minutos).

### 2B. Rodar sem Docker (estes testes não usam o banco)
```powershell
cd backend
npm install
$env:JWT_SECRET = "segredo-de-teste"; $env:NODE_ENV = "test"
npm test -- tests/individuais/gerard-sousa.test.js
```

> O `JWT_SECRET` é obrigatório para este arquivo: os testes geram e validam tokens com ele.

### 3. Resultado esperado
A saída termina com **`Tests: N passed, N total`** e nenhuma linha `FAIL`.

### Rodar todos os testes do back-end (227)
```powershell
docker compose --profile test run --rm test
```

## Resultado da execução
```text
PASS tests/individuais/gerard-sousa.test.js
  Gerard — token JWT
    ✓ 1. o token gerado tem as 3 partes do JWT (cabeçalho.dados.assinatura)
    ✓ 2. o token carrega usuário, perfil, empresa e funcionário
    ✓ 3. Gestor/RH (sem funcionário) recebe funcionario_id nulo
    ✓ 4. token com a assinatura adulterada é rejeitado
    ✓ 5. token vencido é rejeitado com TokenExpiredError
    ✓ 6. token assinado com outro segredo é rejeitado
  Gerard — autorização por perfil e empresa
    ✓ 7. exigirPerfil deixa passar o perfil permitido
    ✓ 8. exigirPerfil barra outro perfil com 403 ACESSO_NEGADO
    ✓ 9. exigirPerfil barra requisição sem usuário autenticado
    ✓ 10. escopoEmpresa copia a empresa do token para a requisição
    ✓ 11. escopoEmpresa sem empresa no token responde 403
  Gerard — validação do login e do CNPJ
    ✓ 12. o login normaliza o e-mail (espaços e maiúsculas)
    ✓ 13. o login só aceita os canais "app" e "web"
    ✓ 14. CNPJ: aceita com ou sem máscara e recusa dígito errado
Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Snapshots:   0 total
Time: (varia a cada execução)
Ran all test suites matching tests/individuais/gerard-sousa.test.js.
npm notice
npm notice New major version of npm available! 10.8.2 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

## Código dos testes
Arquivo `backend/tests/individuais/gerard-sousa.test.js`:

```javascript
/**
 * Testes unitários — Gerard Tércio Linhares de Sousa
 * Módulo: autenticação e autorização
 *   backend/src/modules/auth/token.js            (gerar e validar o JWT)
 *   backend/src/middlewares/autenticacao.js      (exigirPerfil, escopoEmpresa)
 *   backend/src/modules/auth/auth.service.js     (loginSchema: validação do login)
 *   backend/src/utils/cnpj.js                    (validação do CNPJ da empresa)
 * Ferramenta: Jest
 *
 * Cobre RF001 (login por perfil e canal), RF003 (CNPJ) e RNF004 (JWT com expiração).
 * Não acessa o banco: as funções são chamadas direto, com objetos req/next falsos.
 */
import { jest } from '@jest/globals'; // em módulos ESM o objeto jest vem deste import
import jwt from 'jsonwebtoken';
import { config } from '../../src/config/env.js';
import { fecharPool } from '../../src/config/db.js';
import { gerarToken, verificarToken } from '../../src/modules/auth/token.js';
import { exigirPerfil, escopoEmpresa } from '../../src/middlewares/autenticacao.js';
import { loginSchema } from '../../src/modules/auth/auth.service.js';
import { cnpjValido } from '../../src/utils/cnpj.js';

afterAll(fecharPool); // o módulo de autenticação abre o pool do banco ao ser importado

const dadosFuncionario = { usuarioId: 7, perfil: 'FUNCIONARIO', empresaId: 3, funcionarioId: 21 };

describe('Gerard — token JWT', () => {
  test('1. o token gerado tem as 3 partes do JWT (cabeçalho.dados.assinatura)', () => {
    expect(gerarToken(dadosFuncionario).split('.')).toHaveLength(3);
  });

  test('2. o token carrega usuário, perfil, empresa e funcionário', () => {
    const p = verificarToken(gerarToken(dadosFuncionario));
    expect(p).toMatchObject({ sub: '7', perfil: 'FUNCIONARIO', empresa_id: 3, funcionario_id: 21 });
    expect(p.exp).toBeGreaterThan(p.iat); // tem validade
  });

  test('3. Gestor/RH (sem funcionário) recebe funcionario_id nulo', () => {
    const p = verificarToken(gerarToken({ usuarioId: 1, perfil: 'GESTOR_RH', empresaId: 3 }));
    expect(p.funcionario_id).toBeNull();
  });

  test('4. token com a assinatura adulterada é rejeitado', () => {
    const t = gerarToken(dadosFuncionario);
    const adulterado = t.slice(0, -2) + (t.endsWith('AA') ? 'BB' : 'AA');
    expect(() => verificarToken(adulterado)).toThrow();
  });

  test('5. token vencido é rejeitado com TokenExpiredError', () => {
    const agora = Math.floor(Date.now() / 1000);
    const vencido = jwt.sign({ sub: '7', iat: agora - 3600, exp: agora - 10 }, config.jwt.segredo);
    expect(() => verificarToken(vencido)).toThrow(jwt.TokenExpiredError);
  });

  test('6. token assinado com outro segredo é rejeitado', () => {
    const falso = jwt.sign({ sub: '1', perfil: 'GESTOR_RH' }, 'segredo-de-outra-pessoa');
    expect(() => verificarToken(falso)).toThrow();
  });
});

describe('Gerard — autorização por perfil e empresa', () => {
  test('7. exigirPerfil deixa passar o perfil permitido', () => {
    const next = jest.fn();
    exigirPerfil('GESTOR_RH')({ usuario: { perfil: 'GESTOR_RH' } }, {}, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('8. exigirPerfil barra outro perfil com 403 ACESSO_NEGADO', () => {
    const next = jest.fn();
    expect(() => exigirPerfil('GESTOR_RH')({ usuario: { perfil: 'FUNCIONARIO' } }, {}, next)).toThrow(
      expect.objectContaining({ status: 403, erro: 'ACESSO_NEGADO' }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('9. exigirPerfil barra requisição sem usuário autenticado', () => {
    expect(() => exigirPerfil('FUNCIONARIO')({}, {}, jest.fn())).toThrow(expect.objectContaining({ status: 403 }));
  });

  test('10. escopoEmpresa copia a empresa do token para a requisição', () => {
    const req = { usuario: { empresaId: 3 } };
    const next = jest.fn();
    escopoEmpresa(req, {}, next);
    expect(req.empresaId).toBe(3);
    expect(next).toHaveBeenCalled();
  });

  test('11. escopoEmpresa sem empresa no token responde 403', () => {
    expect(() => escopoEmpresa({ usuario: { empresaId: null } }, {}, jest.fn())).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });
});

describe('Gerard — validação do login e do CNPJ', () => {
  test('12. o login normaliza o e-mail (espaços e maiúsculas)', () => {
    const d = loginSchema.parse({ email: '  RH@Demo.com ', senha: 'x', canal: 'web' });
    expect(d.email).toBe('rh@demo.com');
  });

  test('13. o login só aceita os canais "app" e "web"', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', senha: 'x', canal: 'app' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'a@b.com', senha: 'x', canal: 'desktop' }).success).toBe(false);
  });

  test('14. CNPJ: aceita com ou sem máscara e recusa dígito errado', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('11222333000181')).toBe(true);
    expect(cnpjValido('11.222.333/0001-82')).toBe(false);
  });
});
```
