// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_config.dart';
import '../models/models.dart';
import '../services/api_service.dart';
import '../theme/app_theme.dart';
import '../utils/formatters.dart';
import '../widgets/common.dart';

/// UC08 — Meu painel: horas do dia, semana e mês, horas extras e faltas (RF014, RF015).
class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key, required this.versao});
  final int versao;

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  PainelHoras? _painel;
  bool _carregando = true;
  String? _erro;

  @override
  void initState() {
    super.initState();
    _carregar();
  }

  @override
  void didUpdateWidget(covariant DashboardScreen old) {
    super.didUpdateWidget(old);
    if (old.versao != widget.versao) _carregar();
  }

  Future<void> _carregar() async {
    setState(() {
      _carregando = true;
      _erro = null;
    });
    try {
      final p = await api.painel(DateTime.now());
      if (mounted) setState(() => _painel = p);
    } on ApiException catch (e) {
      if (mounted) setState(() => _erro = e.mensagem);
    } finally {
      if (mounted) setState(() => _carregando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = _painel;
    return RefreshIndicator(
      onRefresh: _carregar,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
        children: [
          const ScreenHeader(title: 'Meu painel'),
          if (p == null && _carregando)
            const Padding(padding: EdgeInsets.only(top: 60), child: Center(child: CircularProgressIndicator()))
          else if (p == null)
            ErrorState(message: _erro ?? 'Não foi possível carregar o painel.', onRetry: _carregar)
          else ...[
            GradientCard(
              radius: 24,
              padding: const EdgeInsets.fromLTRB(24, 22, 24, 22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('HORAS TRABALHADAS · ${Fmt.mesAno(DateTime.now()).toUpperCase()}',
                      style: AppText.overline(color: AppColors.alpha(Colors.white, 0.75))),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      _Stat(Fmt.duracao(p.hoje), 'Hoje'),
                      _Stat(Fmt.duracao(p.semana), 'Semana'),
                      _Stat(Fmt.duracao(p.mes), 'Mês'),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(child: _Indicador(valor: Fmt.duracao(p.extrasMes), label: 'Horas extras no mês', cor: AppColors.accent)),
                const SizedBox(width: 12),
                Expanded(child: _Indicador(valor: '${p.faltasMes}', label: 'Possíveis faltas', cor: AppColors.danger)),
              ],
            ),
            const SizedBox(height: 12),
            _Indicador(
              valor: '${p.inconsistenciasMes}',
              label: 'Dias com marcação incompleta ou tentativa recusada',
              cor: AppColors.warning,
              horizontal: true,
            ),
            const SizedBox(height: 8),
            Text(
              'Carga diária contratada: ${Fmt.duracao(p.cargaDiaria)}. Só batidas aceitas entram no cálculo.',
              style: AppText.sans(size: 12, color: AppColors.mutedForeground),
            ),
            const SizedBox(height: 22),
            Text('DIAS DO MÊS', style: AppText.overline()),
            const SizedBox(height: 10),
            if (p.dias.isEmpty)
              const EmptyState(message: 'Nenhum dia registrado neste mês.')
            else
              for (final d in p.dias) ...[
                _LinhaDia(d),
                const SizedBox(height: 8),
              ],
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
          Text(valor, style: AppText.sans(size: 19, weight: FontWeight.w700, color: Colors.white)),
          const SizedBox(height: 2),
          Text(label, style: AppText.sans(size: 11, color: AppColors.alpha(Colors.white, 0.72))),
        ],
      ),
    );
  }
}

class _Indicador extends StatelessWidget {
  const _Indicador({required this.valor, required this.label, required this.cor, this.horizontal = false});
  final String valor;
  final String label;
  final Color cor;
  final bool horizontal;

  @override
  Widget build(BuildContext context) {
    final v = Text(valor, style: AppText.sans(size: 20, weight: FontWeight.w700, color: cor));
    final l = Text(label, style: AppText.sans(size: 12, color: AppColors.mutedForeground, height: 1.3));
    return AppCard(
      radius: 14,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      child: horizontal
          ? Row(children: [v, const SizedBox(width: 14), Expanded(child: l)])
          : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [v, const SizedBox(height: 4), l]),
    );
  }
}

class _LinhaDia extends StatelessWidget {
  const _LinhaDia(this.d);
  final DiaResumo d;

  @override
  Widget build(BuildContext context) {
    final (texto, cor) = switch (d.status) {
      StatusDia.ok => ('Completo', AppColors.accent),
      StatusDia.falta => ('Falta', AppColors.danger),
      StatusDia.incompleto => ('Incompleto', AppColors.warning),
      StatusDia.emAndamento => ('Em andamento', AppColors.primary),
      StatusDia.folga => ('Folga', AppColors.mutedForeground),
    };
    return AppCard(
      radius: 16,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(Fmt.dataCurta(d.data), style: AppText.sans(size: 14, weight: FontWeight.w600)),
                const SizedBox(height: 3),
                Text(
                  d.extra > Duration.zero ? '+${Fmt.duracao(d.extra)} extra' : (d.recusadas > 0 ? '${d.recusadas} tentativa(s) recusada(s)' : ' '),
                  style: AppText.sans(size: 12, color: AppColors.mutedForeground),
                ),
              ],
            ),
          ),
          Text(Fmt.duracao(d.trabalhado), style: AppText.sans(size: 15, weight: FontWeight.w700)),
          const SizedBox(width: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: AppColors.alpha(cor, 0.1), borderRadius: BorderRadius.circular(20)),
            child: Text(texto, style: AppText.sans(size: 11, weight: FontWeight.w700, color: cor)),
          ),
        ],
      ),
    );
  }
}
