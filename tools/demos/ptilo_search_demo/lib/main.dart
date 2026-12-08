// Ptilo 搜索界面精简 demo：一行搜索栏 + 一行上下文条，能力由 SiteProfile 声明。
// 纯假数据，不依赖 vendor/ptilo；UI 组件统一走 venire_design_system。
import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() => runApp(const DemoApp());

class DemoApp extends StatelessWidget {
  const DemoApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Ptilo Search Demo',
        debugShowCheckedModeBanner: false,
        theme: VenireTheme.build(brightness: Brightness.light),
        darkTheme: VenireTheme.build(brightness: Brightness.dark),
        home: const SearchDemoPage(),
      );
}

// ───────────── 站点能力描述 ─────────────

enum SearchMode { artwork, artist, novel }

enum MediaLens { all, illust, manga, ugoira, novel }

enum QueryType { smart, tag, keyword, id }

class FilterSpec {
  const FilterSpec(this.id, this.label, this.options, {this.group = '常用'});
  final String id;
  final String label;
  final List<String> options; // 第一个视为默认值
  final String group;
}

class SiteProfile {
  const SiteProfile({
    required this.id,
    required this.name,
    required this.icon,
    required this.modes,
    required this.lenses,
    required this.queryTypes,
    required this.filters,
    this.supportsPresets = true,
    this.warning,
  });
  final String id;
  final String name;
  final IconData icon;
  final List<SearchMode> modes;
  final List<MediaLens> lenses;
  final List<QueryType> queryTypes;
  final List<FilterSpec> filters;
  final bool supportsPresets;
  final String? warning;
}

const _pixivFilters = [
  FilterSpec('sort', '排序', ['最新', '最旧', '热门']),
  FilterSpec('match', '匹配', ['部分一致', '完全一致', '标题说明']),
  FilterSpec('date', '时间', ['不限', '一天内', '一周内', '一月内', '一年内']),
  FilterSpec('bookmark', '收藏数', ['不限', '100+', '500+', '1000+', '5000+'],
      group: '热度与时间'),
  FilterSpec('ratio', '比例', ['不限', '横图', '竖图', '方图'], group: '画质与净化'),
  FilterSpec('ai', 'AI 作品', ['显示', '隐藏'], group: '画质与净化'),
  FilterSpec('r18', '分级', ['全年龄', '包含 R-18', '仅 R-18'], group: '画质与净化'),
];

const _booruFilters = [
  FilterSpec('sort', '排序', ['最新', '评分', '收藏']),
  FilterSpec('rating', '分级', ['不限', 'safe', 'questionable', 'explicit']),
  FilterSpec('score', '最低评分', ['不限', '10+', '50+', '100+'], group: '热度与时间'),
];

const sites = <SiteProfile>[
  SiteProfile(
    id: 'pixiv',
    name: 'Pixiv',
    icon: Icons.palette_outlined,
    modes: SearchMode.values,
    lenses: MediaLens.values,
    queryTypes: QueryType.values,
    filters: _pixivFilters,
  ),
  SiteProfile(
    id: 'danbooru',
    name: 'Danbooru',
    icon: Icons.public_rounded,
    modes: [SearchMode.artwork],
    lenses: [MediaLens.all, MediaLens.illust, MediaLens.ugoira],
    queryTypes: [QueryType.tag, QueryType.id],
    filters: _booruFilters,
    warning: 'Danbooru 匿名最多同时 2 个标签',
  ),
  SiteProfile(
    id: 'all',
    name: '跨源统一',
    icon: Icons.hub_outlined,
    modes: [SearchMode.artwork],
    lenses: [MediaLens.all],
    queryTypes: [QueryType.tag],
    filters: [
      FilterSpec('sort', '排序', ['最新', '热门']),
      FilterSpec('dedupe', 'MD5 去重', ['开启', '关闭']),
    ],
    supportsPresets: false,
    warning: '跨源模式下各站点只应用共有筛选',
  ),
];

String lensLabel(MediaLens l) => const {
      MediaLens.all: '全部',
      MediaLens.illust: '插画',
      MediaLens.manga: '漫画',
      MediaLens.ugoira: '动图',
      MediaLens.novel: '小说',
    }[l]!;
String typeLabel(QueryType t) => const {
      QueryType.smart: '智能',
      QueryType.tag: '标签',
      QueryType.keyword: '关键词',
      QueryType.id: 'ID',
    }[t]!;

// ───────────── 页面 ─────────────

class SearchDemoPage extends StatefulWidget {
  const SearchDemoPage({super.key});
  @override
  State<SearchDemoPage> createState() => _SearchDemoPageState();
}

class _SearchDemoPageState extends State<SearchDemoPage> {
  SiteProfile site = sites.first;
  SearchMode mode = SearchMode.artwork;
  MediaLens lens = MediaLens.all;
  QueryType qtype = QueryType.smart;
  final Map<String, String> filters = {};
  final query = TextEditingController(text: '初音ミク 風景');
  bool localTab = false;

  List<String> get chips =>
      query.text.split(RegExp(r'\s+')).where((e) => e.isNotEmpty).toList();

  void switchSite(SiteProfile next) => setState(() {
        site = next;
        if (!next.modes.contains(mode)) mode = next.modes.first;
        if (!next.lenses.contains(lens)) lens = next.lenses.first;
        if (!next.queryTypes.contains(qtype)) qtype = next.queryTypes.first;
        final ids = next.filters.map((f) => f.id).toSet();
        filters.removeWhere((k, _) => !ids.contains(k));
      });

  @override
  void dispose() {
    query.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final w = MediaQuery.sizeOf(context).width;
    final compact = w < 600;
    final pad = compact ? 12.0 : 24.0;
    return Scaffold(
      body: SafeArea(
        child: CustomScrollView(slivers: [
          PinnedHeaderSliver(
            child: ColoredBox(
              color: Theme.of(context).colorScheme.surface,
              child: Padding(
                padding: EdgeInsets.fromLTRB(pad, 8, pad, 8),
                child: Column(children: [
                  _topRow(compact),
                  if (!localTab) ...[
                    const SizedBox(height: 8),
                    _searchRow(compact),
                    const SizedBox(height: 8),
                    _contextStrip(),
                    if (site.warning != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: VenireStatusBanner(
                          title: site.warning!,
                          icon: Icons.info_outline_rounded,
                          tone: VenireTone.tertiary,
                        ),
                      ),
                  ],
                ]),
              ),
            ),
          ),
          SliverPadding(
            padding: EdgeInsets.all(pad),
            sliver: localTab ? _localPlaceholder() : _results(w),
          ),
        ]),
      ),
    );
  }

  // 第 0 行：搜索/本地 + 气泡操作
  Widget _topRow(bool compact) => Row(children: [
        VenireSelectablePill(
          selected: !localTab,
          label: '搜索',
          icon: Icons.search_rounded,
          onTap: () => setState(() => localTab = false),
        ),
        const SizedBox(width: 6),
        VenireSelectablePill(
          selected: localTab,
          label: '本地',
          icon: Icons.inventory_2_outlined,
          onTap: () => setState(() => localTab = true),
        ),
        const Spacer(),
        IconButton(
            tooltip: '弹出为气泡',
            onPressed: () {},
            icon: const Icon(Icons.open_in_new_rounded)),
        if (!compact)
          IconButton(
              tooltip: '小组件看板',
              onPressed: () {},
              icon: const Icon(Icons.dashboard_outlined)),
      ]);

  // 第 1 行：[站点胶囊] [输入框] [筛选] [⋯]
  Widget _searchRow(bool compact) {
    final scheme = Theme.of(context).colorScheme;
    final active = filters.length;
    return SizedBox(
      height: 52,
      child: Row(children: [
        Expanded(
          child: Material(
            color: scheme.surfaceContainerHigh,
            shape: VenireShapes.pillShape,
            clipBehavior: Clip.antiAlias,
            child: Row(children: [
              const SizedBox(width: 6),
              _sitePill(compact),
              const SizedBox(width: 4),
              Expanded(
                child: TextField(
                  controller: query,
                  onChanged: (_) => setState(() {}),
                  textInputAction: TextInputAction.search,
                  decoration: InputDecoration(
                    border: InputBorder.none,
                    hintText: '搜索 ${site.name} · ${typeLabel(qtype)}',
                  ),
                ),
              ),
              if (query.text.isNotEmpty)
                IconButton(
                  tooltip: '清空',
                  onPressed: () => setState(query.clear),
                  icon: const Icon(Icons.close_rounded, size: 18),
                ),
            ]),
          ),
        ),
        const SizedBox(width: 6),
        Badge(
          isLabelVisible: active > 0,
          label: Text('$active'),
          child: IconButton.filledTonal(
            tooltip: '筛选',
            onPressed: _openFilterSheet,
            icon: const Icon(Icons.tune_rounded),
          ),
        ),
        VenireMoreMenuButton(
          tooltip: '更多搜索工具',
          itemsBuilder: (_) => [
            if (site.supportsPresets)
              VenireMoreMenuItem(
                label: '保存为预设',
                icon: Icons.bookmark_add_outlined,
                onPressed: chips.isEmpty ? null : () => _toast('已保存为预设'),
              ),
            VenireMoreMenuItem(
                label: '本地采集池',
                icon: Icons.inventory_outlined,
                onPressed: () => _toast('本地采集池')),
            VenireMoreMenuItem(
                label: '图源显隐',
                icon: Icons.visibility_outlined,
                onPressed: () => _toast('图源显隐')),
            VenireMoreMenuItem(
                label: '标签工作台',
                icon: Icons.sell_outlined,
                onPressed: () => _toast('标签工作台')),
            VenireMoreMenuItem(
                label: '关注与订阅',
                icon: Icons.notifications_outlined,
                onPressed: () => _toast('关注与订阅')),
          ],
        ),
      ]),
    );
  }

  // 站点 + 查询类型合并到一个胶囊菜单
  Widget _sitePill(bool compact) => VenireMoreMenuButton(
        tooltip: '站点与输入类型',
        size: 40,
        itemsBuilder: (_) => [
          for (final (i, s) in sites.indexed)
            VenireMoreMenuItem(
              sectionTitle: i == 0 ? '站点' : null,
              label: s.name,
              icon: s.icon,
              checked: s == site,
              onPressed: () => switchSite(s),
            ),
          for (final (i, t) in site.queryTypes.indexed)
            VenireMoreMenuItem(
              dividerBefore: i == 0,
              sectionTitle: i == 0 ? '输入类型' : null,
              label: typeLabel(t),
              checked: t == qtype,
              onPressed: () => setState(() => qtype = t),
            ),
        ],
        child: VenireBadge(
          label: compact ? typeLabel(qtype) : '${site.name} · ${typeLabel(qtype)}',
          icon: site.icon,
          tone: VenireTone.secondary,
        ),
      );

  // 第 2 行：模式·媒体合并 + 标签 + 已启用筛选（横滑）
  Widget _contextStrip() {
    final scheme = Theme.of(context).colorScheme;
    final entries = <(String, VoidCallback, bool)>[
      if (site.modes.contains(SearchMode.artwork))
        for (final l in site.lenses.where((l) => l != MediaLens.novel))
          (
            lensLabel(l),
            () => setState(() {
                  mode = SearchMode.artwork;
                  lens = l;
                }),
            mode == SearchMode.artwork && lens == l
          ),
      if (site.modes.contains(SearchMode.novel))
        ('小说', () => setState(() => mode = SearchMode.novel), mode == SearchMode.novel),
      if (site.modes.contains(SearchMode.artist))
        ('画师', () => setState(() => mode = SearchMode.artist), mode == SearchMode.artist),
    ];
    return SizedBox(
      height: 40,
      child: ListView(scrollDirection: Axis.horizontal, children: [
        for (final (label, onTap, sel) in entries) ...[
          Center(child: VenireSelectablePill(selected: sel, label: label, onTap: onTap)),
          const SizedBox(width: 8),
        ],
        if (chips.isNotEmpty || filters.isNotEmpty)
          VerticalDivider(width: 20, indent: 8, endIndent: 8, color: scheme.outlineVariant),
        for (final c in chips) ...[
          Center(
            child: VenireSelectablePill(
              selected: false,
              label: '#$c',
              trailing: const Icon(Icons.close_rounded, size: 16),
              onTap: () => setState(() => query.text = chips.where((e) => e != c).join(' ')),
            ),
          ),
          const SizedBox(width: 8),
        ],
        for (final e in filters.entries) ...[
          Center(
            child: VenireSelectablePill(
              selected: true,
              icon: Icons.tune_rounded,
              label: '${site.filters.firstWhere((f) => f.id == e.key).label}: ${e.value}',
              selectedColor: scheme.tertiaryContainer,
              selectedForegroundColor: scheme.onTertiaryContainer,
              trailing: const Icon(Icons.close_rounded, size: 16),
              onTap: () => setState(() => filters.remove(e.key)),
            ),
          ),
          const SizedBox(width: 8),
        ],
      ]),
    );
  }

  // 筛选面板：按 FilterSpec.group 分组成 Venire 表面卡片
  void _openFilterSheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(builder: (ctx, setSheet) {
        final groups = <String, List<FilterSpec>>{};
        for (final f in site.filters) {
          groups.putIfAbsent(f.group, () => []).add(f);
        }
        void pick(FilterSpec f, String v) {
          setState(() => v == f.options.first ? filters.remove(f.id) : filters[f.id] = v);
          setSheet(() {});
        }

        return DraggableScrollableSheet(
          expand: false,
          initialChildSize: .65,
          builder: (ctx, sc) => ListView(
              controller: sc,
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
              children: [
                VenireSectionHeader(
                  title: '${site.name} 筛选',
                  icon: Icons.tune_rounded,
                  trailing: TextButton(
                    onPressed: () {
                      setState(filters.clear);
                      setSheet(() {});
                    },
                    child: const Text('重置'),
                  ),
                ),
                for (final g in groups.entries)
                  VenireSurfaceCard(
                    margin: const EdgeInsets.only(top: 12),
                    padding: const EdgeInsets.all(16),
                    pressFeedback: false,
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(g.key, style: Theme.of(ctx).textTheme.titleMedium),
                      for (final f in g.value) ...[
                        Padding(
                          padding: const EdgeInsets.only(top: 12, bottom: 6),
                          child: Text(f.label, style: Theme.of(ctx).textTheme.labelMedium),
                        ),
                        Wrap(spacing: 8, runSpacing: 8, children: [
                          for (final o in f.options)
                            VenireSelectablePill(
                              selected: (filters[f.id] ?? f.options.first) == o,
                              label: o,
                              onTap: () => pick(f, o),
                            ),
                        ]),
                      ],
                    ]),
                  ),
                const SizedBox(height: 20),
                FilledButton(
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(56)),
                  onPressed: () => Navigator.pop(ctx),
                  child: const Text('应用'),
                ),
              ]),
        );
      }),
    );
  }

  // 假结果：VenireSurfaceCard + Venire 瀑布流
  Widget _results(double w) {
    final scheme = Theme.of(context).colorScheme;
    if (mode == SearchMode.artist || mode == SearchMode.novel) {
      return SliverList.separated(
        itemCount: 12,
        separatorBuilder: (_, _) => const SizedBox(height: 8),
        itemBuilder: (_, i) => VenireSurfaceCard(
          onTap: () => _toast('条目 #${i + 1}'),
          child: Row(children: [
            CircleAvatar(backgroundColor: scheme.primaryContainer, child: Text('${i + 1}')),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(mode == SearchMode.artist ? '画师 #${i + 1}' : '小说标题 #${i + 1}',
                    style: Theme.of(context).textTheme.titleMedium),
                Text('${site.name} · ${chips.join(' ')}',
                    style: Theme.of(context).textTheme.bodySmall),
              ]),
            ),
          ]),
        ),
      );
    }
    final cols = (w / 190).floor().clamp(2, 8);
    return VenireSliverMasonryGrid<int>(
      items: List.generate(40, (i) => i),
      columnCount: cols,
      itemBuilder: (context, i, _) => AspectRatio(
        aspectRatio: i % 3 == 0 ? .7 : .9,
        child: VenireSurfaceCard(
          variant: VenireSurfaceVariant.filled,
          padding: const EdgeInsets.all(12),
          onTap: () => _toast('${lensLabel(lens)} #${i + 1}'),
          child: Align(
            alignment: Alignment.bottomLeft,
            child: VenireBadge(label: '${lensLabel(lens)} #${i + 1}', compact: true),
          ),
        ),
      ),
    );
  }

  Widget _localPlaceholder() => const SliverToBoxAdapter(
        child: Padding(
          padding: EdgeInsets.only(top: 80),
          child: VenireEmptyState(
            icon: Icons.inventory_2_outlined,
            title: '本地榜单 / 预设看板',
            subtitle: 'demo 未实现',
          ),
        ),
      );

  void _toast(String s) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        behavior: SnackBarBehavior.floating,
        content: Text('打开：$s'),
      ));
}
