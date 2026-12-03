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
