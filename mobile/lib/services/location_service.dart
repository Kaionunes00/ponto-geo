import 'dart:async';

import 'package:geolocator/geolocator.dart';

enum ProblemaLocalizacao { gpsDesligado, permissaoNegada, permissaoNegadaSempre, tempoEsgotado }

class LocalizacaoException implements Exception {
  final ProblemaLocalizacao problema;
  const LocalizacaoException(this.problema);

  String get mensagem => switch (problema) {
        ProblemaLocalizacao.gpsDesligado =>
          'O GPS do celular está desligado. Ative a localização para registrar o ponto.',
        ProblemaLocalizacao.permissaoNegada =>
          'Sem permissão de localização não é possível registrar o ponto.',
        ProblemaLocalizacao.permissaoNegadaSempre =>
          'A permissão de localização foi negada. Abra as configurações do aparelho e permita o acesso.',
        ProblemaLocalizacao.tempoEsgotado =>
          'Não foi possível obter sua localização a tempo. Tente de novo em um local aberto.',
      };
}

class LeituraGps {
  final double latitude;
  final double longitude;
  final double precisaoMetros;
  final bool simulada; // mock location (registrado só como evidência)

  const LeituraGps(this.latitude, this.longitude, this.precisaoMetros, this.simulada);
}

/// Lê a localização SOMENTE quando chamada (no momento da batida) — RNF005.
/// Não existe rastreamento em segundo plano.
class LocationService {
  Future<bool> temPermissao() async {
    final p = await Geolocator.checkPermission();
    return p == LocationPermission.always || p == LocationPermission.whileInUse;
  }

  /// RF007 — verifica GPS ligado e permissão, pedindo quando necessário.
  Future<void> garantirAcesso() async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      throw const LocalizacaoException(ProblemaLocalizacao.gpsDesligado);
    }
    var p = await Geolocator.checkPermission();
    if (p == LocationPermission.denied) {
      p = await Geolocator.requestPermission();
    }
    if (p == LocationPermission.deniedForever) {
      throw const LocalizacaoException(ProblemaLocalizacao.permissaoNegadaSempre);
    }
    if (p == LocationPermission.denied) {
      throw const LocalizacaoException(ProblemaLocalizacao.permissaoNegada);
    }
  }

  /// RF008 — coordenadas + precisão estimada da leitura.
  Future<LeituraGps> lerPosicao() async {
    await garantirAcesso();
    try {
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 15),
        ),
      );
      return LeituraGps(pos.latitude, pos.longitude, pos.accuracy, pos.isMocked);
    } on TimeoutException {
      throw const LocalizacaoException(ProblemaLocalizacao.tempoEsgotado);
    }
  }

  Future<void> abrirConfiguracoesDoApp() => Geolocator.openAppSettings();
  Future<void> abrirConfiguracoesDeLocalizacao() => Geolocator.openLocationSettings();
}
