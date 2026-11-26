// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'screens/splash_screen.dart';
import 'services/sessao.dart';
import 'theme/app_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  runApp(const PontoFlexApp());
}

class PontoFlexApp extends StatelessWidget {
  const PontoFlexApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'PontoFlex',
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      // Permite voltar ao login de qualquer tela quando a sessão expira (401).
      navigatorKey: Sessao.navigatorKey,
      home: const SplashScreen(),
    );
  }
}
