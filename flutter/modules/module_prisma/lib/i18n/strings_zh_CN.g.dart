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
	late final Translations$prisma$zh_CN prisma = Translations$prisma$zh_CN.internal(_root);
}

// Path: prisma
class Translations$prisma$zh_CN {
	Translations$prisma$zh_CN.internal(this._root);

	final Translations _root; // ignore: unused_field

	// Translations

	/// zh-CN: '多源 Booru、Pawchive/Kemono/Coomer 创作者归档与 MangaDex/RanobeLib'
	String get moduleSummary => '多源 Booru、Pawchive/Kemono/Coomer 创作者归档与 MangaDex/RanobeLib';

	/// zh-CN: 'Prisma 暂不处理该能力请求'
	String get capabilityUnhandled => 'Prisma 暂不处理该能力请求';

	/// zh-CN: 'Prisma 多源图站与创作者归档（${count} 站已继承给 Ptilo）'
	String workspaceTitle({required Object count}) => 'Prisma 多源图站与创作者归档（${count} 站已继承给 Ptilo）';

	/// zh-CN: 'Pawchive · Kemono · Coomer · 7 大 Booru · MangaDex/MangaLib/RanobeLib'
	String get workspaceSubtitle => 'Pawchive · Kemono · Coomer · 7 大 Booru · MangaDex/MangaLib/RanobeLib';

	/// zh-CN: '输入标签/关键词/排除项（如 ptilopsis -monochrome）'
	String get searchHint => '输入标签/关键词/排除项（如 ptilopsis -monochrome）';

	/// zh-CN: '搜索'
	String get searchButton => '搜索';

	/// zh-CN: '方言转译预览：${preview}'
	String dialectPreview({required Object preview}) => '方言转译预览：${preview}';

	/// zh-CN: ' · ${count} 个附件'
	String attachmentsCountSuffix({required Object count}) => ' · ${count} 个附件';

	/// zh-CN: ' · ${count} 话'
	String chaptersCountSuffix({required Object count}) => ' · ${count} 话';

	/// zh-CN: '详情'
	String get detailButton => '详情';

	/// zh-CN: '${sourceName} · 便当详情'
	String detailTitle({required Object sourceName}) => '${sourceName} · 便当详情';

	/// zh-CN: '作者：${artist} · 评分：${score}'
	String authorAndScore({required Object artist, required Object score}) => '作者：${artist} · 评分：${score}';

	/// zh-CN: '创作者附件（${count}）'
	String attachmentsHeading({required Object count}) => '创作者附件（${count}）';

	/// zh-CN: '${mb} MB · ${kind}'
	String attachmentSizeMb({required Object mb, required Object kind}) => '${mb} MB · ${kind}';

	/// zh-CN: '章节目录（${count}）'
	String chaptersHeading({required Object count}) => '章节目录（${count}）';

	/// zh-CN: '评论（${count}）'
	String commentsHeading({required Object count}) => '评论（${count}）';

	/// zh-CN: '暂无评论'
	String get commentsEmpty => '暂无评论';

	/// zh-CN: '正在加载...'
	String get loading => '正在加载...';

	/// zh-CN: '请求失败：${error}'
	String requestFailed({required Object error}) => '请求失败：${error}';

	/// zh-CN: '重试'
	String get retryButton => '重试';

	/// zh-CN: '当前条件下没有结果'
	String get emptyResults => '当前条件下没有结果';

	/// zh-CN: '上一页'
	String get prevPage => '上一页';

	/// zh-CN: '下一页'
	String get nextPage => '下一页';

	/// zh-CN: '第 ${page} 页'
	String pageIndicator({required Object page}) => '第 ${page} 页';

	/// zh-CN: '移交 Rossi 阅读器全屏无损看图'
	String get handoffRossiButton => '移交 Rossi 阅读器全屏无损看图';

	/// zh-CN: '原帖地址：${url}'
	String sourceLinkLabel({required Object url}) => '原帖地址：${url}';
}

/// The flat map containing all translations for locale <zh-CN>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on Translations {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'prisma.moduleSummary' => '多源 Booru、Pawchive/Kemono/Coomer 创作者归档与 MangaDex/RanobeLib',
			'prisma.capabilityUnhandled' => 'Prisma 暂不处理该能力请求',
			'prisma.workspaceTitle' => ({required Object count}) => 'Prisma 多源图站与创作者归档（${count} 站已继承给 Ptilo）',
			'prisma.workspaceSubtitle' => 'Pawchive · Kemono · Coomer · 7 大 Booru · MangaDex/MangaLib/RanobeLib',
			'prisma.searchHint' => '输入标签/关键词/排除项（如 ptilopsis -monochrome）',
			'prisma.searchButton' => '搜索',
			'prisma.dialectPreview' => ({required Object preview}) => '方言转译预览：${preview}',
			'prisma.attachmentsCountSuffix' => ({required Object count}) => ' · ${count} 个附件',
			'prisma.chaptersCountSuffix' => ({required Object count}) => ' · ${count} 话',
			'prisma.detailButton' => '详情',
			'prisma.detailTitle' => ({required Object sourceName}) => '${sourceName} · 便当详情',
			'prisma.authorAndScore' => ({required Object artist, required Object score}) => '作者：${artist} · 评分：${score}',
			'prisma.attachmentsHeading' => ({required Object count}) => '创作者附件（${count}）',
			'prisma.attachmentSizeMb' => ({required Object mb, required Object kind}) => '${mb} MB · ${kind}',
			'prisma.chaptersHeading' => ({required Object count}) => '章节目录（${count}）',
			'prisma.commentsHeading' => ({required Object count}) => '评论（${count}）',
			'prisma.commentsEmpty' => '暂无评论',
			'prisma.loading' => '正在加载...',
			'prisma.requestFailed' => ({required Object error}) => '请求失败：${error}',
			'prisma.retryButton' => '重试',
			'prisma.emptyResults' => '当前条件下没有结果',
			'prisma.prevPage' => '上一页',
			'prisma.nextPage' => '下一页',
			'prisma.pageIndicator' => ({required Object page}) => '第 ${page} 页',
			'prisma.handoffRossiButton' => '移交 Rossi 阅读器全屏无损看图',
			'prisma.sourceLinkLabel' => ({required Object url}) => '原帖地址：${url}',
			_ => null,
		};
	}
}
