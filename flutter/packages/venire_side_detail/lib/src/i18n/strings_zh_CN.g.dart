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
	late final Translations$imageLoad$zh_CN imageLoad = Translations$imageLoad$zh_CN.internal(_root);
}

// Path: imageLoad
class Translations$imageLoad$zh_CN {
	Translations$imageLoad$zh_CN.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// zh-CN: '图片加载进度'
	String get title => '图片加载进度';

	/// zh-CN: '波浪环'
	String get wavyRing => '波浪环';

	/// zh-CN: '圆环'
	String get ring => '圆环';

	/// zh-CN: '波浪条'
	String get wavyBar => '波浪条';

	/// zh-CN: '环形＋波浪条'
	String get duo => '环形＋波浪条';

	/// zh-CN: '变形徽章'
	String get morph => '变形徽章';

	/// zh-CN: '仅百分比'
	String get percentOnly => '仅百分比';

	/// zh-CN: '显示百分比'
	String get percent => '显示百分比';

	/// zh-CN: '显示加载边框'
	String get border => '显示加载边框';

	/// zh-CN: '居中显示进度'
	String get center => '居中显示进度';

	/// zh-CN: '跟随主题'
	String get auto => '跟随主题';

	/// zh-CN: '能量流光'
	String get energy => '能量流光';

	/// zh-CN: '波浪描边'
	String get expressive => '波浪描边';

	/// zh-CN: '静态描边'
	String get still => '静态描边';
}

/// The flat map containing all translations for locale <zh-CN>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on Translations {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'imageLoad.title' => '图片加载进度',
			'imageLoad.wavyRing' => '波浪环',
			'imageLoad.ring' => '圆环',
			'imageLoad.wavyBar' => '波浪条',
			'imageLoad.duo' => '环形＋波浪条',
			'imageLoad.morph' => '变形徽章',
			'imageLoad.percentOnly' => '仅百分比',
			'imageLoad.percent' => '显示百分比',
			'imageLoad.border' => '显示加载边框',
			'imageLoad.center' => '居中显示进度',
			'imageLoad.auto' => '跟随主题',
			'imageLoad.energy' => '能量流光',
			'imageLoad.expressive' => '波浪描边',
			'imageLoad.still' => '静态描边',
			_ => null,
		};
	}
}
