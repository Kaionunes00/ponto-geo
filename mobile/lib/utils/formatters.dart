import 'dart:math' as math;

/// Formatação em português sem depender do pacote intl.
class Fmt {
  static const _diasLongos = [
    'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira',
    'sexta-feira', 'sábado', 'domingo',
  ];
  static const _diasCurtos = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  static const _meses = [
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
    'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
  ];
  static const _mesesCurtos = [
    'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
  ];

  static String _doisDigitos(int n) => n.toString().padLeft(2, '0');

  /// 08:02
  static String hora(DateTime d) => '${_doisDigitos(d.hour)}:${_doisDigitos(d.minute)}';

  /// 08:02:15
  static String horaSeg(DateTime d) => '${hora(d)}:${_doisDigitos(d.second)}';

  /// Terça-feira, 25 de novembro de 2026
  static String dataLonga(DateTime d) {
    final s = '${_diasLongos[d.weekday - 1]}, ${d.day} de ${_meses[d.month - 1]} de ${d.year}';
    return s[0].toUpperCase() + s.substring(1);
  }

  /// Ter, 25 Nov
  static String dataCurta(DateTime d) =>
      '${_diasCurtos[d.weekday - 1]}, ${_doisDigitos(d.day)} ${_mesesCurtos[d.month - 1]}';

  /// Novembro 2026
  static String mesAno(DateTime d) {
    final m = _meses[d.month - 1];
    return '${m[0].toUpperCase()}${m.substring(1)} ${d.year}';
  }

  /// 9h 43m
  static String duracao(Duration d) {
    final neg = d.isNegative;
    final total = d.abs().inMinutes;
    final s = '${total ~/ 60}h ${_doisDigitos(total % 60)}m';
    return neg ? '-$s' : s;
  }

  /// 42 m  |  1,3 km
  static String distancia(double metros) {
    if (metros < 1000) return '${metros.round()} m';
    return '${(metros / 1000).toStringAsFixed(1).replaceAll('.', ',')} km';
  }

  static bool mesmoDia(DateTime a, DateTime b) =>
      a.year == b.year && a.month == b.month && a.day == b.day;

  static DateTime inicioDoDia(DateTime d) => DateTime(d.year, d.month, d.day);
}

/// Distância em metros entre duas coordenadas (fórmula de Haversine).
/// No sistema real a validação é SEMPRE feita no back-end (RNF001);
/// aqui só é usada para exibir a distância no mapa e no modo demonstração.
double haversineMetros(double lat1, double lon1, double lat2, double lon2) {
  const r = 6371000.0;
  double rad(double g) => g * math.pi / 180;
  final dLat = rad(lat2 - lat1);
  final dLon = rad(lon2 - lon1);
  final a = math.pow(math.sin(dLat / 2), 2) +
      math.cos(rad(lat1)) * math.cos(rad(lat2)) * math.pow(math.sin(dLon / 2), 2);
  return 2 * r * math.asin(math.sqrt(a));
}
