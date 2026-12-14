/// 三个分发壳共用的随包资源键。
///
/// 资源物理上只存在于本包（`assets:` 段见 pubspec.yaml）。被别的应用依赖消费时，
/// asset 键一律带 `packages/venire_assets/` 前缀 —— 这也是唯一的键形态：
/// 三个壳都通过本文件取路径，谁也不再按根键声明同一批文件，所以不需要运行时
/// 再判断「本包是应用还是依赖」。
abstract final class VenireAssets {
  static const _root = 'packages/venire_assets/asset';

  /// 包内 `fonts:` 段声明的字体族会被前缀化，裸名 `Pacifico-Regular` 在消费方取不到。
  static const fontFamilyPacifico = 'packages/venire_assets/Pacifico-Regular';
  static const fontFamilyJetBrainsMono =
      'packages/venire_assets/JetBrainsMonoNL-Regular';

  /// OCR 译文回填用中文字体（FontLoader 显式注册，见 TranslatedPageRenderer）。
  static const wenKaiFont = '$_root/fonts/LXGWWenKaiLite-Regular.ttf';
  static const wenKaiLicense = '$_root/fonts/LXGWWenKaiLite-OFL.txt';

  /// EhTagTranslation 字典（未压缩 JSON，见 pubspec 里的注释）。
  static const tagTranslation = '$_root/tag_translation/etht.json';

  static const defaultCover = '$_root/image/assets/default_cover.png';
  static const error404 = '$_root/image/error_image/404.png';

  static const appIconPng = '$_root/image/app-icon.png';
  static const appIconPngExpressive = '$_root/image/app-icon-expressive.png';
  static const appIconIco = '$_root/image/app_icon.ico';
  static const appIconIcoExpressive = '$_root/image/app_icon_expressive.ico';
  static const menuBarIcon = '$_root/image/menu_bar_icon.png';
  static const menuBarIconExpressive =
      '$_root/image/menu_bar_icon_expressive.png';

  /// 图像处理设置页的 before/after 示例图（`prefix` 见 ProcessingExampleKind）。
  static String processingExample(String prefix, {required bool after}) =>
      '$_root/image/processing_examples/${prefix}_${after ? 'after' : 'before'}.png';
}
