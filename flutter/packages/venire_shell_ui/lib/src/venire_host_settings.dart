import 'package:flutter/widgets.dart';

/// Optional settings supplied by a distribution shell, not by a module.
class VenireHostSettings extends InheritedWidget {
  const VenireHostSettings({
    super.key,
    required this.builder,
    required super.child,
  });

  final WidgetBuilder builder;

  static Widget? maybeBuild(BuildContext context) {
    final scope = context
        .dependOnInheritedWidgetOfExactType<VenireHostSettings>();
    return scope == null ? null : Builder(builder: scope.builder);
  }

  @override
  bool updateShouldNotify(VenireHostSettings oldWidget) =>
      builder != oldWidget.builder;
}
