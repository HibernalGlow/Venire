part of 'venire_settings_live_preview.dart';

extension _PreviewEditorCard on _VenireSettingsLivePreviewState {
  // ---- Expressive Bento 属性编辑卡（接入随机形状系统 + 专属 Glyph 图标 + 紧凑触控按钮） ----
  Widget _editorCard(
    VenireLivePreviewItem item, {
    bool closable = false,
    bool stableKey = false,
    VenireBentoTileMetrics? metrics,
  }) {
    if (item.selfFramed && !closable) {
      return MouseRegion(
        key: stableKey ? _ck(item.id) : _claimCardKey(item.id),
        onEnter: (_) => _setHighlight(item.id),
        onExit: (_) => _setHighlight(null),
        child: Builder(builder: item.editorBuilder),
      );
    }
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final isCallout = _isCallout(item);
    final showNumber = _narrow && _numberOf(item.id) > 0;
    final hi = _highlight == item.id;
    final tileMetrics =
        metrics ??
        _bentoMetrics[item.id] ??
        VenireBentoTileMetrics(
          weight: venireEstimateBentoWeight(item),
          emblemShape: VenireExpressiveShapes.pickRandom(
            seedKey: item.id,
            shuffleSeed: _shapeShuffleSeed,
          ),
          borderRadius: BorderRadius.circular(20),
          highlightRadius: BorderRadius.circular(26),
          isCompactPill: false,
        );
    final accent = isCallout
        ? _accentFor(context, item)
        : (item.interaction == VenireLivePreviewInteraction.cycle
              ? scheme.tertiary
              : scheme.primary);
    final resolvedIcon = venireResolveSettingIcon(item);

    // 轻量开关：升级为 Material 3 Expressive 紧凑 Glyph 触控按钮（整块可点切换，去掉宽大的 52dp Switch）
    if (tileMetrics.isCompactPill &&
        item.onVisibleChanged != null &&
        !closable) {
      final active = item.visible;
      final btnBg = active
          ? Color.alphaBlend(
              accent.withValues(alpha: hi ? 0.28 : 0.19),
              scheme.surfaceContainerHigh,
            )
          : (hi
                ? Color.alphaBlend(
                    accent.withValues(alpha: 0.10),
                    scheme.surfaceContainerHigh,
                  )
                : scheme.surfaceContainerLow);
      final btnBorder = hi
          ? accent
          : (active
                ? accent.withValues(alpha: 0.62)
                : scheme.outlineVariant.withValues(alpha: 0.48));
      final btnRadius = (active || hi)
          ? tileMetrics.highlightRadius
          : tileMetrics.borderRadius;

      return MouseRegion(
        onEnter: (_) => _setHighlight(item.id),
        onExit: (_) => _setHighlight(null),
        child: Semantics(
          button: true,
          toggled: active,
          label: '${widget.strings.show} ${item.label}',
          child: M3ECard(
            key: stableKey ? _ck(item.id) : _claimCardKey(item.id),
            variant: M3ECardVariant.filled,
            color: btnBg,
            border: BorderSide(color: btnBorder, width: active || hi ? 1.5 : 1),
            borderRadius: btnRadius,
            elevation: 0,
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
            onPressed: () => item.onVisibleChanged!(!active),
            child: Material(
              type: MaterialType.transparency,
              child: Row(
                children: [
                  if (showNumber) ...[
                    M3EShapeContainer(
                      kind: tileMetrics.emblemShape,
                      width: 24,
                      height: 24,
                      color: accent,
                      child: Center(
                        child: Text(
                          '${_numberOf(item.id)}',
                          style: tt.labelSmall?.copyWith(
                            color: venireContrastOn(accent),
                            fontWeight: FontWeight.w800,
                            fontSize: 10,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    VenireAutoGlyphIcon.fromIconData(
                      resolvedIcon,
                      filled: active,
                      animated: true,
                      size: 17,
                      color: active ? accent : scheme.onSurfaceVariant,
                    ),
                  ] else
                    M3EShapeContainer(
                      kind: tileMetrics.emblemShape,
                      width: 32,
                      height: 32,
                      color: active
                          ? accent
                          : accent.withValues(alpha: hi ? 0.24 : 0.14),
                      child: Center(
                        child: VenireAutoGlyphIcon.fromIconData(
                          resolvedIcon,
                          filled: active,
                          animated: true,
                          size: 17,
                          color: active ? venireContrastOn(accent) : accent,
                        ),
                      ),
                    ),
                  const SizedBox(width: 9),
                  Expanded(
                    child: Text(
                      item.label,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: tt.labelMedium?.copyWith(
                        fontWeight: active ? FontWeight.w700 : FontWeight.w600,
                        color: active
                            ? scheme.onSurface
                            : scheme.onSurfaceVariant,
                        height: 1.2,
                      ),
                    ),
                  ),
                  if (active) ...[
                    const SizedBox(width: 6),
                    Container(
                      width: 20,
                      height: 20,
                      decoration: BoxDecoration(
                        color: accent.withValues(alpha: 0.20),
                        shape: BoxShape.circle,
                      ),
                      child: VenireAutoGlyphIcon.fromIconData(
                        Icons.check_rounded,
                        size: 13,
                        color: accent,
                      ),
                    ),
                  ],
                  if (widget.onPinItem != null) ...[
                    const SizedBox(width: 2),
                    IconButton(
                      key: ValueKey('venire-preview-pin-${item.id}'),
                      visualDensity: VisualDensity.compact,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints.tightFor(
                        width: 24,
                        height: 24,
                      ),
                      tooltip: widget.strings.pin ?? 'Pin',
                      icon: GlyphIcon(
                        AppGlyphs.pin,
                        size: 14,
                        color: scheme.onSurfaceVariant.withValues(alpha: 0.72),
                      ),
                      onPressed: () => widget.onPinItem!(item),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      );
    }

    final borderColor = hi
        ? accent
        : (isCallout
              ? accent.withValues(alpha: 0.30)
              : scheme.outlineVariant.withValues(alpha: 0.55));
    final baseTint = isCallout
        ? Color.alphaBlend(
            accent.withValues(alpha: 0.035),
            scheme.surfaceContainerLow,
          )
        : scheme.surfaceContainerLow;
    final cardColor = hi
        ? Color.alphaBlend(
            accent.withValues(alpha: 0.12),
            scheme.surfaceContainerHigh,
          )
        : baseTint;
    final emblemActive = item.onVisibleChanged == null || item.visible;

    return MouseRegion(
      onEnter: (_) => _setHighlight(item.id),
      onExit: (_) => _setHighlight(null),
      child: M3ECard(
        key: closable
            ? ValueKey('venire-preview-popover-card-${item.id}')
            : (stableKey ? _ck(item.id) : _claimCardKey(item.id)),
        variant: M3ECardVariant.filled,
        color: cardColor,
        border: BorderSide(color: borderColor, width: hi ? 1.8 : 1),
        borderRadius: hi
            ? tileMetrics.highlightRadius
            : tileMetrics.borderRadius,
        elevation: 0,
        padding: const EdgeInsets.fromLTRB(12, 8, 10, 10),
        child: Material(
          type: MaterialType.transparency,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  if (showNumber) ...[
                    M3EShapeContainer(
                      kind: tileMetrics.emblemShape,
                      width: 24,
                      height: 24,
                      color: accent,
                      child: Center(
                        child: Text(
                          '${_numberOf(item.id)}',
                          style: tt.labelSmall?.copyWith(
                            color: venireContrastOn(accent),
                            fontWeight: FontWeight.w800,
                            fontSize: 10,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    VenireAutoGlyphIcon.fromIconData(
                      resolvedIcon,
                      filled: emblemActive,
                      animated: true,
                      size: 16,
                      color: emblemActive ? accent : scheme.onSurfaceVariant,
                    ),
                    const SizedBox(width: 6),
                  ] else if (isCallout) ...[
                    M3EShapeContainer(
                      kind: tileMetrics.emblemShape,
                      width: 28,
                      height: 28,
                      color: emblemActive
                          ? accent.withValues(alpha: hi ? 0.34 : 0.22)
                          : accent.withValues(alpha: 0.10),
                      child: Center(
                        child: VenireAutoGlyphIcon.fromIconData(
                          resolvedIcon,
                          filled: emblemActive,
                          animated: true,
                          size: 15,
                          color: emblemActive
                              ? accent
                              : scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                  ],
                  Expanded(
                    child: Semantics(
                      header: true,
                      child: Text(
                        item.label,
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                        style: tt.labelLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  if (!item.visible && item.onVisibleChanged != null) ...[
                    VenireSettingSummaryChip(text: widget.strings.hidden),
                    const SizedBox(width: 6),
                  ],
                  if (widget.onPinItem != null)
                    IconButton(
                      key: ValueKey('venire-preview-pin-${item.id}'),
                      visualDensity: VisualDensity.compact,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints.tightFor(
                        width: 28,
                        height: 28,
                      ),
                      tooltip: widget.strings.pin ?? 'Pin',
                      icon: const GlyphIcon(AppGlyphs.pin, size: 16),
                      onPressed: () => widget.onPinItem!(item),
                    ),
                  if (item.onVisibleChanged != null)
                    Semantics(
                      label: '${widget.strings.show} ${item.label}',
                      child: VenireSwitch(
                        value: item.visible,
                        onChanged: item.onVisibleChanged,
                      ),
                    ),
                  if (closable)
                    IconButton(
                      tooltip: widget.strings.close,
                      icon: const GlyphIcon(AppGlyphs.close, size: 18),
                      onPressed: _close,
                    ),
                ],
              ),
              if (item.description != null &&
                  item.description!.trim().isNotEmpty) ...[
                const SizedBox(height: 4),
                Text(
                  item.description!,
                  style: tt.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                    height: 1.35,
                  ),
                ),
              ],
              AnimatedOpacity(
                opacity: item.visible ? 1 : 0.5,
                duration: Duration.zero,
                child: FocusScope(
                  node: _cs(item.id),
                  child: Builder(builder: item.editorBuilder),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ---- popover ----
}
