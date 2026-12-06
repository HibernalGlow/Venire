import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'src/studio_home.dart';
import 'src/studio_models.dart';

void main() {
  runApp(const VenireStudioApp());
}

class VenireStudioApp extends StatefulWidget {
  const VenireStudioApp({super.key});

  @override
  State<VenireStudioApp> createState() => _VenireStudioAppState();
}

class _VenireStudioAppState extends State<VenireStudioApp> {
  VenireStudioThemeState _themeState = const VenireStudioThemeState();

  @override
  Widget build(BuildContext context) {
    final theme = VenireTheme.build(
      brightness: _themeState.brightness,
      preset: _themeState.preset,
      amoledBlack: _themeState.amoledBlack,
    );
    return MaterialApp(
      title: 'Venire Studio',
      debugShowCheckedModeBanner: false,
      theme: theme,
      builder: (context, child) =>
          ExpressiveThemeBridge(child: child ?? const SizedBox.shrink()),
      home: VenireStudioHome(
        themeState: _themeState,
        onThemeChanged: (next) => setState(() => _themeState = next),
      ),
    );
  }
}
