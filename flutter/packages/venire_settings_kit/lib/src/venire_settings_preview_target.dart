part of 'venire_settings_live_preview.dart';

extension _VenireSettingsPreviewTarget on _VenireSettingsLivePreviewState {
  void _focusCard(String id) {
    final ctx = _ck(id).currentContext;
    if (ctx == null) return;
    Scrollable.ensureVisible(ctx, alignment: 0.3);
    final scope = _cs(id);
    FocusNode? first;
    for (final n in scope.traversalDescendants) {
      if (n.canRequestFocus && !n.skipTraversal) {
        first = n;
        break;
      }
    }
    (first ?? scope).requestFocus();
  }

  void _onTargetTap(String id) {
    final item = _item(id);
    if (item == null) return;
    switch (item.interaction) {
      case VenireLivePreviewInteraction.toggle:
        item.onVisibleChanged?.call(!item.visible);
        return;
      case VenireLivePreviewInteraction.cycle:
        if (item.onCycle != null) {
          item.onCycle!();
        } else {
          _open(id);
        }
        return;
      case VenireLivePreviewInteraction.editor:
        if (item.onOpenEditor case final open?) {
          open();
        } else if (!_isCallout(item)) {
          _open(id);
        } else {
          _focusCard(id);
        }
    }
  }

  void _onTargetLongPress(String id) {
    final item = _item(id);
    if (item == null) return;
    if (item.interaction == VenireLivePreviewInteraction.cycle) {
      _open(id);
    }
  }

  Widget _buildTarget(BuildContext context, String id, Widget child) {
    final item = _item(id);
    // 复用真实组件时，未注册在当前舞台 items 中的内部 VenireSettingAnchor 直接透传，避免拦截点击。
    if (item == null) return child;
    final scheme = Theme.of(context).colorScheme;
    final visible = item.visible;
    final active = _highlight == id || _selected == id;
    final interaction = item.interaction;
    final isCalloutTarget = _isCallout(item);
    final showNumber = _narrow && _numberOf(id) > 0;
    final accent = _accentFor(context, item);

    Widget body = AnimatedOpacity(
      // 关闭后保留原文字与图标（降透明度），一眼认出是哪项、可点开重新启用
      opacity: visible ? 1 : 0.45,
      duration: VenireMotionScope.isOff(context)
          ? Duration.zero
          : const Duration(milliseconds: 180),
      // The layer canvas mounts its own responsive copy of the stage.  Keep
      // this live target focused on interaction and accessibility so the
      // canvas never captures the stage at its wide-screen constraints.
      child: child,
    );

    if (interaction == VenireLivePreviewInteraction.toggle) {
      // 真开关统一特殊样式：实线触感边框 + 右上角迷你拨动开关指示点，无连线无编号。
      final toggleColor = visible ? scheme.primary : scheme.outline;
      body = DecoratedBox(
        position: DecorationPosition.foreground,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(10),
          color: visible
              ? scheme.primary.withValues(alpha: active ? 0.12 : 0.05)
              : Colors.transparent,
          border: Border.all(
            width: active ? 2 : 1.5,
            color: toggleColor.withValues(alpha: active ? 0.95 : 0.72),
          ),
        ),
        child: body,
      );
      body = Stack(
        clipBehavior: Clip.none,
        children: [
          body,
          PositionedDirectional(
            top: -5,
            end: -5,
            child: IgnorePointer(
              child: VenirePreviewTogglePipBadge(
                key: ValueKey('venire-preview-toggle-$id'),
                value: visible,
              ),
            ),
          ),
        ],
      );
    } else if (interaction == VenireLivePreviewInteraction.cycle) {
      // 切换项统一样式：第三色实线微透底框 + 右上角循环切换微标（单击切换、长按详述）。
      final cycleColor = scheme.tertiary;
      body = DecoratedBox(
        position: DecorationPosition.foreground,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(10),
          color: cycleColor.withValues(alpha: active ? 0.14 : 0.06),
          border: Border.all(
            width: active ? 2 : 1.5,
            color: cycleColor.withValues(alpha: active ? 0.95 : 0.7),
          ),
        ),
        child: body,
      );
      body = Stack(
        clipBehavior: Clip.none,
        children: [
          body,
          PositionedDirectional(
            top: -6,
            end: -6,
            child: IgnorePointer(
              child: VenirePreviewCyclePipBadge(
                key: ValueKey('venire-preview-cycle-$id'),
                active: active,
              ),
            ),
          ),
        ],
      );
    } else {
      // 常规编辑/引线项：使用分配的彩色透色边框，与对应连线及卡片同色。
      body = DecoratedBox(
        position: DecorationPosition.foreground,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(10),
          color: active
              ? accent.withValues(alpha: 0.12)
              : (isCalloutTarget
                    ? accent.withValues(alpha: 0.04)
                    : Colors.transparent),
          border: Border.all(
            width: 2,
            color: active ? accent : Colors.transparent,
          ),
        ),
        child: body,
      );
      if (!visible || (isCalloutTarget && !active)) {
        body = CustomPaint(
          key: ValueKey('venire-preview-marker-$id'),
          foregroundPainter: VenirePreviewDashedBorderPainter(
            color: accent.withValues(alpha: visible ? 0.82 : 0.96),
          ),
          child: body,
        );
      }
      if (showNumber) {
        final onAccent = venireContrastOn(accent);
        body = Badge(
          backgroundColor: accent,
          textColor: onAccent,
          label: Text('${_numberOf(id)}'),
          alignment: AlignmentDirectional.topStart,
          child: body,
        );
      }
    }

    final tooltipMessage = switch (interaction) {
      VenireLivePreviewInteraction.toggle =>
        widget.strings.tapToToggle != null
            ? '${item.label} · ${widget.strings.tapToToggle}'
            : item.label,
      VenireLivePreviewInteraction.cycle =>
        widget.strings.tapToCycleHoldDetails != null
            ? '${item.label} · ${widget.strings.tapToCycleHoldDetails}'
            : item.label,
      VenireLivePreviewInteraction.editor => null,
    };

    Widget interactive = Material(
      type: MaterialType.transparency,
      child: InkWell(
        focusNode: _fn(id),
        borderRadius: BorderRadius.circular(10),
        onFocusChange: (f) => _setHighlight(f ? id : null),
        onTap: () => _onTargetTap(id),
        onLongPress: interaction == VenireLivePreviewInteraction.cycle
            ? () => _onTargetLongPress(id)
            : null,
        onSecondaryTap: interaction == VenireLivePreviewInteraction.cycle
            ? () => _onTargetLongPress(id)
            : null,
        child: body,
      ),
    );

    if (tooltipMessage != null) {
      interactive = Tooltip(message: tooltipMessage, child: interactive);
    }

    final isPrimaryTarget = _claimedTargetIds.add(id);
    final wrappedInteractive = MouseRegion(
      onEnter: (_) => _setHighlight(id),
      onExit: (_) => _setHighlight(null),
      child: Semantics(
        button: true,
        toggled: interaction == VenireLivePreviewInteraction.toggle
            ? visible
            : null,
        label: item.label,
        child: interactive,
      ),
    );

    if (!isPrimaryTarget) {
      return KeyedSubtree(
        key: ValueKey('venire-preview-target-dup-$_buildPassId-$id'),
        child: wrappedInteractive,
      );
    }

    return CompositedTransformTarget(
      link: _link(id),
      child: KeyedSubtree(key: _tk(id), child: wrappedInteractive),
    );
  }
}
