// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../models/models.dart';
import '../theme/app_theme.dart';
import '../utils/formatters.dart';
import '../widgets/common.dart';

/// Comprovante (batida aceita) ou recusa com distância (RF011).
/// Fecha com 'retry' (tentar de novo) ou 'home'.
class ResultScreen extends StatelessWidget {
  const ResultScreen({super.key, required this.resultado});
  final ResultadoRegistro resultado;

  @override
  Widget build(BuildContext context) {
    final r = resultado.registro;
    final ok = resultado.aceito;
    final cor = ok ? r.tipo.color : AppColors.danger;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Navigator.of(context).pop('home');
      },
      child: Scaffold(
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(24, 32, 24, 24),
            child: Column(
              children: [
                Expanded(
                  child: SingleChildScrollView(
                    child: Column(
                      children: [
                        const SizedBox(height: 32),
                        Container(
                          width: 110,
                          height: 110,
                          decoration: BoxDecoration(
                            color: cor,
                            shape: BoxShape.circle,
                            boxShadow: [BoxShadow(color: AppColors.alpha(cor, 0.4), blurRadius: 40, offset: const Offset(0, 12))],
                          ),
                          child: Icon(ok ? Icons.check_rounded : Icons.close_rounded, color: Colors.white, size: 52),
                        ),
                        const SizedBox(height: 24),
                        Text(
                          ok ? '${r.tipo.label} registrada!' : 'Fora da área autorizada',
                          style: AppText.title(24),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 8),
                        Text(
                          ok
                              ? 'Ponto registrado com sucesso.'
                              : 'Sua batida não foi aceita. A tentativa ficou registrada para conferência do RH.',
                          textAlign: TextAlign.center,
                          style: AppText.sans(size: 14, color: AppColors.mutedForeground, height: 1.5),
                        ),
                        const SizedBox(height: 32),
                        AppCard(
                          radius: 24,
                          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
                          child: Column(
                            children: [
                              _Linha('Tipo', r.tipo.label),
                              _Linha('Horário (servidor)', Fmt.hora(r.dataHora), destaque: true),
                              _Linha('Data', Fmt.dataCurta(r.dataHora)),
                              if (resultado.localNome != null)
                                _Linha(ok ? 'Local validado' : 'Local mais próximo', resultado.localNome!),
                              if (resultado.distanciaMetros != null)
                                _Linha('Distância', Fmt.distancia(resultado.distanciaMetros!)),
                              if (!ok && resultado.raioMetros != null)
                                _Linha('Raio permitido', '${resultado.raioMetros} m', ultima: true),
                            ],
                          ),
                        ),
                        if (!ok) ...[
                          const SizedBox(height: 16),
                          Text(
                            'Aproxime-se do local autorizado e tente novamente.',
                            textAlign: TextAlign.center,
                            style: AppText.sans(size: 13, color: AppColors.mutedForeground),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                if (!ok) ...[
                  PrimaryButton(
                    label: 'Tentar novamente',
                    icon: Icons.refresh_rounded,
                    onPressed: () => Navigator.of(context).pop('retry'),
                  ),
                  const SizedBox(height: 12),
                  OutlineButtonX(label: 'Voltar ao início', onPressed: () => Navigator.of(context).pop('home')),
                ] else
                  PrimaryButton(label: 'Voltar ao início', onPressed: () => Navigator.of(context).pop('home')),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Linha extends StatelessWidget {
  const _Linha(this.label, this.valor, {this.destaque = false, this.ultima = false});
  final String label;
  final String valor;
  final bool destaque;
  final bool ultima;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10),
      decoration: BoxDecoration(
        border: ultima ? null : const Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          Expanded(child: Text(label, style: AppText.sans(size: 14, color: AppColors.mutedForeground))),
          Text(valor, style: AppText.sans(size: destaque ? 22 : 15, weight: FontWeight.w700)),
        ],
      ),
    );
  }
}
