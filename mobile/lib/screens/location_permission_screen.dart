// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_config.dart';
import '../services/location_service.dart';
import '../theme/app_theme.dart';
import '../widgets/common.dart';
import 'shell_screen.dart';

/// RF007 + aviso de privacidade (RF023 proposto).
/// Texto ajustado à Especificação: a localização é lida SÓ na batida.
class LocationPermissionScreen extends StatefulWidget {
  const LocationPermissionScreen({super.key});

  @override
  State<LocationPermissionScreen> createState() => _LocationPermissionScreenState();
}

class _LocationPermissionScreenState extends State<LocationPermissionScreen> {
  bool _loading = false;

  void _irParaInicio() {
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const ShellScreen()));
  }

  Future<void> _permitir() async {
    setState(() => _loading = true);
    try {
      await gps.garantirAcesso();
      if (mounted) _irParaInicio();
    } on LocalizacaoException catch (e) {
      if (!mounted) return;
      showAppSnack(context, e.mensagem);
      if (e.problema == ProblemaLocalizacao.permissaoNegadaSempre) {
        await gps.abrirConfiguracoesDoApp();
      } else if (e.problema == ProblemaLocalizacao.gpsDesligado) {
        await gps.abrirConfiguracoesDeLocalizacao();
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(28, 24, 28, 24),
          child: Column(
            children: [
              Expanded(
                child: SingleChildScrollView(
                  child: Column(
                    children: [
                      const SizedBox(height: 24),
                      const _PulsePin(),
                      const SizedBox(height: 40),
                      Text('Acesso à Localização', style: AppText.title(24), textAlign: TextAlign.center),
                      const SizedBox(height: 12),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 290),
                        child: Text(
                          'Para registrar seu ponto, precisamos confirmar que você está dentro de um local autorizado pela empresa.',
                          textAlign: TextAlign.center,
                          style: AppText.sans(size: 15, color: AppColors.mutedForeground, height: 1.6),
                        ),
                      ),
                      const SizedBox(height: 32),
                      const _Beneficio(
                        icon: Icons.place_outlined,
                        title: 'Verificação no registro',
                        desc: 'Sua posição é conferida só quando você bate o ponto',
                      ),
                      const _Beneficio(
                        icon: Icons.lock_outline_rounded,
                        title: 'Privacidade garantida',
                        desc: 'Nada de rastreamento: o app não usa a localização em segundo plano',
                      ),
                      const _Beneficio(
                        icon: Icons.visibility_outlined,
                        title: 'Seus dados, só seus',
                        desc: 'Você vê apenas os seus registros; o RH vê os da equipe',
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              PrimaryButton(
                label: 'Permitir Localização',
                icon: Icons.place_rounded,
                onPressed: _permitir,
                loading: _loading,
              ),
              TextButton(
                onPressed: _irParaInicio,
                child: Text('Agora não', style: AppText.sans(size: 14, color: AppColors.mutedForeground)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PulsePin extends StatelessWidget {
  const _PulsePin();

  Widget _ring(double size, double fill, double stroke) => Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: AppColors.alpha(AppColors.primary, fill),
          border: Border.all(color: AppColors.alpha(AppColors.primary, stroke)),
        ),
      );

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 200,
      height: 200,
      child: Stack(
        alignment: Alignment.center,
        children: [
          _ring(200, 0.06, 0.10),
          _ring(150, 0.08, 0.15),
          Container(
            width: 100,
            height: 100,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: AppColors.primaryGradient,
              boxShadow: [
                BoxShadow(color: AppColors.alpha(AppColors.primary, 0.35), blurRadius: 48, offset: const Offset(0, 16)),
              ],
            ),
            child: const Icon(Icons.location_on_rounded, color: Colors.white, size: 46),
          ),
        ],
      ),
    );
  }
}

class _Beneficio extends StatelessWidget {
  const _Beneficio({required this.icon, required this.title, required this.desc});
  final IconData icon;
  final String title;
  final String desc;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: AppCard(
        radius: 14,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: AppColors.primary, size: 22),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: AppText.sans(size: 14, weight: FontWeight.w600)),
                  const SizedBox(height: 3),
                  Text(desc, style: AppText.sans(size: 13, color: AppColors.mutedForeground)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
