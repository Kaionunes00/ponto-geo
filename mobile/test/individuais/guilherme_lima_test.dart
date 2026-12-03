// Testes unitários — Guilherme Agapito Lima
// Módulo: regras de jornada do app (mobile/lib/services/jornada.dart)
// Ferramenta: flutter_test
//
// A classe Jornada calcula, no app, as horas do dia, o próximo tipo de marcação sugerido
// (RF009) e se a sequência do dia está completa. Ela alimenta a tela inicial, o histórico
// e o modo demonstração.
import 'package:flutter_test/flutter_test.dart';
import 'package:ponto_geo_app/models/models.dart';
import 'package:ponto_geo_app/services/jornada.dart';

RegistroPonto batida(int h, int m, TipoMarcacao tipo, {bool aceito = true, int dia = 24}) => RegistroPonto(
      id: dia * 10000 + h * 100 + m,
      tipo: tipo,
      dataHora: DateTime(2026, 11, dia, h, m),
      aceito: aceito,
    );

void main() {
  group('Guilherme — horasDoDia', () {
    test('1. dia sem batidas tem zero horas', () {
      expect(Jornada.horasDoDia([]), Duration.zero);
    });

    test('2. sem intervalo: 09:00 às 15:30 dá 6h30', () {
      final dia = [batida(9, 0, TipoMarcacao.entrada), batida(15, 30, TipoMarcacao.saida)];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 6, minutes: 30));
    });

    test('3. o intervalo é descontado (08–12 e 13–17 = 8h)', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(13, 0, TipoMarcacao.fimIntervalo),
        batida(17, 0, TipoMarcacao.saida),
      ];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 8));
    });

    test('4. batidas recusadas não contam horas', () {
      final dia = [
        batida(7, 0, TipoMarcacao.entrada, aceito: false),
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.saida),
      ];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 4));
    });

    test('5. a ordem da lista não importa (o app ordena pelo horário)', () {
      final dia = [batida(17, 0, TipoMarcacao.saida), batida(8, 0, TipoMarcacao.entrada)];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 9));
    });

    test('6. dia em andamento conta até agora', () {
      final dia = [batida(8, 0, TipoMarcacao.entrada)];
      expect(Jornada.horasDoDia(dia, agora: DateTime(2026, 11, 24, 10, 45)), const Duration(hours: 2, minutes: 45));
    });

    test('7. período aberto de outro dia não soma até agora', () {
      final ontem = [batida(8, 0, TipoMarcacao.entrada, dia: 23)];
      expect(Jornada.horasDoDia(ontem, agora: DateTime(2026, 11, 24, 10, 0)), Duration.zero);
    });
  });

  group('Guilherme — proximoTipo (RF009)', () {
    test('8. a sequência sugerida segue o dia e recomeça depois da saída', () {
      expect(Jornada.proximoTipo([]), TipoMarcacao.entrada);
      expect(Jornada.proximoTipo([batida(8, 0, TipoMarcacao.entrada)]), TipoMarcacao.inicioIntervalo);
      expect(Jornada.proximoTipo([batida(13, 0, TipoMarcacao.fimIntervalo)]), TipoMarcacao.saida);
      expect(Jornada.proximoTipo([batida(17, 0, TipoMarcacao.saida)]), TipoMarcacao.entrada);
    });

    test('9. usa a última batida ACEITA, mesmo com a lista fora de ordem', () {
      final dia = [
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 30, TipoMarcacao.fimIntervalo, aceito: false),
      ];
      expect(Jornada.proximoTipo(dia), TipoMarcacao.fimIntervalo);
    });
  });

  group('Guilherme — sequenciaCompleta', () {
    test('10. ENTRADA e SAÍDA, sem intervalo, é uma sequência completa', () {
      expect(Jornada.sequenciaCompleta([batida(8, 0, TipoMarcacao.entrada), batida(14, 0, TipoMarcacao.saida)]), isTrue);
    });

    test('11. terminar no fim do intervalo (sem saída) está incompleto', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(13, 0, TipoMarcacao.fimIntervalo),
      ];
      expect(Jornada.sequenciaCompleta(dia), isFalse);
    });

    test('12. intervalo aberto antes da saída está incompleto', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(17, 0, TipoMarcacao.saida),
      ];
      expect(Jornada.sequenciaCompleta(dia), isFalse);
    });

    test('13. só batidas recusadas não formam sequência', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada, aceito: false),
        batida(17, 0, TipoMarcacao.saida, aceito: false),
      ];
      expect(Jornada.sequenciaCompleta(dia), isFalse);
    });
  });
}
