// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../theme/app_theme.dart';

/// Tipos de marcação (RF009). A ordem do enum é a sequência esperada no dia.
enum TipoMarcacao { entrada, inicioIntervalo, fimIntervalo, saida }

extension TipoMarcacaoX on TipoMarcacao {
  String get label => switch (this) {
        TipoMarcacao.entrada => 'Entrada',
        TipoMarcacao.inicioIntervalo => 'Início do intervalo',
        TipoMarcacao.fimIntervalo => 'Fim do intervalo',
        TipoMarcacao.saida => 'Saída',
      };

  String get labelCurto => switch (this) {
        TipoMarcacao.entrada => 'Entrada',
        TipoMarcacao.inicioIntervalo => 'Intervalo',
        TipoMarcacao.fimIntervalo => 'Volta',
        TipoMarcacao.saida => 'Saída',
      };

  /// Valor usado na API / banco (ENUM do MySQL).
  String get api => switch (this) {
        TipoMarcacao.entrada => 'ENTRADA',
        TipoMarcacao.inicioIntervalo => 'INICIO_INTERVALO',
        TipoMarcacao.fimIntervalo => 'FIM_INTERVALO',
        TipoMarcacao.saida => 'SAIDA',
      };

  Color get color => switch (this) {
        TipoMarcacao.entrada => AppColors.accent,
        TipoMarcacao.inicioIntervalo => AppColors.warning,
        TipoMarcacao.fimIntervalo => AppColors.primary,
        TipoMarcacao.saida => AppColors.danger,
      };

  IconData get icon => switch (this) {
        TipoMarcacao.entrada => Icons.login_rounded,
        TipoMarcacao.inicioIntervalo => Icons.free_breakfast_outlined,
        TipoMarcacao.fimIntervalo => Icons.work_outline_rounded,
        TipoMarcacao.saida => Icons.logout_rounded,
      };

  static TipoMarcacao fromApi(String v) =>
      TipoMarcacao.values.firstWhere((t) => t.api == v, orElse: () => TipoMarcacao.entrada);
}

enum TipoLocal { sede, unidade, homeOffice }

extension TipoLocalX on TipoLocal {
  String get label => switch (this) {
        TipoLocal.sede => 'Sede',
        TipoLocal.unidade => 'Unidade',
        TipoLocal.homeOffice => 'Home office',
      };

  static TipoLocal fromApi(String v) => switch (v) {
        'UNIDADE' => TipoLocal.unidade,
        'HOME_OFFICE' => TipoLocal.homeOffice,
        _ => TipoLocal.sede,
      };
}

class Usuario {
  final int id;
  final String nome;
  final String email;
  final String empresa;
  final String cargo;

  const Usuario({
    required this.id,
    required this.nome,
    required this.email,
    required this.empresa,
    required this.cargo,
  });

  String get iniciais {
    if (nome.trim().isEmpty) return '';
    final partes = nome.trim().split(RegExp(r'\s+'));
    if (partes.length == 1) return partes.first.substring(0, 1).toUpperCase();
    return (partes.first[0] + partes.last[0]).toUpperCase();
  }

  String get primeiroNome => nome.trim().split(' ').first;

  factory Usuario.fromJson(Map<String, dynamic> j) => Usuario(
        id: j['id'] as int,
        nome: j['nome'] as String,
        email: j['email'] as String,
        empresa: (j['empresa'] ?? '') as String,
        cargo: (j['cargo'] ?? '') as String,
      );
}

class LocalAutorizado {
  final int id;
  final String nome;
  final TipoLocal tipo;
  final String endereco;
  final double latitude;
  final double longitude;
  final int raioMetros;

  const LocalAutorizado({
    required this.id,
    required this.nome,
    required this.tipo,
    required this.endereco,
    required this.latitude,
    required this.longitude,
    required this.raioMetros,
  });

  LocalAutorizado copyWith({double? latitude, double? longitude}) => LocalAutorizado(
        id: id,
        nome: nome,
        tipo: tipo,
        endereco: endereco,
        latitude: latitude ?? this.latitude,
        longitude: longitude ?? this.longitude,
        raioMetros: raioMetros,
      );

  factory LocalAutorizado.fromJson(Map<String, dynamic> j) => LocalAutorizado(
        id: j['id'] as int,
        nome: j['nome'] as String,
        tipo: TipoLocalX.fromApi(j['tipo'] as String),
        endereco: (j['endereco'] ?? '') as String,
        latitude: (j['latitude'] as num).toDouble(),
        longitude: (j['longitude'] as num).toDouble(),
        raioMetros: (j['raio_metros'] as num).toInt(),
      );
}

/// Uma batida gravada pelo servidor (aceita ou recusada) — RF012.
class RegistroPonto {
  final int id;
  final TipoMarcacao tipo;
  final DateTime dataHora; // horário do SERVIDOR
  final bool aceito;
  final String? localNome;
  final double? distanciaMetros;

  const RegistroPonto({
    required this.id,
    required this.tipo,
    required this.dataHora,
    required this.aceito,
    this.localNome,
    this.distanciaMetros,
  });

  factory RegistroPonto.fromJson(Map<String, dynamic> j) => RegistroPonto(
        id: j['id'] as int,
        tipo: TipoMarcacaoX.fromApi(j['tipo'] as String),
        dataHora: DateTime.parse(j['data_hora_servidor'] as String).toLocal(),
        aceito: j['situacao'] == 'ACEITO',
        localNome: j['local_nome'] as String?,
        distanciaMetros: (j['distancia_metros'] as num?)?.toDouble(),
      );
}

/// Resposta do POST /ponto.
class ResultadoRegistro {
  final RegistroPonto registro;
  final String? localNome;
  final int? raioMetros;
  final double? distanciaMetros;

  const ResultadoRegistro({
    required this.registro,
    this.localNome,
    this.raioMetros,
    this.distanciaMetros,
  });

  bool get aceito => registro.aceito;
}

enum StatusDia { ok, falta, incompleto, emAndamento, folga }

class DiaResumo {
  final DateTime data;
  final Duration trabalhado;
  final Duration extra;
  final StatusDia status;
  final int recusadas;

  const DiaResumo({
    required this.data,
    required this.trabalhado,
    required this.extra,
    required this.status,
    this.recusadas = 0,
  });
}

/// Painel do funcionário (RF014, RF015).
class PainelHoras {
  final Duration hoje;
  final Duration semana;
  final Duration mes;
  final Duration extrasMes;
  final int faltasMes;
  final int inconsistenciasMes;
  final Duration cargaDiaria;
  final List<DiaResumo> dias;

  const PainelHoras({
    required this.hoje,
    required this.semana,
    required this.mes,
    required this.extrasMes,
    required this.faltasMes,
    required this.inconsistenciasMes,
    required this.cargaDiaria,
    required this.dias,
  });
}
