import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/src/venire_settings_section.dart';

/// 设置一级分类的搜索索引描述（含下属二级分组）。
@immutable
class VenireSettingSearchCategory<T> {
  const VenireSettingSearchCategory({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.icon,
    this.keywords = const <String>[],
    this.sections = const <VenireSettingSectionSpec>[],
  });

  final T id;
  final String title;
  final String subtitle;
  final IconData icon;
  final List<String> keywords;
  final List<VenireSettingSectionSpec> sections;
}

/// 单个具体设置项（例如 Schema 字段或独立开关）的搜索索引描述。
@immutable
class VenireSettingSearchFieldItem<T> {
  const VenireSettingSearchFieldItem({
    required this.categoryId,
    required this.entryId,
    required this.title,
    this.subtitle = '',
    this.keywords = const <String>[],
    this.sectionId,
  });

  final T categoryId;
  final String entryId;
  final String title;
  final String subtitle;
  final List<String> keywords;
  final String? sectionId;
}

/// 统一的设置搜索命中结果（支持直达一级分类、二级分组或具体设置字段）。
@immutable
class VenireSettingSearchHit<T> {
  const VenireSettingSearchHit({
    required this.categoryId,
    required this.categoryTitle,
    required this.categoryIcon,
    required this.title,
    required this.description,
    required this.score,
    this.sectionId,
    this.sectionTitle,
    this.entryId,
    this.matchedKeyword,
    this.isFieldHit = false,
  });

  final T categoryId;
  final String categoryTitle;
  final IconData categoryIcon;
  final String title;
  final String description;
  final int score;
  final String? sectionId;
  final String? sectionTitle;
  final String? entryId;
  final String? matchedKeyword;
  final bool isFieldHit;
}

/// 统一设置搜索引擎：同时检索一级分类、精选主题词条、页内二级分组与具体设置字段，
/// 支持多词空格分词匹配与相关度排序，返回可直达目标分组/字段的 [VenireSettingSearchHit] 列表。
class VenireSettingSearchEngine {
  const VenireSettingSearchEngine._();

  static List<String> _tokenize(String query) => query
      .trim()
      .toLowerCase()
      .split(RegExp(r'\s+'))
      .where((t) => t.isNotEmpty)
      .toList(growable: false);

  static bool _allTokensMatch(List<String> tokens, String haystack) =>
      tokens.every(haystack.contains);

  static String? _firstMatchedKeyword(
    List<String> tokens,
    List<String> keywords,
    String titleLower,
  ) {
    if (tokens.every(titleLower.contains)) return null;
    for (final kw in keywords) {
      final lower = kw.toLowerCase();
      if (tokens.any(lower.contains)) return kw;
    }
    return null;
  }

  static List<VenireSettingSearchHit<T>> search<T>({
    required String query,
    required List<VenireSettingSearchCategory<T>> categories,
    List<VenireSettingSearchFieldItem<T>> curatedEntries = const [],
    List<VenireSettingSearchFieldItem<T>> fieldItems = const [],
    int maxFieldHits = 30,
  }) {
    final normalized = query.trim().toLowerCase();
    if (normalized.isEmpty) return const [];
    final tokens = _tokenize(normalized);
    if (tokens.isEmpty) return const [];

    final categoryById = <T, VenireSettingSearchCategory<T>>{
      for (final c in categories) c.id: c,
    };

    final hits = <VenireSettingSearchHit<T>>[];
    final seenSectionKeys = <String>{};
    final seenFieldKeys = <String>{};

    // 1. 精选主题词条（最高优先级，兼容按主题名称/关键词精准搜索）
    for (final item in curatedEntries) {
      final cat = categoryById[item.categoryId];
      if (cat == null) continue;
      final titleLower = item.title.toLowerCase();
      final haystack =
          '$titleLower ${item.subtitle.toLowerCase()} ${item.keywords.join(' ').toLowerCase()} ${cat.title.toLowerCase()}';
      if (!_allTokensMatch(tokens, haystack)) continue;
      final score = titleLower == normalized
          ? 120
          : titleLower.startsWith(normalized)
          ? 110
          : titleLower.contains(normalized)
          ? 100
          : 82;
      hits.add(
        VenireSettingSearchHit<T>(
          categoryId: cat.id,
          categoryTitle: cat.title,
          categoryIcon: cat.icon,
          title: item.title,
          description: item.subtitle,
          sectionId: item.sectionId,
          entryId: item.entryId.isNotEmpty ? item.entryId : null,
          matchedKeyword: _firstMatchedKeyword(
            tokens,
            item.keywords,
            titleLower,
          ),
          score: score,
        ),
      );
      if (item.sectionId != null && item.sectionId!.isNotEmpty) {
        seenSectionKeys.add('${cat.id}::${item.sectionId}');
      }
    }

    // 2. 页内二级分组（支持直接滚动到对应分组锚点并脉冲高亮）
    for (final cat in categories) {
      for (final section in cat.sections) {
        if (!section.matchesQuery(normalized)) continue;
        final dedupeKey = '${cat.id}::${section.id}';
        if (!seenSectionKeys.add(dedupeKey)) continue;
        final titleLower = section.title.toLowerCase();
        final score = titleLower == normalized
            ? 108
            : titleLower.contains(normalized)
            ? 92
            : 76;
        hits.add(
          VenireSettingSearchHit<T>(
            categoryId: cat.id,
            categoryTitle: cat.title,
            categoryIcon: section.icon ?? cat.icon,
            title: section.title,
            description: section.subtitle.isNotEmpty
                ? section.subtitle
                : cat.subtitle,
            sectionId: section.id,
            sectionTitle: section.title,
            matchedKeyword: section.matchedKeyword(normalized),
            score: score,
          ),
        );
      }
    }

    // 3. 一级分类本身（若尚未被该分类的精选词条命中，补充直达入口）
    final hitCategories = hits.map((h) => h.categoryId).toSet();
    for (final cat in categories) {
      final titleLower = cat.title.toLowerCase();
      final haystack =
          '$titleLower ${cat.subtitle.toLowerCase()} ${cat.keywords.join(' ').toLowerCase()}';
      if (!_allTokensMatch(tokens, haystack)) continue;
      if (hitCategories.contains(cat.id) && !titleLower.contains(normalized)) {
        continue;
      }
      final score = titleLower == normalized
          ? 115
          : titleLower.contains(normalized)
          ? 96
          : 72;
      hits.add(
        VenireSettingSearchHit<T>(
          categoryId: cat.id,
          categoryTitle: cat.title,
          categoryIcon: cat.icon,
          title: cat.title,
          description: cat.subtitle,
          matchedKeyword: _firstMatchedKeyword(
            tokens,
            cat.keywords,
            titleLower,
          ),
          score: score,
        ),
      );
    }

    // 4. 具体设置字段（如 Schema 全量字段，点击可直达并自动展开定位）
    var fieldCount = 0;
    for (final field in fieldItems) {
      if (fieldCount >= maxFieldHits) break;
      final cat = categoryById[field.categoryId];
      if (cat == null) continue;
      final titleLower = field.title.toLowerCase();
      final entryLower = field.entryId.toLowerCase();
      final haystack =
          '$titleLower $entryLower ${field.subtitle.toLowerCase()} ${field.keywords.join(' ').toLowerCase()}';
      if (!_allTokensMatch(tokens, haystack)) continue;
      final dedupeKey = '${cat.id}::${field.entryId}';
      if (!seenFieldKeys.add(dedupeKey)) continue;
      fieldCount++;
      final score = titleLower == normalized || entryLower == normalized
          ? 88
          : titleLower.contains(normalized)
          ? 64
          : 48;
      hits.add(
        VenireSettingSearchHit<T>(
          categoryId: cat.id,
          categoryTitle: cat.title,
          categoryIcon: cat.icon,
          title: field.title,
          description: field.subtitle.isNotEmpty
              ? field.subtitle
              : field.entryId,
          sectionId: field.sectionId,
          entryId: field.entryId,
          matchedKeyword: entryLower.contains(normalized)
              ? field.entryId
              : _firstMatchedKeyword(tokens, field.keywords, titleLower),
          score: score,
          isFieldHit: true,
        ),
      );
    }

    hits.sort((a, b) => b.score.compareTo(a.score));
    return hits;
  }
}

/// 统一 MD3 Expressive 胶囊设置搜索栏。
class VenireSettingSearchBar extends StatelessWidget {
  const VenireSettingSearchBar({
    super.key,
    required this.controller,
    required this.query,
    required this.hintText,
    required this.onChanged,
    this.onClear,
    this.onSubmitted,
    this.clearTooltip = 'Clear',
    this.searchKey,
  });

  final TextEditingController controller;
  final String query;
  final String hintText;
  final ValueChanged<String> onChanged;
  final VoidCallback? onClear;
  final ValueChanged<String>? onSubmitted;
  final String clearTooltip;
  final Key? searchKey;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return SearchBar(
      key: searchKey,
      controller: controller,
      onChanged: onChanged,
      onSubmitted: onSubmitted,
      hintText: hintText,
      constraints: const BoxConstraints(minHeight: 42, maxHeight: 42),
      elevation: const WidgetStatePropertyAll(0),
      backgroundColor: WidgetStatePropertyAll(scheme.surfaceContainerHigh),
      textStyle: WidgetStatePropertyAll(Theme.of(context).textTheme.bodyMedium),
      leading: Icon(
        Icons.search_rounded,
        size: 18,
        color: scheme.onSurfaceVariant,
      ),
      trailing: [
        if (query.isNotEmpty)
          IconButton(
            tooltip: clearTooltip,
            onPressed: () {
              controller.clear();
              onChanged('');
              onClear?.call();
            },
            icon: const Icon(Icons.close_rounded, size: 16),
          ),
      ],
    );
  }
}

/// 统一设置搜索结果列表：支持分组徽标、命中关键词胶囊与直达回调。
class VenireSettingSearchResultsList<T> extends StatelessWidget {
  const VenireSettingSearchResultsList({
    super.key,
    required this.hits,
    required this.emptyText,
    required this.onSelectHit,
    this.listKey,
    this.itemKeyBuilder,
    this.listPadding = const EdgeInsets.fromLTRB(16, 4, 16, 96),
  });

  final List<VenireSettingSearchHit<T>> hits;
  final String emptyText;
  final ValueChanged<VenireSettingSearchHit<T>> onSelectHit;
  final Key? listKey;
  final Key Function(VenireSettingSearchHit<T> hit, int index)? itemKeyBuilder;
  final EdgeInsetsGeometry listPadding;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final theme = Theme.of(context);
    return M3EList.scrollable(
      key: listKey,
      listPadding: listPadding,
      itemCount: hits.length,
      emptyBuilder: Padding(
        padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 24),
        child: Text(
          emptyText,
          style: TextStyle(color: scheme.onSurfaceVariant),
        ),
      ),
      onTap: (idx) => onSelectHit(hits[idx]),
      itemBuilder: (context, idx) {
        final hit = hits[idx];
        final subtitleParts = <String>[
          if (hit.sectionTitle != null &&
              hit.sectionTitle!.isNotEmpty &&
              hit.sectionTitle != hit.title)
            hit.sectionTitle!,
          if (hit.description.isNotEmpty) hit.description,
        ];
        return M3EListItem(
          key: itemKeyBuilder?.call(hit, idx),
          leading: Icon(
            hit.isFieldHit ? Icons.tune_rounded : hit.categoryIcon,
            size: 20,
          ),
          headline: hit.title,
          supportingText: subtitleParts.join(' · '),
          trailing: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                hit.categoryTitle,
                style: theme.textTheme.labelSmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w600,
                ),
              ),
              if (hit.matchedKeyword case final kw? when kw.isNotEmpty) ...[
                const SizedBox(height: 3),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 1.5,
                  ),
                  decoration: ShapeDecoration(
                    color: scheme.tertiaryContainer,
                    shape: const StadiumBorder(),
                  ),
                  child: Text(
                    kw,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.labelSmall?.copyWith(
                      fontSize: 10,
                      color: scheme.onTertiaryContainer,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ],
          ),
        );
      },
    );
  }
}
