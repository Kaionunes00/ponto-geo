import 'dart:async';

// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_config.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../services/location_service.dart';
import '../theme/app_theme.dart';
import '../utils/formatters.dart';
import '../widgets/common.dart';
import 'result_screen.dart';

enum _Etapa { pronto, lendoGps, validando }

/// Confirmação da batida (ConfirmScreen do Figma) + fluxo do UC05:
/// verifica GPS/permissão → lê coordenadas → envia ao back-end → mostra o resultado.
/// Retorna `true` ao fechar se alguma batida foi gravada (aceita ou recusada).
class ConfirmScreen extends StatefulWidget {
  const ConfirmScreen({super.key, required this.tipo});
  final TipoMarcacao tipo;

  @override
  State<ConfirmScreen> createState() => _ConfirmScreenState();
}

class _ConfirmScreenState extends State<ConfirmScreen> {
  late Timer _timer;
  DateTime _agora = DateTime.now();
  _Etapa _etapa = _Etapa.pronto;
  String? _erro;
  LocalizacaoException? _erroGps;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => setState(() => _agora = DateTime.now()));
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  Future<void> _confirmar() async {
    setState(() {
      _etapa = _Etapa.lendoGps;
      _erro = null;
      _erroGps = null;
    });
    try {
      final leitura = await gps.lerPosicao();
      if (!mounted) return;
      setState(() => _etapa = _Etapa.validando);
      final resultado = await api.registrarPonto(
        tipo: widget.tipo,
        latitude: leitura.latitude,
        longitude: leitura.longitude,
        precisaoMetros: leitura.precisaoMetros,
      );
      if (!mounted) return;
      final acao = await Navigator.of(context).push<String>(
        MaterialPageRoute(builder: (_) => ResultScreen(resultado: resultado)),
      );
      if (!mounted) return;
      if (acao == 'retry') {
        setState(() => _etapa = _Etapa.pronto);
      } else {
        Navigator.of(context).pop(true);
      }
    } on LocalizacaoException catch (e) {
      if (mounted) setState(() => _erroGps = e);
    } on ApiException catch (e) {
      if (mounted) setState(() => _erro = e.mensagem);
    } finally {
      if (mounted && _etapa != _Etapa.pronto) setState(() => _etapa = _Etapa.pronto);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = widget.tipo;
    final ocupado = _etapa != _Etapa.pronto;
    return PopScope(
      canPop: !ocupado,
      child: Scaffold(
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(24, 24, 24, 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                BackLink(
                  label: 'Cancelar',
                  onTap: () {
                    if (!ocupado) Navigator.of(context).pop(false);
                  },
                ),
                Expanded(
                  child: SingleChildScrollView(
                    child: Column(
                      children: [
                        const SizedBox(height: 12),
                        Container(
                          width: 100,
                          height: 100,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: AppColors.alpha(t.color, 0.1),
                            border: Border.all(color: AppColors.alpha(t.color, 0.28), width: 2),
                          ),
                          child: Icon(t.icon, size: 42, color: t.color),
                        ),
                        const SizedBox(height: 24),
                        Text('Registrar ${t.label}', style: AppText.title(24), textAlign: TextAlign.center),
                        const SizedBox(height: 10),
                        Text(
                          'Sua localização será verificada agora.\nO horário oficial é o do servidor.',
                          textAlign: TextAlign.center,
                          style: AppText.sans(size: 14, color: AppColors.mutedForeground, height: 1.5),
                        ),
                        const SizedBox(height: 28),
                        AppCard(
                          padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 24),
                          child: SizedBox(
                            width: double.infinity,
                            child: Column(
                              children: [
                                Text('Horário atual', style: AppText.sans(size: 12, color: AppColors.mutedForeground)),
                                const SizedBox(height: 4),
                                Text(Fmt.horaSeg(_agora),
                                    style: AppText.sans(size: 36, weight: FontWeight.w700, letterSpacing: -1)),
                              ],
                            ),
                          ),
                        ),
                        if (_erroGps != null) ...[
                          const SizedBox(height: 16),
                          _AvisoErro(
                            texto: _erroGps!.mensagem,
                            acao: switch (_erroGps!.problema) {
                              ProblemaLocalizacao.gpsDesligado => ('Ativar GPS', gps.abrirConfiguracoesDeLocalizacao),
                              ProblemaLocalizacao.permissaoNegadaSempre => ('Abrir configurações', gps.abrirConfiguracoesDoApp),
                              _ => null,
                            },
                          ),
                        ],
                        if (_erro != null) ...[
                          const SizedBox(height: 16),
                          _AvisoErro(texto: '$_erro\nO ponto NÃO foi registrado.'),
                        ],
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                PrimaryButton(
                  label: switch (_etapa) {
                    _Etapa.pronto => 'Confirmar ${t.labelCurto}',
                    _Etapa.lendoGps => 'Obtendo localização...',
                    _Etapa.validando => 'Validando...',
                  },
                  color: t.color,
                  loading: ocupado,
                  onPressed: _confirmar,
                ),
                if (ocupado) ...[
                  const SizedBox(height: 10),
                  Center(
                    child: Text(
                      _etapa == _Etapa.lendoGps ? 'Obtendo localização...' : 'Validando no servidor...',
                      style: AppText.sans(size: 13, color: AppColors.mutedForeground),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _AvisoErro extends StatelessWidget {
  const _AvisoErro({required this.texto, this.acao});
  final String texto;
  final (String, Future<void> Function())? acao;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.alpha(AppColors.danger, 0.07),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.alpha(AppColors.danger, 0.2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.error_outline_rounded, color: AppColors.dangerDark, size: 20),
              const SizedBox(width: 10),
              Expanded(child: Text(texto, style: AppText.sans(size: 13, color: AppColors.dangerDark, height: 1.4))),
            ],
          ),
          if (acao != null)
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: () => acao!.$2(),
                child: Text(acao!.$1, style: AppText.sans(size: 13, weight: FontWeight.w700, color: AppColors.primary)),
              ),
            ),
        ],
      ),
    );
  }
}
