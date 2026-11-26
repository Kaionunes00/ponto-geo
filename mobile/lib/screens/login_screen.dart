// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_config.dart';
import '../services/api_service.dart';
import '../services/sessao.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';
import 'location_permission_screen.dart';
import 'shell_screen.dart';

/// UC01 — Login do Funcionário (só e-mail e senha; sem login social e sem
/// "criar conta": o acesso é criado pelo Gestor/RH).
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, this.aviso});

  /// Motivo de ter voltado ao login (ex.: "Sua sessão expirou. Entre novamente.").
  final String? aviso;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _email = TextEditingController();
  final _senha = TextEditingController();
  bool _loading = false;
  late String? _erro = widget.aviso;

  @override
  void dispose() {
    _email.dispose();
    _senha.dispose();
    super.dispose();
  }

  Future<void> _entrar() async {
    FocusScope.of(context).unfocus();
    setState(() {
      _loading = true;
      _erro = null;
    });
    try {
      await api.login(_email.text, _senha.text);
      Sessao.iniciada();
      if (!mounted) return;
      final ok = await gps.temPermissao();
      if (!mounted) return;
      Navigator.of(context).pushReplacement(MaterialPageRoute(
        builder: (_) => ok ? const ShellScreen() : const LocationPermissionScreen(),
      ));
    } on ApiException catch (e) {
      if (mounted) setState(() => _erro = e.mensagem);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 24, 24, 24),
          children: [
            const Align(alignment: Alignment.centerLeft, child: BrandLogo()),
            const SizedBox(height: 8),
            Text('Controle de jornada simplificado', style: AppText.subtitle()),
            const SizedBox(height: 40),
            Align(
              alignment: Alignment.centerLeft,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: AppColors.alpha(AppColors.primary, 0.08),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.person_outline_rounded, size: 15, color: AppColors.primary),
                    const SizedBox(width: 6),
                    Text('Colaborador', style: AppText.sans(size: 12, weight: FontWeight.w600, color: AppColors.primary)),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            Text('Bem-vindo de volta', style: AppText.title(26)),
            const SizedBox(height: 6),
            Text('Entre com a conta criada pelo RH da sua empresa', style: AppText.subtitle()),
            const SizedBox(height: 32),
            AppInput(
              label: 'E-mail',
              hint: 'seu@email.com',
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.next,
            ),
            AppInput(
              label: 'Senha',
              hint: '••••••••',
              controller: _senha,
              obscure: true,
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _entrar(),
            ),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: () => showAppSnack(context, 'Peça ao RH da sua empresa para redefinir sua senha.'),
                child: Text('Esqueci minha senha',
                    style: AppText.sans(size: 13, weight: FontWeight.w600, color: AppColors.primary)),
              ),
            ),
            if (_erro != null) ...[
              const SizedBox(height: 4),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppColors.alpha(AppColors.danger, 0.07),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.alpha(AppColors.danger, 0.2)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.error_outline_rounded, color: AppColors.dangerDark, size: 20),
                    const SizedBox(width: 10),
                    Expanded(child: Text(_erro!, style: AppText.sans(size: 13, color: AppColors.dangerDark))),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 20),
            PrimaryButton(label: 'Entrar', onPressed: _entrar, loading: _loading),
            const SizedBox(height: 24),
            Center(
              child: Text(
                'Não tem acesso? Fale com o RH da sua empresa.',
                style: AppText.sans(size: 13, color: AppColors.mutedForeground),
              ),
            ),
            if (usarMock) ...[
              const SizedBox(height: 24),
              Center(
                child: Text(
                  'Modo demonstração: use qualquer e-mail e senha com 4+ caracteres.',
                  textAlign: TextAlign.center,
                  style: AppText.sans(size: 12, color: AppColors.mutedForeground),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
