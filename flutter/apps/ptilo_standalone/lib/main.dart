import 'package:flutter/widgets.dart';
import 'package:module_prisma/module_prisma.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

void main() {
  // 按 ADR-0004：独立分发版 Ptilo 按需挂载 Prisma 全 13 站点适配器。
  PrismaSourceRegistrar.registerAll();

  runApp(
    VenireApp(
      title: 'Ptilo',
      modules: [
        PtiloModule(),
      ],
    ),
  );
}
