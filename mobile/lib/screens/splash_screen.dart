// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_config.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';
import 'location_permission_screen.dart';
import 'login_screen.dart';
import 'shell_screen.dart';

/// Primeira tela: se houver sessão salva e válida, vai direto para o início;
/// senão, para o login. Assim o funcionário não digita a senha a cada batida.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    _decidir();
  }

  Future<void> _decidir() async {
    final usuario = await api.restaurarSessao();
    Widget destino = const LoginScreen();
    if (usuario != null) {
      final temPermissao = await gps.temPermissao();
      destino = temPermissao ? const ShellScreen() : const LocationPermissionScreen();
    }
    if (!mounted) return;
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => destino));
  }

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            BrandLogo(),
            SizedBox(height: 24),
            SizedBox(
              width: 22,
              height: 22,
              child: CircularProgressIndicator(strokeWidth: 2.5, color: AppColors.primary),
            ),
          ],
        ),
      ),
    );
  }
}
