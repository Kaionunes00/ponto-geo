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
