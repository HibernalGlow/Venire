import 'package:flutter/widgets.dart';

/// Leaves the live card subtree mounted while editing chrome owns interaction.
/// Keep this boundary in both modes so the card's semantics never migrate to
/// the editing controls or to the drag overlay.
class VenireWidgetEditBody extends StatelessWidget {
  const VenireWidgetEditBody({
    super.key,
    required this.isEditing,
    required this.child,
  });

  final bool isEditing;
  final Widget child;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    explicitChildNodes: true,
    child: ExcludeSemantics(
      excluding: isEditing,
      child: ExcludeFocus(
        excluding: isEditing,
        child: IgnorePointer(ignoring: isEditing, child: child),
      ),
    ),
  );
}
