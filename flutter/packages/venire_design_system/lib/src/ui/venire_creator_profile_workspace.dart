import 'package:material_ui/material_ui.dart';

/// 完整的创作者资料页工作区框架。
///
/// 页面调用方传入站点资料头部、标签栏与当前标签内容，工作区统一管理
/// 安全区、页面顶栏、资料头部、导航和内容视口的布局顺序。
class VenireCreatorProfileWorkspace extends StatelessWidget {
  const VenireCreatorProfileWorkspace({
    super.key,
    required this.topBar,
    required this.tabs,
    required this.content,
    this.profileHeader,
    this.profileActions,
    this.loading = false,
    this.topInset = 0,
    this.wrapInScaffold = true,
    this.safeArea = true,
    this.backgroundColor,
  });

  final Widget topBar;
  final Widget? profileHeader;

  /// Optional site-provided actions for the current creator's content.
  /// The shared workspace keeps the action's behavior and domain model opaque.
  final Widget? profileActions;
  final Widget tabs;
  final Widget content;
  final bool loading;
  final double topInset;
  final bool wrapInScaffold;
  final bool safeArea;
  final Color? backgroundColor;

  @override
  Widget build(BuildContext context) {
    final column = Column(
      children: [
        if (topInset > 0) SizedBox(height: topInset),
        topBar,
        if (loading) const LinearProgressIndicator(),
        if (profileHeader != null) profileHeader!,
        if (profileActions != null) profileActions!,
        tabs,
        Expanded(child: content),
      ],
    );
    final page = safeArea
        ? SafeArea(top: topInset == 0, bottom: false, child: column)
        : column;
    if (!wrapInScaffold) return page;
    return Scaffold(backgroundColor: backgroundColor, body: page);
  }
}
