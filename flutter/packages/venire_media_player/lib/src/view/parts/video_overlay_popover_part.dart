part of '../video_control_overlay.dart';

class _PopoverMenuButton extends StatefulWidget {
  const _PopoverMenuButton({
    required this.label,
    required this.tooltip,
    required this.builder,
    required this.panelsOpen,
    this.active = false,
    this.icon,
    this.connectedPosition,
  });

  final String label;
  final String tooltip;
  final Widget Function(BuildContext context, VoidCallback close) builder;
  final VideoPanelController panelsOpen;
  final bool active;
  final Widget? icon;
  final ConnectedButtonPosition? connectedPosition;

  @override
  State<_PopoverMenuButton> createState() => _PopoverMenuButtonState();
}

class _PopoverMenuButtonState extends State<_PopoverMenuButton> {
  final MenuController _menu = MenuController();
  final FocusNode _focus = FocusNode();
  bool _hovered = false;
  bool _pressed = false;

  @override
  void dispose() {
    final panels = widget.panelsOpen;
    scheduleMicrotask(() => panels.setOpen(this, false));
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return MenuAnchor(
      controller: _menu,
      childFocusNode: _focus,
      consumeOutsideTap: true,
      onOpen: () => widget.panelsOpen.setOpen(this, true),
      onClose: () => widget.panelsOpen.setOpen(this, false),
      style: MenuStyle(
        backgroundColor: WidgetStatePropertyAll(colors.surfaceContainer),
        surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
        elevation: const WidgetStatePropertyAll(3),
        padding: const WidgetStatePropertyAll(EdgeInsets.all(8)),
        shape: WidgetStatePropertyAll(
          RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        ),
      ),
      menuChildren: <Widget>[
        CallbackShortcuts(
          bindings: <ShortcutActivator, VoidCallback>{
            const SingleActivator(LogicalKeyboardKey.escape): _menu.close,
          },
          child: Focus(
            autofocus: true,
            child: VenireExpressiveThemeBridge(
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: math.min(
                    328,
                    math.max(0, MediaQuery.sizeOf(context).width - 32),
                  ),
                  maxHeight: MediaQuery.sizeOf(context).height * 0.7,
                ),
                child: SingleChildScrollView(
                  primary: false,
                  child: DefaultTextStyle(
                    style: theme.textTheme.bodyMedium!.copyWith(
                      color: colors.onSurface,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: <Widget>[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                          child: Text(
                            widget.tooltip,
                            style: theme.textTheme.titleSmall?.copyWith(
                              color: colors.onSurface,
                            ),
                          ),
                        ),
                        Builder(
                          builder: (ctx) => widget.builder(ctx, _menu.close),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
      builder: (context, menu, _) {
        void toggle() {
          if (menu.isOpen) {
            menu.close();
          } else {
            _focus.requestFocus();
            menu.open();
          }
        }

        final isActive = widget.active || menu.isOpen;
        final pos = widget.connectedPosition;
        if (pos != null && widget.icon == null) {
          final corners = ConnectedButtonCorners.resolve(
            position: pos,
            direction: Axis.horizontal,
            outerCorner: 999.0,
            innerCorner: ConnectedButtonSize.s.innerCorner,
            selectedCorner: 999.0,
            pressedInnerCorner: ConnectedButtonSize.s.pressedCorner,
            pressedOuterCorner: 12.0,
            selected: isActive,
            pressed: _pressed,
            hovered: _hovered,
          );
          final bg = isActive
              ? colors.secondaryContainer
              : colors.surfaceContainerHigh;
          final fg = isActive
              ? colors.onSecondaryContainer
              : colors.onSurfaceVariant;
          final effectiveBg = _hovered
              ? Color.alphaBlend(fg.withValues(alpha: 0.08), bg)
              : bg;
          final reduceMotion = MediaQuery.disableAnimationsOf(context);
          return Tooltip(
            message: widget.tooltip,
            child: Focus(
              focusNode: _focus,
              child: MouseRegion(
                cursor: SystemMouseCursors.click,
                onEnter: (_) => setState(() => _hovered = true),
                onExit: (_) => setState(() => _hovered = false),
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTapDown: (_) => setState(() => _pressed = true),
                  onTapUp: (_) => setState(() => _pressed = false),
                  onTapCancel: () => setState(() => _pressed = false),
                  onTap: toggle,
                  child: Semantics(
                    button: true,
                    selected: isActive,
                    label: widget.tooltip,
                    child: AnimatedContainer(
                      duration: reduceMotion
                          ? Duration.zero
                          : const Duration(milliseconds: 140),
                      curve: Curves.easeOutCubic,
                      height: 36,
                      padding: const EdgeInsets.symmetric(horizontal: 11),
                      decoration: ShapeDecoration(
                        color: effectiveBg,
                        shape: RoundedRectangleBorder(
                          borderRadius: corners.toBorderRadius(),
                        ),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        widget.label,
                        maxLines: 1,
                        softWrap: false,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: isActive
                              ? FontWeight.w700
                              : FontWeight.w600,
                          color: fg,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
        }

        if (widget.icon != null) {
          return Tooltip(
            message: widget.tooltip,
            child: SizedBox(
              width: 36,
              height: 36,
              child: M3EIconButton(
                focusNode: _focus,
                semanticLabel: widget.tooltip,
                variant: isActive
                    ? M3EIconButtonVariant.tonal
                    : M3EIconButtonVariant.standard,
                size: M3EIconButtonSize.xs,
                isSelected: isActive ? true : null,
                icon: widget.icon!,
                onPressed: toggle,
              ),
            ),
          );
        }
        return Tooltip(
          message: widget.tooltip,
          child: M3EButton(
            focusNode: _focus,
            semanticLabel: widget.tooltip,
            onPressed: toggle,
            style: isActive ? M3EButtonStyle.tonal : M3EButtonStyle.text,
            size: M3EButtonSize.sm,
            isSelected: isActive,
            child: Text(widget.label, maxLines: 1),
          ),
        );
      },
    );
  }
}
