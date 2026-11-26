// Mantido para compilar também no Flutter 3.24–3.46 (ver mobile/README.md).
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Cores copiadas do design do Figma Make (src/index.css).
class AppColors {
  static const background = Color(0xFFF4F6F9);
  static const foreground = Color(0xFF0F1923);
  static const card = Color(0xFFFFFFFF);
  static const primary = Color(0xFF1A6EFF);
  static const primaryDark = Color(0xFF0054D4);
  static const secondary = Color(0xFFEEF2FF);
  static const muted = Color(0xFFE8ECF2);
  static const mutedForeground = Color(0xFF6B7A92);
  static const accent = Color(0xFF00C896);
  static const accentDark = Color(0xFF009966);
  static const danger = Color(0xFFFF4757);
  static const dangerDark = Color(0xFFCC2233);
  static const warning = Color(0xFFF5A623);
  static const border = Color(0xFFDDE2EC);

  static const primaryGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [primary, primaryDark],
  );
  static const brandGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [primary, accent],
  );

  /// Mesma cor com outra opacidade (0.0 a 1.0).
  static Color alpha(Color c, double opacity) =>
      c.withAlpha((opacity * 255).round());
}

/// Tipografia: Outfit para títulos e textos de interface, Inter para corpo.
class AppText {
  static TextStyle sans({
    double size = 14,
    FontWeight weight = FontWeight.w400,
    Color color = AppColors.foreground,
    double? letterSpacing,
    double? height,
  }) =>
      GoogleFonts.outfit(
        fontSize: size,
        fontWeight: weight,
        color: color,
        letterSpacing: letterSpacing,
        height: height,
      );

  static TextStyle body({
    double size = 14,
    FontWeight weight = FontWeight.w400,
    Color color = AppColors.foreground,
    double? height,
  }) =>
      GoogleFonts.inter(fontSize: size, fontWeight: weight, color: color, height: height);

  static TextStyle title([double size = 24]) =>
      sans(size: size, weight: FontWeight.w700);

  static TextStyle subtitle([double size = 14]) =>
      sans(size: size, color: AppColors.mutedForeground);

  static TextStyle overline({Color color = AppColors.mutedForeground}) => sans(
        size: 12,
        weight: FontWeight.w700,
        color: color,
        letterSpacing: 0.6,
      );
}

ThemeData buildAppTheme() {
  final base = ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: AppColors.background,
    colorScheme: ColorScheme.fromSeed(
      seedColor: AppColors.primary,
      primary: AppColors.primary,
      secondary: AppColors.accent,
      error: AppColors.danger,
      surface: AppColors.card,
    ),
  );
  return base.copyWith(
    textTheme: GoogleFonts.interTextTheme(base.textTheme).apply(
      bodyColor: AppColors.foreground,
      displayColor: AppColors.foreground,
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: AppColors.foreground,
      contentTextStyle: AppText.sans(color: Colors.white),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
  );
}
