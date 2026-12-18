///
/// Generated file. Do not edit.
///
// coverage:ignore-file
// ignore_for_file: type=lint, unused_import
// dart format off

import 'package:flutter/widgets.dart';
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
	@override late final _Translations$host$en_US host = _Translations$host$en_US._(_root);
}

// Path: host
class _Translations$host$en_US extends Translations$host$zh_CN {
	_Translations$host$en_US._(TranslationsEnUs root) : this._root = root, super.internal(root);

	final TranslationsEnUs _root; // ignore: unused_field

	// Translations
	@override String get startupEntry => 'Default workspace';
	@override String get startupHint => 'Applies the next time you launch Venire. Rossi and Ptilo shortcuts are unchanged.';
	@override String get saveFailed => 'Couldn\'t save Venire settings. Please try again.';
	@override String startupConfigFile({required Object path}) => 'Config file: ${path}';
	@override String get manageWindows => 'Manage windows';
	@override String get mergeWindows => 'Merge All Windows';
	@override String get detachWindow => 'Move Current Tab to New Window';
	@override String get titleBar => 'Title Bar';
	@override String get nativeTitle => 'Native';
	@override String get transparentTitle => 'Transparent';
	@override String get fusedTitle => 'Integrated';
	@override String get windowsHint => 'Open or switch to Rossi and Ptilo. Open sites separately from the site switcher in the sidebar.';
}

/// The flat map containing all translations for locale <en-US>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on TranslationsEnUs {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'host.startupEntry' => 'Default workspace',
			'host.startupHint' => 'Applies the next time you launch Venire. Rossi and Ptilo shortcuts are unchanged.',
			'host.saveFailed' => 'Couldn\'t save Venire settings. Please try again.',
			'host.startupConfigFile' => ({required Object path}) => 'Config file: ${path}',
			'host.manageWindows' => 'Manage windows',
			'host.mergeWindows' => 'Merge All Windows',
			'host.detachWindow' => 'Move Current Tab to New Window',
			'host.titleBar' => 'Title Bar',
			'host.nativeTitle' => 'Native',
			'host.transparentTitle' => 'Transparent',
			'host.fusedTitle' => 'Integrated',
			'host.windowsHint' => 'Open or switch to Rossi and Ptilo. Open sites separately from the site switcher in the sidebar.',
			_ => null,
		};
	}
}
