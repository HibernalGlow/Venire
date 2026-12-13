///
/// Generated file. Do not edit.
///
// coverage:ignore-file
// ignore_for_file: type=lint, unused_import
// dart format off

import 'package:intl/intl.dart';
import 'package:slang/generated.dart';
import 'strings.g.dart';

// Path: <root>
class TranslationsEnUs extends Translations with BaseTranslations<AppLocale, Translations> {
	/// You can call this constructor and build your own translation instance of this locale.
	/// Constructing via the enum [AppLocale.build] is preferred.
	TranslationsEnUs({Map<String, Node>? overrides, PluralResolver? cardinalResolver, PluralResolver? ordinalResolver, TranslationMetadata<AppLocale, Translations>? meta})
		: assert(overrides == null, 'Set "translation_overrides: true" in order to enable this feature.'),
		  _meta = meta ?? TranslationMetadata(
		    locale: AppLocale.enUs,
		    overrides: overrides ?? {},
		    cardinalResolver: cardinalResolver,
		    ordinalResolver: ordinalResolver,
		  ),
		  super(cardinalResolver: cardinalResolver, ordinalResolver: ordinalResolver) {
		_meta.setFlatMapFunction(_flatMapFunction);
	}

	/// Metadata for the translations of <en-US>.
	final TranslationMetadata<AppLocale, Translations> _meta;
	@override TranslationMetadata<AppLocale, Translations> get $meta => _meta;

	/// Access flat map
	@override dynamic operator[](String key) => _meta.getTranslation(key) ?? super[key];

	late final TranslationsEnUs _root = this; // ignore: unused_field

	@override 
	TranslationsEnUs $copyWith({TranslationMetadata<AppLocale, Translations>? meta}) => TranslationsEnUs(meta: meta ?? this.$meta);

	// Translations
	@override String get animationBarPosition => 'Animation progress bar';
	@override String get animationBelow => 'Below image';
	@override String get animationInside => 'On image';
	@override String get animationPlay => 'Play animation';
	@override String get animationPause => 'Pause animation';
	@override String get animationSpeed => 'Playback speed';
	@override String animationFrame({required Object frame, required Object total}) => 'Frame ${frame} of ${total}';
	@override String get revealVideoDownload => 'Open location';
	@override String get videoDownloadFailed => 'Video download failed';
	@override String get downloadVideo => 'Download current video';
	@override String get openFushiDesktop => 'Open in Fushi Desktop';
	@override String get openFushiDesktopDescription => 'The current video will be added to your Fushi library and played in a separate window.';
	@override String get importAndPlay => 'Import and play';
	@override String get cancel => 'Cancel';
	@override String get openFushiDesktopFailed => 'Could not open the video. Check that Fushi Desktop supports local control, that its video module is enabled, and that it can access this video.';
	@override String get unsupportedHeaders => 'Fushi Desktop only accepts Referer and User-Agent. You can keep using the embedded player for this video.';
	@override String get directSourceRequired => 'This video has no file path or web address to pass to Fushi.';
	@override String get fushiTools => 'Fushi playback tools';
	@override String fushiJumpBack({required Object position}) => 'Return to ${position}';
	@override String fushiJumpForward({required Object position}) => 'Go forward to ${position}';
	@override String get fushiCopySubtitle => 'Copy current subtitle';
	@override String get fushiNoSubtitle => 'No subtitle is visible at this position.';
	@override String get fushiSubtitleCopied => 'Subtitle copied';
	@override String fushiTemporarySpeed({required Object speed}) => 'Temporary playback speed: ${speed}×';
}

/// The flat map containing all translations for locale <en-US>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on TranslationsEnUs {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'animationBarPosition' => 'Animation progress bar',
			'animationBelow' => 'Below image',
			'animationInside' => 'On image',
			'animationPlay' => 'Play animation',
			'animationPause' => 'Pause animation',
			'animationSpeed' => 'Playback speed',
			'animationFrame' => ({required Object frame, required Object total}) => 'Frame ${frame} of ${total}',
			'revealVideoDownload' => 'Open location',
			'videoDownloadFailed' => 'Video download failed',
			'downloadVideo' => 'Download current video',
			'openFushiDesktop' => 'Open in Fushi Desktop',
			'openFushiDesktopDescription' => 'The current video will be added to your Fushi library and played in a separate window.',
			'importAndPlay' => 'Import and play',
			'cancel' => 'Cancel',
			'openFushiDesktopFailed' => 'Could not open the video. Check that Fushi Desktop supports local control, that its video module is enabled, and that it can access this video.',
			'unsupportedHeaders' => 'Fushi Desktop only accepts Referer and User-Agent. You can keep using the embedded player for this video.',
			'directSourceRequired' => 'This video has no file path or web address to pass to Fushi.',
			'fushiTools' => 'Fushi playback tools',
			'fushiJumpBack' => ({required Object position}) => 'Return to ${position}',
			'fushiJumpForward' => ({required Object position}) => 'Go forward to ${position}',
			'fushiCopySubtitle' => 'Copy current subtitle',
			'fushiNoSubtitle' => 'No subtitle is visible at this position.',
			'fushiSubtitleCopied' => 'Subtitle copied',
			'fushiTemporarySpeed' => ({required Object speed}) => 'Temporary playback speed: ${speed}×',
			_ => null,
		};
	}
}
