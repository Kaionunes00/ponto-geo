// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../screens/login_screen.dart';

/// Controle global da sessão no app.
///
/// Quando qualquer chamada à API recebe 401 (token expirado, inválido ou usuário
/// desativado), o [HttpApiService] chama [Sessao.expirou], que leva o usuário de
/// volta ao login, de qualquer tela, com o motivo.
class Sessao {
  Sessao._();

  /// Usado pelo MaterialApp para navegar fora do contexto de uma tela.
  static final navigatorKey = GlobalKey<NavigatorState>();

  static bool _redirecionando = false;

  /// Volta ao login limpando a pilha de telas. Várias chamadas seguidas
  /// (ex.: duas requisições que recebem 401 juntas) fazem só um redirecionamento.
  static void expirou([String mensagem = 'Sua sessão expirou. Entre novamente.']) {
    final nav = navigatorKey.currentState;
    if (nav == null || _redirecionando) return;
    _redirecionando = true;
    nav.pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => LoginScreen(aviso: mensagem)),
      (_) => false,
    );
  }

  /// Chamado depois de um login bem-sucedido.
  static void iniciada() => _redirecionando = false;
}
