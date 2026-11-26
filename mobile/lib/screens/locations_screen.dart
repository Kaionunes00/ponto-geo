import 'dart:math' as math;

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

/// "Mapa" do Figma, adaptado: mostra os locais autorizados do funcionário,
/// o raio de cada um e a distância atual. É só informativo — a validação
/// oficial acontece no servidor no momento da batida (RNF001).
class LocationsScreen extends StatefulWidget {
  const LocationsScreen({super.key});

  @override
  State<LocationsScreen> createState() => _LocationsScreenState();
}

class _LocationsScreenState extends State<LocationsScreen> {
  List<LocalAutorizado> _locais = [];
  int _sel = 0;
  LeituraGps? _posicao;
  String? _erroGps;
  String? _erro;
  bool _carregando = true;

  @override
  void initState() {
    super.initState();
    _carregar();
  }

  /// [pedirPermissao]: só pede permissão quando o usuário toca no botão,
  /// não ao abrir o app (a aba é montada junto com o Início).
  Future<void> _carregar({bool pedirPermissao = false}) async {
    setState(() {
      _carregando = true;
      _erro = null;
      _erroGps = null;
    });
    try {
      final locais = await api.meusLocais();
      if (mounted) setState(() => _locais = locais);
    } on ApiException catch (e) {
      if (mounted) setState(() => _erro = e.mensagem);
    }
    try {
      if (!pedirPermissao && !await gps.temPermissao()) {
        if (mounted) setState(() => _erroGps = 'Toque no botão de localização acima para ver sua distância.');
        return;
      }
      final pos = await gps.lerPosicao();
      if (mounted) setState(() => _posicao = pos);
    } on LocalizacaoException catch (e) {
      if (mounted) setState(() => _erroGps = e.mensagem);
    } finally {
      if (mounted) setState(() => _carregando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final local = _locais.isEmpty ? null : _locais[math.min(_sel, _locais.length - 1)];
    final dist = (local != null && _posicao != null)
        ? haversineMetros(_posicao!.latitude, _posicao!.longitude, local.latitude, local.longitude)
        : null;
    final dentro = dist != null && local != null && dist <= local.raioMetros;

    return RefreshIndicator(
      onRefresh: () => _carregar(),
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 16, 24, 0),
            child: ScreenHeader(
              title: 'Meus locais',
              trailing: IconButton(
                onPressed: _carregando ? null : () => _carregar(pedirPermissao: true),
                icon: const Icon(Icons.my_location_rounded, color: AppColors.primary),
              ),
            ),
          ),
          if (_erro != null)
            Padding(padding: const EdgeInsets.all(24), child: ErrorState(message: _erro!, onRetry: () => _carregar()))
          else if (local == null)
            _carregando
                ? const Padding(padding: EdgeInsets.only(top: 60), child: Center(child: CircularProgressIndicator()))
                : const EmptyState(message: 'Nenhum local autorizado vinculado.\nFale com o RH da sua empresa.')
          else ...[
            if (_locais.length > 1)
              SizedBox(
                height: 44,
                child: ListView.separated(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  scrollDirection: Axis.horizontal,
                  itemCount: _locais.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 8),
                  itemBuilder: (_, i) => ChoiceChip(
                    label: Text(_locais[i].nome),
                    labelStyle: AppText.sans(
                      size: 13,
                      weight: FontWeight.w600,
                      color: i == _sel ? Colors.white : AppColors.foreground,
                    ),
                    selected: i == _sel,
                    showCheckmark: false,
                    selectedColor: AppColors.primary,
                    backgroundColor: AppColors.card,
                    side: BorderSide(color: i == _sel ? AppColors.primary : AppColors.border),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                    onSelected: (_) => setState(() => _sel = i),
                  ),
                ),
              ),
            const SizedBox(height: 12),
            SizedBox(
              height: 400,
              child: Stack(
                children: [
                  Positioned.fill(
                    child: CustomPaint(
                      painter: _MapaPainter(
                        raioMetros: local.raioMetros,
                        posicao: _posicao == null
                            ? null
                            : _offsetMetros(local, _posicao!.latitude, _posicao!.longitude),
                      ),
                    ),
                  ),
                  Positioned(
                    top: 12,
                    left: 12,
                    child: _Overlay(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(local.nome, style: AppText.sans(size: 12, weight: FontWeight.w700)),
                          const SizedBox(height: 2),
                          Text('${local.tipo.label} · ${local.endereco}',
                              style: AppText.sans(size: 11, color: AppColors.mutedForeground)),
                        ],
                      ),
                    ),
                  ),
                  const Positioned(
                    top: 12,
                    right: 12,
                    child: _Overlay(
                      child: Row(
                        children: [
                          _Legenda(cor: AppColors.primary, texto: 'Local'),
                          SizedBox(width: 12),
                          _Legenda(cor: AppColors.accent, texto: 'Você'),
                        ],
                      ),
                    ),
                  ),
                  if (dist != null)
                    Positioned(
                      bottom: 14,
                      left: 0,
                      right: 0,
                      child: Center(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                          decoration: BoxDecoration(
                            color: dentro ? AppColors.accent : AppColors.danger,
                            borderRadius: BorderRadius.circular(20),
                            boxShadow: [
                              BoxShadow(
                                color: AppColors.alpha(dentro ? AppColors.accent : AppColors.danger, 0.35),
                                blurRadius: 16,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: Text(
                            dentro ? '✓ Dentro do raio de alcance' : '✕ Fora do raio de alcance',
                            style: AppText.sans(size: 13, weight: FontWeight.w700, color: Colors.white),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
              decoration: const BoxDecoration(
                color: AppColors.card,
                border: Border(top: BorderSide(color: AppColors.border)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: _Bloco(
                          valor: dist == null ? '—' : Fmt.distancia(dist),
                          label: 'Distância até ${local.nome}',
                          cor: AppColors.primary,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _Bloco(valor: '${local.raioMetros} m', label: 'Raio permitido', cor: AppColors.accent),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  if (_erroGps != null)
                    Text(_erroGps!, style: AppText.sans(size: 12, color: AppColors.dangerDark))
                  else if (_posicao != null)
                    Text('Precisão do GPS: ±${_posicao!.precisaoMetros.round()} m',
                        style: AppText.sans(size: 12, color: AppColors.mutedForeground)),
                  const SizedBox(height: 6),
                  Text(
                    'Este mapa é só uma referência. A validação oficial é feita pelo servidor no momento da batida.',
                    style: AppText.sans(size: 12, color: AppColors.mutedForeground, height: 1.4),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  /// Posição do usuário em metros relativos ao local (x = leste, y = norte).
  Offset _offsetMetros(LocalAutorizado l, double lat, double lng) {
    final dy = (lat - l.latitude) * 111320.0;
    final dx = (lng - l.longitude) * 111320.0 * math.cos(l.latitude * math.pi / 180);
    return Offset(dx, dy);
  }
}

class _Overlay extends StatelessWidget {
  const _Overlay({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(maxWidth: 220),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.border),
        boxShadow: [BoxShadow(color: AppColors.alpha(Colors.black, 0.12), blurRadius: 16, offset: const Offset(0, 4))],
      ),
      child: child,
    );
  }
}

class _Legenda extends StatelessWidget {
  const _Legenda({required this.cor, required this.texto});
  final Color cor;
  final String texto;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 8, height: 8, decoration: BoxDecoration(color: cor, shape: BoxShape.circle)),
        const SizedBox(width: 5),
        Text(texto, style: AppText.sans(size: 11, color: AppColors.mutedForeground)),
      ],
    );
  }
}

class _Bloco extends StatelessWidget {
  const _Bloco({required this.valor, required this.label, required this.cor});
  final String valor;
  final String label;
  final Color cor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: AppColors.background,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(valor, style: AppText.sans(size: 20, weight: FontWeight.w700, color: cor)),
          const SizedBox(height: 4),
          Text(label, style: AppText.sans(size: 12, color: AppColors.mutedForeground, height: 1.3)),
        ],
      ),
    );
  }
}

/// Desenho do mapa estilizado do Figma (quarteirões, ruas, raio e pino).
class _MapaPainter extends CustomPainter {
  _MapaPainter({required this.raioMetros, this.posicao});
  final int raioMetros;
  final Offset? posicao; // metros (leste, norte) relativos ao local

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final sx = w / 390; // o desenho original tinha 390 px de largura
    final sy = h / 480;
    canvas.drawRect(Offset.zero & size, Paint()..color = const Color(0xFFEDF0F5));

    const blocos = [
      [30, 40, 120, 80], [170, 40, 80, 80], [280, 60, 60, 60], [30, 150, 80, 100],
      [130, 160, 100, 70], [250, 140, 90, 90], [30, 280, 140, 80], [200, 280, 140, 80],
      [30, 380, 100, 100], [150, 380, 80, 70], [260, 370, 80, 90],
    ];
    final pBloco = Paint()..color = const Color(0xFFD8DCE6);
    for (final b in blocos) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(b[0] * sx, b[1] * sy, b[2] * sx, b[3] * sy),
          const Radius.circular(4),
        ),
        pBloco,
      );
    }
    final pRua = Paint()..color = Colors.white;
    for (final y in [130, 255, 365]) {
      canvas.drawRect(Rect.fromLTWH(0, y * sy, w, 24 * sy), pRua);
    }
    for (final x in [0, 120, 230, 345]) {
      canvas.drawRect(Rect.fromLTWH(x * sx, 0, 20 * sx, h), pRua);
    }
    final pArvore = Paint()..color = const Color(0xFF9CC47A);
    for (final t in const [[55, 132], [180, 132], [300, 132], [55, 257], [200, 257]]) {
      canvas.drawCircle(Offset(t[0] * sx, t[1] * sy), 7, pArvore);
    }

    // Raio: mesma escala do Figma (100 m ≈ 80 px), limitado ao tamanho da tela.
    final centro = Offset(w / 2, h / 2 + 10);
    final raioPx = math.min(80.0 * raioMetros / 100, h * 0.36);
    final pxPorMetro = raioPx / raioMetros;

    canvas.drawCircle(centro, raioPx, Paint()..color = AppColors.alpha(AppColors.primary, 0.12));
    _circuloTracejado(canvas, centro, raioPx);

    final tp = TextPainter(
      text: TextSpan(
        text: '$raioMetros m',
        style: TextStyle(color: AppColors.alpha(AppColors.primary, 0.9), fontSize: 11, fontWeight: FontWeight.w700),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, centro + Offset(raioPx * 0.7 - tp.width / 2, -raioPx * 0.7 - tp.height / 2));

    // Pino do local
    canvas.drawOval(Rect.fromCenter(center: centro.translate(0, 2), width: 20, height: 10),
        Paint()..color = AppColors.alpha(Colors.black, 0.18));
    const pinH = 36.0, pinW = 24.0;
    final pino = Path()
      ..moveTo(centro.dx, centro.dy - 2)
      ..lineTo(centro.dx - pinW / 2, centro.dy - pinH * 0.65)
      ..cubicTo(centro.dx - pinW / 2, centro.dy - pinH - 4, centro.dx + pinW / 2, centro.dy - pinH - 4,
          centro.dx + pinW / 2, centro.dy - pinH * 0.65)
      ..close();
    canvas.drawPath(pino, Paint()..color = AppColors.primary);
    canvas.drawCircle(centro.translate(0, -pinH * 0.72), pinW * 0.28, Paint()..color = AppColors.alpha(Colors.white, 0.85));

    // Você
    if (posicao != null) {
      var p = centro + Offset(posicao!.dx * pxPorMetro, -posicao!.dy * pxPorMetro);
      p = Offset(p.dx.clamp(14.0, w - 14).toDouble(), p.dy.clamp(60.0, h - 50).toDouble());
      canvas.drawCircle(p, 10, Paint()..color = AppColors.alpha(AppColors.accent, 0.2));
      canvas.drawCircle(p, 6, Paint()..color = AppColors.accent);
      canvas.drawCircle(p, 3, Paint()..color = Colors.white);
    }
  }

  void _circuloTracejado(Canvas canvas, Offset c, double r) {
    final paint = Paint()
      ..color = AppColors.alpha(AppColors.primary, 0.6)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2;
    final circ = 2 * math.pi * r;
    final passos = (circ / 11).floor();
    for (var i = 0; i < passos; i++) {
      final a1 = i * 11 / r;
      final a2 = (i * 11 + 6) / r;
      canvas.drawArc(Rect.fromCircle(center: c, radius: r), a1, a2 - a1, false, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _MapaPainter old) => old.raioMetros != raioMetros || old.posicao != posicao;
}
