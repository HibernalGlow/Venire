import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'definitions/core_definitions.dart';
import 'studio_models.dart';
import 'studio_preview_screen.dart';

/// Venire Studio 主目录页：按 Do / Pick / View / Nav / Feedback 组织全部组件定义。
class VenireStudioHome extends StatefulWidget {
  const VenireStudioHome({
    super.key,
    required this.themeState,
    required this.onThemeChanged,
  });

  final VenireStudioThemeState themeState;
  final ValueChanged<VenireStudioThemeState> onThemeChanged;

  @override
  State<VenireStudioHome> createState() => _VenireStudioHomeState();
}

class _VenireStudioHomeState extends State<VenireStudioHome> {
  VenireStudioCategory _category = VenireStudioCategory.doActions;

  void _openDefinition(VenirePlaygroundDefinition<dynamic> def) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => _buildTypedPreview(def),
      ),
    );
  }

  Widget _buildTypedPreview<T>(VenirePlaygroundDefinition<T> def) {
    return VenireStudioPreviewScreen<T>(
      definition: def,
      themeState: widget.themeState,
      onThemeChanged: widget.onThemeChanged,
    );
  }

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isWide = width >= 720;
    final scheme = Theme.of(context).colorScheme;
    final filtered = kVenireStudioDefinitions
        .where((d) => d.category == _category)
        .toList(growable: false);

    final catalogGrid = LayoutBuilder(
      builder: (context, constraints) {
        final cols = constraints.maxWidth >= 900
            ? 3
            : constraints.maxWidth >= 560
            ? 2
            : 1;
        return GridView.builder(
          padding: EdgeInsets.fromLTRB(20, 20, 20, isWide ? 24 : 112),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: cols,
            mainAxisSpacing: 14,
            crossAxisSpacing: 14,
            childAspectRatio: cols == 1 ? 2.5 : 1.75,
          ),
          itemCount: filtered.length,
          itemBuilder: (context, idx) {
            final def = filtered[idx];
            return M3ECard(
              key: ValueKey('studio_card_${def.id}'),
              variant: M3ECardVariant.filled,
              borderRadius: BorderRadius.circular(24),
              padding: const EdgeInsets.all(18),
              onPressed: () => _openDefinition(def),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      M3EShapeContainer(
                        kind: M3EShapeKind.clover4Leaf,
                        width: 34,
                        height: 34,
                        color: scheme.primaryContainer,
                        child: Icon(
                          def.category.icon,
                          size: 18,
                          color: scheme.onPrimaryContainer,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          def.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                      ),
                      const Icon(Icons.arrow_forward_rounded, size: 18),
                    ],
                  ),
                  Text(
                    def.subtitle,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );

    if (isWide) {
      return Scaffold(
        backgroundColor: scheme.surfaceContainer,
        body: Row(
          children: [
            NavigationRail(
              extended: width >= 1040,
              selectedIndex: _category.index,
              onDestinationSelected: (idx) =>
                  setState(() => _category = VenireStudioCategory.values[idx]),
              leading: Padding(
                padding: const EdgeInsets.symmetric(vertical: 16),
                child: Column(
                  children: [
                    M3EShapeContainer(
                      kind: M3EShapeKind.cookie7Sided,
                      width: 40,
                      height: 40,
                      color: scheme.primaryContainer,
                      child: Icon(
                        Icons.design_services_rounded,
                        color: scheme.onPrimaryContainer,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Studio',
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
              destinations: [
                for (final cat in VenireStudioCategory.values)
                  NavigationRailDestination(
                    icon: Icon(cat.icon),
                    label: Text('${cat.shortName} · ${cat.label}'),
                  ),
              ],
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(0, 10, 10, 10),
                child: Material(
                  color: scheme.surface,
                  borderRadius: BorderRadius.circular(24),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: const EdgeInsets.fromLTRB(22, 20, 22, 0),
                        child: Text(
                          'Venire Studio · ${_category.label}',
                          style: Theme.of(context).textTheme.headlineSmall
                              ?.copyWith(fontWeight: FontWeight.w800),
                        ),
                      ),
                      Expanded(child: catalogGrid),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: Text('Venire Studio · ${_category.label}')),
      body: Stack(
        children: [
          Positioned.fill(child: catalogGrid),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: VenireFloatingNavigation(
              selectedIndex: _category.index,
              onDestinationSelected: (idx) =>
                  setState(() => _category = VenireStudioCategory.values[idx]),
              destinations: [
                for (final cat in VenireStudioCategory.values)
                  VenireFloatingDestination(
                    label: cat.shortName,
                    icon: Icon(cat.icon),
                    selectedIcon: Icon(cat.icon),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
