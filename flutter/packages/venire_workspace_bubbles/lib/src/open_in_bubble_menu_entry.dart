/// 「在气泡中打开」上下文菜单项工厂：任意场景（长按图片、右键卡片、画师头像…）
/// 把同一个 [VenireContextMenuEntry] + 视图拼进自己的菜单定义即可，
/// 实际打开走 [WorkspaceBubbleController] 现有的 open* / openOrFocus 接口。
library;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';

const String kVenireOpenInBubbleEntrySuffix = 'openInBubble';

/// 出厂默认固定在顶部图标条（用户可在自定义里改到中间 / 底部或隐藏）。
VenireContextMenuEntry venireOpenInBubbleEntry(
  String scope, {
  int group = 0,
  bool enabled = true,
  VenireContextMenuPin defaultPin = VenireContextMenuPin.top,
  bool defaultIconOnly = false,
}) => VenireContextMenuEntry(
  id: '$scope.$kVenireOpenInBubbleEntrySuffix',
  group: group,
  enabled: enabled,
  defaultPin: defaultPin,
  defaultIconOnly: defaultIconOnly,
);

bool isVenireOpenInBubbleEntry(VenireContextMenuEntry entry) =>
    entry.id.endsWith('.$kVenireOpenInBubbleEntrySuffix');

/// [open] 返回要打开的气泡项（如 `controller.openArtist(...)` 的结果由调用方构造）。
VenireContextMenuEntryView venireOpenInBubbleView({
  required WorkspaceBubbleController controller,
  required WorkspaceBubbleItem Function() itemBuilder,
  required String label,
  bool focus = true,
}) => VenireContextMenuEntryView(
  label: label,
  icon: Icons.bubble_chart_outlined,
  onPressed: () => controller.openOrFocus(itemBuilder(), focus: focus),
);
