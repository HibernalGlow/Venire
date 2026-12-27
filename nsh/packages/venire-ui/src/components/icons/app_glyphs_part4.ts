// AUTO-GENERATED 1:1 from Flutter `venire_design_system/lib/src/icons/app_glyphs_part4.dart`.
// Do not edit manually; regenerate from Dart source to maintain exact parity.
import {
  createGlyph,
  glyphArc,
  glyphBox,
  glyphCircle,
  glyphLink,
  glyphOval,
  glyphPath,
  glyphPolyline,
  glyphVertex,
  type Glyph,
} from "./glyph";

export const _g_pause: Glyph = createGlyph([
  glyphBox(7, 5.4, 10.4, 18.6, 1),
  glyphBox(13.6, 5.4, 17, 18.6, 1),
]);

export const _g_playCircle: Glyph = createGlyph([
  glyphCircle(12, 12, 8.8),
  glyphPath("M10.1 8.7 L15.8 12 L10.1 15.3 Z", { role: "detail", solid: true }),
]);

export const _g_pauseCircle: Glyph = createGlyph([
  glyphCircle(12, 12, 8.8),
  glyphPath("M9.1 8.7 L10.9 8.7 L10.9 15.3 L9.1 15.3 Z", { role: "detail", solid: true }),
  glyphPath("M13.1 8.7 L14.9 8.7 L14.9 15.3 L13.1 15.3 Z", { role: "detail", solid: true }),
]);

export const _g_stopCircle: Glyph = createGlyph([
  glyphCircle(12, 12, 8.8),
  glyphPath("M8.9 8.9 L15.1 8.9 L15.1 15.1 L8.9 15.1 Z", { role: "detail", solid: true }),
]);

export const _g_skipNext: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(6.4, 5.6, 1),
    glyphVertex(14.8, 12, 1),
    glyphVertex(6.4, 18.4, 1),
  ], { closed: true }),
  glyphBox(17, 5.6, 19.2, 18.4, 1),
]);

export const _g_skipPrevious: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(17.6, 5.6, 1),
    glyphVertex(9.2, 12, 1),
    glyphVertex(17.6, 18.4, 1),
  ], { closed: true }),
  glyphBox(4.8, 5.6, 7, 18.4, 1),
]);

export const _g_seekForward: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(6.3, 6.6),
    glyphVertex(11.7, 12, 0.4),
    glyphVertex(6.3, 17.4),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(12.3, 6.6),
    glyphVertex(17.7, 12, 0.4),
    glyphVertex(12.3, 17.4),
  ], { role: "line" }),
], { matchTextDirection: true });

export const _g_seekBackward: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(17.7, 6.6),
    glyphVertex(12.3, 12, 0.4),
    glyphVertex(17.7, 17.4),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(11.7, 6.6),
    glyphVertex(6.3, 12, 0.4),
    glyphVertex(11.7, 17.4),
  ], { role: "line" }),
], { matchTextDirection: true });

export const _g_fullscreen: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(4, 9),
    glyphVertex(4, 4, 0.8),
    glyphVertex(9, 4),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(15, 4),
    glyphVertex(20, 4, 0.8),
    glyphVertex(20, 9),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(20, 15),
    glyphVertex(20, 20, 0.8),
    glyphVertex(15, 20),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(9, 20),
    glyphVertex(4, 20, 0.8),
    glyphVertex(4, 15),
  ], { role: "line" }),
]);

export const _g_fullscreenExit: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(4, 9.5),
    glyphVertex(9.5, 9.5, 0.8),
    glyphVertex(9.5, 4),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(14.5, 4),
    glyphVertex(14.5, 9.5, 0.8),
    glyphVertex(20, 9.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(20, 14.5),
    glyphVertex(14.5, 14.5, 0.8),
    glyphVertex(14.5, 20),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(9.5, 20),
    glyphVertex(9.5, 14.5, 0.8),
    glyphVertex(4, 14.5),
  ], { role: "line" }),
]);

export const _g_zoomIn: Glyph = createGlyph([
  glyphCircle(10.8, 10.8, 6.9),
  glyphPolyline([
    glyphVertex(15.9, 15.9),
    glyphVertex(20.6, 20.6),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(10.8, 7.9),
    glyphVertex(10.8, 13.7),
  ], { role: "detail" }),
  glyphPolyline([
    glyphVertex(7.9, 10.8),
    glyphVertex(13.7, 10.8),
  ], { role: "detail" }),
]);

export const _g_fitScreen: Glyph = createGlyph([
  glyphBox(8.4, 8.4, 15.6, 15.6, 1.8),
  glyphPolyline([
    glyphVertex(3.5, 7.5),
    glyphVertex(3.5, 3.5, 0.8),
    glyphVertex(7.5, 3.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(16.5, 3.5),
    glyphVertex(20.5, 3.5, 0.8),
    glyphVertex(20.5, 7.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(20.5, 16.5),
    glyphVertex(20.5, 20.5, 0.8),
    glyphVertex(16.5, 20.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(7.5, 20.5),
    glyphVertex(3.5, 20.5, 0.8),
    glyphVertex(3.5, 16.5),
  ], { role: "line" }),
]);

export const _g_openInFull: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(9.6, 9.6),
    glyphVertex(4.6, 4.6),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(4.6, 8.2),
    glyphVertex(4.6, 4.6, 0.6),
    glyphVertex(8.2, 4.6),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(14.4, 14.4),
    glyphVertex(19.4, 19.4),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(19.4, 15.8),
    glyphVertex(19.4, 19.4, 0.6),
    glyphVertex(15.8, 19.4),
  ], { role: "line" }),
]);

export const _g_height: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(12, 5),
    glyphVertex(12, 19),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(9, 8),
    glyphVertex(12, 4.8, 0.5),
    glyphVertex(15, 8),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(9, 16),
    glyphVertex(12, 19.2, 0.5),
    glyphVertex(15, 16),
  ], { role: "line" }),
]);

export const _g_article: Glyph = createGlyph([
  glyphBox(5, 3.5, 19, 20.5, 2),
  glyphPolyline([
    glyphVertex(8.5, 8),
    glyphVertex(15.5, 8),
  ], { role: "detail" }),
  glyphPolyline([
    glyphVertex(8.5, 11.5),
    glyphVertex(15.5, 11.5),
  ], { role: "detail" }),
  glyphPolyline([
    glyphVertex(8.5, 15),
    glyphVertex(13, 15),
  ], { role: "detail" }),
]);

export const _g_cropFree: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(4.5, 8.5),
    glyphVertex(4.5, 4.5, 0.8),
    glyphVertex(8.5, 4.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(15.5, 4.5),
    glyphVertex(19.5, 4.5, 0.8),
    glyphVertex(19.5, 8.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(19.5, 15.5),
    glyphVertex(19.5, 19.5, 0.8),
    glyphVertex(15.5, 19.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(8.5, 19.5),
    glyphVertex(4.5, 19.5, 0.8),
    glyphVertex(4.5, 15.5),
  ], { role: "line" }),
]);

export const _g_cropSquare: Glyph = createGlyph([
  glyphBox(4.5, 4.5, 19.5, 19.5, 2),
]);

export const _g_cropPortrait: Glyph = createGlyph([
  glyphBox(6.5, 3.5, 17.5, 20.5, 2.2),
]);

export const _g_aspectRatio: Glyph = createGlyph([
  glyphBox(3.5, 5.5, 20.5, 18.5, 2.5),
  glyphPolyline([
    glyphVertex(7, 10.5),
    glyphVertex(7, 7, 0.8),
    glyphVertex(10.5, 7),
  ], { role: "detail" }),
]);

export const _g_panorama: Glyph = createGlyph([
  glyphBox(2.5, 6, 21.5, 18, 3),
  glyphPolyline([
    glyphVertex(6, 15.2),
    glyphVertex(10, 10.6, 0.8),
    glyphVertex(12.8, 13.4, 0.8),
    glyphVertex(15.2, 11.4, 0.8),
    glyphVertex(18, 15.2),
  ], { role: "detail" }),
]);

export const _g_slideshow: Glyph = createGlyph([
  glyphBox(3.5, 5, 20.5, 19, 2.5),
  glyphPath("M10.2 8.9 L15.6 12 L10.2 15.1 Z", { role: "detail", solid: true }),
]);

export const _g_rotateRight: Glyph = createGlyph([
  glyphArc(12, 12.6, 7.07, Math.PI * 1.75, Math.PI * 1.5, { role: "line" }),
  glyphPolyline([
    glyphVertex(7, 7.6),
    glyphVertex(8.48, 6.12),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(8.48, 10.72),
    glyphVertex(8.48, 6.12, 0.4),
    glyphVertex(3.88, 6.12),
  ], { role: "line" }),
]);

export const _g_rotateLeft: Glyph = createGlyph([
  glyphArc(12, 12.6, 7.07, Math.PI * 1.25, Math.PI * -1.5, { role: "line" }),
  glyphPolyline([
    glyphVertex(17, 7.6),
    glyphVertex(15.52, 6.12),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(15.52, 10.72),
    glyphVertex(15.52, 6.12, 0.4),
    glyphVertex(20.12, 6.12),
  ], { role: "line" }),
]);

export const _g_flip: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(10, 6.2, 0.8),
    glyphVertex(10, 17.8, 0.8),
    glyphVertex(4, 14.4, 0.8),
    glyphVertex(4, 9.6, 0.8),
  ], { closed: true }),
  glyphPolyline([
    glyphVertex(14, 6.2, 0.8),
    glyphVertex(14, 17.8, 0.8),
    glyphVertex(20, 14.4, 0.8),
    glyphVertex(20, 9.6, 0.8),
  ], { closed: true }),
  glyphPolyline([
    glyphVertex(12, 3.6),
    glyphVertex(12, 6.6),
  ], { role: "detail" }),
  glyphPolyline([
    glyphVertex(12, 10.5),
    glyphVertex(12, 13.5),
  ], { role: "detail" }),
  glyphPolyline([
    glyphVertex(12, 17.4),
    glyphVertex(12, 20.4),
  ], { role: "detail" }),
]);

export const _g_heart: Glyph = createGlyph([
  glyphPath("M12 20 C7.2 16 3.6 12.9 3.6 9.1 C3.6 6.4 5.6 4.4 8.1 4.4 C9.8 4.4 11.2 5.3 12 6.7 C12.8 5.3 14.2 4.4 15.9 4.4 C18.4 4.4 20.4 6.4 20.4 9.1 C20.4 12.9 16.8 16 12 20 Z"),
]);

export const _g_translate: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(3.2, 7.4),
    glyphVertex(11.2, 7.4),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(7.2, 4.6),
    glyphVertex(7.2, 7.4),
  ], { role: "line" }),
  glyphPath("M4.4 17.2 Q6.6 12.6 7.2 10.4 Q7.8 12.6 10 17.2", { role: "line" }),
  glyphPolyline([
    glyphVertex(14.6, 16.6),
    glyphVertex(17.9, 7.4, 0.5),
    glyphVertex(21.2, 16.6),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(15.8, 13.6),
    glyphVertex(20, 13.6),
  ], { role: "line" }),
]);

export const _g_hand: Glyph = createGlyph([
  glyphBox(7.8, 10.5, 16.2, 19.6, 3),
  glyphPolyline([
    glyphVertex(8.6, 10.5),
    glyphVertex(8.6, 6.2, 1),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(11.3, 10.5),
    glyphVertex(11.3, 4.2, 1),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(14, 10.5),
    glyphVertex(14, 4.6, 1),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(16.7, 10.5),
    glyphVertex(16.7, 6.6, 1),
  ], { role: "line" }),
]);

export const _g_touch: Glyph = createGlyph([
  glyphCircle(12, 10.4, 2.3),
  glyphArc(12, 10.4, 5.4, Math.PI * 0.78, Math.PI * 1.44, { role: "line" }),
  glyphPolyline([
    glyphVertex(12, 13),
    glyphVertex(12, 16.4),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(6.8, 20),
    glyphVertex(17.2, 20),
  ], { role: "line" }),
]);

export const _g_gesture: Glyph = createGlyph([
  glyphPath("M4 17.6 C5.6 14.2 7.6 13.8 9.4 15.6 C11.2 17.4 13 17.6 14.4 13.4 C15.4 10.4 16.6 8.2 19.6 6.6", { role: "line" }),
  glyphPolyline([
    glyphVertex(16.6, 5.4),
    glyphVertex(20, 6.4, 0.4),
    glyphVertex(18.2, 9.4),
  ], { role: "line" }),
]);

export const _g_mouse: Glyph = createGlyph([
  glyphBox(7.5, 3.5, 16.5, 20.5, 5),
  glyphPolyline([
    glyphVertex(12, 3.5),
    glyphVertex(12, 9.5),
  ], { role: "detail" }),
  glyphPolyline([
    glyphVertex(7.5, 9.5),
    glyphVertex(16.5, 9.5),
  ], { role: "detail" }),
]);

export const _g_bell: Glyph = createGlyph([
  glyphPath("M12 3.6 C8.6 3.6 6.4 6 6.4 9.4 L6.4 13.4 L4.7 16.3 C4.3 17 4.8 17.9 5.6 17.9 L18.4 17.9 C19.2 17.9 19.7 17 19.3 16.3 L17.6 13.4 L17.6 9.4 C17.6 6 15.4 3.6 12 3.6 Z"),
  glyphPath("M10.2 20.4 A2 2 0 0 0 13.8 20.4", { role: "line" }),
]);

export const _g_bellOff: Glyph = createGlyph([
  glyphPath("M9.8 4.2 C7.6 5.1 6.4 7.1 6.4 9.4 L6.4 13.4 L4.7 16.3 C4.3 17 4.8 17.9 5.6 17.9 L15.5 17.9", { role: "line" }),
  glyphPath("M17.6 12.6 L17.6 9.4 C17.6 6 15.4 3.6 12 3.6", { role: "line" }),
  glyphPolyline([
    glyphVertex(4.5, 4),
    glyphVertex(19.5, 20.5),
  ], { role: "line" }),
]);

export const _g_volume: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(4, 9.4),
    glyphVertex(7.6, 9.4, 0.8),
    glyphVertex(12.2, 5.4, 0.8),
    glyphVertex(12.2, 18.6, 0.8),
    glyphVertex(7.6, 14.6, 0.8),
    glyphVertex(4, 14.6),
  ], { closed: true }),
  glyphPath("M15.4 9.2 A4.4 4.4 0 0 1 15.4 14.8", { role: "line" }),
  glyphPath("M17.8 6.8 A8 8 0 0 1 17.8 17.2", { role: "line" }),
]);

export const _g_signalBars: Glyph = createGlyph([
  glyphBox(4, 15.6, 6.8, 20, 0.9),
  glyphBox(8.4, 12.2, 11.2, 20, 0.9),
  glyphBox(12.8, 8.6, 15.6, 20, 0.9),
  glyphBox(17.2, 5, 20, 20, 0.9),
]);

export const _g_signalBarsOff: Glyph = createGlyph([
  glyphBox(4, 15.6, 6.8, 20, 0.9),
  glyphBox(8.4, 12.2, 11.2, 20, 0.9),
  glyphBox(12.8, 8.6, 15.6, 20, 0.9),
  glyphBox(17.2, 5, 20, 20, 0.9),
  glyphPolyline([
    glyphVertex(3.5, 3.5),
    glyphVertex(20.5, 20.5),
  ], { role: "line" }),
]);

export const _g_bluetooth: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(6.5, 7.6),
    glyphVertex(17.2, 16.4, 0.4),
    glyphVertex(12, 20.6, 0),
    glyphVertex(12, 3.4, 0.4),
    glyphVertex(17.2, 7.6, 0.4),
    glyphVertex(6.5, 16.4),
  ], { role: "line" }),
]);

export const _g_router: Glyph = createGlyph([
  glyphBox(3.5, 12.4, 20.5, 19.4, 2),
  glyphPolyline([
    glyphVertex(7.5, 12.4),
    glyphVertex(7.5, 6.8, 0.8),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(4.6, 9.6),
    glyphVertex(10.4, 9.6),
  ], { role: "detail" }),
  glyphCircle(16.4, 15.9, 1.2, { role: "detail", solid: true }),
  glyphPolyline([
    glyphVertex(11, 16.5),
    glyphVertex(14, 16.5),
  ], { role: "detail" }),
]);

export const _g_satellite: Glyph = createGlyph([
  glyphBox(9.8, 9.8, 14.2, 14.2, 1.4),
  glyphBox(3.5, 10.6, 8, 13.4, 1.2),
  glyphBox(16, 10.6, 20.5, 13.4, 1.2),
  glyphPolyline([
    glyphVertex(8, 12),
    glyphVertex(9.8, 12),
  ], { role: "detail" }),
  glyphPolyline([
    glyphVertex(14.2, 12),
    glyphVertex(16, 12),
  ], { role: "detail" }),
]);

export const _g_cloud: Glyph = createGlyph([
  glyphPath("M6.9 18.5 A4.2 4.2 0 0 1 6.6 10.4 A5.5 5.5 0 0 1 17.4 9.6 A4 4 0 0 1 17.2 18.5 Z"),
]);

export const _g_cloudDone: Glyph = createGlyph([
  glyphPath("M6.9 18.5 A4.2 4.2 0 0 1 6.6 10.4 A5.5 5.5 0 0 1 17.4 9.6 A4 4 0 0 1 17.2 18.5 Z"),
  glyphPolyline([
    glyphVertex(9.2, 13.8),
    glyphVertex(11.3, 15.9, 0.6),
    glyphVertex(15, 11.6),
  ], { role: "detail" }),
]);

export const _g_download: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(4.5, 15.5),
    glyphVertex(4.5, 19, 1),
    glyphVertex(19.5, 19, 1),
    glyphVertex(19.5, 15.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(12, 3.8),
    glyphVertex(12, 14.2),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(8.2, 10.6),
    glyphVertex(12, 14.4, 0.5),
    glyphVertex(15.8, 10.6),
  ], { role: "line" }),
]);

export const _g_downloadDone: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(4.5, 15.5),
    glyphVertex(4.5, 19, 1),
    glyphVertex(19.5, 19, 1),
    glyphVertex(19.5, 15.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(8.4, 9),
    glyphVertex(11.2, 11.8, 0.6),
    glyphVertex(15.8, 6.4),
  ], { role: "line" }),
]);

export const _g_downloading: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(4.5, 15.5),
    glyphVertex(4.5, 19, 1),
    glyphVertex(19.5, 19, 1),
    glyphVertex(19.5, 15.5),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(12, 3.8),
    glyphVertex(12, 14.2),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(8.2, 10.6),
    glyphVertex(12, 14.4, 0.5),
    glyphVertex(15.8, 10.6),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(8.2, 16.9),
    glyphVertex(15.8, 16.9),
  ], { role: "detail" }),
]);

export const _g_gridPlus: Glyph = createGlyph([
  glyphBox(3.5, 3.5, 10, 10, 2),
  glyphBox(14, 3.5, 20.5, 10, 2),
  glyphBox(3.5, 14, 10, 20.5, 2),
  glyphPolyline([
    glyphVertex(17.25, 14.4),
    glyphVertex(17.25, 20.6),
  ], { role: "line" }),
  glyphPolyline([
    glyphVertex(14.15, 17.5),
    glyphVertex(20.35, 17.5),
  ], { role: "line" }),
]);

export const _g_quality: Glyph = createGlyph([
  glyphBox(2.8, 5.6, 21.2, 18.4, 3),
  glyphPolyline([
    glyphVertex(12, 8.8),
    glyphVertex(12.9, 10.9, 0.4),
    glyphVertex(15.2, 11.1, 0.4),
    glyphVertex(13.5, 12.6, 0.4),
    glyphVertex(14, 14.9, 0.4),
    glyphVertex(12, 13.7, 0.4),
    glyphVertex(10, 14.9, 0.4),
    glyphVertex(10.5, 12.6, 0.4),
    glyphVertex(8.8, 11.1, 0.4),
    glyphVertex(11.1, 10.9, 0.4),
  ], { closed: true, role: "detail" }),
]);

export const _g_linearScale: Glyph = createGlyph([
  glyphPolyline([
    glyphVertex(3.4, 12),
    glyphVertex(20.6, 12),
  ], { role: "line" }),
  glyphCircle(6.5, 12, 1.8),
  glyphCircle(12, 12, 1.8),
  glyphCircle(17.5, 12, 1.8),
]);

export const _g_place: Glyph = createGlyph([
  glyphPath("M12 20.8 C12 20.8 5.2 14.5 5.2 9.9 A6.8 6.8 0 0 1 18.8 9.9 C18.8 14.5 12 20.8 12 20.8 Z"),
  glyphCircle(12, 9.9, 2.4, { role: "detail" }),
]);
