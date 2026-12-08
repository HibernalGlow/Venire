part of 'app_glyphs.dart';

const _g_dashboard = Glyph([
  GlyphBox(3.5, 3.5, 10.5, 11.5, 2),
  GlyphBox(13.5, 3.5, 20.5, 9.5, 2),
  GlyphBox(3.5, 14.5, 10.5, 20.5, 2),
  GlyphBox(13.5, 12.5, 20.5, 20.5, 2),
]);

const _g_proxies = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphOval(8.2, 3.2, 15.8, 20.8, role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(3.2, 12),
    GlyphVertex(20.8, 12),
  ], role: GlyphRole.detail),
]);

const _g_profiles = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 3, 2.5),
    GlyphVertex(13.5, 3, 1),
    GlyphVertex(19, 8.5, 1),
    GlyphVertex(19, 21, 2.5),
    GlyphVertex(5, 21, 2.5),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(13.5, 3.2),
    GlyphVertex(13.5, 8.5, 1.5),
    GlyphVertex(18.8, 8.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(8.5, 12.5),
    GlyphVertex(15.5, 12.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(8.5, 16),
    GlyphVertex(13, 16),
  ], role: GlyphRole.detail),
]);

const _g_requests = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphPolyline([
    GlyphVertex(12, 7.2),
    GlyphVertex(12, 12, 0.6),
    GlyphVertex(15.2, 14),
  ], role: GlyphRole.detail),
]);

/// 历史：环**就是**钟面（原来是一颗 r=9 的大环里浮着 r=4.6 的小钟，
/// 中间空出一圈环带，读起来像「箍住的小钟」而不是「往回走的钟」）。
/// 箭头沿用 `sync` 的写法：弧在左上留 90° 缺口，短折线接出角点，
/// 角点的两条臂正好从缺口里穿过圆周，所以不会和环本身叠成一团。
const _g_history = Glyph([
  GlyphArc(
    12,
    12,
    7.07,
    math.pi * 0.8611,
    math.pi * -1.6111,
    role: GlyphRole.line,
  ),
  GlyphPolyline([
    GlyphVertex(7, 7),
    GlyphVertex(5.5, 8.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.5, 4.9),
    GlyphVertex(5.5, 8.5, 0.4),
    GlyphVertex(9.1, 8.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 8.2),
    GlyphVertex(12, 12, 0.5),
    GlyphVertex(14.8, 13.4),
  ], role: GlyphRole.detail),
]);

const _g_connections = Glyph([
  GlyphCircle(12, 5.2, 2.4),
  GlyphCircle(5.2, 17.6, 2.4),
  GlyphCircle(18.8, 17.6, 2.4),
  GlyphLink(Offset(12, 5.2), Offset(5.2, 17.6), 2.4),
  GlyphLink(Offset(12, 5.2), Offset(18.8, 17.6), 2.4),
  GlyphLink(Offset(5.2, 17.6), Offset(18.8, 17.6), 2.4),
]);

const _g_dns = Glyph([
  GlyphBox(3.5, 3.5, 20.5, 10.5, 2.5),
  GlyphBox(3.5, 13.5, 20.5, 20.5, 2.5),
  GlyphCircle(7.2, 7, 1.1, role: GlyphRole.detail, solid: true),
  GlyphCircle(7.2, 17, 1.1, role: GlyphRole.detail, solid: true),
]);

const _g_resources = Glyph([
  GlyphBox(3, 3.5, 21, 8.5, 1.8),
  GlyphBox(4.5, 10.8, 19.5, 20.5, 2.2),
  GlyphPolyline([
    GlyphVertex(10, 14.2),
    GlyphVertex(14, 14.2),
  ], role: GlyphRole.detail),
]);

const _g_logs = Glyph([
  GlyphBox(3, 4.5, 21, 19.5, 3.5),
  GlyphPolyline([
    GlyphVertex(7.3, 9.3),
    GlyphVertex(9.9, 11.9, 0.4),
    GlyphVertex(7.3, 14.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(12.2, 14.5),
    GlyphVertex(16.2, 14.5),
  ], role: GlyphRole.detail),
]);

const _g_tools = Glyph([
  GlyphBox(3, 7, 21, 20, 2.8),
  GlyphPolyline([
    GlyphVertex(9, 7),
    GlyphVertex(9, 4.6, 1.4),
    GlyphVertex(15, 4.6, 1.4),
    GlyphVertex(15, 7),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(3.2, 12.6),
    GlyphVertex(9.6, 12.6),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(14.4, 12.6),
    GlyphVertex(20.8, 12.6),
  ], role: GlyphRole.detail),
  GlyphBox(10.4, 11, 13.6, 14.4, 1, role: GlyphRole.detail),
]);

const _g_target = Glyph([
  GlyphArc(
    12,
    12,
    8.8,
    math.pi * -0.93,
    math.pi * 0.86,
    role: GlyphRole.line,
  ),
  GlyphArc(12, 12, 8.8, math.pi * 0.07, math.pi * 0.86, role: GlyphRole.line),
  GlyphCircle(12, 12, 2),
]);

const _g_arrowBack = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 12),
    GlyphVertex(19, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(11.5, 5.5),
    GlyphVertex(5, 12, 0.4),
    GlyphVertex(11.5, 18.5),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_chevronBack = Glyph([
  GlyphPolyline([
    GlyphVertex(15.25, 5.5),
    GlyphVertex(8.75, 12, 0.4),
    GlyphVertex(15.25, 18.5),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_chevronForward = Glyph([
  GlyphPolyline([
    GlyphVertex(8.75, 5.5),
    GlyphVertex(15.25, 12, 0.4),
    GlyphVertex(8.75, 18.5),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_chevronDown = Glyph([
  GlyphPolyline([
    GlyphVertex(5.5, 8.75),
    GlyphVertex(12, 15.25, 0.4),
    GlyphVertex(18.5, 8.75),
  ], role: GlyphRole.line),
]);

const _g_chevronUp = Glyph([
  GlyphPolyline([
    GlyphVertex(5.5, 15.25),
    GlyphVertex(12, 8.75, 0.4),
    GlyphVertex(18.5, 15.25),
  ], role: GlyphRole.line),
]);

const _g_picker = Glyph([
  GlyphPolyline([
    GlyphVertex(7.5, 9.5),
    GlyphVertex(12, 5, 0.4),
    GlyphVertex(16.5, 9.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7.5, 14.5),
    GlyphVertex(12, 19, 0.4),
    GlyphVertex(16.5, 14.5),
  ], role: GlyphRole.line),
]);

const _g_caretDown = Glyph([
  GlyphPolyline([
    GlyphVertex(5.2, 8, 1),
    GlyphVertex(18.8, 8, 1),
    GlyphVertex(12, 16, 1),
  ], closed: true),
]);

const _g_arrowUp = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 5),
    GlyphVertex(12, 19),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.5, 11.5),
    GlyphVertex(12, 5, 0.4),
    GlyphVertex(18.5, 11.5),
  ], role: GlyphRole.line),
]);

const _g_arrowDown = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 5),
    GlyphVertex(12, 19),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.5, 12.5),
    GlyphVertex(12, 19, 0.4),
    GlyphVertex(18.5, 12.5),
  ], role: GlyphRole.line),
]);

const _g_scrollToTop = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 4),
    GlyphVertex(19, 4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 8.6),
    GlyphVertex(12, 20),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.2, 12.4),
    GlyphVertex(12, 8.6, 0.4),
    GlyphVertex(15.8, 12.4),
  ], role: GlyphRole.line),
]);

const _g_openExternal = Glyph([
  GlyphBox(3, 3, 21, 21, 3),
  GlyphPolyline([
    GlyphVertex(7.6, 16.4),
    GlyphVertex(16.4, 7.6),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(11, 7.6),
    GlyphVertex(16.4, 7.6, 0.4),
    GlyphVertex(16.4, 13),
  ], role: GlyphRole.detail),
]);

const _g_undo = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 9),
    GlyphVertex(19, 9, 4.8),
    GlyphVertex(19, 18.6, 4.8),
    GlyphVertex(9, 18.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.8, 5.2),
    GlyphVertex(5, 9, 0.4),
    GlyphVertex(8.8, 12.8),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_redo = Glyph([
  GlyphPolyline([
    GlyphVertex(19, 9),
    GlyphVertex(5, 9, 4.8),
    GlyphVertex(5, 18.6, 4.8),
    GlyphVertex(15, 18.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.2, 5.2),
    GlyphVertex(19, 9, 0.4),
    GlyphVertex(15.2, 12.8),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_sync = Glyph([
  GlyphArc(12, 12, 7.07, math.pi * 1.1, math.pi * 0.65, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17, 7),
    GlyphVertex(18.5, 8.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18.5, 3.1),
    GlyphVertex(18.5, 8.5, 0.4),
    GlyphVertex(13.1, 8.5),
  ], role: GlyphRole.line),
  GlyphArc(12, 12, 7.07, math.pi * 0.1, math.pi * 0.65, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7, 17),
    GlyphVertex(5.5, 15.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.5, 20.9),
    GlyphVertex(5.5, 15.5, 0.4),
    GlyphVertex(10.9, 15.5),
  ], role: GlyphRole.line),
]);

const _g_refresh = Glyph([
  GlyphArc(12, 13, 7.07, math.pi * 0.1, math.pi * 1.57, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18.5, 4.1),
    GlyphVertex(18.5, 9.5, 0.4),
    GlyphVertex(13.1, 9.5),
  ], closed: true),
]);

const _g_reset = Glyph([
  GlyphArc(
    12,
    13.77,
    7.07,
    math.pi * 1.15,
    math.pi * -1.65,
    role: GlyphRole.line,
  ),
  GlyphPolyline([
    GlyphVertex(12, 6.7),
    GlyphVertex(9.9, 6.7),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(13.7, 10.5),
    GlyphVertex(9.9, 6.7, 0.4),
    GlyphVertex(13.7, 2.9),
  ], role: GlyphRole.line),
]);

const _g_export = Glyph([
  GlyphPolyline([
    GlyphVertex(8.4, 10.5),
    GlyphVertex(5, 10.5, 1.5),
    GlyphVertex(5, 21, 2.8),
    GlyphVertex(19, 21, 2.8),
    GlyphVertex(19, 10.5, 1.5),
    GlyphVertex(15.6, 10.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 15.6),
    GlyphVertex(12, 3),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.2, 6.8),
    GlyphVertex(12, 3, 0.4),
    GlyphVertex(15.8, 6.8),
  ], role: GlyphRole.line),
]);

const _g_upload = Glyph([
  GlyphPolyline([
    GlyphVertex(4.5, 16.4),
    GlyphVertex(4.5, 20, 2.2),
    GlyphVertex(19.5, 20, 2.2),
    GlyphVertex(19.5, 16.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 15.4),
    GlyphVertex(12, 3.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.2, 7.3),
    GlyphVertex(12, 3.5, 0.4),
    GlyphVertex(15.8, 7.3),
  ], role: GlyphRole.line),
]);

const _g_add = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 5),
    GlyphVertex(12, 19),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5, 12),
    GlyphVertex(19, 12),
  ], role: GlyphRole.line),
]);

const _g_addCircle = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphPolyline([
    GlyphVertex(12, 7.8),
    GlyphVertex(12, 16.2),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7.8, 12),
    GlyphVertex(16.2, 12),
  ], role: GlyphRole.detail),
]);

const _g_remove = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 12),
    GlyphVertex(19, 12),
  ], role: GlyphRole.line),
]);

const _g_close = Glyph([
  GlyphPolyline([
    GlyphVertex(6, 6),
    GlyphVertex(18, 18),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18, 6),
    GlyphVertex(6, 18),
  ], role: GlyphRole.line),
]);

const _g_check = Glyph([
  GlyphPolyline([
    GlyphVertex(4.8, 12.5),
    GlyphVertex(9.6, 17.3),
    GlyphVertex(19.4, 6.7),
  ], role: GlyphRole.line),
]);

const _g_checkDouble = Glyph([
  GlyphPolyline([
    GlyphVertex(2.9, 12.5),
    GlyphVertex(6.7, 16.3),
    GlyphVertex(14.45, 7.9),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(11.8, 16.3),
    GlyphVertex(13.2, 17.7),
    GlyphVertex(20.95, 9.3),
  ], role: GlyphRole.line),
]);

const _g_checkCircle = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphPolyline([
    GlyphVertex(7.59, 12.3),
    GlyphVertex(10.49, 15.2),
    GlyphVertex(16.41, 8.79),
  ], role: GlyphRole.detail),
]);

const _g_block = Glyph([
  // 斜杠与圆同色：填成实心之后标记会被吞掉（出图验过），所以这颗保持描边口径。
  GlyphCircle(12, 12, 8.8, role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.78, 5.78),
    GlyphVertex(18.22, 18.22),
  ], role: GlyphRole.line),
]);

const _g_info = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphCircle(12, 7.5, 1.4, role: GlyphRole.detail, solid: true),
  GlyphPolyline([
    GlyphVertex(12, 11.8),
    GlyphVertex(12, 16.7),
  ], role: GlyphRole.detail),
]);

const _g_warning = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 1.6, 3),
    GlyphVertex(21.9, 20.3, 2.5),
    GlyphVertex(2.1, 20.3, 2.5),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(12, 9),
    GlyphVertex(12, 12.1),
  ], role: GlyphRole.detail),
  GlyphCircle(12, 16.2, 1.4, role: GlyphRole.detail, solid: true),
]);

const _g_error = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphPolyline([
    GlyphVertex(12, 7.3),
    GlyphVertex(12, 12.2),
  ], role: GlyphRole.detail),
  GlyphCircle(12, 16.5, 1.4, role: GlyphRole.detail, solid: true),
]);

const _g_more = Glyph([
  GlyphCircle(12, 5.5, 1.4, role: GlyphRole.line, solid: true),
  GlyphCircle(12, 12, 1.4, role: GlyphRole.line, solid: true),
  GlyphCircle(12, 18.5, 1.4, role: GlyphRole.line, solid: true),
]);

const _g_moreCircle = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphCircle(7.4, 12, 1.4, role: GlyphRole.detail, solid: true),
  GlyphCircle(12, 12, 1.4, role: GlyphRole.detail, solid: true),
  GlyphCircle(16.6, 12, 1.4, role: GlyphRole.detail, solid: true),
]);

const _g_dragHandle = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 7),
    GlyphVertex(20, 7),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 12),
    GlyphVertex(20, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 17),
    GlyphVertex(20, 17),
  ], role: GlyphRole.line),
]);

/// 排序（三条递减横线）。
///
/// 原先三条在 y 7/12/17 —— 整颗只有 10 高，而本仓中位是 15.97，
/// 所以它和同排的 `layoutList`（17.4）、`dashboard`（17.0）并排时明显小一圈。
/// 摊到 4/12/20：高 16、中心 12，长度递减的关系原样保留。
const _g_sort = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 4),
    GlyphVertex(20, 4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 12),
    GlyphVertex(15, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 20),
    GlyphVertex(10, 20),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_sortAlpha = Glyph([
  GlyphPolyline([
    GlyphVertex(3.2, 10),
    GlyphVertex(7.2, 3.2, 1),
    GlyphVertex(11.2, 10),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.49, 7.8),
    GlyphVertex(9.91, 7.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(3.6, 13.8),
    GlyphVertex(10.8, 13.8, 0.6),
    GlyphVertex(3.6, 20.8, 0.6),
    GlyphVertex(10.8, 20.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17.8, 3.4),
    GlyphVertex(17.8, 20.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14.8, 17.6),
    GlyphVertex(17.8, 20.6, 0.4),
    GlyphVertex(20.8, 17.6),
  ], role: GlyphRole.line),
]);

const _g_textShort = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 9),
    GlyphVertex(20, 9),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 15),
    GlyphVertex(13, 15),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_wrap = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 6),
    GlyphVertex(20, 6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 12),
    GlyphVertex(20, 12, 3),
    GlyphVertex(20, 18, 3),
    GlyphVertex(11, 18),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(13.8, 15.2),
    GlyphVertex(11, 18, 0.4),
    GlyphVertex(13.8, 20.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 18),
    GlyphVertex(6.5, 18),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_listAdd = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 4.4),
    GlyphVertex(20, 4.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 9.2),
    GlyphVertex(20, 9.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4, 14),
    GlyphVertex(10, 14),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17, 13.4),
    GlyphVertex(17, 20.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(13.6, 16.8),
    GlyphVertex(20.4, 16.8),
  ], role: GlyphRole.line),
], matchTextDirection: true);

const _g_edit = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 20, 1),
    GlyphVertex(8.75, 18.75, 1),
    GlyphVertex(20.25, 7.25, 1.5),
    GlyphVertex(16.75, 3.75, 1.5),
    GlyphVertex(5.25, 15.25, 1),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(13.25, 7.25),
    GlyphVertex(16.75, 10.75),
  ], role: GlyphRole.detail),
]);

const _g_compose = Glyph([
  GlyphPolyline([
    GlyphVertex(9.4, 6.2),
    GlyphVertex(4, 6.2, 2.5),
    GlyphVertex(4, 20.2, 2.5),
    GlyphVertex(18, 20.2, 2.5),
    GlyphVertex(18, 14.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(9, 15.2, 1),
    GlyphVertex(13.75, 13.95, 1),
    GlyphVertex(20.75, 6.95, 1.5),
    GlyphVertex(17.25, 3.45, 1.5),
    GlyphVertex(10.25, 10.45, 1),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(13.75, 6.95),
    GlyphVertex(17.25, 10.45),
  ], role: GlyphRole.detail),
]);

const _g_delete = Glyph([
  GlyphPolyline([
    GlyphVertex(5.8, 6.8),
    GlyphVertex(18.2, 6.8),
    GlyphVertex(17.2, 21, 2.5),
    GlyphVertex(6.8, 21, 2.5),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(10, 10.5),
    GlyphVertex(10, 17.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(14, 10.5),
    GlyphVertex(14, 17.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(3.8, 6.8),
    GlyphVertex(20.2, 6.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(9, 6.8),
    GlyphVertex(9, 3.2, 1.4),
    GlyphVertex(15, 3.2, 1.4),
    GlyphVertex(15, 6.8),
  ], role: GlyphRole.line),
]);

const _g_clearAll = Glyph([
  GlyphPolyline([
    GlyphVertex(4.24, 8.6),
    GlyphVertex(13.16, 8.6),
    GlyphVertex(12.44, 18.8, 1.8),
    GlyphVertex(4.96, 18.8, 1.8),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(8.7, 12),
    GlyphVertex(8.7, 15.3),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(3, 8.6),
    GlyphVertex(14.4, 8.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(6.2, 8.6),
    GlyphVertex(6.2, 5, 1.4),
    GlyphVertex(11.2, 5, 1.4),
    GlyphVertex(11.2, 8.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17, 11.2),
    GlyphVertex(21, 11.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17, 14.9),
    GlyphVertex(20.4, 14.9),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17, 18.6),
    GlyphVertex(19.8, 18.6),
  ], role: GlyphRole.line),
]);

