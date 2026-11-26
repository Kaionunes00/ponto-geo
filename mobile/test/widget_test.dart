// Testes do contrato com a API e das regras locais do app.
// (O teste padrão do `flutter create`, do contador, foi substituído.)
import 'package:flutter_test/flutter_test.dart';
import 'package:ponto_geo_app/models/models.dart';
import 'package:ponto_geo_app/services/jornada.dart';

void main() {
  group('Contrato da API (JSON → modelos)', () {
    test('RegistroPonto lê o horário do servidor com fuso -03:00', () {
      final r = RegistroPonto.fromJson({
        'id': 117,
        'tipo': 'ENTRADA',
        'data_hora_servidor': '2026-11-25T08:02:13-03:00',
        'situacao': 'ACEITO',
        'local_nome': 'Sede – UFC Sobral',
        'distancia_metros': 20.02,
      });
      expect(r.tipo, TipoMarcacao.entrada);
      expect(r.aceito, isTrue);
      expect(r.localNome, 'Sede – UFC Sobral');
      // 08:02:13 em Fortaleza = 11:02:13 UTC
      expect(r.dataHora.toUtc(), DateTime.utc(2026, 11, 25, 11, 2, 13));
    });

    test('RegistroPonto recusado', () {
      final r = RegistroPonto.fromJson({
        'id': 118,
        'tipo': 'INICIO_INTERVALO',
        'data_hora_servidor': '2026-11-25T12:00:00-03:00',
        'situacao': 'RECUSADO',
        'local_nome': 'Sede',
        'distancia_metros': 450.34,
      });
      expect(r.aceito, isFalse);
      expect(r.tipo, TipoMarcacao.inicioIntervalo);
      expect(r.distanciaMetros, 450.34);
    });

    test('LocalAutorizado aceita latitude/longitude numéricas e o tipo da API', () {
      final l = LocalAutorizado.fromJson({
        'id': 2,
        'nome': 'Casa – Bruno',
        'tipo': 'HOME_OFFICE',
        'endereco': 'Sobral - CE',
        'latitude': -3.683,
        'longitude': -40.348,
        'raio_metros': 80,
      });
      expect(l.tipo, TipoLocal.homeOffice);
      expect(l.raioMetros, 80);
      expect(l.latitude, -3.683);
    });

    test('Usuario aceita cargo nulo (Gestor/RH)', () {
      final u = Usuario.fromJson({
        'id': 1,
        'nome': 'Ana Clara Sousa',
        'email': 'ana@demo.com',
        'empresa': 'Empresa Demo',
        'cargo': null,
        'perfil': 'FUNCIONARIO',
      });
      expect(u.cargo, '');
      expect(u.iniciais, 'AS');
    });

    test('Os 4 tipos de marcação têm o mesmo nome do ENUM do banco', () {
      expect(TipoMarcacao.values.map((t) => t.api),
          ['ENTRADA', 'INICIO_INTERVALO', 'FIM_INTERVALO', 'SAIDA']);
    });
  });

  group('Jornada (modo demonstração)', () {
    RegistroPonto batida(int h, int m, TipoMarcacao tipo, {bool aceito = true}) => RegistroPonto(
          id: h * 100 + m,
          tipo: tipo,
          dataHora: DateTime(2026, 11, 24, h, m),
          aceito: aceito,
        );

    test('próximo tipo segue a sequência e ignora recusadas', () {
      expect(Jornada.proximoTipo([]), TipoMarcacao.entrada);
      expect(Jornada.proximoTipo([batida(8, 0, TipoMarcacao.entrada)]), TipoMarcacao.inicioIntervalo);
      expect(
        Jornada.proximoTipo([batida(8, 0, TipoMarcacao.entrada, aceito: false)]),
        TipoMarcacao.entrada,
      );
    });

    test('horas do dia com intervalo', () {
      final dia = [
        batida(8, 0, TipoMarcacao.entrada),
        batida(12, 0, TipoMarcacao.inicioIntervalo),
        batida(13, 0, TipoMarcacao.fimIntervalo),
        batida(17, 0, TipoMarcacao.saida),
      ];
      expect(Jornada.horasDoDia(dia), const Duration(hours: 8));
      expect(Jornada.sequenciaCompleta(dia), isTrue);
    });
  });
}
