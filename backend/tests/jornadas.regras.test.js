import { resumirDia, resumirPeriodo, cargaEmMinutos } from '../src/modules/jornadas/jornadas.regras.js';
import { cnpjValido } from '../src/utils/cnpj.js';

const D = '2026-10-01'; // quinta-feira
const b = (hora, tipo, situacao = 'ACEITO', data = D) => ({ tipo, situacao, data_hora_servidor: `${data} ${hora}:00` });
const dia = (batidas, extra = {}) =>
  resumirDia({ data: D, batidas, diaDeTrabalho: true, cargaMin: 480, hoje: '2026-11-25', ...extra });

describe('resumirDia — horas (CONTEXTO §10.3)', () => {
  test('com intervalo: (INI_INT − ENTRADA) + (SAIDA − FIM_INT)', () => {
    const r = dia([b('08:00', 'ENTRADA'), b('12:00', 'INICIO_INTERVALO'), b('13:00', 'FIM_INTERVALO'), b('17:00', 'SAIDA')]);
    expect(r).toMatchObject({ trabalhado_min: 480, extra_min: 0, status: 'OK', recusadas: 0, inconsistente: false });
  });

  test('sem intervalo: SAIDA − ENTRADA', () => {
    expect(dia([b('08:00', 'ENTRADA'), b('14:30', 'SAIDA')])).toMatchObject({ trabalhado_min: 390, status: 'OK' });
  });

  test('ordem de chegada não importa (ordena pelo horário)', () => {
    const r = dia([b('17:00', 'SAIDA'), b('08:00', 'ENTRADA'), b('13:00', 'FIM_INTERVALO'), b('12:00', 'INICIO_INTERVALO')]);
    expect(r.trabalhado_min).toBe(480);
  });

  test('hora extra = horas − carga, quando positiva', () => {
    const r = dia([b('08:00', 'ENTRADA'), b('12:00', 'INICIO_INTERVALO'), b('13:00', 'FIM_INTERVALO'), b('18:30', 'SAIDA')]);
    expect(r).toMatchObject({ trabalhado_min: 570, extra_min: 90 });
  });

  test('sem carga cadastrada: não calcula hora extra', () => {
    const r = dia([b('08:00', 'ENTRADA'), b('20:00', 'SAIDA')], { cargaMin: null });
    expect(r).toMatchObject({ trabalhado_min: 720, extra_min: 0 });
  });

  test('batidas recusadas não contam horas', () => {
    const r = dia([b('07:00', 'ENTRADA', 'RECUSADO'), b('08:00', 'ENTRADA'), b('16:00', 'SAIDA')]);
    expect(r).toMatchObject({ trabalhado_min: 480, recusadas: 1, status: 'OK', inconsistente: true });
  });

  test('dia em andamento conta até agora', () => {
    const r = dia([b('08:00', 'ENTRADA', 'ACEITO', '2026-11-25')], {
      data: '2026-11-25',
      agora: '2026-11-25 10:15:00',
    });
    expect(r).toMatchObject({ trabalhado_min: 135, status: 'EM_ANDAMENTO', inconsistente: false });
  });

  test('em andamento durante o intervalo não conta o intervalo', () => {
    const r = dia(
      [b('08:00', 'ENTRADA', 'ACEITO', '2026-11-25'), b('12:00', 'INICIO_INTERVALO', 'ACEITO', '2026-11-25')],
      { data: '2026-11-25', agora: '2026-11-25 12:40:00' },
    );
    expect(r).toMatchObject({ trabalhado_min: 240, status: 'EM_ANDAMENTO' });
  });
});

describe('resumirDia — faltas e inconsistências (CONTEXTO §10.4)', () => {
  test('dia de trabalho passado sem batida aceita → FALTA', () => {
    expect(dia([])).toMatchObject({ status: 'FALTA', trabalhado_min: 0 });
    expect(dia([b('08:00', 'ENTRADA', 'RECUSADO')])).toMatchObject({ status: 'FALTA', recusadas: 1, inconsistente: true });
  });

  test('fim de semana sem batida → FOLGA', () => {
    expect(dia([], { diaDeTrabalho: false }).status).toBe('FOLGA');
  });

  test('hoje sem batida ainda → EM_ANDAMENTO, não falta', () => {
    expect(dia([], { data: '2026-11-25' }).status).toBe('EM_ANDAMENTO');
  });

  test('ENTRADA sem SAIDA num dia passado → INCOMPLETO', () => {
    const r = dia([b('08:00', 'ENTRADA'), b('12:00', 'INICIO_INTERVALO'), b('13:00', 'FIM_INTERVALO')]);
    expect(r).toMatchObject({ status: 'INCOMPLETO', trabalhado_min: 240, extra_min: 0, inconsistente: true });
  });

  test('intervalo aberto → INCOMPLETO', () => {
    expect(dia([b('08:00', 'ENTRADA'), b('12:00', 'INICIO_INTERVALO')]).status).toBe('INCOMPLETO');
  });

  test('fora de ordem (SAIDA antes da ENTRADA) → INCOMPLETO', () => {
    expect(dia([b('08:00', 'SAIDA'), b('09:00', 'ENTRADA'), b('17:00', 'SAIDA')]).status).toBe('INCOMPLETO');
  });

  test('ENTRADA duplicada → INCOMPLETO', () => {
    expect(dia([b('08:00', 'ENTRADA'), b('08:05', 'ENTRADA'), b('17:00', 'SAIDA')]).status).toBe('INCOMPLETO');
  });

  test('dois turnos completos no mesmo dia → OK', () => {
    const r = dia([b('08:00', 'ENTRADA'), b('12:00', 'SAIDA'), b('14:00', 'ENTRADA'), b('18:00', 'SAIDA')]);
    expect(r).toMatchObject({ status: 'OK', trabalhado_min: 480 });
  });
});

describe('resumirPeriodo', () => {
  const base = {
    diasTrabalho: ['SEG', 'TER', 'QUA', 'QUI', 'SEX'],
    cargaMin: 480,
    hoje: '2026-10-06',
    agora: '2026-10-06 09:00:00',
  };

  test('soma o período, não passa de hoje e omite fins de semana vazios', () => {
    const { dias, totais } = resumirPeriodo({
      ...base,
      inicio: '2026-10-01',
      fim: '2026-11-01',
      batidasPorDia: {
        '2026-10-01': [b('08:00', 'ENTRADA'), b('17:00', 'SAIDA')], // 540 → extra 60
        '2026-10-05': [b('08:00', 'ENTRADA', 'ACEITO', '2026-10-05')], // incompleto, 0 min (sem saída)
      },
    });
    // 01 (qui) OK, 02 (sex) FALTA, 03-04 fim de semana omitidos, 05 (seg) INCOMPLETO, 06 (ter, hoje) EM_ANDAMENTO
    expect(dias.map((d) => [d.data, d.status])).toEqual([
      ['2026-10-01', 'OK'],
      ['2026-10-02', 'FALTA'],
      ['2026-10-05', 'INCOMPLETO'],
      ['2026-10-06', 'EM_ANDAMENTO'],
    ]);
    expect(totais).toEqual({ trabalhado_min: 540, extras_min: 60, faltas: 1, inconsistencias: 1, dias_trabalhados: 2 });
  });

  test('não conta falta antes de o funcionário começar', () => {
    const { totais } = resumirPeriodo({ ...base, inicio: '2026-10-01', fim: '2026-10-06', inicioContagem: '2026-10-05' });
    expect(totais.faltas).toBe(1); // só o dia 05
  });

  test('batida em dia de folga aparece na lista', () => {
    const { dias } = resumirPeriodo({
      ...base,
      inicio: '2026-10-03',
      fim: '2026-10-05',
      batidasPorDia: { '2026-10-03': [b('09:00', 'ENTRADA', 'ACEITO', '2026-10-03'), b('12:00', 'SAIDA', 'ACEITO', '2026-10-03')] },
    });
    expect(dias).toHaveLength(1);
    expect(dias[0]).toMatchObject({ data: '2026-10-03', status: 'OK', trabalhado_min: 180 });
  });
});

test('cargaEmMinutos', () => {
  expect(cargaEmMinutos(8)).toBe(480);
  expect(cargaEmMinutos(6.5)).toBe(390);
  expect(cargaEmMinutos(null)).toBeNull();
});

describe('cnpjValido', () => {
  test.each(['11222333000181', '11.222.333/0001-81', '11444777000161'])('%s é válido', (c) => {
    expect(cnpjValido(c)).toBe(true);
  });
  test.each(['11222333000182', '11111111111111', '123', ''])('%s é inválido', (c) => {
    expect(cnpjValido(c)).toBe(false);
  });
});
