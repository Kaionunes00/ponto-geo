import 'dart:async';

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
import 'confirm_screen.dart';
import 'login_screen.dart';

/// Tela inicial (UC05). Registrar o ponto = 2 toques: "Registrar" + "Confirmar" (RNF008).
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, required this.versao, required this.onRegistrado});
  final int versao;
  final VoidCallback onRegistrado;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late Timer _timer;
  DateTime _agora = DateTime.now();
  List<RegistroPonto> _hoje = [];
  TipoMarcacao _sugerido = TipoMarcacao.entrada;
  TipoMarcacao _selecionado = TipoMarcacao.entrada;
  bool _carregando = true;
  String? _erro;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => setState(() => _agora = DateTime.now()));
    _carregar();
  }

  @override
  void didUpdateWidget(covariant HomeScreen old) {
    super.didUpdateWidget(old);
    if (old.versao != widget.versao) _carregar();
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  Future<void> _carregar() async {
    setState(() {
      _carregando = true;
      _erro = null;
    });
    try {
      final inicio = Fmt.inicioDoDia(DateTime.now());
      final regs = await api.historico(inicio, inicio.add(const Duration(days: 1)));
      final prox = await api.proximoTipo();
      if (!mounted) return;
      setState(() {
        _hoje = regs..sort((a, b) => a.dataHora.compareTo(b.dataHora));
        _sugerido = prox;
        _selecionado = prox;
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _erro = e.mensagem);
    } finally {
      if (mounted) setState(() => _carregando = false);
    }
  }

  RegistroPonto? get _ultimaAceita {
    final aceitas = _hoje.where((r) => r.aceito).toList();
    return aceitas.isEmpty ? null : aceitas.last;
  }

  Future<void> _registrar() async {
    final mudou = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => ConfirmScreen(tipo: _selecionado)),
    );
    if (mudou == true) widget.onRegistrado();
  }

  void _menuUsuario() {
    final u = api.usuarioAtual;
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.card,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(u?.nome ?? '', style: AppText.title(18)),
              const SizedBox(height: 4),
              Text('${u?.cargo ?? ''} · ${u?.empresa ?? ''}', style: AppText.subtitle(13)),
              Text(u?.email ?? '', style: AppText.subtitle(13)),
              const SizedBox(height: 20),
              OutlineButtonX(
                label: 'Sair',
                color: AppColors.danger,
                onPressed: () async {
                  await api.logout();
                  if (!ctx.mounted) return;
                  Navigator.of(ctx).pushAndRemoveUntil(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                    (_) => false,
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final u = api.usuarioAtual;
    final ultima = _ultimaAceita;
    final emExpediente = ultima != null &&
        (ultima.tipo == TipoMarcacao.entrada || ultima.tipo == TipoMarcacao.fimIntervalo);
    final emIntervalo = ultima?.tipo == TipoMarcacao.inicioIntervalo;

    RegistroPonto? primeira(TipoMarcacao t) {
      for (final r in _hoje) {
        if (r.aceito && r.tipo == t) return r;
      }
      return null;
    }

    RegistroPonto? ultimaDo(TipoMarcacao t) {
      RegistroPonto? x;
      for (final r in _hoje) {
        if (r.aceito && r.tipo == t) x = r;
      }
      return x;
    }

    final entrada = primeira(TipoMarcacao.entrada);
    final saida = ultimaDo(TipoMarcacao.saida);
    final horas = Jornada.horasDoDia(_hoje, agora: _agora);

    return RefreshIndicator(
      onRefresh: _carregar,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
        children: [
          // Cabeçalho
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Bem-vindo,', style: AppText.subtitle(13)),
                    const SizedBox(height: 2),
                    Text(u?.nome ?? '', style: AppText.title(20)),
                  ],
                ),
              ),
              GestureDetector(onTap: _menuUsuario, child: InitialsAvatar(u?.iniciais ?? '')),
            ],
          ),
          const SizedBox(height: 22),

          // Relógio
          GradientCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('HORA ATUAL', style: AppText.overline(color: AppColors.alpha(Colors.white, 0.75))),
                const SizedBox(height: 6),
                Text(Fmt.horaSeg(_agora),
                    style: AppText.sans(size: 42, weight: FontWeight.w700, color: Colors.white, letterSpacing: -1, height: 1)),
                const SizedBox(height: 6),
                Text(Fmt.dataLonga(_agora), style: AppText.sans(size: 13, color: AppColors.alpha(Colors.white, 0.75))),
                if (ultima != null) ...[
                  const SizedBox(height: 16),
                  Container(height: 1, color: AppColors.alpha(Colors.white, 0.2)),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Container(
                        width: 8,
                        height: 8,
                        decoration: BoxDecoration(color: ultima.tipo.color, shape: BoxShape.circle),
                      ),
                      const SizedBox(width: 8),
                      Text.rich(
                        TextSpan(children: [
                          TextSpan(text: 'Última batida: ${ultima.tipo.label} às '),
                          TextSpan(text: Fmt.hora(ultima.dataHora), style: const TextStyle(fontWeight: FontWeight.w700)),
                        ]),
                        style: AppText.sans(size: 13, color: AppColors.alpha(Colors.white, 0.9)),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Status
          if (emExpediente)
            const StatusPill(label: 'Dentro do expediente', color: AppColors.accent, textColor: AppColors.accentDark)
          else if (emIntervalo)
            const StatusPill(label: 'Em intervalo', color: AppColors.warning, textColor: Color(0xFFB57400))
          else
            const StatusPill(label: 'Fora do expediente', color: AppColors.danger, textColor: AppColors.dangerDark),
          const SizedBox(height: 18),

          if (_erro != null)
            ErrorState(message: _erro!, onRetry: _carregar)
          else ...[
            // Tipo de marcação (RF009)
            Text('TIPO DE MARCAÇÃO', style: AppText.overline()),
            const SizedBox(height: 10),
            _SeletorTipo(
              selecionado: _selecionado,
              sugerido: _sugerido,
              onChanged: (t) => setState(() => _selecionado = t),
            ),
            const SizedBox(height: 16),
            PrimaryButton(
              label: 'Registrar ${_selecionado.label}',
              icon: _selecionado.icon,
              color: _selecionado.color,
              loading: _carregando,
              onPressed: _registrar,
            ),
          ],
          const SizedBox(height: 14),

          // Resumo de hoje
          AppCard(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('RESUMO DE HOJE', style: AppText.overline()),
                const SizedBox(height: 14),
                Row(
                  children: [
                    _Resumo(valor: entrada == null ? '—' : Fmt.hora(entrada.dataHora), label: 'Entrada'),
                    _Resumo(valor: saida == null ? '—' : Fmt.hora(saida.dataHora), label: 'Saída'),
                    _Resumo(valor: Fmt.duracao(horas), label: 'Horas'),
                  ],
                ),
                if (_hoje.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  const Divider(color: AppColors.border, height: 1),
                  const SizedBox(height: 8),
                  for (final r in _hoje.reversed) _LinhaBatida(r),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SeletorTipo extends StatelessWidget {
  const _SeletorTipo({required this.selecionado, required this.sugerido, required this.onChanged});
  final TipoMarcacao selecionado;
  final TipoMarcacao sugerido;
  final ValueChanged<TipoMarcacao> onChanged;

  @override
  Widget build(BuildContext context) {
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 10,
      crossAxisSpacing: 10,
      childAspectRatio: 2.9,
      children: [
        for (final t in TipoMarcacao.values)
          InkWell(
            onTap: () => onChanged(t),
            borderRadius: BorderRadius.circular(14),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: t == selecionado ? AppColors.alpha(t.color, 0.08) : AppColors.card,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: t == selecionado ? t.color : AppColors.border, width: 1.5),
              ),
              child: Row(
                children: [
                  Icon(t.icon, size: 18, color: t == selecionado ? t.color : AppColors.mutedForeground),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(t.labelCurto,
                            style: AppText.sans(size: 14, weight: FontWeight.w700),
                            overflow: TextOverflow.ellipsis),
                        if (t == sugerido)
                          Text('sugerido', style: AppText.sans(size: 11, color: AppColors.mutedForeground)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

class _Resumo extends StatelessWidget {
  const _Resumo({required this.valor, required this.label});
  final String valor;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Text(valor, style: AppText.sans(size: 17, weight: FontWeight.w700)),
          const SizedBox(height: 4),
          Text(label, style: AppText.sans(size: 12, color: AppColors.mutedForeground)),
        ],
      ),
    );
  }
}

class _LinhaBatida extends StatelessWidget {
  const _LinhaBatida(this.r);
  final RegistroPonto r;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Icon(r.aceito ? r.tipo.icon : Icons.block_rounded,
              size: 18, color: r.aceito ? r.tipo.color : AppColors.danger),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              r.aceito ? r.tipo.label : '${r.tipo.label} — recusada',
              style: AppText.sans(size: 14, color: r.aceito ? AppColors.foreground : AppColors.dangerDark),
            ),
          ),
          Text(Fmt.hora(r.dataHora), style: AppText.sans(size: 14, weight: FontWeight.w600)),
        ],
      ),
    );
  }
}
