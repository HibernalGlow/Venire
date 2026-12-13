///
/// Generated file. Do not edit.
///
// coverage:ignore-file
// ignore_for_file: type=lint, unused_import
// dart format off

part of 'strings.g.dart';

// Path: <root>
typedef TranslationsZhCn = Translations; // ignore: unused_element
class Translations with BaseTranslations<AppLocale, Translations> {
	/// You can call this constructor and build your own translation instance of this locale.
	/// Constructing via the enum [AppLocale.build] is preferred.
	Translations({Map<String, Node>? overrides, PluralResolver? cardinalResolver, PluralResolver? ordinalResolver, TranslationMetadata<AppLocale, Translations>? meta})
		: assert(overrides == null, 'Set "translation_overrides: true" in order to enable this feature.'),
		  _meta = meta ?? TranslationMetadata(
		    locale: AppLocale.zhCn,
		    overrides: overrides ?? {},
		    cardinalResolver: cardinalResolver,
		    ordinalResolver: ordinalResolver,
		  ) {
		_meta.setFlatMapFunction(_flatMapFunction);
	}

	/// Metadata for the translations of <zh-CN>.
	final TranslationMetadata<AppLocale, Translations> _meta;
	@override TranslationMetadata<AppLocale, Translations> get $meta => _meta;

	/// Access flat map
	dynamic operator[](String key) => _meta.getTranslation(key);

	late final Translations _root = this; // ignore: unused_field

	Translations $copyWith({TranslationMetadata<AppLocale, Translations>? meta}) => Translations(meta: meta ?? this.$meta);

	// Translations

	/// zh-CN: '动图进度条位置'
	String get animationBarPosition => '动图进度条位置';

	/// zh-CN: '图片下'
	String get animationBelow => '图片下';

	/// zh-CN: '图片内'
	String get animationInside => '图片内';

	/// zh-CN: '播放动图'
	String get animationPlay => '播放动图';

	/// zh-CN: '暂停动图'
	String get animationPause => '暂停动图';

	/// zh-CN: '播放速度'
	String get animationSpeed => '播放速度';

	/// zh-CN: '第 {frame} 帧，共 {total} 帧'
	String animationFrame({required Object frame, required Object total}) => '第 ${frame} 帧，共 ${total} 帧';

	/// zh-CN: '打开位置'
	String get revealVideoDownload => '打开位置';

	/// zh-CN: '视频下载失败'
	String get videoDownloadFailed => '视频下载失败';

	/// zh-CN: '下载当前视频'
	String get downloadVideo => '下载当前视频';

	/// zh-CN: '在 Fushi 桌面版打开'
	String get openFushiDesktop => '在 Fushi 桌面版打开';

	/// zh-CN: '当前视频会导入 Fushi 的视频库并在独立窗口播放。'
	String get openFushiDesktopDescription => '当前视频会导入 Fushi 的视频库并在独立窗口播放。';

	/// zh-CN: '导入并播放'
	String get importAndPlay => '导入并播放';

	/// zh-CN: '取消'
	String get cancel => '取消';

	/// zh-CN: '无法打开视频。请确认 Fushi 桌面版支持本机控制、视频模块已启用，且 Fushi 能读取此视频。'
	String get openFushiDesktopFailed => '无法打开视频。请确认 Fushi 桌面版支持本机控制、视频模块已启用，且 Fushi 能读取此视频。';

	/// zh-CN: 'Fushi 桌面版只接收 Referer 和 User-Agent，当前视频仍可在内嵌播放器中播放。'
	String get unsupportedHeaders => 'Fushi 桌面版只接收 Referer 和 User-Agent，当前视频仍可在内嵌播放器中播放。';

	/// zh-CN: '此视频没有可交给 Fushi 的文件路径或网页地址。'
	String get directSourceRequired => '此视频没有可交给 Fushi 的文件路径或网页地址。';

	/// zh-CN: 'Fushi 播放工具'
	String get fushiTools => 'Fushi 播放工具';

	/// zh-CN: '返回 {position}'
	String fushiJumpBack({required Object position}) => '返回 ${position}';

	/// zh-CN: '前进到 {position}'
	String fushiJumpForward({required Object position}) => '前进到 ${position}';

	/// zh-CN: '复制当前字幕'
	String get fushiCopySubtitle => '复制当前字幕';

	/// zh-CN: '当前位置没有可复制的字幕。'
	String get fushiNoSubtitle => '当前位置没有可复制的字幕。';

	/// zh-CN: '已复制字幕'
	String get fushiSubtitleCopied => '已复制字幕';

	/// zh-CN: '临时播放速度：{speed}×'
	String fushiTemporarySpeed({required Object speed}) => '临时播放速度：${speed}×';
}

/// The flat map containing all translations for locale <zh-CN>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on Translations {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'animationBarPosition' => '动图进度条位置',
			'animationBelow' => '图片下',
			'animationInside' => '图片内',
			'animationPlay' => '播放动图',
			'animationPause' => '暂停动图',
			'animationSpeed' => '播放速度',
			'animationFrame' => ({required Object frame, required Object total}) => '第 ${frame} 帧，共 ${total} 帧',
			'revealVideoDownload' => '打开位置',
			'videoDownloadFailed' => '视频下载失败',
			'downloadVideo' => '下载当前视频',
			'openFushiDesktop' => '在 Fushi 桌面版打开',
			'openFushiDesktopDescription' => '当前视频会导入 Fushi 的视频库并在独立窗口播放。',
			'importAndPlay' => '导入并播放',
			'cancel' => '取消',
			'openFushiDesktopFailed' => '无法打开视频。请确认 Fushi 桌面版支持本机控制、视频模块已启用，且 Fushi 能读取此视频。',
			'unsupportedHeaders' => 'Fushi 桌面版只接收 Referer 和 User-Agent，当前视频仍可在内嵌播放器中播放。',
			'directSourceRequired' => '此视频没有可交给 Fushi 的文件路径或网页地址。',
			'fushiTools' => 'Fushi 播放工具',
			'fushiJumpBack' => ({required Object position}) => '返回 ${position}',
			'fushiJumpForward' => ({required Object position}) => '前进到 ${position}',
			'fushiCopySubtitle' => '复制当前字幕',
			'fushiNoSubtitle' => '当前位置没有可复制的字幕。',
			'fushiSubtitleCopied' => '已复制字幕',
			'fushiTemporarySpeed' => ({required Object speed}) => '临时播放速度：${speed}×',
			_ => null,
		};
	}
}
