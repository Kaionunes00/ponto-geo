// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_config.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../services/jornada.dart';
import '../theme/app_theme.dart';
import '../utils/formatters.dart';
import '../widgets/common.dart';

enum _Periodo { semana, mes, mesAnterior }

/// UC07 — histórico das batidas em ordem cronológica, com filtro de período (RF013).
class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key, required this.versao});
  final int versao;

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  _Periodo _periodo = _Periodo.semana;
  List<RegistroPonto> _registros = [];
  bool _carregando = true;
  String? _erro;

  @override
  void initState() {
    super.initState();
    _carregar();
  }

  @override
  void didUpdateWidget(covariant HistoryScreen old) {
    super.didUpdateWidget(old);
    if (old.versao != widget.versao) _carregar();
  }

  (DateTime, DateTime) get _intervalo {
    final hoje = Fmt.inicioDoDia(DateTime.now());
    final amanha = hoje.add(const Duration(days: 1));
    return switch (_periodo) {
      _Periodo.semana => (hoje.subtract(Duration(days: hoje.weekday - 1)), amanha),
      _Periodo.mes => (DateTime(hoje.year, hoje.month, 1), amanha),
      _Periodo.mesAnterior => (DateTime(hoje.year, hoje.month - 1, 1), DateTime(hoje.year, hoje.month, 1)),
    };
  }

  Future<void> _carregar() async {
    setState(() {
      _carregando = true;
      _erro = null;
    });
    try {
      final (ini, fim) = _intervalo;
      final regs = await api.historico(ini, fim);
      if (mounted) setState(() => _registros = regs);
    } on ApiException catch (e) {
      if (mounted) setState(() => _erro = e.mensagem);
    } finally {
      if (mounted) setState(() => _carregando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    // agrupa por dia (mais recente primeiro)
    final dias = <DateTime, List<RegistroPonto>>{};
    for (final r in _registros) {
      dias.putIfAbsent(Fmt.inicioDoDia(r.dataHora), () => []).add(r);
    }
    final chaves = dias.keys.toList()..sort((a, b) => b.compareTo(a));
    final agora = DateTime.now();
    var total = Duration.zero;
    var diasTrabalhados = 0;
    for (final k in chaves) {
      final h = Jornada.horasDoDia(dias[k]!, agora: agora);
      total += h;
      if (dias[k]!.any((r) => r.aceito)) diasTrabalhados++;
    }
    final recusadas = _registros.where((r) => !r.aceito).length;
    final (ini, _) = _intervalo;

    return RefreshIndicator(
      onRefresh: _carregar,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
        children: [
          const ScreenHeader(title: 'Histórico'),
          Wrap(
            spacing: 8,
            children: [
              for (final p in _Periodo.values)
                ChoiceChip(
                  label: Text(switch (p) {
                    _Periodo.semana => 'Esta semana',
                    _Periodo.mes => 'Este mês',
                    _Periodo.mesAnterior => 'Mês anterior',
                  }),
                  labelStyle: AppText.sans(
                    size: 13,
                    weight: FontWeight.w600,
                    color: p == _periodo ? Colors.white : AppColors.foreground,
                  ),
                  selected: p == _periodo,
                  showCheckmark: false,
                  selectedColor: AppColors.primary,
                  backgroundColor: AppColors.card,
                  side: BorderSide(color: p == _periodo ? AppColors.primary : AppColors.border),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                  onSelected: (_) {
                    setState(() => _periodo = p);
                    _carregar();
                  },
                ),
            ],
          ),
          const SizedBox(height: 16),
          GradientCard(
            radius: 24,
            padding: const EdgeInsets.fromLTRB(24, 22, 24, 22),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _periodo == _Periodo.semana ? 'SEMANA ATUAL' : Fmt.mesAno(ini).toUpperCase(),
                  style: AppText.overline(color: AppColors.alpha(Colors.white, 0.75)),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    _Stat('$diasTrabalhados', 'Dias'),
                    _Stat(Fmt.duracao(total), 'Total'),
                    _Stat('$recusadas', 'Recusadas'),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          if (_carregando && _registros.isEmpty)
            const Padding(
              padding: EdgeInsets.only(top: 40),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_erro != null)
            ErrorState(message: _erro!, onRetry: _carregar)
          else if (chaves.isEmpty)
            const EmptyState(message: 'Nenhum registro no período.', icon: Icons.event_busy_outlined)
          else
            for (final k in chaves) ...[
              _CartaoDia(dia: k, batidas: dias[k]!..sort((a, b) => a.dataHora.compareTo(b.dataHora)), agora: agora),
              const SizedBox(height: 10),
            ],
        ],
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat(this.valor, this.label);
  final String valor;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(valor, style: AppText.sans(size: 20, weight: FontWeight.w700, color: Colors.white)),
          const SizedBox(height: 2),
          Text(label, style: AppText.sans(size: 11, color: AppColors.alpha(Colors.white, 0.72))),
        ],
      ),
    );
  }
}

class _CartaoDia extends StatelessWidget {
  const _CartaoDia({required this.dia, required this.batidas, required this.agora});
  final DateTime dia;
  final List<RegistroPonto> batidas;
  final DateTime agora;

  @override
  Widget build(BuildContext context) {
    final horas = Jornada.horasDoDia(batidas, agora: agora);
    final temRecusa = batidas.any((b) => !b.aceito);
    final completo = Jornada.sequenciaCompleta(batidas);
    final hoje = Fmt.mesmoDia(dia, agora);
    final cor = temRecusa || (!completo && !hoje) ? AppColors.danger : AppColors.accent;

    return AppCard(
      radius: 16,
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: Text(hoje ? 'Hoje · ${Fmt.dataCurta(dia)}' : Fmt.dataCurta(dia),
                    style: AppText.sans(size: 14, weight: FontWeight.w600)),
              ),
              Text(Fmt.duracao(horas), style: AppText.sans(size: 15, weight: FontWeight.w700)),
              const SizedBox(width: 10),
              Container(width: 8, height: 8, decoration: BoxDecoration(color: cor, shape: BoxShape.circle)),
            ],
          ),
          const SizedBox(height: 6),
          for (final b in batidas)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(
                children: [
                  Icon(b.aceito ? b.tipo.icon : Icons.block_rounded,
                      size: 16, color: b.aceito ? b.tipo.color : AppColors.danger),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      b.aceito
                          ? '${b.tipo.label}${b.localNome != null ? ' · ${b.localNome}' : ''}'
                          : '${b.tipo.label} recusada · ${b.distanciaMetros != null ? Fmt.distancia(b.distanciaMetros!) : ''}',
                      style: AppText.sans(
                        size: 13,
                        color: b.aceito ? AppColors.mutedForeground : AppColors.dangerDark,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  Text(Fmt.hora(b.dataHora), style: AppText.sans(size: 13, weight: FontWeight.w600)),
                ],
              ),
            ),
          if (!completo && !hoje && !batidas.every((b) => !b.aceito))
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text('Sequência incompleta', style: AppText.sans(size: 12, weight: FontWeight.w600, color: AppColors.dangerDark)),
              ),
            ),
        ],
      ),
    );
  }
}
