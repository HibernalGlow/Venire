import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_search_smart_router.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻原版 `PtiloSearchBar.kt` + `PtiloSearchTypeUi.kt`：
/// - 紧凑单行 Pill（46dp / 48dp）专注输入；
/// - 左侧 6 模式切换胶囊（智能 / 关键词 / 插画ID / 画师ID / 小说ID / 网址跳转）；
/// - 下方独立联想列表 + 智能直达建议胶囊 + 「存为预设」与已选标签 FlowRow。
class PtiloSearchBar extends StatelessWidget {
  const PtiloSearchBar({
    super.key,
    required this.controller,
    required this.queryTextController,
    required this.searchType,
    required this.searchMode,
    required this.isCompact,
    required this.isLoading,
    required this.chips,
    required this.smartSuggestions,
    required this.onSearchTypeChange,
    required this.onDraftChanged,
    required this.onClear,
    required this.onSubmit,
    required this.onRemoveChip,
    required this.onSelectAutocomplete,
    required this.onAppendAutocomplete,
    required this.onSelectSmartSuggestion,
    this.onSavePreset,
    this.showChipTray = true,
    this.trailingAccessory,
  });

  final PtiloWorkspaceController controller;
  final TextEditingController queryTextController;
  final PtiloSearchType searchType;
  final int searchMode;
  final bool isCompact;
  final bool isLoading;
  final List<String> chips;
  final List<PtiloSearchSmartSuggestion> smartSuggestions;
  final ValueChanged<PtiloSearchType> onSearchTypeChange;
  final ValueChanged<String> onDraftChanged;
  final VoidCallback onClear;
  final VoidCallback onSubmit;
  final ValueChanged<String> onRemoveChip;
  final ValueChanged<String> onSelectAutocomplete;
  final ValueChanged<String> onAppendAutocomplete;
  final ValueChanged<PtiloSearchSmartSuggestion> onSelectSmartSuggestion;
  final VoidCallback? onSavePreset;
  final bool showChipTray;
  final Widget? trailingAccessory;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final hasText =
        queryTextController.text.isNotEmpty || controller.searchQuery.isNotEmpty;
    final visibleChips = searchType.supportsTagChips ? chips : const <String>[];
    final shouldShowChipTray =
        showChipTray && (visibleChips.isNotEmpty || onSavePreset != null);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Material(
                color: scheme.surfaceContainerHigh,
                elevation: 1,
                shadowColor: Colors.transparent,
                shape: const StadiumBorder(),
                clipBehavior: Clip.antiAlias,
                child: SizedBox(
                  key: const ValueKey('ptilo_search_bar_face'),
                  height: isCompact ? 46 : 48,
                  child: Padding(
                    padding: const EdgeInsets.only(left: 8, right: 6),
                    child: Row(
                      children: [
                        PtiloSearchTypeSwitcher(
                          selectedType: searchType,
                          onSelectType: onSearchTypeChange,
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: TextField(
                            key: const ValueKey('ptilo_search_input'),
                            controller: queryTextController,
                            style: textTheme.bodyMedium,
                            maxLines: 1,
                            textInputAction: TextInputAction.search,
                            decoration: InputDecoration(
                              isDense: true,
                              border: InputBorder.none,
                              enabledBorder: InputBorder.none,
                              focusedBorder: InputBorder.none,
                              filled: false,
                              contentPadding: const EdgeInsets.symmetric(
                                horizontal: 4,
                                vertical: 10,
                              ),
                              hintText: searchType.placeholderForMode(
                                searchMode,
                              ),
                              hintStyle: textTheme.bodyMedium?.copyWith(
                                color: scheme.onSurfaceVariant.withValues(
                                  alpha: 0.78,
                                ),
                              ),
                            ),
                            onChanged: onDraftChanged,
                            onSubmitted: (_) => onSubmit(),
                          ),
                        ),
                        if (hasText)
                          IconButton(
                            key: const ValueKey('ptilo_search_clear_btn'),
                            tooltip: t.ptilo.clear_search_text,
                            style: IconButton.styleFrom(
                              fixedSize: const Size.square(28),
                              minimumSize: Size.zero,
                              padding: EdgeInsets.zero,
                              visualDensity: VisualDensity.standard,
                              tapTargetSize: MaterialTapTargetSize.padded,
                            ),
                            icon: const Icon(Icons.close_rounded, size: 15),
                            onPressed: onClear,
                          ),
                        const SizedBox(width: 4),
                        FilledButton(
                          key: const ValueKey('ptilo_search_submit_btn'),
                          onPressed: isLoading ? null : onSubmit,
                          style: FilledButton.styleFrom(
                            shape: const StadiumBorder(),
                            padding: EdgeInsets.symmetric(
                              horizontal: isCompact ? 14 : 16,
                            ),
                            minimumSize: Size.zero,
                            fixedSize: const Size.fromHeight(34),
                            visualDensity: VisualDensity.standard,
                            tapTargetSize: MaterialTapTargetSize.padded,
                            textStyle: textTheme.labelLarge?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          child: Text(
                            searchType == PtiloSearchType.urlJump
                                ? t.ptilo.search_go_to
                                : t.ptilo.search,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            if (trailingAccessory != null) ...[
              const SizedBox(width: 8),
              trailingAccessory!,
            ],
          ],
        ),
        if (controller.autocompleteSuggestions.isNotEmpty) ...[
          const SizedBox(height: 6),
          Material(
            color: scheme.surfaceContainerHigh,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: BorderSide(
                color: scheme.outlineVariant.withValues(alpha: 0.32),
              ),
            ),
            clipBehavior: Clip.antiAlias,
            child: ConstrainedBox(
              constraints: BoxConstraints(maxHeight: isCompact ? 200 : 240),
              child: ListView.separated(
                shrinkWrap: true,
                padding: const EdgeInsets.symmetric(vertical: 4),
                itemCount: controller.autocompleteSuggestions.length.clamp(0, 8),
                separatorBuilder: (_, _) => Divider(
                  height: 1,
                  color: scheme.outlineVariant.withValues(alpha: 0.18),
                ),
                itemBuilder: (context, idx) {
                  final suggestion = controller.autocompleteSuggestions[idx];
                  return ListTile(
                    dense: true,
                    visualDensity: VisualDensity.compact,
                    leading: Icon(
                      Icons.tag_rounded,
                      size: 16,
                      color: scheme.primary,
                    ),
                    title: Text(
                      suggestion,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.bodyMedium,
                    ),
                    trailing: IconButton(
                      tooltip: '追加标签',
                      visualDensity: VisualDensity.compact,
                      icon: const Icon(Icons.add_rounded, size: 16),
                      onPressed: () => onAppendAutocomplete(suggestion),
                    ),
                    onTap: () => onSelectAutocomplete(suggestion),
                  );
                },
              ),
            ),
          ),
        ],
        if (smartSuggestions.isNotEmpty) ...[
          const SizedBox(height: 8),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (var i = 0; i < smartSuggestions.length; i++) ...[
                  if (i > 0) const SizedBox(width: 8),
                  _SmartSuggestionCapsule(
                    suggestion: smartSuggestions[i],
                    onTap: () => onSelectSmartSuggestion(smartSuggestions[i]),
                  ),
                ],
              ],
            ),
          ),
        ],
        if (shouldShowChipTray) ...[
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              if (onSavePreset != null)
                ActionChip(
                  key: const ValueKey('ptilo_search_save_preset_chip'),
                  avatar: Icon(
                    Icons.bookmark_add_outlined,
                    size: 15,
                    color: scheme.onPrimaryContainer,
                  ),
                  label: Text(
                    '存为预设',
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.onPrimaryContainer,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  backgroundColor: scheme.primaryContainer,
                  side: BorderSide(
                    color: scheme.primary.withValues(alpha: 0.28),
                  ),
                  shape: const StadiumBorder(),
                  visualDensity: VisualDensity.compact,
                  onPressed: onSavePreset,
                ),
              for (final chip in visibleChips)
                InputChip(
                  label: Text(chip, style: textTheme.labelMedium),
                  backgroundColor: scheme.secondaryContainer,
                  labelStyle: TextStyle(color: scheme.onSecondaryContainer),
                  deleteIconColor: scheme.onSecondaryContainer,
                  side: BorderSide.none,
                  shape: const StadiumBorder(),
                  visualDensity: VisualDensity.compact,
                  onDeleted: () => onRemoveChip(chip),
                ),
            ],
          ),
        ],
      ],
    );
  }
}

/// 1:1 对齐 `PtiloSearchTypeSwitcher`：搜索条最左侧 6 模式胶囊下拉菜单。
class PtiloSearchTypeSwitcher extends StatelessWidget {
  const PtiloSearchTypeSwitcher({
    super.key,
    required this.selectedType,
    required this.onSelectType,
  });

  final PtiloSearchType selectedType;
  final ValueChanged<PtiloSearchType> onSelectType;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return PopupMenuButton<PtiloSearchType>(
      key: const ValueKey('ptilo_search_type_switcher'),
      tooltip: '当前搜索模式: ${selectedType.title}，点击切换模式',
      initialValue: selectedType,
      color: scheme.surfaceContainerHigh,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      onSelected: onSelectType,
      itemBuilder: (context) => [
        for (final type in PtiloSearchType.values)
          PopupMenuItem<PtiloSearchType>(
            value: type,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Icon(
                    type.icon,
                    size: 18,
                    color: type == selectedType
                        ? scheme.primary
                        : scheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Row(
                        children: [
                          Text(
                            type.title,
                            style: textTheme.bodyMedium?.copyWith(
                              fontWeight: type == selectedType
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: type == selectedType
                                  ? scheme.primary
                                  : scheme.onSurface,
                            ),
                          ),
                          if (type == selectedType) ...[
                            const SizedBox(width: 6),
                            Icon(
                              Icons.check_rounded,
                              size: 15,
                              color: scheme.primary,
                            ),
                          ],
                        ],
                      ),
                      Text(
                        type.description,
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ],
      child: Material(
        color: scheme.surfaceBright,
        shape: const StadiumBorder(),
        clipBehavior: Clip.antiAlias,
        child: SizedBox(
          height: 32,
          child: Padding(
            padding: const EdgeInsets.only(left: 8, right: 6),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(selectedType.icon, size: 16, color: scheme.primary),
                const SizedBox(width: 4),
                Text(
                  selectedType.shortLabel,
                  style: textTheme.labelMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                    color: scheme.onSurface,
                  ),
                ),
                const SizedBox(width: 2),
                Icon(
                  Icons.keyboard_arrow_down_rounded,
                  size: 14,
                  color: scheme.onSurfaceVariant,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SmartSuggestionCapsule extends StatelessWidget {
  const _SmartSuggestionCapsule({
    required this.suggestion,
    required this.onTap,
  });

  final PtiloSearchSmartSuggestion suggestion;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.secondaryContainer,
      shape: const StadiumBorder(),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(
          height: 32,
          child: Padding(
            padding: const EdgeInsets.only(left: 10, right: 12),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  suggestion.icon,
                  size: 15,
                  color: scheme.onSecondaryContainer,
                ),
                const SizedBox(width: 6),
                Text(
                  suggestion.label,
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: scheme.onSecondaryContainer,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 1:1 对齐原版 `PtiloAdaptiveSegmentedTabs`（插画 / 画师 / 小说 连接式胶囊组）。
class PtiloSearchModeTabs extends StatelessWidget {
  const PtiloSearchModeTabs({
    super.key,
    required this.selectedMode,
    required this.onSelectMode,
  });

  final int selectedMode;
  final ValueChanged<int> onSelectMode;

  @override
  Widget build(BuildContext context) => M3EButtonGroup(
    type: M3EButtonGroupType.connected,
    size: M3EButtonSize.xs,
    style: M3EButtonStyle.tonal,
    selectedIndex: selectedMode,
    selectionRequired: true,
    onSelectedIndexChanged: (idx) {
      if (idx != null) onSelectMode(idx);
    },
    actions: const [
      M3EButtonGroupAction(
        icon: Icon(Icons.palette_rounded, size: 15),
        label: Text('插画'),
      ),
      M3EButtonGroupAction(
        icon: Icon(Icons.person_rounded, size: 15),
        label: Text('画师'),
      ),
      M3EButtonGroupAction(
        icon: Icon(Icons.menu_book_rounded, size: 15),
        label: Text('小说'),
      ),
    ],
  );
}

/// 1:1 复刻原版 `SharedSearchSourceScopeStrip`：
/// - 第 1 行：图源下拉选择器 + 本地采集池 / 图源显隐 / 标签工作台 / 关注与订阅 AssistChip；
/// - 若已继承 Prisma 外部站点，同时展示可点击站点胶囊与跨源标识；
/// - 第 2 行：媒体类型胶囊筛选（全部 / 插画 / 漫画 / 动图 / 小说）。
class PtiloSearchSourceScopeStrip extends StatelessWidget {
  const PtiloSearchSourceScopeStrip({
    super.key,
    required this.controller,
    this.onOpenLocalPools,
    this.onOpenVisibilitySettings,
    required this.onOpenTagWorkspace,
    required this.onOpenSubscriptions,
    this.showExternalOverview = true,
    this.showMediaFilter = true,
  });

  final PtiloWorkspaceController controller;
  final VoidCallback? onOpenLocalPools;
  final VoidCallback? onOpenVisibilitySettings;
  final VoidCallback onOpenTagWorkspace;
  final VoidCallback onOpenSubscriptions;
  final bool showExternalOverview;
  final bool showMediaFilter;

  String _activeSourceLabel() {
    if (controller.activeSearchSourceId == 'pixiv') return 'Pixiv';
    if (controller.activeSearchSourceId == 'all_prisma') return '跨源统一';
    for (final s in controller.enabledExternalSources) {
      if (s.descriptor.id == controller.activeSearchSourceId) {
        return s.descriptor.displayName;
      }
    }
    return 'Pixiv';
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final hasExternal = controller.inheritedExternalSources.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              PopupMenuButton<String>(
                key: const ValueKey('ptilo_source_selector_dropdown'),
                tooltip: '切换搜索图源',
                color: scheme.surfaceContainerHigh,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(18),
                ),
                onSelected: controller.selectSearchSource,
                itemBuilder: (context) => [
                  PopupMenuItem<String>(
                    value: 'pixiv',
                    child: Text(
                      controller.activeSearchSourceId == 'pixiv'
                          ? '✓ Pixiv'
                          : 'Pixiv',
                      style: TextStyle(
                        fontWeight: controller.activeSearchSourceId == 'pixiv'
                            ? FontWeight.w700
                            : FontWeight.w400,
                      ),
                    ),
                  ),
                  if (hasExternal) ...[
                    PopupMenuItem<String>(
                      value: 'all_prisma',
                      child: Text(
                        controller.activeSearchSourceId == 'all_prisma'
                            ? '✓ 跨源统一（全部启用）'
                            : '跨源统一（全部启用）',
                        style: TextStyle(
                          fontWeight:
                              controller.activeSearchSourceId == 'all_prisma'
                              ? FontWeight.w700
                              : FontWeight.w400,
                        ),
                      ),
                    ),
                    const PopupMenuDivider(),
                    for (final src in controller.enabledExternalSources)
                      PopupMenuItem<String>(
                        value: src.descriptor.id,
                        child: Text(
                          controller.activeSearchSourceId == src.descriptor.id
                              ? '✓ ${src.descriptor.displayName}'
                              : src.descriptor.displayName,
                        ),
                      ),
                  ],
                ],
                child: Material(
                  color: scheme.secondaryContainer,
                  shape: const StadiumBorder(),
                  clipBehavior: Clip.antiAlias,
                  child: SizedBox(
                    height: 36,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            _activeSourceLabel(),
                            style: textTheme.labelLarge?.copyWith(
                              color: scheme.onSecondaryContainer,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(width: 2),
                          Icon(
                            Icons.keyboard_arrow_down_rounded,
                            size: 16,
                            color: scheme.onSecondaryContainer,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              if (onOpenLocalPools != null) ...[
                const SizedBox(width: 8),
                ActionChip(
                  key: const ValueKey('ptilo_search_pools_sheet_btn'),
                  label: const Text('本地采集池'),
                  shape: const StadiumBorder(),
                  onPressed: onOpenLocalPools,
                ),
              ],
              if (onOpenVisibilitySettings != null) ...[
                const SizedBox(width: 8),
                ActionChip(
                  key: const ValueKey('ptilo_search_provider_visibility_btn'),
                  label: const Text('图源显隐'),
                  shape: const StadiumBorder(),
                  onPressed: onOpenVisibilitySettings,
                ),
              ],
              const SizedBox(width: 8),
              ActionChip(
                key: const ValueKey('ptilo_search_tag_workspace_btn'),
                label: const Text('标签工作台'),
                shape: const StadiumBorder(),
                onPressed: onOpenTagWorkspace,
              ),
              const SizedBox(width: 8),
              ActionChip(
                key: const ValueKey('ptilo_search_subscriptions_btn'),
                label: const Text('关注与订阅'),
                shape: const StadiumBorder(),
                onPressed: onOpenSubscriptions,
              ),
            ],
          ),
        ),
        if (hasExternal && showExternalOverview) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: scheme.surfaceContainerLow,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.hub_rounded, size: 16, color: scheme.primary),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        t.ptilo
                            .cross_site_sources_pixiv_prisma_c_enabledexternalsources_length_sites_inherited(
                              ph1: controller.enabledExternalSources.length,
                            ),
                        style: textTheme.labelLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    if (controller.activeSearchSourceId == 'all_prisma')
                      FilterChip(
                        label: Text(t.ptilo.md5_dedupe),
                        selected: controller.prismaDeduplicateByMd5,
                        shape: const StadiumBorder(),
                        visualDensity: VisualDensity.compact,
                        onSelected: controller.togglePrismaMd5Deduplication,
                      ),
                  ],
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    ChoiceChip(
                      key: const ValueKey('ptilo_src_pixiv'),
                      label: Text(t.ptilo.pixiv_native),
                      selected: controller.activeSearchSourceId == 'pixiv',
                      shape: const StadiumBorder(),
                      visualDensity: VisualDensity.compact,
                      onSelected: (_) => controller.selectSearchSource('pixiv'),
                    ),
                    ChoiceChip(
                      key: const ValueKey('ptilo_src_all_prisma'),
                      label: Text(t.ptilo.prisma_cross_site_aggregation),
                      selected: controller.activeSearchSourceId == 'all_prisma',
                      shape: const StadiumBorder(),
                      visualDensity: VisualDensity.compact,
                      onSelected: (_) =>
                          controller.selectSearchSource('all_prisma'),
                    ),
                    for (final src in controller.enabledExternalSources)
                      ChoiceChip(
                        key: ValueKey('ptilo_src_${src.descriptor.id}'),
                        label: Text(src.descriptor.displayName),
                        selected:
                            controller.activeSearchSourceId ==
                            src.descriptor.id,
                        shape: const StadiumBorder(),
                        visualDensity: VisualDensity.compact,
                        onSelected: (_) =>
                            controller.selectSearchSource(src.descriptor.id),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
        if (showMediaFilter) ...[
          const SizedBox(height: 6),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (final lens in PtiloMediaLens.values) ...[
                  FilterChip(
                    key: ValueKey('ptilo_search_media_${lens.apiValue}'),
                    label: Text(
                      switch (lens) {
                        PtiloMediaLens.all => t.ptilo.all,
                        PtiloMediaLens.illust => t.ptilo.search_media_illust,
                        PtiloMediaLens.manga => t.ptilo.manga,
                        PtiloMediaLens.ugoira => t.ptilo.search_media_ugoira,
                        PtiloMediaLens.novel => t.ptilo.novel,
                      },
                      maxLines: 1,
                    ),
                    labelStyle: textTheme.labelMedium?.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                    selected: controller.searchMediaType == lens,
                    showCheckmark: false,
                    shape: const StadiumBorder(),
                    // Ink would otherwise add the inside stroke as padding.
                    side: controller.searchMediaType == lens
                        ? BorderSide.none
                        : BorderSide(
                            color: scheme.outlineVariant,
                            strokeAlign: BorderSide.strokeAlignOutside,
                          ),
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    // Keep the CMP's 32 dp face and a separate tap target.
                    visualDensity: VisualDensity.standard,
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onSelected: (_) => controller.setSearchMediaType(lens),
                  ),
                  const SizedBox(width: 6),
                ],
              ],
            ),
          ),
        ],
      ],
    );
  }
}

/// 1:1 复刻原版 `SharedSearchWarningsBanner`：跨源/Booru 能力限制与降级提示条。
class PtiloSearchWarningsBanner extends StatelessWidget {
  const PtiloSearchWarningsBanner({super.key, required this.warnings});

  final List<String> warnings;

  @override
  Widget build(BuildContext context) {
    if (warnings.isEmpty) return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Material(
      key: const ValueKey('ptilo_search_warnings_banner'),
      color: scheme.secondaryContainer.withValues(alpha: 0.72),
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var i = 0; i < warnings.take(3).length; i++) ...[
              if (i > 0) const SizedBox(height: 2),
              Text(
                warnings[i],
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: textTheme.bodySmall?.copyWith(
                  color: scheme.onSecondaryContainer,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// 1:1 对齐原版 `SaveOrUpdatePresetDialog`：保存或覆盖更新搜索预设弹窗。
Future<void> showSaveOrUpdatePresetDialog(
  BuildContext context, {
  required PtiloWorkspaceController controller,
  required String currentQuery,
}) {
  final existing = controller.searchPresets;
  var updateExisting =
      controller.activeSearchPresetId != null &&
      existing.any((p) => p.id == controller.activeSearchPresetId);
  var selectedTargetId =
      existing
          .where((p) => p.id == controller.activeSearchPresetId)
          .firstOrNull
          ?.id ??
      existing.firstOrNull?.id;
  final nameCtrl = TextEditingController(
    text: updateExisting
        ? (existing
                  .where((p) => p.id == selectedTargetId)
                  .firstOrNull
                  ?.name ??
              currentQuery.trim())
        : currentQuery.trim(),
  );
  var autoCheck = true;

  return showDialog<void>(
    context: context,
    builder: (context) => StatefulBuilder(
      builder: (context, setState) {
        final scheme = Theme.of(context).colorScheme;
        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(28),
          ),
          title: Text(updateExisting ? '更新搜索预设' : '保存搜索预设'),
          content: SizedBox(
            width: 420,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (existing.isNotEmpty) ...[
                  M3EButtonGroup(
                    type: M3EButtonGroupType.connected,
                    size: M3EButtonSize.xs,
                    style: M3EButtonStyle.tonal,
                    selectedIndex: updateExisting ? 1 : 0,
                    selectionRequired: true,
                    onSelectedIndexChanged: (i) {
                      if (i == null) return;
                      setState(() => updateExisting = i == 1);
                    },
                    actions: const [
                      M3EButtonGroupAction(label: Text('新建预设')),
                      M3EButtonGroupAction(label: Text('更新已有')),
                    ],
                  ),
                  const SizedBox(height: 12),
                ],
                if (updateExisting && existing.isNotEmpty) ...[
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final p in existing)
                        FilterChip(
                          label: Text(p.name),
                          selected: p.id == selectedTargetId,
                          shape: const StadiumBorder(),
                          onSelected: (_) => setState(() {
                            selectedTargetId = p.id;
                            nameCtrl.text = p.name;
                          }),
                        ),
                    ],
                  ),
                  const SizedBox(height: 10),
                ],
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(
                    labelText: '预设名称',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '自动检查结果数量更新',
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                          Text(
                            '进入搜索页时自动静默检查是否有新作品入库',
                            style: Theme.of(context).textTheme.bodySmall
                                ?.copyWith(color: scheme.onSurfaceVariant),
                          ),
                        ],
                      ),
                    ),
                    Switch(
                      value: autoCheck,
                      onChanged: (v) => setState(() => autoCheck = v),
                    ),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('取消'),
            ),
            FilledButton(
              onPressed: currentQuery.trim().isEmpty
                  ? null
                  : () {
                      controller.saveSearchPreset(
                        name: nameCtrl.text,
                        query: currentQuery,
                        autoCheck: autoCheck,
                        updatePresetId: updateExisting
                            ? selectedTargetId
                            : null,
                      );
                      Navigator.of(context).pop();
                    },
              child: Text(updateExisting ? '更新预设' : '保存预设'),
            ),
          ],
        );
      },
    ),
  );
}
