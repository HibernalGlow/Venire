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
	/// Returns the current translations of the given [context].
	///
	/// Usage:
	/// final t = Translations.of(context);
	static Translations of(BuildContext context) => InheritedLocaleData.of<AppLocale, Translations>(context).translations;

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
	late final Translations$host$zh_CN host = Translations$host$zh_CN.internal(_root);
}

// Path: host
class Translations$host$zh_CN {
	Translations$host$zh_CN.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// zh-CN: '默认启动入口'
	String get startupEntry => '默认启动入口';

	/// zh-CN: '下次从 Venire 主图标启动时生效。Rossi 和 Ptilo 的独立快捷方式不受影响。'
	String get startupHint => '下次从 Venire 主图标启动时生效。Rossi 和 Ptilo 的独立快捷方式不受影响。';

	/// zh-CN: '无法保存 Venire 设置，请重试。'
	String get saveFailed => '无法保存 Venire 设置，请重试。';

	/// zh-CN: '配置文件：${path}'
	String startupConfigFile({required Object path}) => '配置文件：${path}';

	/// zh-CN: '窗口管理'
	String get manageWindows => '窗口管理';

	/// zh-CN: '合并所有窗口'
	String get mergeWindows => '合并所有窗口';

	/// zh-CN: '将当前标签页移出为独立窗口'
	String get detachWindow => '将当前标签页移出为独立窗口';

	/// zh-CN: '标题栏'
	String get titleBar => '标题栏';

	/// zh-CN: '原生'
	String get nativeTitle => '原生';

	/// zh-CN: '透明'
	String get transparentTitle => '透明';

	/// zh-CN: '内嵌'
	String get fusedTitle => '内嵌';

	/// zh-CN: '打开或切换到 Rossi、Ptilo。站点可从左侧站点选择器单独打开。'
	String get windowsHint => '打开或切换到 Rossi、Ptilo。站点可从左侧站点选择器单独打开。';
}

/// The flat map containing all translations for locale <zh-CN>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on Translations {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'host.startupEntry' => '默认启动入口',
			'host.startupHint' => '下次从 Venire 主图标启动时生效。Rossi 和 Ptilo 的独立快捷方式不受影响。',
			'host.saveFailed' => '无法保存 Venire 设置，请重试。',
			'host.startupConfigFile' => ({required Object path}) => '配置文件：${path}',
			'host.manageWindows' => '窗口管理',
			'host.mergeWindows' => '合并所有窗口',
			'host.detachWindow' => '将当前标签页移出为独立窗口',
			'host.titleBar' => '标题栏',
			'host.nativeTitle' => '原生',
			'host.transparentTitle' => '透明',
			'host.fusedTitle' => '内嵌',
			'host.windowsHint' => '打开或切换到 Rossi、Ptilo。站点可从左侧站点选择器单独打开。',
			_ => null,
		};
	}
}
