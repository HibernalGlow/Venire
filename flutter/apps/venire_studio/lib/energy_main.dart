import 'package:flutter/material.dart';
import 'package:venire_design_system/energy.dart';
import 'package:venire_design_system/venire_design_system.dart'
    show
        CalmToast,
        CalmTone,
        VenireExpressiveThemeBridge,
        VenirePrismUiLocalizationsDelegate,
        kVenireMaterialUiLocalizationsDelegates;

import 'src/energy_playground_page.dart';

void main() {
  runApp(const VenireEnergyStandaloneApp());
}

class VenireEnergyStandaloneApp extends StatefulWidget {
  const VenireEnergyStandaloneApp({super.key});

  @override
  State<VenireEnergyStandaloneApp> createState() =>
      _VenireEnergyStandaloneAppState();
}

class _VenireEnergyStandaloneAppState extends State<VenireEnergyStandaloneApp> {
  Brightness _brightness = Brightness.dark;

  @override
  Widget build(BuildContext context) {
    final theme = VenireEnergyTheme.buildThemeData(brightness: _brightness);
    return MaterialApp(
      title: 'Venire EnergyUI · Flutter Playground',
      debugShowCheckedModeBanner: false,
      theme: theme,
      localizationsDelegates: const [
        VenirePrismUiLocalizationsDelegate(),
        ...kVenireMaterialUiLocalizationsDelegates,
      ],
      builder: (context, child) =>
          VenireExpressiveThemeBridge(child: child ?? const SizedBox.shrink()),
      home: VenireEnergyPlaygroundPage(
        brightness: _brightness,
        onToggleBrightness: () => setState(() {
          _brightness = _brightness == Brightness.dark
              ? Brightness.light
              : Brightness.dark;
        }),
        onOpenStudioCatalog: () {
          CalmToast.show(
            context,
            title: '当前运行于独立 EnergyUI 预览入口 (lib/energy_main.dart)',
            tone: CalmTone.info,
          );
        },
      ),
    );
  }
}
