import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

/// 页内二级分组（或关键设置块）的元数据描述：
/// 既供侧栏可折叠子树展示与搜索直达匹配，也供页内 Scroll Spy 与吸顶目录胶囊同步。
@immutable
class VenireSettingSectionSpec {
  const VenireSettingSectionSpec({
    required this.id,
    required this.title,
    this.subtitle = '',
    this.keywords = const <String>[],
    this.icon,
    this.iconToken,
  });

  final String id;
  final String title;
  final String subtitle;
  final List<String> keywords;

  /// 标准 Flutter [IconData] 图标（供 Ptilo / Unified 等直接使用）。
  final IconData? icon;

  /// 可选自定义图标令牌（如 Rossi 的 `Glyph`），通过 `iconBuilder` 渲染。
  final Object? iconToken;

  bool matchesQuery(String normalizedQuery) {
    final q = normalizedQuery.trim().toLowerCase();
    if (q.isEmpty) return true;
    final tokens = q.split(RegExp(r'\s+')).where((t) => t.isNotEmpty).toList();
    if (tokens.isEmpty) return true;
    final haystack =
        '${title.toLowerCase()} ${subtitle.toLowerCase()} ${keywords.join(' ').toLowerCase()} ${id.toLowerCase()}';
    return tokens.every(haystack.contains);
  }

  /// 返回命中的首个具体设置项关键词（若查询直接命中标题则返回 null，供搜索结果徽标提示）。
  String? matchedKeyword(String normalizedQuery) {
    final q = normalizedQuery.trim().toLowerCase();
    if (q.isEmpty) return null;
    if (title.toLowerCase().contains(q)) return null;
    for (final keyword in keywords) {
      if (keyword.toLowerCase().contains(q)) return keyword;
    }
    if (subtitle.toLowerCase().contains(q)) return subtitle;
    return null;
  }

  VenireSettingSectionSpec copyWith({
    String? id,
    String? title,
    String? subtitle,
    List<String>? keywords,
    IconData? icon,
    Object? iconToken,
  }) {
    return VenireSettingSectionSpec(
      id: id ?? this.id,
      title: title ?? this.title,
      subtitle: subtitle ?? this.subtitle,
      keywords: keywords ?? this.keywords,
      icon: icon ?? this.icon,
      iconToken: iconToken ?? this.iconToken,
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VenireSettingSectionSpec &&
          other.id == id &&
          other.title == title &&
          other.subtitle == subtitle &&
          listEquals(other.keywords, keywords) &&
          other.icon == icon &&
          other.iconToken == iconToken;

  @override
  int get hashCode => Object.hash(
    id,
    title,
    subtitle,
    Object.hashAll(keywords),
    icon,
    iconToken,
  );
}

/// 跨双栏/单栏的页内分组同步桥：
/// 右侧详情页通过它把 `scroll_spy` 算出的当前主分组与页内已挂载分组列表回写给左侧可折叠侧栏树。
class VenireSettingDetailBridge {
  VenireSettingDetailBridge();

  final Map<String, ValueNotifier<String?>> _activeSectionByPage = {};
  final Map<String, ValueNotifier<List<VenireSettingSectionSpec>>>
  _sectionsByPage = {};

  ValueNotifier<String?> activeSectionNotifier(String pageId) =>
      _activeSectionByPage.putIfAbsent(
        pageId,
        () => ValueNotifier<String?>(null),
      );

  ValueNotifier<List<VenireSettingSectionSpec>> sectionsNotifier(
    String pageId,
  ) => _sectionsByPage.putIfAbsent(
    pageId,
    () => ValueNotifier<List<VenireSettingSectionSpec>>(const []),
  );

  void updateActiveSection(String pageId, String? sectionId) {
    final notifier = activeSectionNotifier(pageId);
    if (notifier.value != sectionId) {
      notifier.value = sectionId;
    }
  }

  void updateSections(String pageId, List<VenireSettingSectionSpec> sections) {
    final notifier = sectionsNotifier(pageId);
    if (!listEquals(notifier.value, sections)) {
      notifier.value = List<VenireSettingSectionSpec>.unmodifiable(sections);
    }
  }

  void dispose() {
    for (final notifier in _activeSectionByPage.values) {
      notifier.dispose();
    }
    for (final notifier in _sectionsByPage.values) {
      notifier.dispose();
    }
    _activeSectionByPage.clear();
    _sectionsByPage.clear();
  }
}

/// 双栏详情页作用域：携带 [pageId]、预设 [declaredSections] 与 [bridge]，
/// 使页内 `scroll_spy` 能将当前阅读分组实时同步回左侧可折叠子树。
class VenireSettingDetailScope extends InheritedWidget {
  const VenireSettingDetailScope({
    super.key,
    required super.child,
    this.pageId,
    this.declaredSections = const <VenireSettingSectionSpec>[],
    this.bridge,
  });

  final String? pageId;
  final List<VenireSettingSectionSpec> declaredSections;
  final VenireSettingDetailBridge? bridge;

  static bool isEmbedded(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VenireSettingDetailScope>() !=
      null;

  static VenireSettingDetailScope? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VenireSettingDetailScope>();

  @override
  bool updateShouldNotify(VenireSettingDetailScope oldWidget) =>
      oldWidget.pageId != pageId ||
      !listEquals(oldWidget.declaredSections, declaredSections) ||
      oldWidget.bridge != bridge;
}
