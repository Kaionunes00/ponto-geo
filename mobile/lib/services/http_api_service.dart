import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

import '../models/models.dart';
import 'api_service.dart';

/// Implementação real, falando com a API Node.js + Express (backend/).
/// Por padrão o app usa esta implementação (lib/app_config.dart).
///
/// - O token JWT fica no armazenamento seguro do Android (flutter_secure_storage),
///   para o funcionário não precisar entrar a cada vez que abre o app.
/// - Qualquer 401 fora do login apaga o token e chama [aoExpirarSessao],
///   que leva de volta à tela de login.
class HttpApiService implements ApiService {
  HttpApiService(this.baseUrl, {this.aoExpirarSessao, FlutterSecureStorage? armazenamento})
      : _armazenamento = armazenamento ?? const FlutterSecureStorage();

  final String baseUrl; // ex.: http://10.0.2.2:3000/api (emulador Android)
  final void Function(String mensagem)? aoExpirarSessao;
  final FlutterSecureStorage _armazenamento;

  static const _chaveToken = 'ponto_geo_token';
  static const _msgSessao = 'Sua sessão expirou. Entre novamente.';

  String? _token;
  Usuario? _usuario;

  @override
  Usuario? get usuarioAtual => _usuario;

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (_token != null) 'Authorization': 'Bearer $_token',
      };

  Future<void> _guardarToken(String token) async {
    _token = token;
    try {
      await _armazenamento.write(key: _chaveToken, value: token);
    } catch (_) {
      // Sem armazenamento seguro a sessão vale só enquanto o app estiver aberto.
    }
  }

  Future<void> _limparSessao() async {
    _token = null;
    _usuario = null;
    try {
      await _armazenamento.delete(key: _chaveToken);
    } catch (_) {}
  }

  /// Faz a requisição e converte erros em [ApiException].
  /// [avisarExpiracao] = false em logout e na restauração da sessão, que tratam o 401 sozinhos.
  Future<dynamic> _send(
    String method,
    String path, {
    Map<String, dynamic>? body,
    bool avisarExpiracao = true,
  }) async {
    final uri = Uri.parse('$baseUrl$path');
    http.Response res;
    try {
      final req = http.Request(method, uri)..headers.addAll(_headers);
      if (body != null) req.body = jsonEncode(body);
      final streamed = await req.send().timeout(const Duration(seconds: 10));
      res = await http.Response.fromStream(streamed);
    } on SocketException {
      throw ApiException.semConexao;
    } on TimeoutException {
      throw ApiException.semConexao;
    } on http.ClientException {
      throw ApiException.semConexao;
    }

    dynamic data;
    try {
      data = res.body.isEmpty ? null : jsonDecode(utf8.decode(res.bodyBytes));
    } on FormatException {
      data = null; // resposta que não é JSON (ex.: proxy, servidor errado)
    }
    final erro = data is Map<String, dynamic> ? data : <String, dynamic>{};

    // No login, 401 é "e-mail ou senha incorretos": mostra a mensagem do servidor.
    if (res.statusCode == 401 && path != '/auth/login') {
      final mensagem = (erro['mensagem'] as String?) ?? _msgSessao;
      await _limparSessao();
      if (avisarExpiracao) aoExpirarSessao?.call(mensagem);
      throw ApiException('SESSAO_EXPIRADA', mensagem);
    }
    if (res.statusCode >= 400) {
      throw ApiException(
        (erro['erro'] ?? 'ERRO') as String,
        (erro['mensagem'] ?? 'Algo deu errado. Tente novamente.') as String,
      );
    }
    return data;
  }

  String _data(DateTime d) => d.toIso8601String().substring(0, 10);

  @override
  Future<Usuario?> restaurarSessao() async {
    String? token;
    try {
      token = await _armazenamento.read(key: _chaveToken);
    } catch (_) {
      return null;
    }
    if (token == null) return null;
    _token = token;
    try {
      final data = await _send('GET', '/auth/me', avisarExpiracao: false) as Map<String, dynamic>;
      _usuario = Usuario.fromJson(data);
      return _usuario;
    } on ApiException {
      // 401 já apagou o token. Sem conexão: vai para o login e tenta de novo lá.
      return null;
    }
  }

  @override
  Future<Usuario> login(String email, String senha) async {
    final data = await _send('POST', '/auth/login',
        body: {'email': email.trim(), 'senha': senha, 'canal': 'app'}) as Map<String, dynamic>;
    await _guardarToken(data['token'] as String);
    _usuario = Usuario.fromJson(data['usuario'] as Map<String, dynamic>);
    return _usuario!;
  }

  @override
  Future<void> logout() async {
    try {
      await _send('POST', '/auth/logout', avisarExpiracao: false);
    } catch (_) {}
    await _limparSessao();
  }

  @override
  Future<TipoMarcacao> proximoTipo() async {
    final data = await _send('GET', '/ponto/proximo-tipo') as Map<String, dynamic>;
    return TipoMarcacaoX.fromApi(data['tipo'] as String);
  }

  @override
  Future<ResultadoRegistro> registrarPonto({
    required TipoMarcacao tipo,
    required double latitude,
    required double longitude,
    required double precisaoMetros,
  }) async {
    // O app NÃO envia horário: o servidor usa o próprio relógio (RNF002).
    final data = await _send('POST', '/ponto', body: {
      'tipo': tipo.api,
      'latitude': latitude,
      'longitude': longitude,
      'precisao_metros': precisaoMetros,
    }) as Map<String, dynamic>;
    final reg = RegistroPonto.fromJson(data);
    return ResultadoRegistro(
      registro: reg,
      localNome: data['local_nome'] as String?,
      raioMetros: (data['raio_metros'] as num?)?.toInt(),
      distanciaMetros: (data['distancia_metros'] as num?)?.toDouble(),
    );
  }

  @override
  Future<List<RegistroPonto>> historico(DateTime inicio, DateTime fim) async {
    // [inicio, fim): o servidor trata `fim` como exclusivo (docs/decisoes.md, D-003).
    final data = await _send('GET', '/ponto/historico?inicio=${_data(inicio)}&fim=${_data(fim)}') as List;
    return data.map((e) => RegistroPonto.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<PainelHoras> painel(DateTime mes) async {
    final m = '${mes.year}-${mes.month.toString().padLeft(2, '0')}';
    final j = await _send('GET', '/ponto/painel?mes=$m') as Map<String, dynamic>;
    Duration min(String k) => Duration(minutes: (j[k] as num? ?? 0).toInt());
    StatusDia status(String s) => switch (s) {
          'OK' => StatusDia.ok,
          'FALTA' => StatusDia.falta,
          'INCOMPLETO' => StatusDia.incompleto,
          'EM_ANDAMENTO' => StatusDia.emAndamento,
          _ => StatusDia.folga,
        };
    return PainelHoras(
      hoje: min('hoje_min'),
      semana: min('semana_min'),
      mes: min('mes_min'),
      extrasMes: min('extras_mes_min'),
      faltasMes: (j['faltas_mes'] as num? ?? 0).toInt(),
      inconsistenciasMes: (j['inconsistencias_mes'] as num? ?? 0).toInt(),
      cargaDiaria: min('carga_diaria_min'),
      dias: ((j['dias'] as List?) ?? [])
          .map((e) => e as Map<String, dynamic>)
          .map((d) => DiaResumo(
                data: DateTime.parse(d['data'] as String),
                trabalhado: Duration(minutes: (d['trabalhado_min'] as num).toInt()),
                extra: Duration(minutes: (d['extra_min'] as num? ?? 0).toInt()),
                status: status(d['status'] as String),
                recusadas: (d['recusadas'] as num? ?? 0).toInt(),
              ))
          .toList(),
    );
  }

  @override
  Future<List<LocalAutorizado>> meusLocais() async {
    final data = await _send('GET', '/ponto/locais') as List;
    return data.map((e) => LocalAutorizado.fromJson(e as Map<String, dynamic>)).toList();
  }
}
