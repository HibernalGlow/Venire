part of 'app_glyphs.dart';

const _g_blur = Glyph([
  GlyphCircle(9.4, 9.4, 1.6, role: GlyphRole.line, solid: true),
  GlyphCircle(14.6, 9.4, 1.6, role: GlyphRole.line, solid: true),
  GlyphCircle(9.4, 14.6, 1.6, role: GlyphRole.line, solid: true),
  GlyphCircle(14.6, 14.6, 1.6, role: GlyphRole.line, solid: true),
  GlyphCircle(9.4, 4.2, 1.1, role: GlyphRole.line, solid: true),
  GlyphCircle(14.6, 4.2, 1.1, role: GlyphRole.line, solid: true),
  GlyphCircle(4.2, 9.4, 1.1, role: GlyphRole.line, solid: true),
  GlyphCircle(19.8, 9.4, 1.1, role: GlyphRole.line, solid: true),
  GlyphCircle(4.2, 14.6, 1.1, role: GlyphRole.line, solid: true),
  GlyphCircle(19.8, 14.6, 1.1, role: GlyphRole.line, solid: true),
  GlyphCircle(9.4, 19.8, 1.1, role: GlyphRole.line, solid: true),
  GlyphCircle(14.6, 19.8, 1.1, role: GlyphRole.line, solid: true),
]);

const _g_textSize = Glyph([
  GlyphPolyline([
    GlyphVertex(3.2, 4.4),
    GlyphVertex(14, 4.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.6, 4.4),
    GlyphVertex(8.6, 19.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14.8, 10.8),
    GlyphVertex(21, 10.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17.9, 10.8),
    GlyphVertex(17.9, 19.6),
  ], role: GlyphRole.line),
]);

const _g_language = Glyph([
  GlyphPolyline([
    GlyphVertex(3.2, 3.9, 3),
    GlyphVertex(20.8, 3.9, 3),
    GlyphVertex(20.8, 17.5, 3),
    GlyphVertex(10, 17.5, 0.8),
    GlyphVertex(6.2, 21, 0.6),
    GlyphVertex(6.2, 17.5, 0.6),
    GlyphVertex(3.2, 17.5, 3),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(8.6, 14.1),
    GlyphVertex(12, 7.3, 0.4),
    GlyphVertex(15.4, 14.1),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(9.85, 11.6),
    GlyphVertex(14.15, 11.6),
  ], role: GlyphRole.detail),
]);

const _g_keyboard = Glyph([
  GlyphBox(3, 4.6, 21, 19.4, 2.8),
  GlyphCircle(6.75, 8.3, 1.1, role: GlyphRole.detail, solid: true),
  GlyphCircle(10.25, 8.3, 1.1, role: GlyphRole.detail, solid: true),
  GlyphCircle(13.75, 8.3, 1.1, role: GlyphRole.detail, solid: true),
  GlyphCircle(17.25, 8.3, 1.1, role: GlyphRole.detail, solid: true),
  GlyphCircle(6.75, 11.9, 1.1, role: GlyphRole.detail, solid: true),
  GlyphCircle(10.25, 11.9, 1.1, role: GlyphRole.detail, solid: true),
  GlyphCircle(13.75, 11.9, 1.1, role: GlyphRole.detail, solid: true),
  GlyphCircle(17.25, 11.9, 1.1, role: GlyphRole.detail, solid: true),
  GlyphPolyline([
    GlyphVertex(8.6, 15.6),
    GlyphVertex(15.4, 15.6),
  ], role: GlyphRole.detail),
]);

const _g_photos = Glyph([
  GlyphBox(3, 6.4, 17.6, 21, 2.6),
  GlyphPolyline([
    GlyphVertex(6.4, 3),
    GlyphVertex(21, 3, 2.6),
    GlyphVertex(21, 17.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(3, 17.2),
    GlyphVertex(7.8, 12.4, 0.8),
    GlyphVertex(12.2, 16.8, 0.8),
    GlyphVertex(14, 15, 0.8),
    GlyphVertex(17.6, 18.6),
  ], role: GlyphRole.detail),
  GlyphCircle(13.4, 10.6, 1.4, role: GlyphRole.detail, solid: true),
]);

const _g_camera = Glyph([
  GlyphPolyline([
    GlyphVertex(3, 7.5, 2.6),
    GlyphVertex(8.2, 7.5, 0.6),
    GlyphVertex(9.6, 5, 0.8),
    GlyphVertex(14.4, 5, 0.8),
    GlyphVertex(15.8, 7.5, 0.6),
    GlyphVertex(21, 7.5, 2.6),
    GlyphVertex(21, 19.5, 2.6),
    GlyphVertex(3, 19.5, 2.6),
  ], closed: true),
  GlyphCircle(12, 13.4, 3.4, role: GlyphRole.detail),
]);

const _g_qrCode = Glyph([
  GlyphBox(3, 3, 10.2, 10.2, 2.2),
  GlyphBox(13.8, 3, 21, 10.2, 2.2),
  GlyphBox(3, 13.8, 10.2, 21, 2.2),
  GlyphPath(
    'M6.1 5.5H7.1A0.6 0.6 0 0 1 7.7 6.1V7.1A0.6 0.6 0 0 1 7.1 7.7H6.1A0.6 0.6 0 0 1 5.5 7.1V6.1A0.6 0.6 0 0 1 6.1 5.5Z',
    role: GlyphRole.detail,
    solid: true,
  ),
  GlyphPath(
    'M16.9 5.5H17.9A0.6 0.6 0 0 1 18.5 6.1V7.1A0.6 0.6 0 0 1 17.9 7.7H16.9A0.6 0.6 0 0 1 16.3 7.1V6.1A0.6 0.6 0 0 1 16.9 5.5Z',
    role: GlyphRole.detail,
    solid: true,
  ),
  GlyphPath(
    'M6.1 16.3H7.1A0.6 0.6 0 0 1 7.7 16.9V17.9A0.6 0.6 0 0 1 7.1 18.5H6.1A0.6 0.6 0 0 1 5.5 17.9V16.9A0.6 0.6 0 0 1 6.1 16.3Z',
    role: GlyphRole.detail,
    solid: true,
  ),
  GlyphPath(
    'M14.5 13.8H15.5A0.7 0.7 0 0 1 16.2 14.5V15.5A0.7 0.7 0 0 1 15.5 16.2H14.5A0.7 0.7 0 0 1 13.8 15.5V14.5A0.7 0.7 0 0 1 14.5 13.8Z',
    role: GlyphRole.line,
    solid: true,
  ),
  GlyphPath(
    'M19.3 13.8H20.3A0.7 0.7 0 0 1 21 14.5V15.5A0.7 0.7 0 0 1 20.3 16.2H19.3A0.7 0.7 0 0 1 18.6 15.5V14.5A0.7 0.7 0 0 1 19.3 13.8Z',
    role: GlyphRole.line,
    solid: true,
  ),
  GlyphPath(
    'M19.3 18.6H20.3A0.7 0.7 0 0 1 21 19.3V20.3A0.7 0.7 0 0 1 20.3 21H19.3A0.7 0.7 0 0 1 18.6 20.3V19.3A0.7 0.7 0 0 1 19.3 18.6Z',
    role: GlyphRole.line,
    solid: true,
  ),
]);

const _g_torch = Glyph([
  GlyphPolyline([
    GlyphVertex(2.24, 17.66, 1.8),
    GlyphVertex(6.34, 21.76, 1.8),
    GlyphVertex(12.92, 15.18, 1.2),
    GlyphVertex(15.61, 14.76, 0.8),
    GlyphVertex(16.74, 13.63, 1.2),
    GlyphVertex(10.37, 7.26, 1.2),
    GlyphVertex(9.24, 8.39, 0.8),
    GlyphVertex(8.82, 11.08, 1.2),
  ], closed: true),
  GlyphCircle(8.68, 15.32, 1.1, role: GlyphRole.detail, solid: true),
  GlyphPolyline([
    GlyphVertex(13.27, 5.64),
    GlyphVertex(15.25, 3.66),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.82, 8.18),
    GlyphVertex(17.8, 6.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18.36, 10.73),
    GlyphVertex(20.34, 8.75),
  ], role: GlyphRole.line),
]);

const _g_torchOff = Glyph([
  GlyphPolyline([
    GlyphVertex(2.24, 17.66, 1.8),
    GlyphVertex(6.34, 21.76, 1.8),
    GlyphVertex(12.92, 15.18, 1.2),
    GlyphVertex(15.61, 14.76, 0.8),
    GlyphVertex(16.74, 13.63, 1.2),
    GlyphVertex(10.37, 7.26, 1.2),
    GlyphVertex(9.24, 8.39, 0.8),
    GlyphVertex(8.82, 11.08, 1.2),
  ], closed: true),
  GlyphCircle(8.68, 15.32, 1.1, role: GlyphRole.detail, solid: true),
]);

const _g_torchAuto = Glyph([
  GlyphPolyline([
    GlyphVertex(2.24, 17.66, 1.8),
    GlyphVertex(6.34, 21.76, 1.8),
    GlyphVertex(12.92, 15.18, 1.2),
    GlyphVertex(15.61, 14.76, 0.8),
    GlyphVertex(16.74, 13.63, 1.2),
    GlyphVertex(10.37, 7.26, 1.2),
    GlyphVertex(9.24, 8.39, 0.8),
    GlyphVertex(8.82, 11.08, 1.2),
  ], closed: true),
  GlyphCircle(8.68, 15.32, 1.1, role: GlyphRole.detail, solid: true),
  GlyphPolyline([
    GlyphVertex(16.3, 8),
    GlyphVertex(18.7, 2.9, 0.4),
    GlyphVertex(21.1, 8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17.1, 6.3),
    GlyphVertex(20.3, 6.3),
  ], role: GlyphRole.line),
]);

const _g_vpn = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 2.9, 1.5),
    GlyphVertex(19.6, 5.5, 2),
    GlyphVertex(19.6, 12.5, 5),
    GlyphVertex(12, 21.1, 2.5),
    GlyphVertex(4.4, 12.5, 5),
    GlyphVertex(4.4, 5.5, 2),
  ], closed: true),
  GlyphCircle(12, 10.2, 1.6, role: GlyphRole.detail, solid: true),
  GlyphPolyline([
    GlyphVertex(12, 11),
    GlyphVertex(12, 14.6),
  ], role: GlyphRole.detail),
]);

const _g_shuffle = Glyph([
  GlyphPolyline([
    GlyphVertex(3, 7),
    GlyphVertex(7, 7, 2),
    GlyphVertex(15, 17, 2),
    GlyphVertex(20.5, 17),
  ], role: GlyphRole.line),
  GlyphPath('M3 17H5Q7 17 8.25 15.44L8.69 14.88', role: GlyphRole.line),
  GlyphPath('M13.31 9.12L13.75 8.56Q15 7 17 7H20.5', role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17.5, 4),
    GlyphVertex(20.5, 7, 0.4),
    GlyphVertex(17.5, 10),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(17.5, 14),
    GlyphVertex(20.5, 17, 0.4),
    GlyphVertex(17.5, 20),
  ], role: GlyphRole.line),
]);

const _g_split = Glyph([
  GlyphPolyline([
    GlyphVertex(4.5, 4),
    GlyphVertex(12, 11.5, 2.5),
    GlyphVertex(12, 20.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(19.5, 4),
    GlyphVertex(12, 11.5, 2.5),
    GlyphVertex(12, 20.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(4.5, 9.5),
    GlyphVertex(4.5, 4, 0.5),
    GlyphVertex(10, 4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14, 4),
    GlyphVertex(19.5, 4, 0.5),
    GlyphVertex(19.5, 9.5),
  ], role: GlyphRole.line),
]);

const _g_speed = Glyph([
  GlyphPath(
    'M6.759 19.057 Q5.259 19.057 4.396 17.83 A8.8 8.8 0 1 1 19.604 17.83 '
    'Q18.741 19.057 17.241 19.057 Z',
  ),
  GlyphCircle(12, 13.4, 1.4, role: GlyphRole.detail, solid: true),
  GlyphPolyline([
    GlyphVertex(12, 13.4),
    GlyphVertex(15.47, 9.26),
  ], role: GlyphRole.detail),
]);

const _g_dataUsage = Glyph([
  GlyphPath(
    'M10 14 H15.8 Q17 14 16.897 15.194 '
    'A7 7 0 1 1 8.806 7.103 Q10 7 10 8.2 Z',
  ),
  GlyphPath(
    'M13.6 9.4 V4.6 Q13.6 3.4 14.794 3.503 '
    'A7 7 0 0 1 20.497 9.206 Q20.6 10.4 19.4 10.4 '
    'H14.6 Q13.6 10.4 13.6 9.4 Z',
  ),
]);

const _g_memory = Glyph([
  GlyphBox(3.5, 7.2, 20.5, 16.8, 2.5),
  GlyphPolyline([
    GlyphVertex(8, 7.2),
    GlyphVertex(8, 3.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 7.2),
    GlyphVertex(12, 3.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(16, 7.2),
    GlyphVertex(16, 3.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8, 16.8),
    GlyphVertex(8, 20.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 16.8),
    GlyphVertex(12, 20.2),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(16, 16.8),
    GlyphVertex(16, 20.2),
  ], role: GlyphRole.line),
]);

const _g_cpu = Glyph([
  GlyphBox(5.5, 5.5, 18.5, 18.5, 2.2),
  GlyphBox(9.2, 9.2, 14.8, 14.8, 1.2, role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(8.4, 5.5),
    GlyphVertex(8.4, 2.9),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 5.5),
    GlyphVertex(12, 2.9),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.6, 5.5),
    GlyphVertex(15.6, 2.9),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.4, 18.5),
    GlyphVertex(8.4, 21.1),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12, 18.5),
    GlyphVertex(12, 21.1),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.6, 18.5),
    GlyphVertex(15.6, 21.1),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.5, 8.4),
    GlyphVertex(2.9, 8.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.5, 12),
    GlyphVertex(2.9, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5.5, 15.6),
    GlyphVertex(2.9, 15.6),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18.5, 8.4),
    GlyphVertex(21.1, 8.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18.5, 12),
    GlyphVertex(21.1, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(18.5, 15.6),
    GlyphVertex(21.1, 15.6),
  ], role: GlyphRole.line),
]);

const _g_devices = Glyph([
  GlyphPolyline([
    GlyphVertex(11.4, 14.5),
    GlyphVertex(4, 14.5, 2),
    GlyphVertex(4, 4, 2),
    GlyphVertex(18.8, 4, 2),
    GlyphVertex(18.8, 6.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(2.9, 18.2),
    GlyphVertex(11.4, 18.2),
  ], role: GlyphRole.line),
  GlyphBox(15, 10, 20.8, 20.5, 2),
]);

const _g_broom = Glyph([
  GlyphPolyline([
    GlyphVertex(20.1, 3.9),
    GlyphVertex(13.6, 10.4),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(15.44, 12.24, 1),
    GlyphVertex(11.76, 8.56, 1),
    GlyphVertex(9.78, 10.54),
    GlyphVertex(13.46, 14.22),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(14.02, 14.78, 1),
    GlyphVertex(9.22, 9.98, 1),
    GlyphVertex(3.28, 13.09, 1.5),
    GlyphVertex(10.91, 20.72, 1.5),
  ], closed: true),
]);

const _g_wifi = Glyph([
  GlyphPath('M3.32 9.56 A13.5 13.5 0 0 1 20.68 9.56', role: GlyphRole.line),
  GlyphPath('M6.54 13.39 A8.5 8.5 0 0 1 17.46 13.39', role: GlyphRole.line),
  GlyphCircle(12, 18.6, 1.7, role: GlyphRole.line, solid: true),
]);

const _g_wifiOff = Glyph([
  GlyphPath('M3.32 9.56 A13.5 13.5 0 0 1 6.15 7.73', role: GlyphRole.line),
  GlyphPath('M10.75 6.46 A13.5 13.5 0 0 1 20.68 9.56', role: GlyphRole.line),
  GlyphPath('M6.54 13.39 A8.5 8.5 0 0 1 10.56 11.52', role: GlyphRole.line),
  GlyphPath('M15.27 12.05 A8.5 8.5 0 0 1 17.46 13.39', role: GlyphRole.line),
  GlyphCircle(12, 18.6, 1.7, role: GlyphRole.line, solid: true),
  GlyphPolyline([
    GlyphVertex(4.5, 3),
    GlyphVertex(20.5, 19),
  ], role: GlyphRole.line),
]);

const _g_networkCheck = Glyph([
  GlyphPath('M3.32 8.56 A13.5 13.5 0 0 1 20.68 8.56', role: GlyphRole.line),
  GlyphPath('M6.54 12.39 A8.5 8.5 0 0 1 17.46 12.39', role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(8.6, 16.8),
    GlyphVertex(11, 19.2, 0.5),
    GlyphVertex(15.2, 15),
  ], role: GlyphRole.line),
]);

const _g_gavel = Glyph([
  GlyphPolyline([
    GlyphVertex(14.93, 7.15, 1.5),
    GlyphVertex(11.25, 3.47, 1.5),
    GlyphVertex(3.47, 11.25, 1.5),
    GlyphVertex(7.15, 14.93, 1.5),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(11.04, 11.04),
    GlyphVertex(19.8, 19.8),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(3.2, 20.5),
    GlyphVertex(11.5, 20.5),
  ], role: GlyphRole.line),
]);

const _g_appsList = Glyph([
  GlyphBox(3.5, 3.3, 6.9, 6.7, 1),
  GlyphBox(3.5, 10.3, 6.9, 13.7, 1),
  GlyphBox(3.5, 17.3, 6.9, 20.7, 1),
  GlyphPolyline([
    GlyphVertex(10.5, 5),
    GlyphVertex(20.5, 5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(10.5, 12),
    GlyphVertex(20.5, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(10.5, 19),
    GlyphVertex(20.5, 19),
  ], role: GlyphRole.line),
]);

const _g_layoutList = Glyph([
  GlyphBox(3.5, 3.3, 20.5, 6.7, 1.4),
  GlyphBox(3.5, 10.3, 20.5, 13.7, 1.4),
  GlyphBox(3.5, 17.3, 20.5, 20.7, 1.4),
]);

const _g_layoutTabs = Glyph([
  GlyphBox(3, 3.4, 11, 6.6, 1.2),
  GlyphPolyline([
    GlyphVertex(14.6, 5),
    GlyphVertex(20.2, 5),
  ], role: GlyphRole.line),
  GlyphBox(3, 10.2, 21, 20.6, 2.5),
]);

const _g_columnsThree = Glyph([
  GlyphBox(3, 4.5, 21, 19.5, 3.5),
  GlyphPolyline([
    GlyphVertex(9, 4.5),
    GlyphVertex(9, 19.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(15, 4.5),
    GlyphVertex(15, 19.5),
  ], role: GlyphRole.detail),
]);

const _g_columnsTwo = Glyph([
  GlyphBox(3, 4.5, 21, 19.5, 3.5),
  GlyphPolyline([
    GlyphVertex(12, 4.5),
    GlyphVertex(12, 19.5),
  ], role: GlyphRole.detail),
]);

const _g_columnsOne = Glyph([GlyphBox(3, 4.5, 21, 19.5, 3.5)]);

const _g_cardLarge = Glyph([
  GlyphBox(3.5, 3.6, 20.5, 20.4, 3.2),
  GlyphPolyline([
    GlyphVertex(7, 9),
    GlyphVertex(17, 9),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7, 15),
    GlyphVertex(13.5, 15),
  ], role: GlyphRole.detail),
], matchTextDirection: true);

const _g_cardMedium = Glyph([
  GlyphBox(3.5, 6.4, 20.5, 17.6, 2.8),
  GlyphPolyline([
    GlyphVertex(7, 12),
    GlyphVertex(17, 12),
  ], role: GlyphRole.detail),
], matchTextDirection: true);

const _g_cardSmall = Glyph([GlyphBox(3.5, 9, 20.5, 15, 2.2)]);

const _g_iconTile = Glyph([
  GlyphBox(3, 3, 21, 21, 5),
  GlyphPolyline([
    GlyphVertex(5.6, 16.8),
    GlyphVertex(9.6, 12.8, 0.8),
    GlyphVertex(12.8, 16, 0.8),
    GlyphVertex(14.6, 14.2, 0.8),
    GlyphVertex(18.4, 18),
  ], role: GlyphRole.detail),
  GlyphCircle(15.2, 8.8, 1.5, role: GlyphRole.detail, solid: true),
]);

const _g_iconPlain = Glyph([
  GlyphPolyline([
    GlyphVertex(3, 17.6),
    GlyphVertex(9.6, 11, 1.2),
    GlyphVertex(14.2, 15.6, 1.2),
    GlyphVertex(16.6, 13.2, 1.2),
    GlyphVertex(21, 17.6),
  ]),
  GlyphCircle(16.4, 7.4, 2.2, solid: true),
]);

// ── 本仓新增（2026-10-10）────────────────────────────────────────────────
// FlClash 词表里没有、而动作面确实需要的语义。画法照词表既有条目的口径：
// 24×24、1.8 描边、圆角超椭圆盒子、次要结构走 GlyphRole.detail。
// 约束：词表里已有同语义符号时**复用旧符号**，不许给同一语义长两颗图标；
// 这一段只收「词表真缺」的。

/// 前进。词表只有 [arrowBack]，镜像一份；同样随文种方向翻转。
const _g_arrowForward = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 12),
    GlyphVertex(19, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(12.5, 5.5),
    GlyphVertex(19, 12, 0.4),
    GlyphVertex(12.5, 18.5),
  ], role: GlyphRole.line),
], matchTextDirection: true);

/// 主页（文件管理器那颗「回主页」）。
/// 主页：屋顶与房身合成**一颗闭合五边形**，门做 detail。
///
/// 旧稿是「^ 屋顶 + 开口 U 房身 + 门」，而门底画到 y=19、地板在 y=17.5 ——
/// 门从房子底下穿出两截，20px 下就是「房子长了两条腿」。
/// 闭合之后主体是 body，选中时能像侧栏那几颗一样自动涨成实心房子、门自动挖空
/// （旧稿全是 line，只能加粗）。出檐那两段横刻意不画：20px 下会和斜屋顶糊成一块。
const _g_home = Glyph([
  GlyphPolyline([
    GlyphVertex(12, 4),
    GlyphVertex(19.4, 11.4),
    GlyphVertex(19.4, 20, 1.6),
    GlyphVertex(4.6, 20, 1.6),
    GlyphVertex(4.6, 11.4),
  ], closed: true),
  GlyphPolyline([
    GlyphVertex(9.8, 20),
    GlyphVertex(9.8, 15.6, 0.8),
    GlyphVertex(14.2, 15.6, 0.8),
    GlyphVertex(14.2, 20),
  ], role: GlyphRole.detail),
]);

/// 文件夹（「在文件管理器打开」）。
const _g_folder = Glyph([
  GlyphPolyline([
    GlyphVertex(3.5, 6.5, 1.5),
    GlyphVertex(9, 6.5),
    GlyphVertex(11, 8.8),
    GlyphVertex(18.5, 8.8, 1),
    GlyphVertex(20.5, 10.8, 1),
    GlyphVertex(20.5, 17.5, 2),
    GlyphVertex(18.5, 19.5, 2),
    GlyphVertex(5.5, 19.5, 2),
    GlyphVertex(3.5, 17.5, 2),
  ], closed: true),
]);

/// 书（合上的封面 + 书脊 + 两行字）。「打开这本漫画」。
const _g_book = Glyph([
  GlyphBox(5, 3.5, 19, 20.5, 2.5),
  GlyphPolyline([
    GlyphVertex(8.6, 3.5),
    GlyphVertex(8.6, 20.5),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(12.4, 8),
    GlyphVertex(15.8, 8),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(12.4, 11.4),
    GlyphVertex(15.8, 11.4),
  ], role: GlyphRole.detail),
]);

/// 文件树（根 + 两个子节点 + 两条连线）。
const _g_tree = Glyph([
  GlyphBox(8, 3.5, 16, 8.5, 1.8),
  GlyphBox(3.5, 15.5, 11, 20.5, 1.8),
  GlyphBox(13, 15.5, 20.5, 20.5, 1.8),
  GlyphLink(Offset(12, 8.5), Offset(7.25, 15.5), 1.4),
  GlyphLink(Offset(12, 8.5), Offset(16.75, 15.5), 1.4),
]);

/// 穿透（点按穿过卡片落到后面）：一圈套一圈，正中那颗实心就是钻到底的那本书。
///
/// 间距是照 18px 定的：外圈描边外沿 9.9、内圈 4.3~6.1、核心半径 2.0，两道净间隙
/// 各 2.0 / 2.3（描边 1.8），选中态描边涨到 2.2 也还留得住。核心刻意用 `solid`：
/// 那么小一颗若走 body 的「先描边后填充」，未选中时它会剩一个约 1px 的白点，
/// 看上去不是图标而是脏斑。
const _g_passThrough = Glyph([
  GlyphCircle(12, 12, 9, role: GlyphRole.line),
  GlyphCircle(12, 12, 5.2, role: GlyphRole.line),
  GlyphCircle(12, 12, 2, role: GlyphRole.body, solid: true),
]);

/// 折叠（上下两支箭头折向中线）。[unfold] 是它的反向。
const _g_fold = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 12),
    GlyphVertex(19, 12),
  ], role: GlyphRole.detail),
  GlyphPolyline([
    GlyphVertex(7, 4.5),
    GlyphVertex(12, 9, 0.4),
    GlyphVertex(17, 4.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7, 19.5),
    GlyphVertex(12, 15, 0.4),
    GlyphVertex(17, 19.5),
  ], role: GlyphRole.line),
]);

/// 展开（上下两支箭头从中线撑开）。紧凑轨上那颗「展开泳道」。
const _g_unfold = Glyph([
  GlyphPolyline([
    GlyphVertex(7, 9),
    GlyphVertex(12, 4.5, 0.4),
    GlyphVertex(17, 9),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(7, 15),
    GlyphVertex(12, 19.5, 0.4),
    GlyphVertex(17, 15),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(5, 12),
    GlyphVertex(19, 12),
  ], role: GlyphRole.detail),
]);

/// 上下两栏（面板栏停靠到顶 / 底）。与 [columnsTwo] 同构的一对。
const _g_rowsTwo = Glyph([
  GlyphBox(3, 4.5, 21, 19.5, 3.5),
  GlyphPolyline([
    GlyphVertex(3, 12),
    GlyphVertex(21, 12),
  ], role: GlyphRole.detail),
]);

/// 横向两端拉伸（泳道「常规宽度」）。
const _g_resize = Glyph([
  GlyphPolyline([
    GlyphVertex(5, 12),
    GlyphVertex(19, 12),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(9.5, 7.5),
    GlyphVertex(5, 12, 0.4),
    GlyphVertex(9.5, 16.5),
  ], role: GlyphRole.line),
  GlyphPolyline([
    GlyphVertex(14.5, 7.5),
    GlyphVertex(19, 12, 0.4),
    GlyphVertex(14.5, 16.5),
  ], role: GlyphRole.line),
]);

// ── 本仓新增（第二批：动作面 Material 图标全量替换）──────────────────────
// 口径同上一批：24×24、1.8 描边、圆角折线、次要结构走 detail、
// 需要在 fill=1 时「挖空」的内形用 detail（实心的加 solid）。
// 约束不变：同一语义只许一颗图标；成对开关共用同一颗（选中即填充）。

/// 摊开的书（阅读模式 / 在读）。与 [book]（合上的封面）成对。
const _g_openBook = Glyph([
  GlyphPath(
    'M12 6.4 Q8.2 4 3.6 5.4 L3.6 18.8 Q8.2 17.6 12 19.8 '
    'Q15.8 17.6 20.4 18.8 L20.4 5.4 Q15.8 4 12 6.4 Z',
  ),
  GlyphPolyline([
    GlyphVertex(12, 6.8),
    GlyphVertex(12, 19.4),
  ], role: GlyphRole.detail),
]);

/// 播放（实心三角，向右）。
const _g_play = Glyph([
  GlyphPolyline([
    GlyphVertex(8.6, 5.4, 1),
    GlyphVertex(18.6, 12, 1),
    GlyphVertex(8.6, 18.6, 1),
  ], closed: true),
]);

