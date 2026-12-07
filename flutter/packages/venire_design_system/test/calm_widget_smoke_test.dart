import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  for (final entry in <(String, ThemeData)>[
    ('CalmTheme', CalmTheme.build(brightness: Brightness.light)),
    ('VenireTheme', VenireTheme.build(brightness: Brightness.dark)),
  ]) {
    testWidgets('${entry.$1} 下 CalmUI 移植组件全部正常挂载渲染', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: entry.$2,
          home: Scaffold(
            body: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const CalmSectionHeader(title: 'Section'),
                  CalmCard(
                    child: Column(
                      children: [
                        CalmButton(label: 'Primary', onPressed: () {}),
                        CalmIconButton(
                          icon: Icons.add_rounded,
                          onPressed: () {},
                        ),
                        const CalmBadge(label: 'Badge'),
                        CalmFilterChip(
                          label: 'Filter',
                          selected: true,
                          onSelected: (_) {},
                        ),
                        CalmInputChip(label: 'Tag', onDeleted: () {}),
                        CalmSegmentedControl<int>(
                          value: 0,
                          options: const [
                            (value: 0, label: 'A', icon: null),
                            (value: 1, label: 'B', icon: null),
                          ],
                          onChanged: (_) {},
                        ),
                        CalmPillTabs<int>(
                          value: 0,
                          items: const [
                            (value: 0, label: 'Tab1', count: 3),
                            (value: 1, label: 'Tab2', count: null),
                          ],
                          onChanged: (_) {},
                        ),
                      ],
                    ),
                  ),
                  CalmListTile(
                    title: 'Tile',
                    subtitle: 'Sub',
                    onTap: () {},
                  ),
                  const CalmExpansionTile(
                    title: 'Expand',
                    child: Text('Inner'),
                  ),
                  CalmSwitch(value: true, onChanged: (_) {}),
                  CalmTriCheckbox(
                    label: 'Tri',
                    state: CalmTriState.include,
                    onChanged: (_) {},
                  ),
                  CalmRadioTile<int>(
                    label: 'Radio',
                    value: 1,
                    groupValue: 1,
                    onChanged: (_) {},
                  ),
                  CalmCheckboxTile(
                    label: 'Checkbox',
                    value: true,
                    onChanged: (_) {},
                  ),
                  CalmStepper(value: 2, min: 0, max: 5, onChanged: (_) {}),
                  CalmSlider(value: 0.5, min: 0.0, max: 1.0, onChanged: (_) {}),
                  const CalmProgressBar(value: 0.6),
                  const CalmAvatar(text: 'V', badge: '1'),
                  const CalmDivider(label: 'OR'),
                  const CalmStatusBanner(title: 'Banner'),
                  const CalmEmptyState(
                    icon: Icons.inbox_rounded,
                    title: 'Empty',
                  ),
                  const CalmErrorState(
                    title: 'Oops',
                    errorDetail: 'Detail',
                  ),
                  const CalmSkeletonBox(width: 80, height: 16),
                  const CalmLoading(label: 'Loading'),
                  const CalmBottomLoader(
                    status: CalmBottomLoaderStatus.noMore,
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pump();
      expect(find.text('Primary'), findsOneWidget);
      expect(find.text('Empty'), findsOneWidget);
      expect(find.text('No more items'), findsOneWidget);
    });
  }
}
