import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'src/energy_playground_page.dart';
import 'src/studio_home.dart';
import 'src/studio_models.dart';

void main() {
  VenireThemeRegistry.I.register(const EnergyThemePack());
  runApp(const VenireStudioApp());
}

class VenireStudioApp extends StatefulWidget {
  const VenireStudioApp({super.key});

  @override
  State<VenireStudioApp> createState() => _VenireStudioAppState();
}

class _VenireStudioAppState extends State<VenireStudioApp> {
  VenireStudioThemeState _themeState = const VenireStudioThemeState();
  bool _showEnergyPlayground = true;

  @override
  Widget build(BuildContext context) {
    final theme = _showEnergyPlayground
        ? const EnergyThemePack().buildTheme(
            brightness: _themeState.brightness,
            preset: _themeState.preset,
            amoledBlack: _themeState.amoledBlack,
          )
        : VenireTheme.build(
            brightness: _themeState.brightness,
            preset: _themeState.preset,
            amoledBlack: _themeState.amoledBlack,
          );

    return MaterialApp(
      title: 'Venire Studio · EnergyUI',
      debugShowCheckedModeBanner: false,
      theme: theme,
      localizationsDelegates: const [
        VenirePrismUiLocalizationsDelegate(),
        ...kVenireMaterialUiLocalizationsDelegates,
      ],
      builder: (context, child) =>
          VenireExpressiveThemeBridge(child: child ?? const SizedBox.shrink()),
      home: _showEnergyPlayground
          ? VenireEnergyPlaygroundPage(
              brightness: _themeState.brightness,
              onToggleBrightness: () => setState(() {
                _themeState = _themeState.copyWith(
                  brightness: _themeState.brightness == Brightness.dark
                      ? Brightness.light
                      : Brightness.dark,
                );
              }),
              onOpenStudioCatalog: () =>
                  setState(() => _showEnergyPlayground = false),
            )
          : VenireStudioHome(
              themeState: _themeState,
              onThemeChanged: (next) => setState(() => _themeState = next),
            ),
    );
  }
}
