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

	/// zh-CN: '浏览器'
	String get browserTitle => '浏览器';

	/// zh-CN: '搜索或输入网址'
	String get searchHint => '搜索或输入网址';

	/// zh-CN: '后退'
	String get back => '后退';

	/// zh-CN: '前进'
	String get forward => '前进';

	/// zh-CN: '刷新'
	String get refresh => '刷新';

	/// zh-CN: '关闭'
	String get close => '关闭';

	/// zh-CN: '完成'
	String get done => '完成';

	/// zh-CN: '重试'
	String get retry => '重试';

	/// zh-CN: '新建标签页'
	String get newTab => '新建标签页';

	/// zh-CN: '新建无痕标签页'
	String get newIncognitoTab => '新建无痕标签页';

	/// zh-CN: '无痕浏览'
	String get incognitoLabel => '无痕浏览';

	/// zh-CN: '关闭标签页'
	String get closeTab => '关闭标签页';

	/// zh-CN: '关闭其他标签页'
	String get closeOtherTabs => '关闭其他标签页';

	/// zh-CN: '重新打开已关闭的标签页'
	String get reopenClosedTab => '重新打开已关闭的标签页';

	/// zh-CN: '标签页'
	String get tabsTitle => '标签页';

	/// zh-CN: '没有打开的标签页'
	String get tabsEmpty => '没有打开的标签页';

	/// zh-CN: '切换侧栏'
	String get sidebarToggle => '切换侧栏';

	/// zh-CN: '展开工具栏'
	String get expandToolbar => '展开工具栏';

	/// zh-CN: '书签'
	String get bookmarksTitle => '书签';

	/// zh-CN: '添加书签'
	String get bookmarkAdd => '添加书签';

	/// zh-CN: '移除书签'
	String get bookmarkRemove => '移除书签';

	/// zh-CN: '历史记录'
	String get historyTitle => '历史记录';

	/// zh-CN: '清除历史记录'
	String get historyClear => '清除历史记录';

	/// zh-CN: '没有浏览记录'
	String get historyEmpty => '没有浏览记录';

	/// zh-CN: '没有书签'
	String get bookmarksEmpty => '没有书签';

	/// zh-CN: '在页面中查找'
	String get findHint => '在页面中查找';

	/// zh-CN: '0/0'
	String get findNone => '0/0';

	/// zh-CN: '上一个匹配项'
	String get findPrevious => '上一个匹配项';

	/// zh-CN: '下一个匹配项'
	String get findNext => '下一个匹配项';

	/// zh-CN: '关闭查找'
	String get findClose => '关闭查找';

	/// zh-CN: '复制链接'
	String get copyLink => '复制链接';

	/// zh-CN: '已复制到剪贴板'
	String get copiedToClipboard => '已复制到剪贴板';

	/// zh-CN: '使用外部浏览器打开'
	String get openExternal => '使用外部浏览器打开';

	/// zh-CN: '无法使用外部浏览器打开'
	String get openExternalFailed => '无法使用外部浏览器打开';

	/// zh-CN: '桌面版网站'
	String get desktopSite => '桌面版网站';

	/// zh-CN: '强制深色网页'
	String get darkMode => '强制深色网页';

	/// zh-CN: '文字大小'
	String get textSize => '文字大小';

	/// zh-CN: '缩小文字'
	String get textSizeDecrease => '缩小文字';

	/// zh-CN: '放大文字'
	String get textSizeIncrease => '放大文字';

	/// zh-CN: '标签页布局'
	String get tabStyle => '标签页布局';

	/// zh-CN: '侧栏'
	String get tabStyleSidebar => '侧栏';

	/// zh-CN: '顶部栏'
	String get tabStyleTop => '顶部栏';

	/// zh-CN: '使用顶部标签栏'
	String get useTopTabs => '使用顶部标签栏';

	/// zh-CN: '使用侧栏标签页'
	String get useSidebarTabs => '使用侧栏标签页';

	/// zh-CN: '阅读模式'
	String get readerModeEnter => '阅读模式';

	/// zh-CN: '退出阅读模式'
	String get readerModeExit => '退出阅读模式';

	/// zh-CN: '未在此页找到可阅读的文章'
	String get readerModeEmpty => '未在此页找到可阅读的文章';

	/// zh-CN: '扫描网页媒体'
	String get scanMedia => '扫描网页媒体';

	/// zh-CN: '正在扫描网页媒体…'
	String get scanMediaRunning => '正在扫描网页媒体…';

	/// zh-CN: '网页媒体'
	String get scanMediaTitle => '网页媒体';

	/// zh-CN: '此页没有可直接发送的图片或视频'
	String get scanMediaEmpty => '此页没有可直接发送的图片或视频';

	/// zh-CN: '扫描失败，请刷新页面后重试'
	String get scanMediaFailed => '扫描失败，请刷新页面后重试';

	/// zh-CN: '全部'
	String get scanMediaAllFilter => '全部';

	/// zh-CN: '图片'
	String get scanMediaImagesFilter => '图片';

	/// zh-CN: '视频'
	String get scanMediaVideosFilter => '视频';

	/// zh-CN: '全选'
	String get scanMediaSelectAll => '全选';

	/// zh-CN: '清空'
	String get scanMediaClearSelection => '清空';

	/// zh-CN: '正文'
	String get scanMediaArticleFilter => '正文';

	/// zh-CN: '非正文'
	String get scanMediaOutsideFilter => '非正文';

	/// zh-CN: '未确定'
	String get scanMediaUnknownFilter => '未确定';

	/// zh-CN: '反选'
	String get scanMediaInvertSelection => '反选';

	/// zh-CN: '点按首项，再长按或按住 Shift 点击末项，即可成组选中或取消。'
	String get scanMediaRangeHint => '点按首项，再长按或按住 Shift 点击末项，即可成组选中或取消。';

	/// zh-CN: '发送同时开始下载'
	String get downloadOnSend => '发送同时开始下载';

	/// zh-CN: '发送到阅读器'
	String get sendToReader => '发送到阅读器';

	/// zh-CN: '已排除无法直接发送到阅读器的媒体流'
	String get skippedUnsupportedNotice => '已排除无法直接发送到阅读器的媒体流';

	/// zh-CN: 'blob: 地址仅在当前网页有效，无法直接发送'
	String get rejectedReasonBlob => 'blob: 地址仅在当前网页有效，无法直接发送';

	/// zh-CN: 'MSE 或分段媒体流无法直接发送'
	String get rejectedReasonMse => 'MSE 或分段媒体流无法直接发送';

	/// zh-CN: '受 DRM 保护的媒体无法发送'
	String get rejectedReasonDrm => '受 DRM 保护的媒体无法发送';

	/// zh-CN: '已排除'
	String get rejectedReasonSummaryPrefix => '已排除';

	/// zh-CN: '在新标签页打开'
	String get openNewTab => '在新标签页打开';

	/// zh-CN: '在后台标签页打开'
	String get openBackgroundTab => '在后台标签页打开';

	/// zh-CN: '在无痕标签页打开'
	String get openIncognitoTab => '在无痕标签页打开';

	/// zh-CN: '在新标签页打开图片'
	String get openImageNewTab => '在新标签页打开图片';

	/// zh-CN: '复制图片地址'
	String get copyImageUrl => '复制图片地址';

	/// zh-CN: '发送图片到阅读器'
	String get sendImageToReader => '发送图片到阅读器';

	/// zh-CN: '已拦截弹窗'
	String get popupBlocked => '已拦截弹窗';

	/// zh-CN: '允许并打开'
	String get popupAllowAndOpen => '允许并打开';

	/// zh-CN: '记住此网站的选择'
	String get permissionRemember => '记住此网站的选择';

	/// zh-CN: '允许'
	String get permissionAllow => '允许';

	/// zh-CN: '阻止'
	String get permissionBlock => '阻止';

	/// zh-CN: '页面加载失败'
	String get errorTitle => '页面加载失败';

	/// zh-CN: '网络已断开'
	String get errorOfflineTitle => '网络已断开';

	/// zh-CN: '请检查网络连接后重试。'
	String get errorOfflineBody => '请检查网络连接后重试。';

	/// zh-CN: '无法访问此网站'
	String get errorDnsTitle => '无法访问此网站';

	/// zh-CN: '找不到服务器的 IP 地址。'
	String get errorDnsBody => '找不到服务器的 IP 地址。';

	/// zh-CN: '连接失败'
	String get errorConnectionTitle => '连接失败';

	/// zh-CN: '服务器拒绝或重置了连接。'
	String get errorConnectionBody => '服务器拒绝或重置了连接。';

	/// zh-CN: '连接超时'
	String get errorTimeoutTitle => '连接超时';

	/// zh-CN: '页面响应时间过长，请重试。'
	String get errorTimeoutBody => '页面响应时间过长，请重试。';

	/// zh-CN: '连接不安全'
	String get errorCertificateTitle => '连接不安全';

	/// zh-CN: '无法验证网站安全证书。'
	String get errorCertificateBody => '无法验证网站安全证书。';

	/// zh-CN: '服务器响应无效'
	String get errorResponseTitle => '服务器响应无效';

	/// zh-CN: '服务器返回了异常或空响应。'
	String get errorResponseBody => '服务器返回了异常或空响应。';

	/// zh-CN: '重定向次数过多'
	String get errorRedirectTitle => '重定向次数过多';

	/// zh-CN: '页面重定向次数过多。'
	String get errorRedirectBody => '页面重定向次数过多。';

	/// zh-CN: '加载页面时发生错误，请重试。'
	String get errorGenericBody => '加载页面时发生错误，请重试。';

	/// zh-CN: '显示技术详情'
	String get errorDetailsShow => '显示技术详情';

	/// zh-CN: '隐藏技术详情'
	String get errorDetailsHide => '隐藏技术详情';

	/// zh-CN: '切换阅读模式失败，请重试'
	String get readerModeFailed => '切换阅读模式失败，请重试';

	/// zh-CN: '阅读模式加载超时，请重试'
	String get readerModeTimeout => '阅读模式加载超时，请重试';

	/// zh-CN: '网页媒体已下载'
	String get webMediaSaved => '网页媒体已下载';

	/// zh-CN: '部分或全部网页媒体下载失败，请在阅读器中重试'
	String get webMediaSaveFailed => '部分或全部网页媒体下载失败，请在阅读器中重试';
}

/// The flat map containing all translations for locale <zh-CN>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on Translations {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'browserTitle' => '浏览器',
			'searchHint' => '搜索或输入网址',
			'back' => '后退',
			'forward' => '前进',
			'refresh' => '刷新',
			'close' => '关闭',
			'done' => '完成',
			'retry' => '重试',
			'newTab' => '新建标签页',
			'newIncognitoTab' => '新建无痕标签页',
			'incognitoLabel' => '无痕浏览',
			'closeTab' => '关闭标签页',
			'closeOtherTabs' => '关闭其他标签页',
			'reopenClosedTab' => '重新打开已关闭的标签页',
			'tabsTitle' => '标签页',
			'tabsEmpty' => '没有打开的标签页',
			'sidebarToggle' => '切换侧栏',
			'expandToolbar' => '展开工具栏',
			'bookmarksTitle' => '书签',
			'bookmarkAdd' => '添加书签',
			'bookmarkRemove' => '移除书签',
			'historyTitle' => '历史记录',
			'historyClear' => '清除历史记录',
			'historyEmpty' => '没有浏览记录',
			'bookmarksEmpty' => '没有书签',
			'findHint' => '在页面中查找',
			'findNone' => '0/0',
			'findPrevious' => '上一个匹配项',
			'findNext' => '下一个匹配项',
			'findClose' => '关闭查找',
			'copyLink' => '复制链接',
			'copiedToClipboard' => '已复制到剪贴板',
			'openExternal' => '使用外部浏览器打开',
			'openExternalFailed' => '无法使用外部浏览器打开',
			'desktopSite' => '桌面版网站',
			'darkMode' => '强制深色网页',
			'textSize' => '文字大小',
			'textSizeDecrease' => '缩小文字',
			'textSizeIncrease' => '放大文字',
			'tabStyle' => '标签页布局',
			'tabStyleSidebar' => '侧栏',
			'tabStyleTop' => '顶部栏',
			'useTopTabs' => '使用顶部标签栏',
			'useSidebarTabs' => '使用侧栏标签页',
			'readerModeEnter' => '阅读模式',
			'readerModeExit' => '退出阅读模式',
			'readerModeEmpty' => '未在此页找到可阅读的文章',
			'scanMedia' => '扫描网页媒体',
			'scanMediaRunning' => '正在扫描网页媒体…',
			'scanMediaTitle' => '网页媒体',
			'scanMediaEmpty' => '此页没有可直接发送的图片或视频',
			'scanMediaFailed' => '扫描失败，请刷新页面后重试',
			'scanMediaAllFilter' => '全部',
			'scanMediaImagesFilter' => '图片',
			'scanMediaVideosFilter' => '视频',
			'scanMediaSelectAll' => '全选',
			'scanMediaClearSelection' => '清空',
			'scanMediaArticleFilter' => '正文',
			'scanMediaOutsideFilter' => '非正文',
			'scanMediaUnknownFilter' => '未确定',
			'scanMediaInvertSelection' => '反选',
			'scanMediaRangeHint' => '点按首项，再长按或按住 Shift 点击末项，即可成组选中或取消。',
			'downloadOnSend' => '发送同时开始下载',
			'sendToReader' => '发送到阅读器',
			'skippedUnsupportedNotice' => '已排除无法直接发送到阅读器的媒体流',
			'rejectedReasonBlob' => 'blob: 地址仅在当前网页有效，无法直接发送',
			'rejectedReasonMse' => 'MSE 或分段媒体流无法直接发送',
			'rejectedReasonDrm' => '受 DRM 保护的媒体无法发送',
			'rejectedReasonSummaryPrefix' => '已排除',
			'openNewTab' => '在新标签页打开',
			'openBackgroundTab' => '在后台标签页打开',
			'openIncognitoTab' => '在无痕标签页打开',
			'openImageNewTab' => '在新标签页打开图片',
			'copyImageUrl' => '复制图片地址',
			'sendImageToReader' => '发送图片到阅读器',
			'popupBlocked' => '已拦截弹窗',
			'popupAllowAndOpen' => '允许并打开',
			'permissionRemember' => '记住此网站的选择',
			'permissionAllow' => '允许',
			'permissionBlock' => '阻止',
			'errorTitle' => '页面加载失败',
			'errorOfflineTitle' => '网络已断开',
			'errorOfflineBody' => '请检查网络连接后重试。',
			'errorDnsTitle' => '无法访问此网站',
			'errorDnsBody' => '找不到服务器的 IP 地址。',
			'errorConnectionTitle' => '连接失败',
			'errorConnectionBody' => '服务器拒绝或重置了连接。',
			'errorTimeoutTitle' => '连接超时',
			'errorTimeoutBody' => '页面响应时间过长，请重试。',
			'errorCertificateTitle' => '连接不安全',
			'errorCertificateBody' => '无法验证网站安全证书。',
			'errorResponseTitle' => '服务器响应无效',
			'errorResponseBody' => '服务器返回了异常或空响应。',
			'errorRedirectTitle' => '重定向次数过多',
			'errorRedirectBody' => '页面重定向次数过多。',
			'errorGenericBody' => '加载页面时发生错误，请重试。',
			'errorDetailsShow' => '显示技术详情',
			'errorDetailsHide' => '隐藏技术详情',
			'readerModeFailed' => '切换阅读模式失败，请重试',
			'readerModeTimeout' => '阅读模式加载超时，请重试',
			'webMediaSaved' => '网页媒体已下载',
			'webMediaSaveFailed' => '部分或全部网页媒体下载失败，请在阅读器中重试',
			_ => null,
		};
	}
}
