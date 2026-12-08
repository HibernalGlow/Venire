part of 'app_glyphs.dart';

/// 沙漏（等待）。
const _g_hourglass = Glyph([
  GlyphPolyline([
    GlyphVertex(5.5, 3.6),
    GlyphVertex(18.5, 3.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.5, 20.4),
    GlyphVertex(18.5, 20.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7.2, 3.6),
    GlyphVertex(7.2, 7.2, 0.8),
    GlyphVertex(12, 12, 0),
    GlyphVertex(7.2, 16.8, 0.8),
    GlyphVertex(7.2, 20.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(16.8, 3.6),
    GlyphVertex(16.8, 7.2, 0.8),
    GlyphVertex(12, 12, 0),
    GlyphVertex(16.8, 16.8, 0.8),
    GlyphVertex(16.8, 20.4),
  ], role: GlyphRole.line),
]);

/// 存储（三层机柜）。
const _g_storage = Glyph([
  GlyphBox(3.5, 4.5, 20.5, 19.5, 2.5),
  GlyphPolyline([
    GlyphVertex(3.5, 9.5),
    GlyphVertex(20.5, 9.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(3.5, 14.5),
    GlyphVertex(20.5, 14.5),
  ], role: GlyphRole.detail),
  GlyphCircle(7, 7, 1, role: GlyphRole.detail, solid: true),
  GlyphCircle(7, 12, 1, role: GlyphRole.detail, solid: true),
  GlyphCircle(7, 17, 1, role: GlyphRole.detail, solid: true),
]);

/// 归档箱（盖 + 箱体 + 拉手）。
const _g_archive = Glyph([
  GlyphPolyline([
    GlyphVertex(3.5, 4),
    GlyphVertex(20.5, 4, 1.2),
    GlyphVertex(20.5, 8.5, 1.2),
    GlyphVertex(3.5, 8.5, 1.2),
  ], closed: true),
  GlyphBox(5, 8.5, 19, 20, 1.8),
  GlyphPolyline([
    GlyphVertex(9.6, 12.4),
    GlyphVertex(14.4, 12.4),
  ], role: GlyphRole.detail),
]);

/// 立方体（模型包 / 库存）。
const _g_box = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 3.2, 0.8),
    GlyphVertex(20, 7.6, 0.8),
    GlyphVertex(20, 16.4, 0.8),
    GlyphVertex(12, 20.8, 0.8),
    GlyphVertex(4, 16.4, 0.8),
    GlyphVertex(4, 7.6, 0.8),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(4, 7.6),
    GlyphVertex(12, 12, 0.6),
    GlyphVertex(20, 7.6),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(12, 12),
    GlyphVertex(12, 20.8),
  ], role: GlyphRole.detail),
]);

/// 书签（可加号可勾的底形）。
const _g_bookmark = Glyph([
  GlyphPolyline([
    GlyphVertex(6.5, 4.2, 1),
    GlyphVertex(17.5, 4.2, 1),
    GlyphVertex(17.5, 20.6, 0.5),
    GlyphVertex(12, 15.9, 0),
    GlyphVertex(6.5, 20.6, 0.5),
  ], closed: true),
]);

/// 魔杖（图像调校）。
const _g_wand = Glyph([
  GlyphPolyline([
    GlyphVertex(4.4, 19.6),
    GlyphVertex(13.2, 10.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(16.5, 4.6),
    GlyphVertex(16.5, 10),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(13.8, 7.3),
    GlyphVertex(19.2, 7.3),
  ], role: GlyphRole.line),
  GlyphCircle(20.4, 12.6, 0.9, role: GlyphRole.line, solid: true),
  GlyphCircle(10.6, 4.4, 0.9, role: GlyphRole.line, solid: true),
]);

/// 清单（两行打勾）。
const _g_checklist = Glyph([
  GlyphPolyline([
    GlyphVertex(3.5, 7),
    GlyphVertex(5.5, 9, 0.5),
    GlyphVertex(9, 5.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 7.6),
    GlyphVertex(20.5, 7.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(3.5, 15.4),
    GlyphVertex(5.5, 17.4, 0.5),
    GlyphVertex(9, 13.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 16),
    GlyphVertex(20.5, 16),
  ], role: GlyphRole.line),
]);

/// 竖向均衡器（三根竖滑杆）。与 [sliders]（横杆）成对。
const _g_equalizer = Glyph([
  GlyphPolyline([
    GlyphVertex(6, 3.6),
    GlyphVertex(6, 20.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 3.6),
    GlyphVertex(12, 20.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18, 3.6),
    GlyphVertex(18, 20.4),
  ], role: GlyphRole.line),
  GlyphCircle(6, 14.4, 2.1),
  GlyphCircle(12, 8.2, 2.1),
  GlyphCircle(18, 15.6, 2.1),
]);

/// 文本左对齐。
const _g_alignLeft = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 6),
    GlyphVertex(20, 6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 10),
    GlyphVertex(14, 10),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 14),
    GlyphVertex(20, 14),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 18),
    GlyphVertex(14, 18),
  ], role: GlyphRole.line),
]);

/// 文本居中。
const _g_alignCenter = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 6),
    GlyphVertex(20, 6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7, 10),
    GlyphVertex(17, 10),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 14),
    GlyphVertex(20, 14),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7, 18),
    GlyphVertex(17, 18),
  ], role: GlyphRole.line),
]);

/// 文本右对齐。
const _g_alignRight = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 6),
    GlyphVertex(20, 6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(10, 10),
    GlyphVertex(20, 10),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 14),
    GlyphVertex(20, 14),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(10, 18),
    GlyphVertex(20, 18),
  ], role: GlyphRole.line),
]);

/// 水平居中（中线 + 两根横条）。
const _g_alignHorizontalCenter = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 3.6),
    GlyphVertex(12, 20.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(5, 8),
    GlyphVertex(19, 8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7, 16),
    GlyphVertex(17, 16),
  ], role: GlyphRole.line),
]);

/// 垂直居中（中线 + 两根竖条）。
const _g_alignVerticalCenter = Glyph([
  GlyphPolyline([
    GlyphVertex(3.6, 12),
    GlyphVertex(20.4, 12),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(8, 5),
    GlyphVertex(8, 19),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(16, 7),
    GlyphVertex(16, 17),
  ], role: GlyphRole.line),
]);

/// 顶对齐（顶栏 + 上箭头）。
const _g_vAlignTop = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 4.2),
    GlyphVertex(19, 4.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 19.8),
    GlyphVertex(12, 9.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.8, 12.4),
    GlyphVertex(12, 9.2, 0.5),
    GlyphVertex(15.2, 12.4),
  ], role: GlyphRole.line),
]);

/// 底对齐（底栏 + 下箭头）。
const _g_vAlignBottom = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 19.8),
    GlyphVertex(19, 19.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 4.2),
    GlyphVertex(12, 14.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.8, 11.6),
    GlyphVertex(12, 14.8, 0.5),
    GlyphVertex(15.2, 11.6),
  ], role: GlyphRole.line),
]);

/// 评论气泡。
const _g_comment = Glyph([
  GlyphBox(3.5, 4.5, 20.5, 16.5, 2.5),
  GlyphPolyline([
    GlyphVertex(7, 16.5),
    GlyphVertex(7, 20.2, 0.5),
    GlyphVertex(11.2, 16.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7.5, 9),
    GlyphVertex(16.5, 9),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7.5, 12),
    GlyphVertex(13.5, 12),
  ], role: GlyphRole.detail),
]);

/// 公网 / 全球。
const _g_globe = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphPolyline([
    GlyphVertex(3.2, 12),
    GlyphVertex(20.8, 12),
  ], role: GlyphRole.detail),
  GlyphOval(9, 3.2, 15, 20.8, role: GlyphRole.detail),
]);

/// 亮度自动（半盘 + A）。
const _g_brightnessAuto = Glyph([
  GlyphCircle(12, 12, 7, role: GlyphRole.line),
  GlyphPath('M12 5 A7 7 0 0 1 12 19 Z', solid: true),
  GlyphPolyline([
    GlyphVertex(9.9, 15.1),
    GlyphVertex(12, 8.9, 0.4),
    GlyphVertex(14.1, 15.1),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(10.7, 13.1),
    GlyphVertex(13.3, 13.1),
  ], role: GlyphRole.detail),
]);

/// 议程视图（上下两个扁盒）。
const _g_viewAgenda = Glyph([
  GlyphBox(4, 4.2, 20, 10.4, 2),
  GlyphBox(4, 13.6, 20, 19.8, 2),
]);

/// 复制到文件夹（前后两只夹子）。
const _g_folderCopy = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 14.6),
    GlyphVertex(4, 7.4, 1),
    GlyphVertex(8.8, 7.4),
    GlyphVertex(10.8, 9.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(6, 10.2, 1),
    GlyphVertex(11.4, 10.2),
    GlyphVertex(13, 12.2),
    GlyphVertex(18.5, 12.2, 1),
    GlyphVertex(20.5, 14.2, 1),
    GlyphVertex(20.5, 18, 2),
    GlyphVertex(18.5, 20, 2),
    GlyphVertex(8, 20, 2),
    GlyphVertex(6, 18, 2),
  ], closed: true),
]);

/// 渐变（框内斜纹）。
///
/// 旧稿两处不一致：框只有 14 高（本仓 199 颗非 Path 图标的中位是 15.97，
/// 所以它在同排里矮一截），而三条斜纹的端点离框边只有 **0.42** —— 1.8 的描边下
/// 和框糊成一块实心，这就是它比邻居「重」的原因。
/// 现在框抬到 y 4..20（高 16、中心 12），斜纹递短，件间最小净距 2.30 > 描边宽。
const _g_gradient = Glyph([
  GlyphBox(3.5, 4, 20.5, 20, 2.5),
  GlyphPolyline([
    GlyphVertex(6, 17.4),
    GlyphVertex(11.4, 12),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(10.6, 17.4),
    GlyphVertex(16, 12),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(15.2, 17.4),
    GlyphVertex(18.2, 14.4),
  ], role: GlyphRole.detail),
]);

/// 实心圆点（状态点）。
const _g_dot = Glyph([GlyphCircle(12, 12, 5.6, solid: true)]);

/// 空心圆环（单选未选）。
const _g_ring = Glyph([GlyphCircle(12, 12, 7)]);

/// 勾选框。fill 时框涨实、勾挖空。
const _g_checkBox = Glyph([
  GlyphBox(4, 4, 20, 20, 3),
  GlyphPolyline([
    GlyphVertex(8.2, 12.2),
    GlyphVertex(11.1, 15.1, 0.5),
    GlyphVertex(16, 9),
  ], role: GlyphRole.detail),
]);

/// 标签（价签 / 题材）。
const _g_sell = Glyph([
  GlyphPolyline([
    GlyphVertex(12.7, 3.5, 0.8),
    GlyphVertex(20.5, 11.3, 0.8),
    GlyphVertex(13.2, 18.6, 0.8),
    GlyphVertex(11, 20.8, 0.8),
    GlyphVertex(3.2, 13, 0.8),
    GlyphVertex(3.2, 6.3, 0.8),
    GlyphVertex(6.3, 3.5, 0.8),
  ], closed: true),
  GlyphCircle(7.3, 7.3, 1.5, role: GlyphRole.detail),
]);

/// 电池（电量条通用骨架：帽 + 体，条数见各档）。
// 电量条自底向上六档，字面写死（const 里不能调方法）。
const _g_battery6 = Glyph([
  GlyphBox(9.8, 2.8, 14.2, 4.6, 0.8),
  GlyphBox(7, 4.6, 17, 21.2, 2),
  GlyphPath('M9.2 17.4 L14.8 17.4 L14.8 19.4 L9.2 19.4 Z', solid: true),
  GlyphPath('M9.2 15.0 L14.8 15.0 L14.8 17.0 L9.2 17.0 Z', solid: true),
  GlyphPath('M9.2 12.6 L14.8 12.6 L14.8 14.6 L9.2 14.6 Z', solid: true),
  GlyphPath('M9.2 10.2 L14.8 10.2 L14.8 12.2 L9.2 12.2 Z', solid: true),
  GlyphPath('M9.2 7.8 L14.8 7.8 L14.8 9.8 L9.2 9.8 Z', solid: true),
  GlyphPath('M9.2 5.4 L14.8 5.4 L14.8 7.4 L9.2 7.4 Z', solid: true),
]);

const _g_battery5 = Glyph([
  GlyphBox(9.8, 2.8, 14.2, 4.6, 0.8),
  GlyphBox(7, 4.6, 17, 21.2, 2),
  GlyphPath('M9.2 17.4 L14.8 17.4 L14.8 19.4 L9.2 19.4 Z', solid: true),
  GlyphPath('M9.2 15.0 L14.8 15.0 L14.8 17.0 L9.2 17.0 Z', solid: true),
  GlyphPath('M9.2 12.6 L14.8 12.6 L14.8 14.6 L9.2 14.6 Z', solid: true),
  GlyphPath('M9.2 10.2 L14.8 10.2 L14.8 12.2 L9.2 12.2 Z', solid: true),
  GlyphPath('M9.2 7.8 L14.8 7.8 L14.8 9.8 L9.2 9.8 Z', solid: true),
]);

const _g_battery4 = Glyph([
  GlyphBox(9.8, 2.8, 14.2, 4.6, 0.8),
  GlyphBox(7, 4.6, 17, 21.2, 2),
  GlyphPath('M9.2 17.4 L14.8 17.4 L14.8 19.4 L9.2 19.4 Z', solid: true),
  GlyphPath('M9.2 15.0 L14.8 15.0 L14.8 17.0 L9.2 17.0 Z', solid: true),
  GlyphPath('M9.2 12.6 L14.8 12.6 L14.8 14.6 L9.2 14.6 Z', solid: true),
  GlyphPath('M9.2 10.2 L14.8 10.2 L14.8 12.2 L9.2 12.2 Z', solid: true),
]);

const _g_battery3 = Glyph([
  GlyphBox(9.8, 2.8, 14.2, 4.6, 0.8),
  GlyphBox(7, 4.6, 17, 21.2, 2),
  GlyphPath('M9.2 17.4 L14.8 17.4 L14.8 19.4 L9.2 19.4 Z', solid: true),
  GlyphPath('M9.2 15.0 L14.8 15.0 L14.8 17.0 L9.2 17.0 Z', solid: true),
  GlyphPath('M9.2 12.6 L14.8 12.6 L14.8 14.6 L9.2 14.6 Z', solid: true),
]);

const _g_battery2 = Glyph([
  GlyphBox(9.8, 2.8, 14.2, 4.6, 0.8),
  GlyphBox(7, 4.6, 17, 21.2, 2),
  GlyphPath('M9.2 17.4 L14.8 17.4 L14.8 19.4 L9.2 19.4 Z', solid: true),
  GlyphPath('M9.2 15.0 L14.8 15.0 L14.8 17.0 L9.2 17.0 Z', solid: true),
]);

const _g_battery1 = Glyph([
  GlyphBox(9.8, 2.8, 14.2, 4.6, 0.8),
  GlyphBox(7, 4.6, 17, 21.2, 2),
  GlyphPath('M9.2 17.4 L14.8 17.4 L14.8 19.4 L9.2 19.4 Z', solid: true),
]);

/// 充电中（电池 + 闪电）。
const _g_batteryCharging = Glyph([
  GlyphBox(9.8, 2.8, 14.2, 4.6, 0.8),
  GlyphBox(7, 4.6, 17, 21.2, 2),
  GlyphPolyline(
    [
      GlyphVertex(12.9, 7.4),
      GlyphVertex(9.7, 13.1, 0.4),
      GlyphVertex(11.9, 13.1, 0.4),
      GlyphVertex(11.1, 17.2, 0.4),
      GlyphVertex(14.5, 11.1, 0.4),
      GlyphVertex(12.3, 11.1, 0.4),
      GlyphVertex(13.1, 7.4),
    ],
    closed: true,
    role: GlyphRole.detail,
  ),
]);

/// 电量告急（一格 + 感叹号）。
const _g_batteryAlert = Glyph([
  GlyphBox(9.8, 2.8, 14.2, 4.6, 0.8),
  GlyphBox(7, 4.6, 17, 21.2, 2),
  GlyphPath('M9.2 17.4 L14.8 17.4 L14.8 19.4 L9.2 19.4 Z', solid: true),
  GlyphPolyline([
    GlyphVertex(12, 7.6),
    GlyphVertex(12, 11.4),
  ], role: GlyphRole.detail),
  GlyphCircle(12, 13.8, 0.9, role: GlyphRole.detail, solid: true),
]);

/// 奖杯（排行榜）。
const _g_trophy = Glyph([
  // 杯体
  GlyphPath('M7 4 L17 4 L17 9 C17 12 14.9 14 12 14 C9.1 14 7 12 7 9 Z'),
  // 双耳
  GlyphPath(
    'M7 5.6 L4.4 5.6 L4.4 8 A3.4 3.4 0 0 0 7.2 11.2',
    role: GlyphRole.line,
  ),
  GlyphPath(
    'M17 5.6 L19.6 5.6 L19.6 8 A3.4 3.4 0 0 1 16.8 11.2',
    role: GlyphRole.line,
  ),
  // 柄与座
  GlyphPolyline([
    GlyphVertex(12, 14),
    GlyphVertex(12, 17.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.6, 20.5),
    GlyphVertex(15.4, 20.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(9.6, 17.6),
    GlyphVertex(14.4, 17.6, 0.6),
  ], role: GlyphRole.line),
]);

/// 火焰（热度 / 爆款）。
const _g_fire = Glyph([
  GlyphPath(
    'M12 3.2 C9.4 6.2 6.8 9.4 6.8 13.2 '
    'A5.2 5.2 0 0 0 17.2 13.2 '
    'C17.2 10.8 16.2 8.9 14.9 7.3 '
    'C14.5 8.5 13.8 9.1 13.2 8.9 '
    'C12.3 8.6 12.5 6.2 12 3.2 Z',
  ),
  // 内焰
  GlyphPath(
    'M12 12.2 C10.9 13.4 10.6 14.2 10.6 15 '
    'A1.9 1.9 0 0 0 13.4 15 '
    'C13.4 14.1 12.9 13.2 12 12.2 Z',
    role: GlyphRole.detail,
  ),
]);

/// 骰子（随机）。
const _g_dice = Glyph([
  GlyphBox(4, 4, 20, 20, 3.2),
  GlyphCircle(9, 9, 1.15, role: GlyphRole.detail, solid: true),
  GlyphCircle(12, 12, 1.15, role: GlyphRole.detail, solid: true),
  GlyphCircle(15, 15, 1.15, role: GlyphRole.detail, solid: true),
]);

/// 指南针（探索 / 发现）。
/// 末点原先又写了一遍首点：`closed: true` 已经闭合，重复顶点会让
/// `GlyphPolyline._corner` 除以长度 0 的两个向量，算出 NaN 路径。
const _g_compass = Glyph([
  GlyphCircle(12, 12, 8.4),
  GlyphPolyline(
    [
      GlyphVertex(15.4, 8.6),
      GlyphVertex(13.2, 13.2, 0.5),
      GlyphVertex(8.6, 15.4, 0.5),
      GlyphVertex(10.8, 10.8, 0.5),
    ],
    closed: true,
    role: GlyphRole.detail,
  ),
]);

/// 店面（插件商店 / 市集）。
const _g_storefront = Glyph([
  // 雨棚
  GlyphPolyline([
    GlyphVertex(4.6, 8),
    GlyphVertex(5.6, 4, 0.6),
    GlyphVertex(18.4, 4, 0.6),
    GlyphVertex(19.4, 8, 0.6),
  ], role: GlyphRole.line),
  // 棚沿波浪
  GlyphPolyline([
    GlyphVertex(4.6, 8),
    GlyphVertex(8.2, 8, 0.5),
    GlyphVertex(8.2, 9.4, 0.5),
    GlyphVertex(12, 9.4, 0.5),
    GlyphVertex(12, 8, 0.5),
    GlyphVertex(15.8, 8, 0.5),
    GlyphVertex(15.8, 9.4, 0.5),
    GlyphVertex(19.4, 9.4, 0.5),
  ], role: GlyphRole.detail),
  // 店身
  GlyphPolyline([
    GlyphVertex(5.6, 11.4),
    GlyphVertex(5.6, 20),
    GlyphVertex(18.4, 20),
    GlyphVertex(18.4, 11.4),
  ], role: GlyphRole.line),
  // 门
  GlyphPolyline([
    GlyphVertex(10.2, 20),
    GlyphVertex(10.2, 14.8, 0.6),
    GlyphVertex(13.8, 14.8, 0.6),
    GlyphVertex(13.8, 20),
  ], role: GlyphRole.detail),
]);

/// 应用矩阵（插件 / 功能集合的兜底）：三行三列实心圆点。
const _g_apps = Glyph([
  GlyphCircle(5.6, 5.6, 1.5, solid: true),
  GlyphCircle(12.0, 5.6, 1.5, solid: true),
  GlyphCircle(18.4, 5.6, 1.5, solid: true),
  GlyphCircle(5.6, 12.0, 1.5, solid: true),
  GlyphCircle(12.0, 12.0, 1.5, solid: true),
  GlyphCircle(18.4, 12.0, 1.5, solid: true),
  GlyphCircle(5.6, 18.4, 1.5, solid: true),
  GlyphCircle(12.0, 18.4, 1.5, solid: true),
  GlyphCircle(18.4, 18.4, 1.5, solid: true),
]);

/// 分类（圈 + 方 + 三角，三种形并列）。
const _g_category = Glyph([
  GlyphCircle(12, 6.9, 3.3),
  GlyphBox(3.4, 13.6, 10.2, 20.4, 1.6),
  GlyphPolyline([
    GlyphVertex(14.2, 20.2),
    GlyphVertex(17.8, 13.8, 0.5),
    GlyphVertex(21.4, 20.2, 0.5),
  ], closed: true),
]);

/// 轮盘（径向菜单）：带缺口的外环 + 中心点。
const _g_donut = Glyph([
  GlyphPath('M17.2 5.9 A8 8 0 1 0 19.9 10.5'),
  GlyphCircle(12, 12, 2.2, solid: true),
]);

/// 字幕（视频画面 + 底部两行字）。
const _g_subtitles = Glyph([
  GlyphBox(3.5, 4.5, 20.5, 19.5, 2),
  GlyphPolyline([
    GlyphVertex(7, 13.5),
    GlyphVertex(17, 13.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7, 16.3),
    GlyphVertex(12.5, 16.3),
  ], role: GlyphRole.detail),
]);

/// 手柄（游戏手柄输入）。
const _g_gamepad = Glyph([
  GlyphBox(3, 7.2, 21, 16.8, 4.8),
  GlyphPolyline([
    GlyphVertex(7.2, 9.6),
    GlyphVertex(7.2, 14.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(4.8, 12),
    GlyphVertex(9.6, 12),
  ], role: GlyphRole.detail),
  GlyphCircle(15.6, 10.8, 1.05, role: GlyphRole.detail, solid: true),
  GlyphCircle(18.4, 13.2, 1.05, role: GlyphRole.detail, solid: true),
]);

/// 火箭（性能 / 实验特性）。
const _g_rocket = Glyph([
  GlyphPath(
    'M12 2.8 C14.4 4.8 15.6 7.6 15.6 10.8 L15.6 14.2 '
    'L8.4 14.2 L8.4 10.8 C8.4 7.6 9.6 4.8 12 2.8 Z',
  ),
  GlyphCircle(12, 9.2, 1.5, role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(8.4, 11.4),
    GlyphVertex(5.8, 15.4, 0.5),
    GlyphVertex(8.4, 16.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.6, 11.4),
    GlyphVertex(18.2, 15.4, 0.5),
    GlyphVertex(15.6, 16.4),
  ], role: GlyphRole.line),
  GlyphPath(
    'M10.4 16 C10.4 18 11.2 19.3 12 20.8 '
    'C12.8 19.3 13.6 18 13.6 16',
    role: GlyphRole.detail,
  ),
]);

/// 荧光笔（内容高亮）。
const _g_highlight = Glyph([
  GlyphPolyline([
    GlyphVertex(14.6, 3.6),
    GlyphVertex(20.4, 9.4, 0.6),
    GlyphVertex(12, 17.8, 0.6),
    GlyphVertex(6.2, 12, 0.6),
  ], closed: true),
  GlyphPolyline(
    [
      GlyphVertex(6.2, 12),
      GlyphVertex(4, 20.2, 0.5),
      GlyphVertex(12, 17.8, 0.5),
    ],
    closed: true,
    role: GlyphRole.detail,
  ),
]);

/// 甲虫（调试）。
const _g_bug = Glyph([
  GlyphPath(
    'M12 7.6 C14.6 7.6 16.4 9.6 16.4 12.6 '
    'C16.4 15.8 14.4 18.2 12 18.2 '
    'C9.6 18.2 7.6 15.8 7.6 12.6 C7.6 9.6 9.4 7.6 12 7.6 Z',
  ),
  GlyphPath('M9.6 7 A2.6 2.6 0 0 1 14.4 7', role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(10.5, 5),
    GlyphVertex(9.6, 3.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(13.5, 5),
    GlyphVertex(14.4, 3.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7.6, 10.4),
    GlyphVertex(4.8, 9.2),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7.6, 13.4),
    GlyphVertex(4.6, 13.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7.6, 16),
    GlyphVertex(5, 17.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(16.4, 10.4),
    GlyphVertex(19.2, 9.2),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(16.4, 13.4),
    GlyphVertex(19.4, 13.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(16.4, 16),
    GlyphVertex(19, 17.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(12, 8.8),
    GlyphVertex(12, 18.2),
  ], role: GlyphRole.detail),
]);

