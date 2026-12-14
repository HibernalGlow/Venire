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

/// 日榜 / 今日日历（日历框 + 居中实心「1」单日标记）。
const _g_calendarDay = Glyph([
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
  GlyphPolyline([
    GlyphVertex(10.8, 13.4),
    GlyphVertex(12.4, 12.2, 0.3),
    GlyphVertex(12.4, 17.6),
  ], role: GlyphRole.detail),
]);

/// 周榜 / 日期区间日历（日历框 + 横向整周高亮胶囊条）。
const _g_calendarWeek = Glyph([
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
  GlyphPath(
    'M6.6 13.4 L17.4 13.4 L17.4 16.4 L6.6 16.4 Z',
    role: GlyphRole.detail,
    solid: true,
  ),
]);

/// 月榜 / 月历（日历框 + 3×2 日期网格点阵）。
const _g_calendarMonth = Glyph([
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
  GlyphCircle(8, 12.8, 1.0, role: GlyphRole.detail, solid: true),
  GlyphCircle(12, 12.8, 1.0, role: GlyphRole.detail, solid: true),
  GlyphCircle(16, 12.8, 1.0, role: GlyphRole.detail, solid: true),
  GlyphCircle(8, 16.6, 1.0, role: GlyphRole.detail, solid: true),
  GlyphCircle(12, 16.6, 1.0, role: GlyphRole.detail, solid: true),
  GlyphCircle(16, 16.6, 1.0, role: GlyphRole.detail, solid: true),
]);

/// 等宽 2×2 网格（与不等高瀑布流 [dashboard] 区分）。
const _g_gridView = Glyph([
  GlyphBox(3.8, 3.8, 10.6, 10.6, 1.8),
  GlyphBox(13.4, 3.8, 20.2, 10.6, 1.8),
  GlyphBox(3.8, 13.4, 10.6, 20.2, 1.8),
  GlyphBox(13.4, 13.4, 20.2, 20.2, 1.8),
]);

/// 筛选漏斗（与参数滑块 [sliders] 区分）。
const _g_filter = Glyph([
  GlyphPolyline([
    GlyphVertex(3.8, 5.2),
    GlyphVertex(20.2, 5.2),
    GlyphVertex(14, 12.6, 0.8),
    GlyphVertex(14, 18.8, 0.6),
    GlyphVertex(10, 20.4, 0.6),
    GlyphVertex(10, 12.6, 0.8),
  ], closed: true),
]);

/// 取消筛选（漏斗 + 斜杠）。
const _g_filterOff = Glyph([
  GlyphPolyline([
    GlyphVertex(3.8, 5.2),
    GlyphVertex(20.2, 5.2),
    GlyphVertex(14, 12.6, 0.8),
    GlyphVertex(14, 18.8, 0.6),
    GlyphVertex(10, 20.4, 0.6),
    GlyphVertex(10, 12.6, 0.8),
  ], closed: true, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.2, 4.2),
    GlyphVertex(19.8, 19.8),
  ], role: GlyphRole.detail),
]);

/// 多人群组（前景人物 + 右后方副人物，与单人 [account] 区分）。
const _g_people = Glyph([
  GlyphCircle(9.2, 8.2, 3.2),
  GlyphPath('M3.4 19.4 C3.4 15.6 5.9 13.8 9.2 13.8 C12.5 13.8 15 15.6 15 19.4'),
  GlyphCircle(16.2, 9.2, 2.5, role: GlyphRole.line),
  GlyphPath(
    'M15.8 14.2 C18.4 14.4 20.6 16.1 20.6 19.4',
    role: GlyphRole.line,
  ),
]);

/// 添加用户 / 关注画师（人物 + 右侧加号）。
const _g_personAdd = Glyph([
  GlyphCircle(9.5, 8.2, 3.4),
  GlyphPath('M3.6 19.6 C3.6 15.8 6.2 14 9.5 14 C12.8 14 15.4 15.8 15.4 19.6'),
  GlyphPolyline([
    GlyphVertex(18.2, 9.6),
    GlyphVertex(18.2, 15.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.4, 12.4),
    GlyphVertex(21, 12.4),
  ], role: GlyphRole.line),
]);

/// 移除用户 / 取消关注（人物 + 右侧减号）。
const _g_personRemove = Glyph([
  GlyphCircle(9.5, 8.2, 3.4),
  GlyphPath('M3.6 19.6 C3.6 15.8 6.2 14 9.5 14 C12.8 14 15.4 15.8 15.4 19.6'),
  GlyphPolyline([
    GlyphVertex(15.4, 12.4),
    GlyphVertex(21, 12.4),
  ], role: GlyphRole.line),
]);

/// 添加书签（书签丝带 + 内部加号）。
const _g_bookmarkAdd = Glyph([
  GlyphPolyline([
    GlyphVertex(6.2, 4.2),
    GlyphVertex(17.8, 4.2),
    GlyphVertex(17.8, 20.2),
    GlyphVertex(12, 16.4, 0.8),
    GlyphVertex(6.2, 20.2),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(12, 7.6),
    GlyphVertex(12, 12.8),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(9.4, 10.2),
    GlyphVertex(14.6, 10.2),
  ], role: GlyphRole.detail),
]);

/// 移除书签（书签丝带 + 内部减号）。
const _g_bookmarkRemove = Glyph([
  GlyphPolyline([
    GlyphVertex(6.2, 4.2),
    GlyphVertex(17.8, 4.2),
    GlyphVertex(17.8, 20.2),
    GlyphVertex(12, 16.4, 0.8),
    GlyphVertex(6.2, 20.2),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(9.4, 10.2),
    GlyphVertex(14.6, 10.2),
  ], role: GlyphRole.detail),
]);

/// 单曲循环（循环箭头 + 居中「1」）。
const _g_loopOne = Glyph([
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
  GlyphPolyline([
    GlyphVertex(10.9, 10.4),
    GlyphVertex(12.2, 9.2, 0.3),
    GlyphVertex(12.2, 14.8),
  ], role: GlyphRole.detail),
]);

/// 左上方向箭头（与右上 [openExternal] 镜像区分）。
const _g_northWest = Glyph([
  GlyphPolyline([
    GlyphVertex(17.8, 17.8),
    GlyphVertex(6.2, 6.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(6.2, 13.4),
    GlyphVertex(6.2, 6.2, 0.6),
    GlyphVertex(13.4, 6.2),
  ], role: GlyphRole.line),
]);

/// 合并汇流（下两支汇合向上箭头，与 [split] 互为反义）。
const _g_merge = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 4.4),
    GlyphVertex(12, 12.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.4, 7.8),
    GlyphVertex(12, 4.2, 0.6),
    GlyphVertex(15.6, 7.8),
  ], role: GlyphRole.line),
  GlyphPath('M12 12.2 L6.4 19.2', role: GlyphRole.line),
  GlyphPath('M12 12.2 L17.6 19.2', role: GlyphRole.line),
]);

/// 登录 / 进入（右门框 + 向右进入箭头，与 [export] 退出区分）。
const _g_login = Glyph([
  GlyphPolyline([
    GlyphVertex(12.4, 4.6),
    GlyphVertex(19.2, 4.6, 1.2),
    GlyphVertex(19.2, 19.4, 1.2),
    GlyphVertex(12.4, 19.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.4, 12),
    GlyphVertex(14.8, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(11.2, 8.4),
    GlyphVertex(14.8, 12, 0.6),
    GlyphVertex(11.2, 15.6),
  ], role: GlyphRole.line),
]);

/// 放大字号（A + 加号）。
const _g_textIncrease = Glyph([
  GlyphPolyline([
    GlyphVertex(3.6, 18.4),
    GlyphVertex(8.2, 6.2, 0.5),
    GlyphVertex(12.8, 18.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.2, 14.4),
    GlyphVertex(11.2, 14.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(17.8, 9.2),
    GlyphVertex(17.8, 14.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15, 12),
    GlyphVertex(20.6, 12),
  ], role: GlyphRole.line),
]);

/// 缩小字号（A + 减号）。
const _g_textDecrease = Glyph([
  GlyphPolyline([
    GlyphVertex(3.6, 18.4),
    GlyphVertex(8.2, 6.2, 0.5),
    GlyphVertex(12.8, 18.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.2, 14.4),
    GlyphVertex(11.2, 14.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(15, 12),
    GlyphVertex(20.6, 12),
  ], role: GlyphRole.line),
]);

/// 头戴式耳机（听书 / 音频，与音符 [music] 区分）。
const _g_headphones = Glyph([
  GlyphPath('M4.2 14.2 L4.2 12 A7.8 7.8 0 0 1 19.8 12 L19.8 14.2'),
  GlyphBox(3.6, 13.4, 7.6, 19.4, 1.6),
  GlyphBox(16.4, 13.4, 20.4, 19.4, 1.6),
]);

/// 点赞（大拇指，与星标 [star] 区分）。
const _g_thumbUp = Glyph([
  GlyphBox(3.8, 10.8, 7.6, 19.6, 1.2),
  GlyphPath(
    'M7.6 11.4 L11.4 4.8 C12.4 4.8 13.6 5.6 13.6 7.2 L13 10.2 '
    'L18.6 10.2 C19.8 10.2 20.6 11.2 20.4 12.4 L19.2 18.2 '
    'C19 19.1 18.2 19.6 17.2 19.6 L7.6 19.6 Z',
  ),
]);

/// RSS 订阅源（左下圆点 + 两道 1/4 同心弧，与 Wi-Fi 区分）。
const _g_rssFeed = Glyph([
  GlyphCircle(6.2, 17.8, 1.8, solid: true),
  GlyphPath('M4.6 11.2 A8.2 8.2 0 0 1 12.8 19.4', role: GlyphRole.line),
  GlyphPath('M4.6 5.2 A14.2 14.2 0 0 1 18.8 19.4', role: GlyphRole.line),
]);

/// 关闭字幕（字幕框 + 斜杠）。
const _g_subtitlesOff = Glyph([
  GlyphBox(3.4, 5.4, 20.6, 18.6, 2.2, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(6.8, 14.6),
    GlyphVertex(11.2, 14.6),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(4.2, 4.2),
    GlyphVertex(19.8, 19.8),
  ], role: GlyphRole.detail),
]);

/// 禁用扩展（拼图方块 + 斜杠）。
const _g_puzzleOff = Glyph([
  GlyphBox(5.2, 5.2, 18.8, 18.8, 2.4, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.2, 4.2),
    GlyphVertex(19.8, 19.8),
  ], role: GlyphRole.detail),
]);

/// 无密钥 / 禁用密钥（钥匙 + 斜杠）。
const _g_keyOff = Glyph([
  GlyphCircle(8.4, 12, 3.6, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 12),
    GlyphVertex(20.2, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.2, 4.2),
    GlyphVertex(19.8, 19.8),
  ], role: GlyphRole.detail),
]);

/// 取消归档 / 还原箱（归档箱 + 向上箭头）。
const _g_unarchive = Glyph([
  GlyphBox(3.8, 4.6, 20.2, 8.6, 1.2),
  GlyphBox(5.2, 8.6, 18.8, 19.6, 1.8),
  GlyphPolyline([
    GlyphVertex(12, 16.8),
    GlyphVertex(12, 11.4),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(9.4, 13.8),
    GlyphVertex(12, 11.2, 0.4),
    GlyphVertex(14.6, 13.8),
  ], role: GlyphRole.detail),
]);

/// 低音量（喇叭 + 单道声波）。
const _g_volumeDown = Glyph([
  GlyphPolyline([
    GlyphVertex(4.6, 9.4),
    GlyphVertex(8.2, 9.4, 0.8),
    GlyphVertex(12.8, 5.4, 0.8),
    GlyphVertex(12.8, 18.6, 0.8),
    GlyphVertex(8.2, 14.6, 0.8),
    GlyphVertex(4.6, 14.6),
  ], closed: true),
  GlyphPath('M16.2 9.4 A4 4 0 0 1 16.2 14.6', role: GlyphRole.detail),
]);

/// 双左箭头（快速后退 / 首尾跳转）。
const _g_chevronDoubleBack = Glyph([
  GlyphPolyline([
    GlyphVertex(11.4, 6.2),
    GlyphVertex(5.8, 12, 0.6),
    GlyphVertex(11.4, 17.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17.6, 6.2),
    GlyphVertex(12, 12, 0.6),
    GlyphVertex(17.6, 17.8),
  ], role: GlyphRole.line),
]);

/// 双右箭头（快速前进 / 首尾跳转）。
const _g_chevronDoubleForward = Glyph([
  GlyphPolyline([
    GlyphVertex(6.4, 6.2),
    GlyphVertex(12, 12, 0.6),
    GlyphVertex(6.4, 17.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12.6, 6.2),
    GlyphVertex(18.2, 12, 0.6),
    GlyphVertex(12.6, 17.8),
  ], role: GlyphRole.line),
]);

/// 新人 / 新内容徽章（菱形花瓣徽章 + 中心实心点，与 [sparkle] 区分）。
const _g_badgeNew = Glyph([
  GlyphPath(
    'M12 3.2 L15.2 6.8 L19.8 7.8 L18.2 12.2 L19.8 16.6 '
    'L15.2 17.6 L12 20.8 L8.8 17.6 L4.2 16.6 L5.8 12.2 '
    'L4.2 7.8 L8.8 6.8 Z',
  ),
  GlyphCircle(12, 12, 2.2, role: GlyphRole.detail, solid: true),
]);

/// 爪印（兽耳 / 宠物分类，与 [sparkle] 区分）。
const _g_paw = Glyph([
  GlyphCircle(12, 15.2, 3.4),
  GlyphCircle(6.8, 10.6, 1.8),
  GlyphCircle(10.2, 7.2, 1.8),
  GlyphCircle(13.8, 7.2, 1.8),
  GlyphCircle(17.2, 10.6, 1.8),
]);

/// 柱状统计图（递增三柱，与排行榜领奖台 [leaderboard] 区分）。
const _g_barChart = Glyph([
  GlyphBox(4.2, 13.4, 8.2, 19.8, 1.2),
  GlyphBox(10, 8.8, 14, 19.8, 1.2),
  GlyphBox(15.8, 4.4, 19.8, 19.8, 1.2),
]);

/// 关注动态流（前景卡片 + 左下错位背卡片）。
const _g_dynamicFeed = Glyph([
  GlyphBox(7.2, 4.4, 20.2, 15.4, 2.0),
  GlyphPolyline([
    GlyphVertex(4, 9.2),
    GlyphVertex(4, 18.6, 1.4),
    GlyphVertex(15.8, 18.6),
  ], role: GlyphRole.line),
]);

/// 工作空间（三圆聚合，与 3×3 九宫格 [apps] 区分）。
const _g_workspaces = Glyph([
  GlyphCircle(12, 7.4, 3.1),
  GlyphCircle(7.4, 15.6, 3.1),
  GlyphCircle(16.6, 15.6, 3.1),
]);

/// Pixiv 站点标志（小写 p 轮廓：修长竖笔 + 圆润右弧，带轻微顶撇）。
const _g_pixiv = Glyph([
  GlyphPolyline([
    GlyphVertex(6.2, 7.2),
    GlyphVertex(8.2, 5.2, 0.8),
    GlyphVertex(8.2, 20.5),
  ], role: GlyphRole.line),
  GlyphArc(
    12.2,
    10.6,
    5.3,
    -math.pi * 0.72,
    math.pi * 1.44,
    role: GlyphRole.line,
  ),
]);

/// Pixiv 未关联/搜索态标志（左上小写 p + 右下放大镜）。
const _g_pixivSearch = Glyph([
  GlyphPolyline([
    GlyphVertex(5.2, 6.8),
    GlyphVertex(6.8, 5.2, 0.7),
    GlyphVertex(6.8, 18.0),
  ], role: GlyphRole.line),
  GlyphArc(
    9.8,
    9.5,
    4.0,
    -math.pi * 0.72,
    math.pi * 1.44,
    role: GlyphRole.line,
  ),
  GlyphCircle(16.5, 16.5, 2.8, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18.5, 18.5),
    GlyphVertex(20.5, 20.5),
  ], role: GlyphRole.line),
]);


