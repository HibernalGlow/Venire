part of 'app_glyphs.dart';

/// 暂停（两根竖条）。
const _g_pause = Glyph([
  GlyphBox(7, 5.4, 10.4, 18.6, 1),
  GlyphBox(13.6, 5.4, 17, 18.6, 1),
]);

/// 圈内播放。fill 时圆涨成实心、三角挖空。
const _g_playCircle = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphPath(
    'M10.1 8.7 L15.8 12 L10.1 15.3 Z',
    role: GlyphRole.detail,
    solid: true,
  ),
]);

/// 圈内暂停。fill 时圆涨成实心、两根竖条挖空。
const _g_pauseCircle = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphPath(
    'M9.1 8.7 L10.9 8.7 L10.9 15.3 L9.1 15.3 Z',
    role: GlyphRole.detail,
    solid: true,
  ),
  GlyphPath(
    'M13.1 8.7 L14.9 8.7 L14.9 15.3 L13.1 15.3 Z',
    role: GlyphRole.detail,
    solid: true,
  ),
]);

/// 圈内停止。fill 时圆涨成实心、方挖空。
const _g_stopCircle = Glyph([
  GlyphCircle(12, 12, 8.8),
  GlyphPath(
    'M8.9 8.9 L15.1 8.9 L15.1 15.1 L8.9 15.1 Z',
    role: GlyphRole.detail,
    solid: true,
  ),
]);

/// 下一曲 / 下一段（三角 + 竖条，朝右）。
const _g_skipNext = Glyph([
  GlyphPolyline([
    GlyphVertex(6.4, 5.6, 1),
    GlyphVertex(14.8, 12, 1),
    GlyphVertex(6.4, 18.4, 1),
  ], closed: true),
  GlyphBox(17, 5.6, 19.2, 18.4, 1),
]);

/// 上一曲 / 上一段（三角 + 竖条，朝左）。
const _g_skipPrevious = Glyph([
  GlyphPolyline([
    GlyphVertex(17.6, 5.6, 1),
    GlyphVertex(9.2, 12, 1),
    GlyphVertex(17.6, 18.4, 1),
  ], closed: true),
  GlyphBox(4.8, 5.6, 7, 18.4, 1),
]);

/// 快进（双 V，即 `»`）。与 `skipNext`（跳章节：三角 + 竖条）分得开 ——
/// 原先 seek / frame-step / speed 全挤在 skip 那两颗上，动作列表里四行同一个图标。
const _g_seekForward = Glyph([
  GlyphPolyline([
    GlyphVertex(6.3, 6.6),
    GlyphVertex(11.7, 12, 0.4),
    GlyphVertex(6.3, 17.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12.3, 6.6),
    GlyphVertex(17.7, 12, 0.4),
    GlyphVertex(12.3, 17.4),
  ], role: GlyphRole.line),
], matchTextDirection: true);

/// 快退（[seekForward] 的水平镜像，即 `«`）。
const _g_seekBackward = Glyph([
  GlyphPolyline([
    GlyphVertex(17.7, 6.6),
    GlyphVertex(12.3, 12, 0.4),
    GlyphVertex(17.7, 17.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(11.7, 6.6),
    GlyphVertex(6.3, 12, 0.4),
    GlyphVertex(11.7, 17.4),
  ], role: GlyphRole.line),
], matchTextDirection: true);

/// 全屏（四角外扩）。
const _g_fullscreen = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 9),
    GlyphVertex(4, 4, 0.8),
    GlyphVertex(9, 4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15, 4),
    GlyphVertex(20, 4, 0.8),
    GlyphVertex(20, 9),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(20, 15),
    GlyphVertex(20, 20, 0.8),
    GlyphVertex(15, 20),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(9, 20),
    GlyphVertex(4, 20, 0.8),
    GlyphVertex(4, 15),
  ], role: GlyphRole.line),
]);

/// 退出全屏（四角收向中心）。
const _g_fullscreenExit = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 9.5),
    GlyphVertex(9.5, 9.5, 0.8),
    GlyphVertex(9.5, 4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14.5, 4),
    GlyphVertex(14.5, 9.5, 0.8),
    GlyphVertex(20, 9.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(20, 14.5),
    GlyphVertex(14.5, 14.5, 0.8),
    GlyphVertex(14.5, 20),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(9.5, 20),
    GlyphVertex(9.5, 14.5, 0.8),
    GlyphVertex(4, 14.5),
  ], role: GlyphRole.line),
]);

/// 放大镜加号（放大 / 缩放面板）。
const _g_zoomIn = Glyph([
  GlyphCircle(10.8, 10.8, 6.9),
  GlyphPolyline([
    GlyphVertex(15.9, 15.9),
    GlyphVertex(20.6, 20.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(10.8, 7.9),
    GlyphVertex(10.8, 13.7),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7.9, 10.8),
    GlyphVertex(13.7, 10.8),
  ], role: GlyphRole.detail),
]);

/// 适配屏幕（外四角 + 内框）。
const _g_fitScreen = Glyph([
  GlyphBox(8.4, 8.4, 15.6, 15.6, 1.8),
  GlyphPolyline([
    GlyphVertex(3.5, 7.5),
    GlyphVertex(3.5, 3.5, 0.8),
    GlyphVertex(7.5, 3.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(16.5, 3.5),
    GlyphVertex(20.5, 3.5, 0.8),
    GlyphVertex(20.5, 7.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(20.5, 16.5),
    GlyphVertex(20.5, 20.5, 0.8),
    GlyphVertex(16.5, 20.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7.5, 20.5),
    GlyphVertex(3.5, 20.5, 0.8),
    GlyphVertex(3.5, 16.5),
  ], role: GlyphRole.line),
]);

/// 对角撑满（两支对角外推箭头）。
const _g_openInFull = Glyph([
  GlyphPolyline([
    GlyphVertex(9.6, 9.6),
    GlyphVertex(4.6, 4.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.6, 8.2),
    GlyphVertex(4.6, 4.6, 0.6),
    GlyphVertex(8.2, 4.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14.4, 14.4),
    GlyphVertex(19.4, 19.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(19.4, 15.8),
    GlyphVertex(19.4, 19.4, 0.6),
    GlyphVertex(15.8, 19.4),
  ], role: GlyphRole.line),
]);

/// 纵向两端拉伸（适配高度）。与 [resize]（横向）成对。
const _g_height = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 5),
    GlyphVertex(12, 19),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(9, 8),
    GlyphVertex(12, 4.8, 0.5),
    GlyphVertex(15, 8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(9, 16),
    GlyphVertex(12, 19.2, 0.5),
    GlyphVertex(15, 16),
  ], role: GlyphRole.line),
]);

/// 文档（日志 / 说明）。
const _g_article = Glyph([
  GlyphBox(5, 3.5, 19, 20.5, 2),
  GlyphPolyline([
    GlyphVertex(8.5, 8),
    GlyphVertex(15.5, 8),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(8.5, 11.5),
    GlyphVertex(15.5, 11.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(8.5, 15),
    GlyphVertex(13, 15),
  ], role: GlyphRole.detail),
]);

/// 原始尺寸（四角短括号）。
const _g_cropFree = Glyph([
  GlyphPolyline([
    GlyphVertex(4.5, 8.5),
    GlyphVertex(4.5, 4.5, 0.8),
    GlyphVertex(8.5, 4.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.5, 4.5),
    GlyphVertex(19.5, 4.5, 0.8),
    GlyphVertex(19.5, 8.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(19.5, 15.5),
    GlyphVertex(19.5, 19.5, 0.8),
    GlyphVertex(15.5, 19.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.5, 19.5),
    GlyphVertex(4.5, 19.5, 0.8),
    GlyphVertex(4.5, 15.5),
  ], role: GlyphRole.line),
]);

/// 方形裁切（crop_din：端正的方框）。
const _g_cropSquare = Glyph([GlyphBox(4.5, 4.5, 19.5, 19.5, 2)]);

/// 竖幅裁切（高盒子）。
const _g_cropPortrait = Glyph([GlyphBox(6.5, 3.5, 17.5, 20.5, 2.2)]);

/// 宽高比（框 + 左上角标注）。
const _g_aspectRatio = Glyph([
  GlyphBox(3.5, 5.5, 20.5, 18.5, 2.5),
  GlyphPolyline([
    GlyphVertex(7, 10.5),
    GlyphVertex(7, 7, 0.8),
    GlyphVertex(10.5, 7),
  ], role: GlyphRole.detail),
]);

/// 全景模式（宽幅框 + 山形）。
const _g_panorama = Glyph([
  GlyphBox(2.5, 6, 21.5, 18, 3),
  GlyphPolyline([
    GlyphVertex(6, 15.2),
    GlyphVertex(10, 10.6, 0.8),
    GlyphVertex(12.8, 13.4, 0.8),
    GlyphVertex(15.2, 11.4, 0.8),
    GlyphVertex(18, 15.2),
  ], role: GlyphRole.detail),
]);

/// 幻灯片（框 + 播放三角）。fill 时三角挖空。
const _g_slideshow = Glyph([
  GlyphBox(3.5, 5, 20.5, 19, 2.5),
  GlyphPath(
    'M10.2 8.9 L15.6 12 L10.2 15.1 Z',
    role: GlyphRole.detail,
    solid: true,
  ),
]);

/// 顺时针旋转。
/// 顺时针旋转。箭头照 `sync` 的写法接在弧尾：短折线沿切线伸出角点，
/// 角点的两条臂（下、左）正好从弧的缺口（225°..315°）里穿过圆周，
/// 所以头不会压在环上（旧稿的头浮在环外、角点离环心线只有 0.5）。
const _g_rotateRight = Glyph([
  GlyphArc(
    12,
    12.6,
    7.07,
    math.pi * 1.75,
    math.pi * 1.5,
    role: GlyphRole.line,
  ),
  GlyphPolyline([
    GlyphVertex(7, 7.6),
    GlyphVertex(8.48, 6.12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.48, 10.72),
    GlyphVertex(8.48, 6.12, 0.4),
    GlyphVertex(3.88, 6.12),
  ], role: GlyphRole.line),
]);

/// 逆时针旋转。[rotateRight] 的水平镜像。
const _g_rotateLeft = Glyph([
  GlyphArc(
    12,
    12.6,
    7.07,
    math.pi * 1.25,
    math.pi * -1.5,
    role: GlyphRole.line,
  ),
  GlyphPolyline([
    GlyphVertex(17, 7.6),
    GlyphVertex(15.52, 6.12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.52, 10.72),
    GlyphVertex(15.52, 6.12, 0.4),
    GlyphVertex(20.12, 6.12),
  ], role: GlyphRole.line),
]);

/// 左右镜像翻转（两片三角 + 中缝虚线）。
const _g_flip = Glyph([
  GlyphPolyline([
    GlyphVertex(10, 6.2, 0.8),
    GlyphVertex(10, 17.8, 0.8),
    GlyphVertex(4, 14.4, 0.8),
    GlyphVertex(4, 9.6, 0.8),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(14, 6.2, 0.8),
    GlyphVertex(14, 17.8, 0.8),
    GlyphVertex(20, 14.4, 0.8),
    GlyphVertex(20, 9.6, 0.8),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(12, 3.6),
    GlyphVertex(12, 6.6),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(12, 10.5),
    GlyphVertex(12, 13.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(12, 17.4),
    GlyphVertex(12, 20.4),
  ], role: GlyphRole.detail),
]);

/// 心形（收藏 / 喜欢）。选中即填充。
const _g_heart = Glyph([
  GlyphPath(
    'M12 20 C7.2 16 3.6 12.9 3.6 9.1 C3.6 6.4 5.6 4.4 8.1 4.4 '
    'C9.8 4.4 11.2 5.3 12 6.7 C12.8 5.3 14.2 4.4 15.9 4.4 '
    'C18.4 4.4 20.4 6.4 20.4 9.1 C20.4 12.9 16.8 16 12 20 Z',
  ),
]);

/// 翻译（文 / A）。
const _g_translate = Glyph([
  GlyphPolyline([
    GlyphVertex(3.2, 7.4),
    GlyphVertex(11.2, 7.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7.2, 4.6),
    GlyphVertex(7.2, 7.4),
  ], role: GlyphRole.line),
  GlyphPath(
    'M4.4 17.2 Q6.6 12.6 7.2 10.4 Q7.8 12.6 10 17.2',
    role: GlyphRole.line,
  ),
  GlyphPolyline([
    GlyphVertex(14.6, 16.6),
    GlyphVertex(17.9, 7.4, 0.5),
    GlyphVertex(21.2, 16.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.8, 13.6),
    GlyphVertex(20, 13.6),
  ], role: GlyphRole.line),
]);

/// 手掌（手势拦截 / 抓取）。
const _g_hand = Glyph([
  GlyphBox(7.8, 10.5, 16.2, 19.6, 3),
  GlyphPolyline([
    GlyphVertex(8.6, 10.5),
    GlyphVertex(8.6, 6.2, 1),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(11.3, 10.5),
    GlyphVertex(11.3, 4.2, 1),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14, 10.5),
    GlyphVertex(14, 4.6, 1),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(16.7, 10.5),
    GlyphVertex(16.7, 6.6, 1),
  ], role: GlyphRole.line),
]);

/// 点按（指尖 + 波纹）。
const _g_touch = Glyph([
  GlyphCircle(12, 10.4, 2.3),
  GlyphArc(
    12,
    10.4,
    5.4,
    math.pi * 0.78,
    math.pi * 1.44,
    role: GlyphRole.line,
  ),
  GlyphPolyline([
    GlyphVertex(12, 13),
    GlyphVertex(12, 16.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(6.8, 20),
    GlyphVertex(17.2, 20),
  ], role: GlyphRole.line),
]);

/// 手写轨迹（自定义手势）。
const _g_gesture = Glyph([
  GlyphPath(
    'M4 17.6 C5.6 14.2 7.6 13.8 9.4 15.6 C11.2 17.4 13 17.6 14.4 13.4 '
    'C15.4 10.4 16.6 8.2 19.6 6.6',
    role: GlyphRole.line,
  ),
  GlyphPolyline([
    GlyphVertex(16.6, 5.4),
    GlyphVertex(20, 6.4, 0.4),
    GlyphVertex(18.2, 9.4),
  ], role: GlyphRole.line),
]);

/// 鼠标。
const _g_mouse = Glyph([
  GlyphBox(7.5, 3.5, 16.5, 20.5, 5),
  GlyphPolyline([
    GlyphVertex(12, 3.5),
    GlyphVertex(12, 9.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7.5, 9.5),
    GlyphVertex(16.5, 9.5),
  ], role: GlyphRole.detail),
]);

/// 铃铛（通知）。
const _g_bell = Glyph([
  GlyphPath(
    'M12 3.6 C8.6 3.6 6.4 6 6.4 9.4 L6.4 13.4 L4.7 16.3 '
    'C4.3 17 4.8 17.9 5.6 17.9 L18.4 17.9 C19.2 17.9 19.7 17 19.3 16.3 '
    'L17.6 13.4 L17.6 9.4 C17.6 6 15.4 3.6 12 3.6 Z',
  ),
  GlyphPath('M10.2 20.4 A2 2 0 0 0 13.8 20.4', role: GlyphRole.line),
]);

/// 铃铛关闭（勿扰）。
const _g_bellOff = Glyph([
  GlyphPath(
    'M9.8 4.2 C7.6 5.1 6.4 7.1 6.4 9.4 L6.4 13.4 L4.7 16.3 '
    'C4.3 17 4.8 17.9 5.6 17.9 L15.5 17.9',
    role: GlyphRole.line,
  ),
  GlyphPath(
    'M17.6 12.6 L17.6 9.4 C17.6 6 15.4 3.6 12 3.6',
    role: GlyphRole.line,
  ),
  GlyphPolyline([
    GlyphVertex(4.5, 4),
    GlyphVertex(19.5, 20.5),
  ], role: GlyphRole.line),
]);

/// 音量（喇叭 + 一道声波）。
const _g_volume = Glyph([
  GlyphPolyline([
    GlyphVertex(4, 9.4),
    GlyphVertex(7.6, 9.4, 0.8),
    GlyphVertex(12.2, 5.4, 0.8),
    GlyphVertex(12.2, 18.6, 0.8),
    GlyphVertex(7.6, 14.6, 0.8),
    GlyphVertex(4, 14.6),
  ], closed: true),
  GlyphPath('M15.4 9.2 A4.4 4.4 0 0 1 15.4 14.8', role: GlyphRole.line),
  GlyphPath('M17.8 6.8 A8 8 0 0 1 17.8 17.2', role: GlyphRole.line),
]);

/// 信号格（四格递增）。
const _g_signalBars = Glyph([
  GlyphBox(4, 15.6, 6.8, 20, 0.9),
  GlyphBox(8.4, 12.2, 11.2, 20, 0.9),
  GlyphBox(12.8, 8.6, 15.6, 20, 0.9),
  GlyphBox(17.2, 5, 20, 20, 0.9),
]);

/// 信号格关闭（斜杠划过四格）。
const _g_signalBarsOff = Glyph([
  GlyphBox(4, 15.6, 6.8, 20, 0.9),
  GlyphBox(8.4, 12.2, 11.2, 20, 0.9),
  GlyphBox(12.8, 8.6, 15.6, 20, 0.9),
  GlyphBox(17.2, 5, 20, 20, 0.9),
  GlyphPolyline([
    GlyphVertex(3.5, 3.5),
    GlyphVertex(20.5, 20.5),
  ], role: GlyphRole.line),
]);

/// 蓝牙。
const _g_bluetooth = Glyph([
  GlyphPolyline([
    GlyphVertex(6.5, 7.6),
    GlyphVertex(17.2, 16.4, 0.4),
    GlyphVertex(12, 20.6, 0),
    GlyphVertex(12, 3.4, 0.4),
    GlyphVertex(17.2, 7.6, 0.4),
    GlyphVertex(6.5, 16.4),
  ], role: GlyphRole.line),
]);

/// 路由器（有线网络）。
const _g_router = Glyph([
  GlyphBox(3.5, 12.4, 20.5, 19.4, 2),
  GlyphPolyline([
    GlyphVertex(7.5, 12.4),
    GlyphVertex(7.5, 6.8, 0.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.6, 9.6),
    GlyphVertex(10.4, 9.6),
  ], role: GlyphRole.detail),
  GlyphCircle(16.4, 15.9, 1.2, role: GlyphRole.detail, solid: true),
  GlyphPolyline([
    GlyphVertex(11, 16.5),
    GlyphVertex(14, 16.5),
  ], role: GlyphRole.detail),
]);

/// 卫星（卫星网络）。
const _g_satellite = Glyph([
  GlyphBox(9.8, 9.8, 14.2, 14.2, 1.4),
  GlyphBox(3.5, 10.6, 8, 13.4, 1.2),
  GlyphBox(16, 10.6, 20.5, 13.4, 1.2),
  GlyphPolyline([
    GlyphVertex(8, 12),
    GlyphVertex(9.8, 12),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(14.2, 12),
    GlyphVertex(16, 12),
  ], role: GlyphRole.detail),
]);

/// 云。
const _g_cloud = Glyph([
  GlyphPath(
    'M6.9 18.5 A4.2 4.2 0 0 1 6.6 10.4 A5.5 5.5 0 0 1 17.4 9.6 '
    'A4 4 0 0 1 17.2 18.5 Z',
  ),
]);

/// 云 + 对勾（同步完成）。
const _g_cloudDone = Glyph([
  GlyphPath(
    'M6.9 18.5 A4.2 4.2 0 0 1 6.6 10.4 A5.5 5.5 0 0 1 17.4 9.6 '
    'A4 4 0 0 1 17.2 18.5 Z',
  ),
  GlyphPolyline([
    GlyphVertex(9.2, 13.8),
    GlyphVertex(11.3, 15.9, 0.6),
    GlyphVertex(15, 11.6),
  ], role: GlyphRole.detail),
]);

/// 下载（落盘托盘 + 向下箭头）。
const _g_download = Glyph([
  GlyphPolyline([
    GlyphVertex(4.5, 15.5),
    GlyphVertex(4.5, 19, 1),
    GlyphVertex(19.5, 19, 1),
    GlyphVertex(19.5, 15.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 3.8),
    GlyphVertex(12, 14.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.2, 10.6),
    GlyphVertex(12, 14.4, 0.5),
    GlyphVertex(15.8, 10.6),
  ], role: GlyphRole.line),
]);

/// 下载完成（托盘 + 对勾）。
const _g_downloadDone = Glyph([
  GlyphPolyline([
    GlyphVertex(4.5, 15.5),
    GlyphVertex(4.5, 19, 1),
    GlyphVertex(19.5, 19, 1),
    GlyphVertex(19.5, 15.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.4, 9),
    GlyphVertex(11.2, 11.8, 0.6),
    GlyphVertex(15.8, 6.4),
  ], role: GlyphRole.line),
]);

/// 下载中（托盘 + 箭头 + 托盘里一根「已经收进来」的横杠）。
///
/// 原先多画了一段弧，两处不对：弧的末端悬在托盘当中（看着像画坏了），而这一态
/// 在 `comic_download_badge.dart` 外面**本来就套了一圈 `CircularProgressIndicator`**，
/// 两个环叠在一起。所以「进行中」改由「托盘里已经有东西」来表达，
/// 与 `download`（空托盘）、`downloadDone`（托盘 + 勾）在三颗上都分得开。
const _g_downloading = Glyph([
  GlyphPolyline([
    GlyphVertex(4.5, 15.5),
    GlyphVertex(4.5, 19, 1),
    GlyphVertex(19.5, 19, 1),
    GlyphVertex(19.5, 15.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 3.8),
    GlyphVertex(12, 14.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.2, 10.6),
    GlyphVertex(12, 14.4, 0.5),
    GlyphVertex(15.8, 10.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.2, 16.9),
    GlyphVertex(15.8, 16.9),
  ], role: GlyphRole.detail),
]);

/// 仪表盘加号（自定义布局面板）。
const _g_gridPlus = Glyph([
  GlyphBox(3.5, 3.5, 10, 10, 2),
  GlyphBox(14, 3.5, 20.5, 10, 2),
  GlyphBox(3.5, 14, 10, 20.5, 2),
  GlyphPolyline([
    GlyphVertex(17.25, 14.4),
    GlyphVertex(17.25, 20.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14.15, 17.5),
    GlyphVertex(20.35, 17.5),
  ], role: GlyphRole.line),
]);

/// 画质（框内一颗星）。
const _g_quality = Glyph([
  GlyphBox(2.8, 5.6, 21.2, 18.4, 3),
  GlyphPolyline(
    [
      GlyphVertex(12, 8.8),
      GlyphVertex(12.9, 10.9, 0.4),
      GlyphVertex(15.2, 11.1, 0.4),
      GlyphVertex(13.5, 12.6, 0.4),
      GlyphVertex(14, 14.9, 0.4),
      GlyphVertex(12, 13.7, 0.4),
      GlyphVertex(10, 14.9, 0.4),
      GlyphVertex(10.5, 12.6, 0.4),
      GlyphVertex(8.8, 11.1, 0.4),
      GlyphVertex(11.1, 10.9, 0.4),
    ],
    closed: true,
    role: GlyphRole.detail,
  ),
]);

/// 线性刻度（一线三点）。
const _g_linearScale = Glyph([
  GlyphPolyline([
    GlyphVertex(3.4, 12),
    GlyphVertex(20.6, 12),
  ], role: GlyphRole.line),
  GlyphCircle(6.5, 12, 1.8),
  GlyphCircle(12, 12, 1.8),
  GlyphCircle(17.5, 12, 1.8),
]);

/// 地点（地图钉）。
const _g_place = Glyph([
  GlyphPath(
    'M12 20.8 C12 20.8 5.2 14.5 5.2 9.9 A6.8 6.8 0 0 1 18.8 9.9 '
    'C18.8 14.5 12 20.8 12 20.8 Z',
  ),
  GlyphCircle(12, 9.9, 2.4, role: GlyphRole.detail),
]);

