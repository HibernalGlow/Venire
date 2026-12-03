import 'package:flutter/widgets.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

void main() {
  runApp(
    VenireApp(
      title: 'Ptilo',
      modules: [
        PtiloModule(),
      ],
    ),
  );
}
