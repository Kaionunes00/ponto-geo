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
