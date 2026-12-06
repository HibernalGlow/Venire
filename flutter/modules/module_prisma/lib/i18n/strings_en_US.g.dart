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
	@override late final _Translations$prisma$en_US prisma = _Translations$prisma$en_US._(_root);
}

// Path: prisma
class _Translations$prisma$en_US extends Translations$prisma$zh_CN {
	_Translations$prisma$en_US._(TranslationsEnUs root) : this._root = root, super.internal(root);

	final TranslationsEnUs _root; // ignore: unused_field

	// Translations
	@override String get moduleSummary => 'Multi-source Booru, Pawchive/Kemono/Coomer creator archives & MangaDex/RanobeLib';
	@override String get capabilityUnhandled => 'Prisma does not handle this capability request';
	@override String workspaceTitle({required Object count}) => 'Prisma Multi-Source Gallery & Creator Archives (${count} inherited by Ptilo)';
	@override String get workspaceSubtitle => 'Pawchive · Kemono · Coomer · 7 Boorus · MangaDex/MangaLib/RanobeLib';
	@override String get searchHint => 'Enter tags, keywords, or exclusions (e.g. ptilopsis -monochrome)';
	@override String get searchButton => 'Search';
	@override String dialectPreview({required Object preview}) => 'Dialect preview: ${preview}';
	@override String attachmentsCountSuffix({required Object count}) => ' · ${count} attachments';
	@override String chaptersCountSuffix({required Object count}) => ' · ${count} chapters';
	@override String get detailButton => 'Details';
	@override String detailTitle({required Object sourceName}) => '${sourceName} · Bento Detail';
	@override String authorAndScore({required Object artist, required Object score}) => 'Artist: ${artist} · Score: ${score}';
	@override String attachmentsHeading({required Object count}) => 'Creator Attachments (${count})';
	@override String attachmentSizeMb({required Object mb, required Object kind}) => '${mb} MB · ${kind}';
	@override String chaptersHeading({required Object count}) => 'Chapters (${count})';
	@override String commentsHeading({required Object count}) => 'Comments (${count})';
	@override String get commentsEmpty => 'No comments yet';
	@override String get loading => 'Loading...';
	@override String requestFailed({required Object error}) => 'Request failed: ${error}';
	@override String get retryButton => 'Retry';
	@override String get emptyResults => 'No results matched the current query';
	@override String get prevPage => 'Previous';
	@override String get nextPage => 'Next';
	@override String pageIndicator({required Object page}) => 'Page ${page}';
	@override String get handoffRossiButton => 'Open in Rossi Reader (Lossless Fullscreen)';
	@override String sourceLinkLabel({required Object url}) => 'Source: ${url}';
}

/// The flat map containing all translations for locale <en-US>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on TranslationsEnUs {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'prisma.moduleSummary' => 'Multi-source Booru, Pawchive/Kemono/Coomer creator archives & MangaDex/RanobeLib',
			'prisma.capabilityUnhandled' => 'Prisma does not handle this capability request',
			'prisma.workspaceTitle' => ({required Object count}) => 'Prisma Multi-Source Gallery & Creator Archives (${count} inherited by Ptilo)',
			'prisma.workspaceSubtitle' => 'Pawchive · Kemono · Coomer · 7 Boorus · MangaDex/MangaLib/RanobeLib',
			'prisma.searchHint' => 'Enter tags, keywords, or exclusions (e.g. ptilopsis -monochrome)',
			'prisma.searchButton' => 'Search',
			'prisma.dialectPreview' => ({required Object preview}) => 'Dialect preview: ${preview}',
			'prisma.attachmentsCountSuffix' => ({required Object count}) => ' · ${count} attachments',
			'prisma.chaptersCountSuffix' => ({required Object count}) => ' · ${count} chapters',
			'prisma.detailButton' => 'Details',
			'prisma.detailTitle' => ({required Object sourceName}) => '${sourceName} · Bento Detail',
			'prisma.authorAndScore' => ({required Object artist, required Object score}) => 'Artist: ${artist} · Score: ${score}',
			'prisma.attachmentsHeading' => ({required Object count}) => 'Creator Attachments (${count})',
			'prisma.attachmentSizeMb' => ({required Object mb, required Object kind}) => '${mb} MB · ${kind}',
			'prisma.chaptersHeading' => ({required Object count}) => 'Chapters (${count})',
			'prisma.commentsHeading' => ({required Object count}) => 'Comments (${count})',
			'prisma.commentsEmpty' => 'No comments yet',
			'prisma.loading' => 'Loading...',
			'prisma.requestFailed' => ({required Object error}) => 'Request failed: ${error}',
			'prisma.retryButton' => 'Retry',
			'prisma.emptyResults' => 'No results matched the current query',
			'prisma.prevPage' => 'Previous',
			'prisma.nextPage' => 'Next',
			'prisma.pageIndicator' => ({required Object page}) => 'Page ${page}',
			'prisma.handoffRossiButton' => 'Open in Rossi Reader (Lossless Fullscreen)',
			'prisma.sourceLinkLabel' => ({required Object url}) => 'Source: ${url}',
			_ => null,
		};
	}
}
