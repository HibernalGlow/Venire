import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'quick_review_models.dart';

/// 1:1 对齐 Ptilo `QuickReviewOptionsPanel.kt` + `QuickReviewSettings.kt`：
/// 28dp 顶部圆角 ModalBottomSheet + DragHandle，包含浏览与交互（瀑布流/信息流/卡片栈）、
/// 作品来源与已读过滤、批次数量预设与自定义、修复已读记录（含不可撤销二次确认弹窗）。
Future<void> showQuickReviewOptionsPanel({
  required BuildContext context,
  required QuickReviewPreferences preferences,
  required bool hasAccount,
  required bool hasBatch,
  required bool busy,
  required ValueChanged<QuickReviewPreferences> onSave,
  required ValueChanged<QuickReviewResetScope> onReset,
  String feedLayoutMode = 'masonry',
  ValueChanged<String>? onFeedLayoutChange,
  bool useStackMode = false,
  ValueChanged<bool>? onUseStackModeChange,
  bool autoAdvance = false,
  Future<bool> Function(bool)? onAutoAdvanceChange,
  String? fixedSourceLabel,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
    ),
    builder: (sheetContext) => QuickReviewOptionsContent(
      preferences: preferences,
      hasAccount: hasAccount,
      hasBatch: hasBatch,
      busy: busy,
      feedLayoutMode: feedLayoutMode,
      onFeedLayoutChange: onFeedLayoutChange,
      useStackMode: useStackMode,
      onUseStackModeChange: onUseStackModeChange,
      autoAdvance: autoAdvance,
      onAutoAdvanceChange: onAutoAdvanceChange,
      fixedSourceLabel: fixedSourceLabel,
      onDismiss: () => Navigator.of(sheetContext).pop(),
      onSave: (next) {
        Navigator.of(sheetContext).pop();
        onSave(next);
      },
      onReset: (scope) {
        Navigator.of(sheetContext).pop();
        onReset(scope);
      },
    ),
  );
}

class QuickReviewOptionsContent extends StatefulWidget {
  const QuickReviewOptionsContent({
    super.key,
    required this.preferences,
    required this.hasAccount,
    required this.hasBatch,
    required this.busy,
    required this.onDismiss,
    required this.onSave,
    required this.onReset,
    this.feedLayoutMode = 'masonry',
    this.onFeedLayoutChange,
    this.useStackMode = false,
    this.onUseStackModeChange,
    this.autoAdvance = false,
    this.onAutoAdvanceChange,
    this.fixedSourceLabel,
  });

  final QuickReviewPreferences preferences;
  final bool hasAccount;
  final bool hasBatch;
  final bool busy;
  final VoidCallback onDismiss;
  final ValueChanged<QuickReviewPreferences> onSave;
  final ValueChanged<QuickReviewResetScope> onReset;
  final String feedLayoutMode;
  final ValueChanged<String>? onFeedLayoutChange;
  final bool useStackMode;
  final ValueChanged<bool>? onUseStackModeChange;
  final bool autoAdvance;
  final Future<bool> Function(bool)? onAutoAdvanceChange;
  final String? fixedSourceLabel;

  @override
  State<QuickReviewOptionsContent> createState() =>
      _QuickReviewOptionsContentState();
}

class _QuickReviewOptionsContentState extends State<QuickReviewOptionsContent> {
  late QuickReviewLayout _layout;
  late QuickReviewSource _source;
  late TextEditingController _sizeController;
  late bool _filterRead;
  late bool _includePartial;
  late QuickReviewMedia _media;
  late bool _openDetailOnTap;
  late String _feedLayoutMode;
  late bool _useStackMode;
  late bool _autoAdvance;
  bool _savingAutoAdvance = false;

  @override
  void initState() {
    super.initState();
    _layout = widget.preferences.layout;
    _source = widget.preferences.source;
    _sizeController = TextEditingController(
      text: widget.preferences.batchSize > 0
          ? '${widget.preferences.batchSize}'
          : '',
    );
    _filterRead = widget.preferences.filterRead;
    _includePartial = widget.preferences.includePartialImages;
    _media = widget.preferences.media;
    _openDetailOnTap = widget.preferences.openDetailOnImageTap;
    _feedLayoutMode = widget.feedLayoutMode;
    _useStackMode = widget.useStackMode;
    _autoAdvance = widget.autoAdvance;
  }

  @override
  void dispose() {
    _sizeController.dispose();
    super.dispose();
  }

  Future<void> _changeAutoAdvance(bool enabled) async {
    final save = widget.onAutoAdvanceChange;
    if (save == null || _savingAutoAdvance) return;
    setState(() => _savingAutoAdvance = true);
    try {
      if (await save(enabled) && mounted) {
        setState(() => _autoAdvance = enabled);
      }
    } finally {
      if (mounted) setState(() => _savingAutoAdvance = false);
    }
  }

  Future<void> _confirmReset(QuickReviewResetScope scope) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(
          scope == QuickReviewResetScope.currentBatch ? '重置本批已读？' : '重置全部已读？',
        ),
        content: const Text(
          '此操作无法撤销。旧批次缓存会一并清除，按已保存的设置生成新回顾；若网络不可用，下次开始时会重新生成。重新打开或收藏作品后仍会正常记录已读。',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('取消'),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('重置已读'),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      widget.onReset(scope);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final parsed = parseReviewSize(_sizeController.text);
    final next = parsed == null
        ? null
        : QuickReviewPreferences(
            layout: _layout,
            source: _source,
            batchSize: parsed,
            filterRead: _filterRead,
            includePartialImages: _includePartial,
            media: _media,
            openDetailOnImageTap: _openDetailOnTap,
          );
    final canSave = !widget.busy && next != null && next != widget.preferences;
    final selectedLayout = _useStackMode
        ? 'stack'
        : _feedLayoutMode == 'social'
        ? 'social'
        : 'masonry';

    return SafeArea(
      child: Padding(
        padding: EdgeInsets.only(
          left: 16,
          right: 16,
          bottom: MediaQuery.viewInsetsOf(context).bottom + 16,
        ),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Semantics(
                      header: true,
                      child: Text('回顾设置', style: textTheme.headlineSmall),
                    ),
                  ),
                  TextButton(
                    onPressed: widget.onDismiss,
                    child: const Text('关闭'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              _sectionTitle(context, '浏览与交互'),
              _cardBlock(
                scheme,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.grid_view_rounded, size: 20),
                        const SizedBox(width: 10),
                        Text('浏览布局', style: textTheme.titleSmall),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        for (final entry in const [
                          ('masonry', '瀑布流'),
                          ('social', '信息流'),
                          ('stack', '卡片栈'),
                        ])
                          ChoiceChip(
                            key: ValueKey('quick_review_layout_${entry.$1}'),
                            selected: selectedLayout == entry.$1,
                            label: Text(entry.$2),
                            onSelected: widget.busy
                                ? null
                                : (_) {
                                    setState(() {
                                      if (entry.$1 == 'stack') {
                                        _useStackMode = true;
                                      } else {
                                        _useStackMode = false;
                                        _feedLayoutMode = entry.$1;
                                      }
                                    });
                                    widget.onUseStackModeChange?.call(
                                      entry.$1 == 'stack',
                                    );
                                    if (entry.$1 != 'stack') {
                                      widget.onFeedLayoutChange?.call(entry.$1);
                                    }
                                  },
                          ),
                      ],
                    ),
                    const Divider(height: 18),
                    SwitchListTile(
                      key: const ValueKey('quick_review_open_detail_tap'),
                      contentPadding: EdgeInsets.zero,
                      value: _openDetailOnTap,
                      onChanged: widget.busy
                          ? null
                          : (v) => setState(() => _openDetailOnTap = v),
                      title: const Text('点击图片进入详情页'),
                      subtitle: const Text('关闭后点击图片只标记为已看，留在当前回顾批次'),
                    ),
                    SwitchListTile(
                      key: const ValueKey('quick_review_auto_advance'),
                      contentPadding: EdgeInsets.zero,
                      value: _autoAdvance,
                      onChanged:
                          widget.busy ||
                              _savingAutoAdvance ||
                              widget.onAutoAdvanceChange == null
                          ? null
                          : _changeAutoAdvance,
                      title: const Text('完成后进入下一批'),
                      subtitle: const Text('开启后点「完成」把整批标为已读，并直接开始下一批'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _sectionTitle(context, '作品来源与已读过滤'),
              _cardBlock(
                scheme,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('作品类型', style: textTheme.titleSmall),
                    const SizedBox(height: 8),
                    if (widget.fixedSourceLabel != null)
                      Text(_media.label)
                    else
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          for (final m in QuickReviewMedia.values)
                            ChoiceChip(
                              selected: _media == m,
                              label: Text(m.label),
                              onSelected: widget.busy
                                  ? null
                                  : (_) => setState(() => _media = m),
                            ),
                        ],
                      ),
                    const Divider(height: 18),
                    Text('作品来源', style: textTheme.titleSmall),
                    const SizedBox(height: 8),
                    if (widget.fixedSourceLabel != null)
                      Text(widget.fixedSourceLabel!)
                    else if (widget.hasAccount)
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          for (final s in QuickReviewSource.values)
                            ChoiceChip(
                              selected: _source == s,
                              label: Text(s.label),
                              onSelected: widget.busy
                                  ? null
                                  : (_) => setState(() => _source = s),
                            ),
                        ],
                      )
                    else
                      Text(
                        '未登录时使用本机浏览历史；登录后可选关注动态与收藏。',
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    const Divider(height: 18),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      value: _filterRead,
                      onChanged: widget.busy
                          ? null
                          : (v) => setState(() => _filterRead = v),
                      title: const Text('过滤已读内容'),
                      subtitle: const Text('跳过已看过的作品，仅展示未读内容'),
                    ),
                    if (_media != QuickReviewMedia.novels)
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        value: _includePartial,
                        onChanged: _filterRead && !widget.busy
                            ? (v) => setState(() => _includePartial = v)
                            : null,
                        title: const Text('保留首张已读、尚未看完的图组'),
                        subtitle: const Text('即使首张已读，也从第一张未读图片开始回顾'),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _sectionTitle(context, '批次数量'),
              _cardBlock(
                scheme,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('每批作品数', style: textTheme.titleSmall),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        for (final preset in const [20, 40, 80, 120, 0])
                          FilterChip(
                            selected: parsed == preset,
                            label: Text(preset == 0 ? '不限' : '$preset 件'),
                            onSelected: widget.busy
                                ? null
                                : (_) => setState(() {
                                    _sizeController.text = preset == 0
                                        ? ''
                                        : '$preset';
                                  }),
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _sizeController,
                      enabled: !widget.busy,
                      keyboardType: TextInputType.number,
                      onChanged: (_) => setState(() {}),
                      decoration: InputDecoration(
                        labelText: '自定义每批作品数',
                        hintText: '不限',
                        errorText: parsed == null ? '请输入正整数，或留空表示不限。' : null,
                        helperText: '按作品计数，图组算 1 件；留空不限。保存后立即按新批次数生成。',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(
                            VenireShapes.large,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    FilledButton(
                      onPressed: canSave ? () => widget.onSave(next) : null,
                      child: const Text('保存并应用'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _sectionTitle(context, '修复已读记录'),
              _cardBlock(
                scheme,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '清除误标的已读及逐页阅读进度，同时移除旧回顾批次。不会取消收藏、删除作品或推荐历史，也不影响其他账号；已跳过记录保留。',
                      style: textTheme.bodyMedium?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        if (widget.hasBatch)
                          OutlinedButton(
                            onPressed: widget.busy
                                ? null
                                : () => _confirmReset(
                                    QuickReviewResetScope.currentBatch,
                                  ),
                            child: const Text('重置本批已读'),
                          ),
                        TextButton(
                          onPressed: widget.busy
                              ? null
                              : () => _confirmReset(
                                  QuickReviewResetScope.account,
                                ),
                          child: Text(
                            widget.hasAccount ? '重置当前账号全部已读' : '重置本机游客已读',
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _sectionTitle(BuildContext context, String title) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
      child: Text(
        title,
        style: Theme.of(context).textTheme.titleMedium
            ?.copyWith(color: scheme.primary, fontWeight: FontWeight.w700),
      ),
    );
  }

  Widget _cardBlock(ColorScheme scheme, {required Widget child}) {
    return Material(
      color: scheme.surfaceContainerLow,
      borderRadius: BorderRadius.circular(VenireShapes.large),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: SizedBox(width: double.infinity, child: child),
      ),
    );
  }
}
