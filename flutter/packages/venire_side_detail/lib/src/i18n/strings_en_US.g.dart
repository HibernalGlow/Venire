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
	@override late final _Translations$imageLoad$en_US imageLoad = _Translations$imageLoad$en_US._(_root);
}

// Path: imageLoad
class _Translations$imageLoad$en_US extends Translations$imageLoad$zh_CN {
	_Translations$imageLoad$en_US._(TranslationsEnUs root) : this._root = root, super.internal(root);

	final TranslationsEnUs _root; // ignore: unused_field

	// Translations
	@override String get title => 'Image loading progress';
	@override String get wavyRing => 'Wave ring';
	@override String get ring => 'Ring';
	@override String get wavyBar => 'Wave bar';
	@override String get duo => 'Ring + bar';
	@override String get morph => 'Morph';
	@override String get percentOnly => 'Percent only';
	@override String get percent => 'Show percentage';
	@override String get border => 'Show loading border';
	@override String get center => 'Show progress in center';
	@override String get auto => 'Auto';
	@override String get energy => 'Energy';
	@override String get expressive => 'Wave';
	@override String get still => 'Static';
}

/// The flat map containing all translations for locale <en-US>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on TranslationsEnUs {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'imageLoad.title' => 'Image loading progress',
			'imageLoad.wavyRing' => 'Wave ring',
			'imageLoad.ring' => 'Ring',
			'imageLoad.wavyBar' => 'Wave bar',
			'imageLoad.duo' => 'Ring + bar',
			'imageLoad.morph' => 'Morph',
			'imageLoad.percentOnly' => 'Percent only',
			'imageLoad.percent' => 'Show percentage',
			'imageLoad.border' => 'Show loading border',
			'imageLoad.center' => 'Show progress in center',
			'imageLoad.auto' => 'Auto',
			'imageLoad.energy' => 'Energy',
			'imageLoad.expressive' => 'Wave',
			'imageLoad.still' => 'Static',
			_ => null,
		};
	}
}
