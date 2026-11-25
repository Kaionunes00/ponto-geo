import '../models/models.dart';
import '../utils/formatters.dart';

/// Regras de cálculo de jornada (seção 10 do CONTEXTO).
/// No sistema real estes cálculos ficam no back-end (módulo Jornadas);
/// aqui servem ao modo demonstração.
class Jornada {
  /// Horas do dia = (INICIO_INTERVALO − ENTRADA) + (SAIDA − FIM_INTERVALO).
  /// Considera só batidas aceitas. Dia em andamento conta até [agora].
  static Duration horasDoDia(List<RegistroPonto> batidasDoDia, {DateTime? agora}) {
    final aceitas = batidasDoDia.where((b) => b.aceito).toList()
      ..sort((a, b) => a.dataHora.compareTo(b.dataHora));
    var total = Duration.zero;
    DateTime? abertura;
    for (final b in aceitas) {
      final abre = b.tipo == TipoMarcacao.entrada || b.tipo == TipoMarcacao.fimIntervalo;
      if (abre) {
        abertura ??= b.dataHora;
      } else if (abertura != null) {
        total += b.dataHora.difference(abertura);
        abertura = null;
      }
    }
    if (abertura != null && agora != null && Fmt.mesmoDia(abertura, agora)) {
      total += agora.difference(abertura);
    }
    return total;
  }

  /// Próximo tipo sugerido pela sequência do dia (RF009).
  static TipoMarcacao proximoTipo(List<RegistroPonto> batidasDoDia) {
    final aceitas = batidasDoDia.where((b) => b.aceito).toList()
      ..sort((a, b) => a.dataHora.compareTo(b.dataHora));
    if (aceitas.isEmpty) return TipoMarcacao.entrada;
    return switch (aceitas.last.tipo) {
      TipoMarcacao.entrada => TipoMarcacao.inicioIntervalo,
      TipoMarcacao.inicioIntervalo => TipoMarcacao.fimIntervalo,
      TipoMarcacao.fimIntervalo => TipoMarcacao.saida,
      TipoMarcacao.saida => TipoMarcacao.entrada,
    };
  }

  /// Sequência completa: termina em SAÍDA e não tem intervalo aberto.
  static bool sequenciaCompleta(List<RegistroPonto> batidasDoDia) {
    final tipos = batidasDoDia.where((b) => b.aceito).map((b) => b.tipo).toList();
    if (tipos.isEmpty) return false;
    if (tipos.last != TipoMarcacao.saida) return false;
    final inicios = tipos.where((t) => t == TipoMarcacao.inicioIntervalo).length;
    final fins = tipos.where((t) => t == TipoMarcacao.fimIntervalo).length;
    return inicios == fins && tipos.first == TipoMarcacao.entrada;
  }
}
