part of 'app_glyphs.dart';

/// 静音（喇叭 + 叉）。
const _g_volumeOff = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 9.4),
    GlyphVertex(7.6, 9.4, 0.8),
    GlyphVertex(12.2, 5.4, 0.8),
    GlyphVertex(12.2, 18.6, 0.8),
    GlyphVertex(7.6, 14.6, 0.8),
    GlyphVertex(4, 14.6),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(15.8, 9.6),
    GlyphVertex(19.8, 14.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(19.8, 9.6),
    GlyphVertex(15.8, 14.4),
  ], role: GlyphRole.detail),
]);

/// 对比度（半实心圆）。
const _g_contrast = Glyph([
  GlyphCircle(12, 12, 8.4),
  GlyphPath('M12 3.6 A8.4 8.4 0 0 1 12 20.4 Z', solid: true),
]);

/// 循环（重复播放）。
const _g_loop = Glyph([
  GlyphPath('M5.6 10.2 C5.6 6.9 8.2 4.9 11.4 4.9 L17.6 4.9'),
  GlyphPolyline([
    GlyphVertex(15.2, 2.4),
    GlyphVertex(17.8, 4.9, 0.4),
    GlyphVertex(15.2, 7.4),
  ], role: GlyphRole.line),
  GlyphPath('M18.4 13.8 C18.4 17.1 15.8 19.1 12.6 19.1 L6.4 19.1'),
  GlyphPolyline([
    GlyphVertex(8.8, 16.6),
    GlyphVertex(6.2, 19.1, 0.4),
    GlyphVertex(8.8, 21.6),
  ], role: GlyphRole.line),
]);

/// 电源。
const _g_power = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 3.6),
    GlyphVertex(12, 11),
  ], role: GlyphRole.line),
  GlyphPath('M8.2 6.1 A7.5 7.5 0 1 0 15.8 6.1'),
]);

/// 搜索无果（放大镜 + 斜杠）。
const _g_searchOff = Glyph([
  // 这颗不转 body：斜杠伸出镜片之外。`detail` 在 fill>0.5 之后是**挖空**，
  // 出界那两段会被擦掉；留 `line` 又会被实心镜片同色吞掉（出图两条都验过）。
  // 它是状态符号，不是选中态，没有要填充的地方。
  GlyphCircle(10.3, 10.3, 6.9, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.18, 15.18),
    GlyphVertex(20.6, 20.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.2, 4.2),
    GlyphVertex(19.8, 19.8),
  ], role: GlyphRole.detail),
]);

/// 盾牌（安全 / 防护）。
const _g_shield = Glyph([
  GlyphPath(
    'M12 3.4 L19.6 6.4 L19.6 11.4 '
    'C19.6 16.4 16.5 19.7 12 21.1 '
    'C7.5 19.7 4.4 16.4 4.4 11.4 L4.4 6.4 Z',
  ),
]);

/// 趋势折线（统计 / 热度走向）。
const _g_trend = Glyph([
  GlyphPolyline([
    GlyphVertex(3.6, 17.4),
    GlyphVertex(9, 11.4, 0.6),
    GlyphVertex(13, 14.4, 0.6),
    GlyphVertex(20.4, 5.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.8, 5.8),
    GlyphVertex(20.4, 5.8, 0.5),
    GlyphVertex(20.4, 10.4),
  ], role: GlyphRole.detail),
]);

/// 日历。
const _g_calendar = Glyph([
  GlyphBox(3.8, 5, 20.2, 20, 2.2),
  GlyphPolyline([
    GlyphVertex(3.8, 9.6),
    GlyphVertex(20.2, 9.6),
  ], role: GlyphRole.detail),
  GlyphPolyline([GlyphVertex(8, 3), GlyphVertex(8, 7)], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(16, 3),
    GlyphVertex(16, 7),
  ], role: GlyphRole.line),
]);

/// 饼图（占比）。
const _g_pieChart = Glyph([
  GlyphCircle(12, 12, 8.4),
  GlyphPath('M12 3.6 L12 12 L19.6 15.5', role: GlyphRole.detail),
]);

/// 音符（音频文件）。
const _g_music = Glyph([
  GlyphPolyline([
    GlyphVertex(9.6, 17.8),
    GlyphVertex(9.6, 4.6),
    GlyphVertex(18.4, 3),
    GlyphVertex(18.4, 16),
  ], role: GlyphRole.line),
  GlyphCircle(7.2, 17.8, 2.4),
  GlyphCircle(16, 16, 2.4),
]);

/// 新建文件夹（文件夹 + 加号）。
const _g_folderPlus = Glyph([
  GlyphPolyline([
    GlyphVertex(3.6, 19.6),
    GlyphVertex(3.6, 5),
    GlyphVertex(9.2, 5, 0.8),
    GlyphVertex(11.4, 7.2, 0.8),
    GlyphVertex(20.4, 7.2),
    GlyphVertex(20.4, 19.6, 0.8),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(12, 11),
    GlyphVertex(12, 16),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(9.5, 13.5),
    GlyphVertex(14.5, 13.5),
  ], role: GlyphRole.detail),
]);

/// 菜单（三条横线）。
const _g_menu = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 6.6),
    GlyphVertex(20, 6.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 12),
    GlyphVertex(20, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 17.4),
    GlyphVertex(20, 17.4),
  ], role: GlyphRole.line),
]);

/// 收拢（两支相向箭头，与 [openInFull] 成对）。
const _g_compress = Glyph([
  GlyphPolyline([
    GlyphVertex(9.4, 9.4),
    GlyphVertex(4.8, 4.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.8, 8.2),
    GlyphVertex(4.8, 4.8, 0.6),
    GlyphVertex(8.6, 4.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14.6, 14.6),
    GlyphVertex(19.2, 19.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(19.2, 15.4),
    GlyphVertex(19.2, 19.2, 0.6),
    GlyphVertex(15.4, 19.2),
  ], role: GlyphRole.line),
]);

/// 画中画（大框内嵌实心小框）。
const _g_pip = Glyph([
  GlyphBox(3.2, 5, 20.8, 19, 2),
  GlyphPath(
    'M12.2 11.2 L19.4 11.2 L19.4 16.6 L12.2 16.6 Z',
    role: GlyphRole.detail,
    solid: true,
  ),
]);

/// 窗口最小化（下横线）。
const _g_windowMinimize = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 17.4),
    GlyphVertex(19, 17.4),
  ], role: GlyphRole.line),
]);

/// 窗口最大化（方框）。
const _g_windowMaximize = Glyph([GlyphBox(4.4, 6, 19.6, 18, 1.8)]);

/// 窗口还原（前后两个方框）。
const _g_windowRestore = Glyph([
  GlyphPolyline([
    GlyphVertex(8, 8),
    GlyphVertex(8, 4.6, 0.8),
    GlyphVertex(19.4, 4.6, 0.8),
    GlyphVertex(19.4, 16, 0.8),
    GlyphVertex(16, 16),
  ], role: GlyphRole.line),
  GlyphBox(4.6, 8, 16, 19.4, 1.8),
]);

/// 破图（相框 + 山形裂口 + 叉）。
const _g_brokenImage = Glyph([
  GlyphBox(3.4, 4.6, 20.6, 19.4, 2),
  GlyphPath('M3.4 15.6 L8 11.2 L12.4 15.4', role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(15.4, 9.4),
    GlyphVertex(19.4, 13.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(19.4, 9.4),
    GlyphVertex(15.4, 13.4),
  ], role: GlyphRole.detail),
]);

/// 实验（烧瓶）。
const _g_science = Glyph([
  GlyphPolyline([
    GlyphVertex(9.6, 3.6),
    GlyphVertex(9.6, 10),
    GlyphVertex(4.6, 17.8, 0.6),
    GlyphVertex(6.4, 20.4, 0.6),
    GlyphVertex(17.6, 20.4, 0.6),
    GlyphVertex(19.4, 17.8, 0.6),
    GlyphVertex(14.4, 10),
    GlyphVertex(14.4, 3.6),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(8.2, 3.6),
    GlyphVertex(15.8, 3.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7.4, 14.4),
    GlyphVertex(16.6, 14.4),
  ], role: GlyphRole.detail),
]);

/// 回复（左转箭头）。
const _g_reply = Glyph([
  GlyphPolyline([
    GlyphVertex(9.4, 5.4),
    GlyphVertex(4, 10.8, 0.6),
    GlyphVertex(9.4, 16.2),
  ], role: GlyphRole.line),
  GlyphPath(
    'M4 10.8 L13.4 10.8 C17.4 10.8 20 13.4 20 17.4 L20 18.6',
    role: GlyphRole.line,
  ),
]);

/// 附件（回形针）。
const _g_attach = Glyph([
  GlyphPath(
    'M15.8 11.2 L9.2 17.8 C7.4 19.6 4.6 19.6 2.9 17.8 '
    'C1.2 16.1 1.2 13.3 2.9 11.6 L10.9 3.6 '
    'C12 2.5 13.9 2.5 15 3.6 C16.1 4.7 16.1 6.6 15 7.7 '
    'L7.8 14.9 C7.3 15.4 6.4 15.4 5.9 14.9',
    role: GlyphRole.line,
  ),
]);

/// 单选选中（环 + 实心点）。
const _g_radioChecked = Glyph([
  GlyphCircle(12, 12, 8.4),
  GlyphCircle(12, 12, 3.4, role: GlyphRole.detail, solid: true),
]);

/// 清除图层（层 + 斜杠）。
const _g_layersClear = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 3.4),
    GlyphVertex(20.6, 8),
    GlyphVertex(12, 12.6),
    GlyphVertex(3.4, 8, 0.8),
  ], closed: true),
  GlyphPath('M6.4 12.4 L3.4 14 L12 18.6 L15.4 16.8', role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(4.6, 4.6),
    GlyphVertex(19.4, 19.4),
  ], role: GlyphRole.detail),
]);

/// 排行榜（三根高矮领奖台柱，body 可随选中态填充）。
const _g_leaderboard = Glyph([
  GlyphBox(3.4, 10.6, 8.2, 20.2, 1.4),
  GlyphBox(9.6, 4.4, 14.4, 20.2, 1.4),
  GlyphBox(15.8, 12.8, 20.6, 20.2, 1.4),
]);

