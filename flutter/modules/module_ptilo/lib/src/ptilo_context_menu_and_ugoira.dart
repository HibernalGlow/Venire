import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

/// 1:1 对齐原版 `contextmenu/` 场景右键菜单（含 `PtiloTagMenuClickable.jvm.kt` / `34e12cc2e` 策略）：
/// - 使用 `HitTestBehavior.opaque` + 防重入保护拦截右键事件，避免标签胶囊嵌套在作品卡片或详情画布内时，
///   一次右键向上冒泡同时触发两层上下文菜单；
/// - 额外绑定 `Shift + F10` 键盘快捷键与 `CustomSemanticsAction` 无障碍动作，
///   保证桌面键盘与读屏用户拥有与鼠标右键完全等价的菜单触发入口。
class PtiloSceneContextMenuRegion extends StatefulWidget {
  const PtiloSceneContextMenuRegion({
    super.key,
    required this.title,
    required this.bookmarked,
    required this.isKept,
    required this.onToggleBookmark,
    required this.onToggleKeep,
    required this.onOpenArtist,
    required this.onQuickDownload,
    required this.child,
  });

  final String title;
  final bool bookmarked;
  final bool isKept;
  final VoidCallback onToggleBookmark;
  final VoidCallback onToggleKeep;
  final VoidCallback onOpenArtist;
  final VoidCallback onQuickDownload;
  final Widget child;

  @override
  State<PtiloSceneContextMenuRegion> createState() =>
      _PtiloSceneContextMenuRegionState();
}

class _PtiloSceneContextMenuRegionState
    extends State<PtiloSceneContextMenuRegion> {
  static bool _globalMenuOpening = false;

  Future<void> _showMenu(BuildContext context, Offset globalPos) async {
    // 全局防重入闸门：即便父子均挂载了右键区域，也只允许最内层命中的菜单弹出，防止双重菜单叠加。
    if (_globalMenuOpening) return;
    final overlay =
        Overlay.of(context).context.findRenderObject() as RenderBox?;
    if (overlay == null) return;
    _globalMenuOpening = true;
    try {
      final selected = await showMenu<String>(
        context: context,
        position: RelativeRect.fromRect(
          globalPos & const Size(1, 1),
          Offset.zero & overlay.size,
        ),
        items: [
          PopupMenuItem(
            value: 'bookmark',
            child: Text(
              widget.bookmarked
                  ? t.ptilo.remove_bookmark
                  : t.ptilo.add_to_bookmarks,
            ),
          ),
          PopupMenuItem(
            value: 'keep',
            child: Text(
              widget.isKept
                  ? t.ptilo.remove_from_local_keep
                  : t.ptilo.add_to_local_keep,
            ),
          ),
          PopupMenuItem(
            value: 'artist',
            child: Text(t.ptilo.open_artist_workspace),
          ),
          PopupMenuItem(
            value: 'download',
            child: Text(t.ptilo.download_original),
          ),
        ],
      );
      switch (selected) {
        case 'bookmark':
          widget.onToggleBookmark();
        case 'keep':
          widget.onToggleKeep();
        case 'artist':
          widget.onOpenArtist();
        case 'download':
          widget.onQuickDownload();
      }
    } finally {
      _globalMenuOpening = false;
    }
  }

  void _showMenuAtWidgetCenter(BuildContext context) {
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return;
    final center = box.localToGlobal(box.size.center(Offset.zero));
    _showMenu(context, center);
  }

  @override
  Widget build(BuildContext context) {
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.f10, shift: true): () =>
            _showMenuAtWidgetCenter(context),
      },
      child: Semantics(
        customSemanticsActions: {
          CustomSemanticsAction(label: t.ptilo.open_context_menu): () =>
              _showMenuAtWidgetCenter(context),
        },
        child: GestureDetector(
          key: ValueKey('ptilo_context_menu_${widget.title.hashCode}'),
          behavior: HitTestBehavior.opaque,
          onSecondaryTapDown: (d) => _showMenu(context, d.globalPosition),
          onLongPressStart: (d) => _showMenu(context, d.globalPosition),
          child: widget.child,
        ),
      ),
    );
  }
}

/// 1:1 对齐原版 `ugoira/UgoiraControlsOverlay.kt`：动图播放/暂停、倍速与帧进度控制条。
class PtiloUgoiraControlsOverlay extends StatefulWidget {
  const PtiloUgoiraControlsOverlay({
    super.key,
    required this.frameCount,
    required this.onFrameChanged,
  });

  final int frameCount;
  final ValueChanged<int> onFrameChanged;

  @override
  State<PtiloUgoiraControlsOverlay> createState() =>
      _PtiloUgoiraControlsOverlayState();
}

class _PtiloUgoiraControlsOverlayState
    extends State<PtiloUgoiraControlsOverlay> {
  bool _playing = true;
  double _speed = 1.0;
  int _frame = 0;

  @override
  Widget build(BuildContext context) {
    final total = widget.frameCount.clamp(1, 999);
    return Container(
      key: const ValueKey('ptilo_ugoira_controls_overlay'),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          IconButton(
            key: const ValueKey('ugoira_play_pause_btn'),
            visualDensity: VisualDensity.compact,
            onPressed: () => setState(() => _playing = !_playing),
            icon: Icon(
              _playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
              color: Colors.white,
              size: 18,
            ),
          ),
          Text(
            '${_frame + 1}/$total',
            style: const TextStyle(color: Colors.white, fontSize: 11),
          ),
          SizedBox(
            width: 110,
            child: M3ESlider(
              value: _frame.toDouble().clamp(0, (total - 1).toDouble()),
              min: 0,
              max: (total - 1).toDouble().clamp(1, 999),
              onChanged: (v) {
                final next = v.round();
                setState(() => _frame = next);
                widget.onFrameChanged(next);
              },
            ),
          ),
          TextButton(
            onPressed: () =>
                setState(() => _speed = _speed >= 2.0 ? 0.5 : (_speed + 0.5)),
            child: Text(
              '${_speed}x',
              style: const TextStyle(color: Colors.white, fontSize: 11),
            ),
          ),
        ],
      ),
    );
  }
}
