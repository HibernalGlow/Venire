import 'package:flutter/material.dart';

/// 实时预览的三档响应式宽度布局形态（ADR-0029）。
enum VenireLivePreviewLayoutTier {
  /// 宽屏双侧引线：左侧卡片 + 中间舞台 + 右侧卡片。
  dualCallout,

  /// 中屏单侧引线：左侧舞台 + 右侧单列卡片。
  singleCallout,

  /// 窄屏编号列表：舞台在上 + 编号卡片在下。
  narrow,
}

/// 实时预览的用户可切换视图模式（桌面端与移动端均可自由切换）。
enum VenireLivePreviewDisplayMode {
  /// 响应式默认：宽屏自动引线布局，窄屏自动编号列表。
  auto,

  /// 编号列表模式：舞台在上、对应编号设置项在下（桌面端与移动端均可切入）。
  list,

  /// 自由画布模式：可缩放、可平移、设置节点与舞台可自由拖动，支持可选「图层拆解」中间层。
  canvas,
}

/// 预览元素的属性编辑器放不下时的溢出策略。
enum VenireLivePreviewOverflow {
  /// 原地优先：每项先在元素旁弹出气泡，实测放不下或预览中不出现时退到引线卡片。
  auto,

  /// 强制原地弹出气泡（窄屏：预览下方原地展开）。
  popover,

  /// 强制引线标注：彩色引线从元素连到预览两侧的控件卡片（窄屏：同色编号列表）。
  callout,
}

/// 单项的放置偏好，仅在 [VenireLivePreviewOverflow.auto] 下生效。
enum VenireLivePreviewPlacement {
  /// 先原地气泡，放不下再引线；预览中没有对应预览目标时引线。
  auto,

  /// 始终原地气泡。
  inline,

  /// 始终引线卡片（用于预览画面中不会出现的项）。
  callout,
}

/// 预览元素的交互语义。
enum VenireLivePreviewInteraction {
  /// 常规编辑项：展开气泡或引线卡片编辑（含滑块、组合控件或画外项）。
  editor,

  /// 真开关：原位点击直接切换开/关，使用统一开关样式，不连线、不编号、不占侧边卡片。
  toggle,

  /// 切换项：原位点击直接顺次切换，长按（或右键）打开带详细说明的面板；不连线、不编号。
  cycle,
}

/// 组件内所有面向用户的文案，由调用方经 slang 传入。
@immutable
class VenireLivePreviewStrings {
  const VenireLivePreviewStrings({
    required this.show,
    required this.hidden,
    required this.close,
    this.more,
    this.tapToToggle,
    this.tapToCycleHoldDetails,
    this.pin,
    this.modeCallout = '引线',
    this.modeCanvas = '画布',
    this.modeList = '列表',
    this.layerBreakdown = '图层拆解',
    this.resetView = '重置视图',
    this.shuffleShapes = '换形',
    this.editLayout = '定制布局',
    this.doneLayout = '完成布局',
    this.resetLayout = '恢复默认',
    this.stageWidgetTitle = '实时预览舞台',
  });

  final String show;
  final String hidden;
  final String close;

  /// 窄屏下「画面中不出现的项」收纳入口的文案（如「其他场景」）；为空时退回卡片列表。
  final String? more;

  /// 真开关的悬停/无障碍提示（如「点击开关」）。
  final String? tapToToggle;

  /// 切换项的悬停/无障碍提示（如「点击切换 · 长按查看说明」）。
  final String? tapToCycleHoldDetails;

  /// 设置卡「固定到…」按钮的提示文案。
  final String? pin;

  /// 视图切换器文案：宽屏引线 / 自由画布 / 编号列表。
  final String modeCallout;
  final String modeCanvas;
  final String modeList;

  /// 画布模式可选「图层拆解」中间层开关文案。
  final String layerBreakdown;

  /// 画布模式重置缩放与节点位置文案。
  final String resetView;

  /// Expressive 随机形状一键换形按钮文案。
  final String shuffleShapes;

  /// 定制布局模式按钮文案（复用小组件看板编辑态：拖拽重排、自由缩放与外观检查）。
  final String editLayout;
  final String doneLayout;
  final String resetLayout;

  /// 预览舞台在看板检查器中的小组件标题。
  final String stageWidgetTitle;
}

Widget _emptyEditorBuilder(BuildContext _) => const SizedBox.shrink();

/// 预览中一个可直接编辑的元素。
@immutable
class VenireLivePreviewItem {
  const VenireLivePreviewItem({
    required this.id,
    required this.label,
    required this.visible,
    this.entryId,
    this.icon,
    this.onVisibleChanged,
    this.editorBuilder = _emptyEditorBuilder,
    this.selfFramed = false,
    this.onOpenEditor,
    this.placement = VenireLivePreviewPlacement.auto,
    this.interaction = VenireLivePreviewInteraction.editor,
    this.onCycle,
    this.description,
    this.accentColor,
    this.bentoWeight,
    this.importance = 1,
  });

  final String id;

  /// 可选全局条目 ID（如 `cards.title`），用于「固定到…」小组件映射；为空时回退 [id]。
  final String? entryId;

  /// 可选语义图标（交由 `VenireAutoGlyphIcon` 自动解析为共享 Glyph 图标）。
  final IconData? icon;
  final String label;
  final bool visible;

  /// 为 null 时编辑卡顶部不展示总开关（用于常驻显示、仅切选项或参数的项）。
  final ValueChanged<bool>? onVisibleChanged;
  final WidgetBuilder editorBuilder;

  /// A complete embedded panel already supplies its own header and surface.
  final bool selfFramed;
  final VoidCallback? onOpenEditor;

  bool get hasEditor => editorBuilder != _emptyEditorBuilder;

  /// 仅 [VenireLivePreviewOverflow.auto] 下生效。
  final VenireLivePreviewPlacement placement;

  /// 元素的交互语义：常规编辑器、真开关或点切长按详述。
  final VenireLivePreviewInteraction interaction;

  /// [VenireLivePreviewInteraction.cycle] 下单击时触发的顺次切换回调。
  final VoidCallback? onCycle;

  /// 详细说明文案（长按切换项打开详情面板或展开编辑卡时展示）。
  final String? description;

  /// 可选指定强调色；为空时自动从 Expressive 透色调色板按序分配。
  final Color? accentColor;

  /// 可选显式 Bento 面积权重（约 1.0 ~ 3.0）；为空时根据内容复杂度自动估算。
  final double? bentoWeight;

  /// 功能重要程度（越大越重要，建议 0~3）：决定由中心舞台向外的径向排布优先级，
  /// 越重要越贴近中心实时舞台，越低频越向外圈展开。
  final int importance;
}

/// 声明子树内的 [VenireSettingsLivePreview] 仅渲染「紧凑实时舞台」（隐藏两侧引线卡片与窄屏编号列表），
/// 用于详细设置分页旁的常驻侧边/吸顶预览，同时保留原位真开关、单击切换与长按详述交互。
class VenireLivePreviewStageOnlyScope extends InheritedWidget {
  const VenireLivePreviewStageOnlyScope({
    super.key,
    required this.stageOnly,
    required super.child,
  });

  final bool stageOnly;

  static bool isStageOnly(BuildContext context) =>
      context
          .dependOnInheritedWidgetOfExactType<VenireLivePreviewStageOnlyScope>()
          ?.stageOnly ??
      false;

  @override
  bool updateShouldNotify(VenireLivePreviewStageOnlyScope old) =>
      old.stageOnly != stageOnly;
}
