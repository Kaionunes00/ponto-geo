// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../theme/app_theme.dart';
import 'dashboard_screen.dart';
import 'history_screen.dart';
import 'home_screen.dart';
import 'locations_screen.dart';

/// Estrutura com a barra inferior do Figma (Início, Histórico, Painel, Locais).
/// "Avisos" e "Equipe" do Figma ficaram de fora: notificações não fazem parte
/// do MVP e a gestão da equipe é do Gestor/RH no módulo web.
class ShellScreen extends StatefulWidget {
  const ShellScreen({super.key});

  @override
  State<ShellScreen> createState() => _ShellScreenState();
}

class _ShellScreenState extends State<ShellScreen> {
  int _aba = 0;
  int _versao = 0; // muda a cada batida para as abas recarregarem

  void _aposRegistro() => setState(() => _versao++);

  @override
  Widget build(BuildContext context) {
    final abas = [
      HomeScreen(versao: _versao, onRegistrado: _aposRegistro),
      HistoryScreen(versao: _versao),
      DashboardScreen(versao: _versao),
      const LocationsScreen(),
    ];
    return Scaffold(
      body: SafeArea(bottom: false, child: IndexedStack(index: _aba, children: abas)),
      bottomNavigationBar: _BottomNav(index: _aba, onTap: (i) => setState(() => _aba = i)),
    );
  }
}

class _BottomNav extends StatelessWidget {
  const _BottomNav({required this.index, required this.onTap});
  final int index;
  final ValueChanged<int> onTap;

  static const _itens = [
    (Icons.home_outlined, Icons.home_rounded, 'Início'),
    (Icons.schedule_outlined, Icons.schedule_rounded, 'Histórico'),
    (Icons.insights_outlined, Icons.insights_rounded, 'Painel'),
    (Icons.place_outlined, Icons.place_rounded, 'Locais'),
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.card,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.only(top: 8, bottom: 6),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              for (var i = 0; i < _itens.length; i++)
                InkWell(
                  onTap: () => onTap(i),
                  borderRadius: BorderRadius.circular(12),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          i == index ? _itens[i].$2 : _itens[i].$1,
                          size: 24,
                          color: i == index ? AppColors.primary : AppColors.mutedForeground,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _itens[i].$3,
                          style: AppText.sans(
                            size: 11,
                            weight: i == index ? FontWeight.w700 : FontWeight.w500,
                            color: i == index ? AppColors.primary : AppColors.mutedForeground,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
