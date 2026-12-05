import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_navigation_shell.dart';

/// 1:1 对齐 Ptilo `PtiloStructuralNavigation.kt`（`9eeadb18a` + `23412a3f5`）的结构化返回动作。
enum PtiloStructuralBackAction {
  collapseBubbleBar,
  navigateBackInWorkspace,
  closeModalDetail,
  popQuickTopBarTab,
}

/// 判断 Tab 是否属于顶栏快捷入口（搜索 / 下载 / 设置 / 回顾）。
bool isPtiloQuickTopBarTab(PtiloTab tab) =>
    tab == PtiloTab.search ||
    tab == PtiloTab.downloads ||
    tab == PtiloTab.settings ||
    tab == PtiloTab.quickReview;

/// 按严格前台优先级解析结构化返回行为：
/// 1. 展开态气泡栏（`BubbleBarVisualState.expanded`）：必须排在聚焦工作区之前，
///    防止用户在聚焦工作区内展开气泡条后按返回键越级退掉背后工作区；
/// 2. 聚焦工作区（`isWorkspaceFocused`）：内部若打开了局部详情（如特殊面板内点开作品详情），
///    `navigateBackInWorkspace()` 只关闭局部详情并保留面板保活状态，不把整个工作区一起退场；
/// 3. 主界面模态详情页（`hasModalDetail`）：关闭详情回到信息流；
/// 4. 顶栏快捷入口页：仅在无任何更高优先级浮层时才回退主浏览页（对应 Ptilo `!hasModalOverlay` 门控）。
PtiloStructuralBackAction? resolvePtiloStructuralBackAction({
  required BubbleBarVisualState bubbleBarState,
  required bool isWorkspaceFocused,
  required bool hasModalDetail,
  required PtiloTab activeTab,
}) {
  if (bubbleBarState == BubbleBarVisualState.expanded) {
    return PtiloStructuralBackAction.collapseBubbleBar;
  }
  if (isWorkspaceFocused) {
    return PtiloStructuralBackAction.navigateBackInWorkspace;
  }
  if (hasModalDetail) {
    return PtiloStructuralBackAction.closeModalDetail;
  }
  if (isPtiloQuickTopBarTab(activeTab)) {
    return PtiloStructuralBackAction.popQuickTopBarTab;
  }
  return null;
}
