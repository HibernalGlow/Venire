import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:scroll_spy/scroll_spy.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/src/venire_settings_section.dart';

/// 请求跳转到某个设置页内的特定分组（或具体设置项锚点）。
@immutable
class VenireSettingSectionJumpTarget {
  const VenireSettingSectionJumpTarget({
    required this.sectionId,
    this.pageId,
    this.entryId,
    this.serial = 0,
  });

  final String? pageId;
  final String sectionId;
  final String? entryId;
  final int serial;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VenireSettingSectionJumpTarget &&
          other.pageId == pageId &&
          other.sectionId == sectionId &&
          other.entryId == entryId &&
          other.serial == serial;

  @override
  int get hashCode => Object.hash(pageId, sectionId, entryId, serial);
}

int _jumpSerial = 0;

/// 全局分组跳转信箱：供侧栏子树点击、搜索结果直达、移动端跨路由跳转认领。
final ValueNotifier<VenireSettingSectionJumpTarget?>
venireSettingSectionJumpRequest =
    ValueNotifier<VenireSettingSectionJumpTarget?>(null);

void requestVenireSettingSectionJump({
  required String sectionId,
  String? pageId,
  String? entryId,
}) {
  _jumpSerial++;
  venireSettingSectionJumpRequest.value = VenireSettingSectionJumpTarget(
    pageId: pageId,
    sectionId: sectionId,
    entryId: entryId,
    serial: _jumpSerial,
  );
}

/// 页内 Scroll Spy 宿主控制器：封装 `scroll_spy` 包的 [ScrollSpyController]，
/// 管理分组自动发现、主分组稳定检测、点击跳转锁定与目标卡片脉冲高亮。
class VenireSettingPageScrollSpyController extends ChangeNotifier {
  VenireSettingPageScrollSpyController({
    this.pageId,
    List<VenireSettingSectionSpec> declaredSections =
        const <VenireSettingSectionSpec>[],
    this.bridge,
    this.instantTransitions = false,
    this.onFocusEntry,
  }) : _declaredSections = declaredSections {
    _sections.value = List<VenireSettingSectionSpec>.unmodifiable(
      declaredSections,
    );
    if (declaredSections.isNotEmpty) {
      _activeSectionId.value = declaredSections.first.id;
    }
    spyController.primaryId.addListener(_onSpyPrimaryChanged);
    spyController.snapshot.addListener(_onSpySnapshotChanged);
  }

  final String? pageId;
  final VenireSettingDetailBridge? bridge;
  final bool instantTransitions;
  final ValueChanged<String>? onFocusEntry;
  List<VenireSettingSectionSpec> _declaredSections;

  final ScrollSpyController<String> spyController =
      ScrollSpyController<String>();

  final ValueNotifier<List<VenireSettingSectionSpec>> _sections =
      ValueNotifier<List<VenireSettingSectionSpec>>(const []);
  final ValueNotifier<String?> _activeSectionId = ValueNotifier<String?>(null);
  final ValueNotifier<String?> _highlightedSectionId = ValueNotifier<String?>(
    null,
  );
  final ValueNotifier<double> _scrollProgress = ValueNotifier<double>(0.0);

  final Map<String, VenireSettingSectionSpec> _discoveredSpecs = {};
  Timer? _highlightTimer;
  bool _syncScheduled = false;

  ValueListenable<List<VenireSettingSectionSpec>> get sections => _sections;
  ValueListenable<String?> get activeSectionId => _activeSectionId;
  ValueListenable<String?> get highlightedSectionId => _highlightedSectionId;
  ValueListenable<double> get scrollProgress => _scrollProgress;

  List<VenireSettingSectionSpec> get currentSections => _sections.value;
  String? get currentActiveSectionId => _activeSectionId.value;

  void updateDeclaredSections(List<VenireSettingSectionSpec> next) {
    if (listEquals(_declaredSections, next)) return;
    _declaredSections = next;
    _scheduleSectionSync();
  }

  /// 将分组卡片的 `sectionId` 或 `title` 解析为稳定的分组 ID，并登记到页内目录。
  String? resolveAndRegisterGroup({
    String? explicitId,
    String? title,
    IconData? icon,
    Object? iconToken,
  }) {
    final cleanTitle = title?.trim() ?? '';
    if (explicitId != null && explicitId.isNotEmpty) {
      final declared = _declaredSections
          .where((s) => s.id == explicitId)
          .firstOrNull;
      _discoveredSpecs[explicitId] =
          declared ??
          VenireSettingSectionSpec(
            id: explicitId,
            title: cleanTitle.isNotEmpty ? cleanTitle : explicitId,
            icon: icon,
            iconToken: iconToken,
          );
      _scheduleSectionSync();
      return explicitId;
    }

    if (cleanTitle.isEmpty) return null;

    for (final spec in _declaredSections) {
      if (spec.title == cleanTitle || spec.id == cleanTitle) {
        _discoveredSpecs[spec.id] = spec.copyWith(
          icon: spec.icon ?? icon,
          iconToken: spec.iconToken ?? iconToken,
        );
        _scheduleSectionSync();
        return spec.id;
      }
    }

    final fallbackId = 'section:$cleanTitle';
    _discoveredSpecs[fallbackId] = VenireSettingSectionSpec(
      id: fallbackId,
      title: cleanTitle,
      icon: icon,
      iconToken: iconToken,
    );
    _scheduleSectionSync();
    return fallbackId;
  }

  void _onSpyPrimaryChanged() {
    final primary = spyController.currentPrimaryId;
    if (primary == null) return;
    final knownIds = _sections.value.map((s) => s.id).toSet();
    if (knownIds.isEmpty || knownIds.contains(primary)) {
      _setActiveSection(primary);
    }
  }

  void _onSpySnapshotChanged() {
    final snap = spyController.snapshot.value;
    if ((_scrollProgress.value - snap.scrollProgress).abs() > 0.005) {
      _scrollProgress.value = snap.scrollProgress;
    }
  }

  void _setActiveSection(String? id) {
    if (_activeSectionId.value == id) return;
    _activeSectionId.value = id;
    if (pageId != null && bridge != null) {
      bridge!.updateActiveSection(pageId!, id);
    }
    notifyListeners();
  }

  void _scheduleSectionSync() {
    if (_syncScheduled) return;
    _syncScheduled = true;
    SchedulerBinding.instance.addPostFrameCallback((_) {
      _syncScheduled = false;
      _rebuildSectionList();
    });
  }

  void _rebuildSectionList() {
    final orderedMounted = spyController.orderedIds;
    final merged = <VenireSettingSectionSpec>[];
    final seen = <String>{};

    if (_declaredSections.isNotEmpty) {
      for (final spec in _declaredSections) {
        if (seen.add(spec.id)) {
          merged.add(_discoveredSpecs[spec.id] ?? spec);
        }
      }
      for (final id in orderedMounted) {
        final dynamicSpec = _discoveredSpecs[id];
        if (dynamicSpec != null && seen.add(id)) {
          merged.add(dynamicSpec);
        }
      }
    } else {
      for (final id in orderedMounted) {
        final spec = _discoveredSpecs[id];
        if (spec != null && seen.add(id)) {
          merged.add(spec);
        }
      }
      for (final entry in _discoveredSpecs.entries) {
        if (seen.add(entry.key)) {
          merged.add(entry.value);
        }
      }
    }

    if (!listEquals(_sections.value, merged)) {
      _sections.value = List<VenireSettingSectionSpec>.unmodifiable(merged);
      if (pageId != null && bridge != null) {
        bridge!.updateSections(pageId!, _sections.value);
      }
    }

    final currentActive = _activeSectionId.value;
    final primary = spyController.currentPrimaryId;
    if (primary != null && seen.contains(primary)) {
      _setActiveSection(primary);
    } else if ((currentActive == null || !seen.contains(currentActive)) &&
        merged.isNotEmpty) {
      _setActiveSection(merged.first.id);
    }
  }

  bool canClaimJump(VenireSettingSectionJumpTarget target) {
    if (target.pageId != null && pageId != null && target.pageId != pageId) {
      return false;
    }
    if (target.pageId != null && pageId == target.pageId) {
      return true;
    }
    if (_sections.value.any((s) => s.id == target.sectionId)) {
      return true;
    }
    if (_discoveredSpecs.containsKey(target.sectionId)) {
      return true;
    }
    if (spyController.contextOf(target.sectionId) != null) {
      return true;
    }
    return false;
  }

  Future<void> scrollToSection(
    String sectionId, {
    String? entryId,
    BuildContext? fallbackContext,
  }) async {
    if (sectionId.isNotEmpty) {
      spyController.lockPrimary(
        sectionId,
        duration: const Duration(milliseconds: 520),
      );
      _setActiveSection(sectionId);
      _triggerPulseHighlight(sectionId);
    }

    if (entryId != null && entryId.isNotEmpty) {
      onFocusEntry?.call(entryId);
    } else if (sectionId.contains('.')) {
      onFocusEntry?.call(sectionId);
    }

    var targetCtx = sectionId.isNotEmpty
        ? spyController.contextOf(sectionId)
        : null;
    if (targetCtx == null && entryId != null && entryId.isNotEmpty) {
      targetCtx = spyController.contextOf(entryId);
    }

    // 若分组尚未挂载，先按下标估算滚动将它挂载出来
    if (targetCtx == null &&
        fallbackContext != null &&
        fallbackContext.mounted) {
      final idx = _sections.value.indexWhere((s) => s.id == sectionId);
      if (idx > 0) {
        final scrollable = Scrollable.maybeOf(fallbackContext);
        if (scrollable != null && scrollable.position.hasContentDimensions) {
          final pos = scrollable.position;
          final fraction = idx / math.max(1, _sections.value.length - 1);
          final targetPixels = (pos.maxScrollExtent * fraction).clamp(
            pos.minScrollExtent,
            pos.maxScrollExtent,
          );
          final disableAnim =
              instantTransitions ||
              MediaQuery.disableAnimationsOf(fallbackContext);
          if (disableAnim) {
            pos.jumpTo(targetPixels);
          } else {
            await pos.animateTo(
              targetPixels,
              duration: VenireMotion.defaultEffects,
              curve: VenireMotion.standardSpatialCurve,
            );
          }
          await Future<void>.delayed(const Duration(milliseconds: 16));
          targetCtx = spyController.contextOf(sectionId);
        }
      }
    }

    if (targetCtx != null && targetCtx.mounted) {
      final spec = targetCtx.venireMotionRole(VenireMotionRole.surfaceBento);
      final disableAnim = instantTransitions || spec.isInstant;
      await Scrollable.ensureVisible(
        targetCtx,
        duration: disableAnim ? Duration.zero : VenireMotion.sidebarTransition,
        curve: VenireMotion.standardSpatialCurve,
        alignment: 0.06,
      );
      spyController.recompute();
    }
  }

  void _triggerPulseHighlight(String sectionId) {
    _highlightTimer?.cancel();
    _highlightedSectionId.value = sectionId;
    _highlightTimer = Timer(const Duration(milliseconds: 950), () {
      if (_highlightedSectionId.value == sectionId) {
        _highlightedSectionId.value = null;
      }
    });
  }

  @override
  void dispose() {
    _highlightTimer?.cancel();
    spyController.primaryId.removeListener(_onSpyPrimaryChanged);
    spyController.snapshot.removeListener(_onSpySnapshotChanged);
    spyController.dispose();
    _sections.dispose();
    _activeSectionId.dispose();
    _highlightedSectionId.dispose();
    _scrollProgress.dispose();
    super.dispose();
  }
}

/// 在设置详情页内部挂载的 Scroll Spy 作用域。
class VenireSettingScrollSpyScope extends StatefulWidget {
  const VenireSettingScrollSpyScope({
    super.key,
    required this.child,
    this.pageId,
    this.declaredSections = const <VenireSettingSectionSpec>[],
    this.leadingInsetPx = 20.0,
    this.instantTransitions = false,
    this.onFocusEntry,
  });

  final Widget child;
  final String? pageId;
  final List<VenireSettingSectionSpec> declaredSections;
  final double leadingInsetPx;
  final bool instantTransitions;
  final ValueChanged<String>? onFocusEntry;

  static VenireSettingPageScrollSpyController? maybeOf(BuildContext context) {
    return context
        .dependOnInheritedWidgetOfExactType<_VenireSettingScrollSpyInherited>()
        ?.controller;
  }

  @override
  State<VenireSettingScrollSpyScope> createState() =>
      _VenireSettingScrollSpyScopeState();
}

class _VenireSettingScrollSpyScopeState
    extends State<VenireSettingScrollSpyScope> {
  VenireSettingPageScrollSpyController? _controller;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final detailScope = VenireSettingDetailScope.maybeOf(context);
    final effectivePageId = widget.pageId ?? detailScope?.pageId;
    final effectiveDeclared = widget.declaredSections.isNotEmpty
        ? widget.declaredSections
        : (detailScope?.declaredSections ?? const <VenireSettingSectionSpec>[]);
    final bridge = detailScope?.bridge;

    if (_controller == null ||
        _controller!.pageId != effectivePageId ||
        _controller!.bridge != bridge) {
      _controller?.dispose();
      _controller = VenireSettingPageScrollSpyController(
        pageId: effectivePageId,
        declaredSections: effectiveDeclared,
        bridge: bridge,
        instantTransitions: widget.instantTransitions,
        onFocusEntry: widget.onFocusEntry,
      );
      if (effectivePageId != null &&
          bridge != null &&
          effectiveDeclared.isNotEmpty) {
        SchedulerBinding.instance.addPostFrameCallback((_) {
          if (!mounted) return;
          bridge.updateSections(effectivePageId, effectiveDeclared);
          bridge.updateActiveSection(
            effectivePageId,
            _controller?.currentActiveSectionId,
          );
        });
      }
    } else {
      _controller!.updateDeclaredSections(effectiveDeclared);
    }
  }

  @override
  void initState() {
    super.initState();
    venireSettingSectionJumpRequest.addListener(_maybeClaimJump);
    SchedulerBinding.instance.addPostFrameCallback((_) => _maybeClaimJump());
  }

  @override
  void dispose() {
    venireSettingSectionJumpRequest.removeListener(_maybeClaimJump);
    _controller?.dispose();
    super.dispose();
  }

  void _maybeClaimJump() {
    final target = venireSettingSectionJumpRequest.value;
    final controller = _controller;
    if (target == null || controller == null || !mounted) return;
    if (!controller.canClaimJump(target)) return;

    venireSettingSectionJumpRequest.value = null;
    SchedulerBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      unawaited(
        controller.scrollToSection(
          target.sectionId,
          entryId: target.entryId,
          fallbackContext: context,
        ),
      );
    });
    SchedulerBinding.instance.ensureVisualUpdate();
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller!;
    return _VenireSettingScrollSpyInherited(
      controller: controller,
      child: ScrollSpyScope<String>(
        controller: controller.spyController,
        region: ScrollSpyRegion.readingPosition(
          anchor: ScrollSpyAnchor.pixels(widget.leadingInsetPx),
          extentPx: 180.0,
        ),
        policy: const ScrollSpyPolicy.readingPosition(pinBoundaryEdges: true),
        stability: const ScrollSpyStability(
          hysteresisPx: 20.0,
          minPrimaryDuration: Duration(milliseconds: 90),
        ),
        child: widget.child,
      ),
    );
  }
}

class _VenireSettingScrollSpyInherited extends InheritedWidget {
  const _VenireSettingScrollSpyInherited({
    required this.controller,
    required super.child,
  });

  final VenireSettingPageScrollSpyController controller;

  @override
  bool updateShouldNotify(_VenireSettingScrollSpyInherited oldWidget) =>
      oldWidget.controller != controller;
}

/// 将任意设置分组块包装为 Scroll Spy 锚点，并在搜索/目录跳转命中时呈现脉冲高亮边框。
class VenireSettingSectionAnchor extends StatelessWidget {
  const VenireSettingSectionAnchor({
    super.key,
    required this.sectionId,
    required this.child,
    this.title,
    this.icon,
    this.borderRadius = 24,
    this.highlightPadding = EdgeInsets.zero,
  });

  final String sectionId;
  final Widget child;
  final String? title;
  final IconData? icon;
  final double borderRadius;
  final EdgeInsetsGeometry highlightPadding;

  @override
  Widget build(BuildContext context) {
    final spyScope = VenireSettingScrollSpyScope.maybeOf(context);
    if (spyScope == null) return child;
    final resolvedId =
        spyScope.resolveAndRegisterGroup(
          explicitId: sectionId,
          title: title,
          icon: icon,
        ) ??
        sectionId;
    final scheme = Theme.of(context).colorScheme;
    final disableAnim = MediaQuery.disableAnimationsOf(context);

    return ScrollSpyItem<String>(
      key: ValueKey<String>('venire-setting-spy:$resolvedId'),
      id: resolvedId,
      child: ValueListenableBuilder<String?>(
        valueListenable: spyScope.highlightedSectionId,
        builder: (context, highlightedId, _) {
          final highlighted = highlightedId == resolvedId;
          return AnimatedContainer(
            duration: disableAnim
                ? Duration.zero
                : context.venireMotionRole(VenireMotionRole.surfaceBento).duration,
            curve: context.venireMotionRole(VenireMotionRole.surfaceBento).curve,
            padding: highlighted ? highlightPadding : EdgeInsets.zero,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(borderRadius),
              color: highlighted
                  ? scheme.primary.withValues(alpha: 0.08)
                  : Colors.transparent,
              border: Border.all(
                color: highlighted
                    ? scheme.primary.withValues(alpha: 0.65)
                    : Colors.transparent,
                width: highlighted ? 1.5 : 0,
              ),
            ),
            child: child,
          );
        },
      ),
    );
  }
}
