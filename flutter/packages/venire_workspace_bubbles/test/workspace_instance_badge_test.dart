import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

void main() {
  const firstSearch = WorkspaceBubbleItem(
    workspaceId: 'search:one',
    displayTitle: '搜索 A',
    kind: WorkspaceBubbleKind.specialPanel,
    specialPanelKind: SpecialPanelKind.search,
  );
  const secondSearch = WorkspaceBubbleItem(
    workspaceId: 'search:two',
    displayTitle: '搜索 B',
    kind: WorkspaceBubbleKind.specialPanel,
    specialPanelKind: SpecialPanelKind.search,
  );
  const settings = WorkspaceBubbleItem(
    workspaceId: 'settings',
    displayTitle: '设置',
    kind: WorkspaceBubbleKind.specialPanel,
    specialPanelKind: SpecialPanelKind.settings,
  );

  group('workspaceInstanceOrdinal', () {
    test('多个同类特殊面板按打开顺序编号，单例不编号', () {
      final all = [firstSearch, secondSearch, settings];
      expect(workspaceInstanceOrdinal(firstSearch, all), 1);
      expect(workspaceInstanceOrdinal(secondSearch, all), 2);
      expect(workspaceInstanceOrdinal(settings, all), isNull);
    });

    test('同一画师才有实例序号，不同画师互不干扰', () {
      const artistA = WorkspaceBubbleItem(
        workspaceId: 'artist:1',
        displayTitle: '画师 A',
        kind: WorkspaceBubbleKind.artist,
        artistId: 'a',
      );
      const artistASecond = WorkspaceBubbleItem(
        workspaceId: 'artist:2',
        displayTitle: '画师 A 的另一个页',
        kind: WorkspaceBubbleKind.artist,
        artistId: 'a',
      );
      const artistB = WorkspaceBubbleItem(
        workspaceId: 'artist:3',
        displayTitle: '画师 B',
        kind: WorkspaceBubbleKind.artist,
        artistId: 'b',
      );
      final all = [artistA, artistASecond, artistB];
      expect(workspaceInstanceOrdinal(artistA, all), 1);
      expect(workspaceInstanceOrdinal(artistASecond, all), 2);
      expect(workspaceInstanceOrdinal(artistB, all), isNull);
    });

    test('同自定义类型编号，不同自定义类型不编号', () {
      const catalog = WorkspaceBubbleItem(
        workspaceId: 'catalog:1',
        displayTitle: '目录 1',
        kind: WorkspaceBubbleKind.custom,
        customKind: 'pawchive_creator_catalog',
      );
      const catalog2 = WorkspaceBubbleItem(
        workspaceId: 'catalog:2',
        displayTitle: '目录 2',
        kind: WorkspaceBubbleKind.custom,
        customKind: 'pawchive_creator_catalog',
      );
      const reader = WorkspaceBubbleItem(
        workspaceId: 'reader:1',
        displayTitle: '阅读器',
        kind: WorkspaceBubbleKind.custom,
        customKind: 'rossi_reader',
      );
      final all = [catalog, catalog2, reader];
      expect(workspaceInstanceOrdinal(catalog, all), 1);
      expect(workspaceInstanceOrdinal(catalog2, all), 2);
      expect(workspaceInstanceOrdinal(reader, all), isNull);
    });
  });

  testWidgets('气泡瓦片与折叠头像都显示实例序号角标', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Row(
            children: [
              WorkspaceBubbleTile(
                workspace: secondSearch,
                selected: false,
                instanceOrdinal: 2,
                onTap: () {},
              ),
              WorkspaceBubbleAvatar(
                workspace: secondSearch,
                selected: false,
                size: 32,
                instanceOrdinal: 2,
              ),
            ],
          ),
        ),
      ),
    );

    expect(find.text('2'), findsNWidgets(2));
  });

  testWidgets('特殊面板有首图时优先显示图片', (tester) async {
    const item = WorkspaceBubbleItem(
      workspaceId: 'search:image',
      displayTitle: '搜索',
      kind: WorkspaceBubbleKind.specialPanel,
      specialPanelKind: SpecialPanelKind.search,
      avatarUrl: 'https://example.com/thumb.jpg',
    );
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: WorkspaceBubbleAvatar(
            workspace: item,
            selected: false,
            size: 40,
            imageBuilder: (context, url, fit) =>
                const SizedBox.expand(key: ValueKey('avatar-image')),
          ),
        ),
      ),
    );

    expect(find.byKey(const ValueKey('avatar-image')), findsOneWidget);
  });
}
