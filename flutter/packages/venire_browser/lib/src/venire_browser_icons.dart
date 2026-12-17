import 'package:flutter/widgets.dart';
import 'package:otoban_browser/otoban_browser.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// Maps [OtobanBrowserIcon] semantic slots onto Venire's unified [GlyphIcon] /
/// [AppGlyphs] vector icon system.
Widget buildVenireBrowserIcon(
  BuildContext context,
  OtobanBrowserIcon icon, {
  double? size,
  Color? color,
  bool filled = false,
}) {
  final double resolvedSize = size ?? 20;
  final double fill = filled ? 1.0 : 0.0;
  final Glyph glyph = switch (icon) {
    OtobanBrowserIcon.back => AppGlyphs.arrowBack,
    OtobanBrowserIcon.forward => AppGlyphs.arrowForward,
    OtobanBrowserIcon.refresh => AppGlyphs.refresh,
    OtobanBrowserIcon.close => AppGlyphs.close,
    OtobanBrowserIcon.more => AppGlyphs.more,
    OtobanBrowserIcon.add => AppGlyphs.add,
    OtobanBrowserIcon.lock => AppGlyphs.lock,
    OtobanBrowserIcon.info => AppGlyphs.info,
    OtobanBrowserIcon.incognito => AppGlyphs.shield,
    OtobanBrowserIcon.globe => AppGlyphs.globe,
    OtobanBrowserIcon.search => AppGlyphs.search,
    OtobanBrowserIcon.sidebar => AppGlyphs.sidebar(filled ? 1.0 : 0.0),
    OtobanBrowserIcon.topTabs => AppGlyphs.layoutTabs,
    OtobanBrowserIcon.closeOtherTabs => AppGlyphs.layersClear,
    OtobanBrowserIcon.reopenTab => AppGlyphs.undo,
    OtobanBrowserIcon.tab => AppGlyphs.layoutTabs,
    OtobanBrowserIcon.openNewTab => AppGlyphs.openExternal,
    OtobanBrowserIcon.scanMedia => AppGlyphs.photos,
    OtobanBrowserIcon.readerMode => AppGlyphs.openBook,
    OtobanBrowserIcon.bookmark => AppGlyphs.bookmark,
    OtobanBrowserIcon.bookmarkOutline => AppGlyphs.bookmark,
    OtobanBrowserIcon.bookmarks => AppGlyphs.bookmark,
    OtobanBrowserIcon.history => AppGlyphs.history,
    OtobanBrowserIcon.findInPage => AppGlyphs.search,
    OtobanBrowserIcon.chevronUp => AppGlyphs.chevronUp,
    OtobanBrowserIcon.chevronDown => AppGlyphs.chevronDown,
    OtobanBrowserIcon.textIncrease => AppGlyphs.textIncrease,
    OtobanBrowserIcon.textDecrease => AppGlyphs.textDecrease,
    OtobanBrowserIcon.copy => AppGlyphs.copy,
    OtobanBrowserIcon.link => AppGlyphs.link,
    OtobanBrowserIcon.openExternal => AppGlyphs.openExternal,
    OtobanBrowserIcon.delete => AppGlyphs.delete,
    OtobanBrowserIcon.warning => AppGlyphs.warning,
    OtobanBrowserIcon.wifiOff => AppGlyphs.wifiOff,
    OtobanBrowserIcon.dns => AppGlyphs.dns,
    OtobanBrowserIcon.linkOff => AppGlyphs.link,
    OtobanBrowserIcon.hourglass => AppGlyphs.hourglass,
    OtobanBrowserIcon.sslError => AppGlyphs.shield,
    OtobanBrowserIcon.brokenImage => AppGlyphs.brokenImage,
    OtobanBrowserIcon.redirect => AppGlyphs.openExternal,
    OtobanBrowserIcon.error => AppGlyphs.error,
    OtobanBrowserIcon.video => AppGlyphs.play,
    OtobanBrowserIcon.image => AppGlyphs.photos,
    OtobanBrowserIcon.check => AppGlyphs.check,
    OtobanBrowserIcon.sendToReader => AppGlyphs.folderPlus,
    OtobanBrowserIcon.block => AppGlyphs.block,
    OtobanBrowserIcon.send => AppGlyphs.send,
  };
  final double effectiveFill =
      icon == OtobanBrowserIcon.bookmark ? 1.0 : fill;
  return GlyphIcon(
    glyph,
    size: resolvedSize,
    color: color,
    fill: effectiveFill,
  );
}
