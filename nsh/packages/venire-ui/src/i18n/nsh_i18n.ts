/**
 * Unified NSH i18n adapter backed by `nsh/i18n` (`nsh-i18n`).
 *
 * Aligns read-only keys with Flutter slang sources:
 * - `vendor/ptilo/flutter/lib/i18n/en_US.i18n.json`
 * - `vendor/ptilo/flutter/lib/i18n/zh_CN.i18n.json`
 *
 * Reads and writes the user's `~/.freya/` language preference using the same
 * field names as legacy Flutter (`ui.language`: `"zh"` / `"en"` / `"ja"` / `"system"`)
 * and NSH workbench settings (`appearance.language`, `appearance.locale`).
 * Does NOT modify or delete Flutter slang files.
 */
import { signal } from "nsh";
import {
  addTranslations,
  availableLocales,
  setLocale as setNshLocale,
  t as nshT,
} from "nsh/i18n";

export type VenireLocaleTag = "zh-CN" | "en" | "ja-JP";

/** Canonical Flutter `~/.freya/` language key (`ptilo_settings_l10n.dart`). */
export const FREYA_LANGUAGE_PRIMARY_KEY = "ui.language" as const;

/** Secondary NSH settings aliases kept synchronized with `ui.language`. */
export const FREYA_LANGUAGE_ALIAS_KEYS = [
  "appearance.language",
  "appearance.locale",
] as const;

export function isFreyaLanguageKey(key: string): boolean {
  return (
    key === FREYA_LANGUAGE_PRIMARY_KEY ||
    key === "appearance.language" ||
    key === "appearance.locale"
  );
}

/** Minimal structural subset of `FreyaSharedStore` for reading language preference. */
export interface FreyaLanguageStoreLike {
  stringValue(key: string, fallback: string): string;
}

/** Structural subset of `FreyaSharedStore` supporting `~/.freya/` write-back. */
export interface FreyaLanguageWritableStoreLike extends FreyaLanguageStoreLike {
  setSettingValue(key: string, value: unknown): Promise<void>;
}

/**
 * Canonical dictionary aligned with Flutter slang (`en_US` / `zh_CN`).
 * Keys use `nsh-i18n` (`rust-i18n`) flat dotted format with `%{name}` interpolation.
 */
export const VENIRE_I18N_DICTIONARY: Readonly<Record<"en" | "zh-CN", Readonly<Record<string, string>>>> = {
  en: {
    "common.ok": "OK",
    "common.cancel": "Cancel",
    "common.retry": "Retry",
    "common.refresh": "Refresh",
    "common.search": "Search",
    "common.settings": "Settings",
    "common.back": "Back",
    "common.close": "Close",
    "common.loading": "Loading…",
    "common.empty": "No items",
    "common.confirm": "Confirm",
    "common.apply": "Apply",
    "common.reset": "Reset",
    "common.save": "Save",
    "common.follow_system": "Follow system",
    "common.collapse": "Collapse",
    "common.expand": "Expand",
    "common.done": "Done",
    "common.delete": "Delete",
    "common.clear": "Clear",
    "common.copy": "Copy",
    "common.all": "All",
    "common.send": "Send",
    "common.sending": "Sending…",
    "common.more": "More",
    "common.other": "Other",
    "common.greeting": "Hello, %{name}!",
    "common.en_only_fallback": "English fallback text",
    "sidebar.rail_expanded_a11y": "Navigation sidebar (expanded)",
    "sidebar.rail_collapsed_a11y": "Navigation sidebar (collapsed)",
    "sidebar.dock_customize": "Dock & navigation customize",
    "sidebar.collapse_rail": "Collapse navigation sidebar",
    "sidebar.expand_rail": "Expand navigation sidebar",
    "sidebar.manage_workspaces": "Manage workspaces",
    "detail.follow": "Follow",
    "detail.following": "Following",
    "detail.follow_artist": "Follow artist",
    "detail.bookmark": "Bookmark",
    "detail.bookmarked": "Bookmarked",
    "detail.bookmark_work": "Bookmark work",
    "detail.download": "Download",
    "detail.downloading": "Downloading",
    "detail.download_work": "Download work",
    "detail.downloading_original": "Downloading original…",
    "detail.tags": "Tags",
    "detail.artwork_tags": "Artwork tags",
    "detail.no_tags": "No tags",
    "detail.read": "Read",
    "detail.no_comments": "No comments yet",
    "detail.comments_empty_prompt": "No comments yet, write the first one",
    "detail.loading_comments": "Loading comments…",
    "detail.comments_load_failed": "Failed to load comments: %{error}",
    "detail.retry_comments": "Retry comments",
    "detail.retry_comments_a11y": "Retry loading comments",
    "detail.retry_load": "Retry loading",
    "detail.load_more_comments": "Load more comments",
    "detail.all_comments": "All comments (%{count})",
    "detail.all_comments_a11y": "All comments, %{count} total",
    "detail.comment_placeholder": "Write a comment…",
    "detail.comment_me": "Me",
    "detail.comment_just_now": "Just now",
    "detail.comment_user_fallback": "User #%{id}",
    "detail.comment_like": "Like",
    "detail.comment_unlike": "Unlike",
    "detail.replies_collapse": "Collapse replies",
    "detail.replies_expand": "Show %{count} replies",
    "detail.intro_and_comments": "Description & comments",
    "detail.full_comments": "Full comments",
    "detail.related_works": "Related works",
    "detail.no_related_works": "No related works",
    "detail.more_by_artist": "More by artist",
    "detail.no_more_by_artist": "No other works by this artist",
    "detail.shelf_load_failed": "Failed to load %{title}: %{error}",
    "detail.open_artwork_a11y": "Open artwork: %{title}",
    "detail.translate": "Translate",
    "detail.translate_tags_desc_a11y": "Translate tags and description",
    "detail.synopsis": "Synopsis",
    "detail.artwork_info": "Artwork info",
    "detail.artwork_detail": "Artwork detail",
    "detail.untitled_work": "Untitled work",
    "detail.unknown_artist": "Unknown artist",
    "detail.artist_label": "Artist %{name}",
    "detail.series_label": "Series %{title}",
    "detail.series_count": "%{count} series",
    "detail.stat_views": "Views",
    "detail.stat_likes": "Likes",
    "detail.stat_bookmarks": "Bookmarks",
    "detail.stat_date": "Date",
    "detail.pin": "Pin",
    "detail.unpin": "Unpin",
    "detail.customize": "Customize",
    "detail.customize_layout": "Customize layout",
    "detail.customize_detail": "Customize detail",
    "detail.close_detail": "Close detail",
    "detail.collapse_detail": "Collapse detail",
    "detail.close_panel": "Close panel",
    "detail.open_source_link": "Open source link",
    "detail.toggle_layout": "Toggle layout",
    "detail.layout": "Layout",
    "detail.keep": "Keep",
    "detail.watch_later": "Watch later",
    "detail.comments": "Comments",
    "detail.external_link": "External",
    "detail.featured": "Featured",
    "detail.bubble": "Bubble",
    "detail.danmaku": "Danmaku",
    "detail.drag": "Drag",
    "detail.drag_export": "Drag to export",
    "detail.cover_load_failed": "Failed to load cover",
    "detail.page_load_failed": "Failed to load page %{page} / %{total}",
    "detail.retry_cover": "Retry cover",
    "detail.retry_cover_a11y": "Retry loading cover image",
    "detail.retry_page": "Retry page %{page}",
    "detail.retry_page_a11y": "Retry loading page %{page} of %{total}",
    "detail.missing_cover_a11y": "Missing cover placeholder",
    "detail.no_preview_images": "No preview images",
    "detail.page_of_total_a11y": "Page %{page} of %{total}",
    "detail.artwork_page_of_total_a11y": "%{title}, page %{page} of %{total}",
    "detail.carousel_a11y": "%{title} multi-page carousel",
    "detail.switch_to_page_a11y": "Switch to page %{page}",
    "detail.pages_open_grid_a11y": "%{total} pages, open grid",
    "detail.zoom_out": "Zoom out",
    "detail.zoom_reset": "Reset zoom to 100%",
    "detail.zoom_in": "Zoom in",
    "detail.rotate_cw": "Rotate 90° clockwise",
    "detail.retry_clear_error": "Clear error and retry",
    "detail.session_load_failed": "Failed to load session: %{error}",
    "detail.retry_session_a11y": "Retry loading artwork detail session",
    "detail.quick_dial_a11y": "Detail quick actions dial",
    "detail.comments_count": "Comments (%{count})",
    "detail.unit_work": "work",
    "detail.unit_item": "item",
    "detail.swipe_first_item": "Already at the first item",
    "detail.swipe_last_item": "Already at the last item",
    "detail.swipe_container_a11y": "Swipe container %{current} / %{total} %{unit}",
    "detail.swipe_prev": "Previous %{unit}",
    "detail.swipe_next": "Next %{unit}",
    "detail.tag_mode_translated": "Translated",
    "detail.tag_mode_original": "Original",
    "detail.tag_view_grouped": "Grouped",
    "detail.tag_view_flat": "Flat",
    "detail.tag_group_character": "Character",
    "detail.tag_group_work": "Work",
    "detail.tag_group_style": "Style",
    "detail.tag_group_attribute": "Attribute",
    "detail.tag_group_other": "Other",
    "detail.tag_copied_toast": "Copied \"%{tag}\"",
    "detail.tag_copied_prefix": "Copied",
    "detail.tags_copied_count": "Copied %{count} tags",
    "detail.batch_copied_count": "Copied %{count}",
    "detail.batch_favorited_count": "Bookmarked %{count}",
    "detail.batch_muted_count": "Muted %{count}",
    "detail.tags_selected_count": "%{count} tags selected",
    "detail.tags_selected_with_feedback": "%{count} tags selected · %{feedback}",
    "detail.batch_merge_search": "Merge search",
    "detail.batch_favorite": "Batch bookmark",
    "detail.batch_mute": "Batch mute",
    "detail.batch_copy": "Batch copy",
    "detail.dismiss_hint": "Dismiss hint",
    "detail.panel_tabs": "Linked tabs",
    "detail.panel_identity": "Identity & actions",
    "detail.panel_hidden_suffix": " (hidden)",
    "detail.mode_center": "Center",
    "detail.mode_docked_left": "Docked left",
    "detail.mode_docked_right": "Docked right",
    "detail.mode_floating_left": "Floating left",
    "detail.mode_floating_right": "Floating right",
    "detail.mode_expanded": "Expanded",
    "detail.layout_single_column": "Single column",
    "detail.layout_compact_sheet": "Compact sheet",
    "detail.layout_immersive": "Immersive",
    "detail.desktop_layout_mode": "Desktop layout mode",
    "detail.mobile_layout_mode": "Mobile layout mode",
    "detail.desktop_inspector_preset": "Desktop inspector (340)",
    "detail.landscape_split_preset": "Landscape split (320)",
    "detail.sidebar_width": "Sidebar width",
    "detail.tap_main_collapse_sidebar": "Tap main area to collapse sidebar",
    "detail.toolbar_order_visibility": "Toolbar order & visibility",
    "detail.module_order_visibility": "Module order & visibility",
    "detail.move_tool_up": "Move tool %{label} up",
    "detail.move_tool_down": "Move tool %{label} down",
    "detail.toggle_tool": "Toggle tool %{label}",
    "detail.move_module_up": "Move %{label} up",
    "detail.move_module_down": "Move %{label} down",
    "detail.toggle_module": "Toggle %{label} visibility",
    "detail.reset_default": "Reset default",
    "telegram.title": "Telegram",
    "telegram.chats": "Chats",
    "telegram.messages": "Messages",
    "telegram.account": "Account",
    "telegram.logout": "Log out",
    "telegram.spoiler_reveal": "Spoiler hidden, tap to reveal",
    "telegram.retry_media": "Media failed to load",
    "telegram.video_preview": "Video preview",
    "telegram.open_in_reader": "Open in reader",
    "ptilo.tab_recommend": "Recommended",
    "ptilo.tab_discover": "Discover",
    "ptilo.tab_ranking": "Ranking",
    "ptilo.tab_following": "Feed",
    "ptilo.tab_search": "Search",
    "ptilo.tab_library": "Bookmark",
    "ptilo.tab_review": "Review",
    "ptilo.tab_data": "Data",
    "ptilo.tab_me": "Me",
    "ptilo.tab_downloads": "Downloads",
    "ptilo.tab_settings": "Settings",
    "ptilo.tab_browser": "Browser",
    "ptilo.interface_language": "Interface language (Language)",
    "ptilo.simplified_chinese": "Simplified Chinese",
    "ptilo.english": "English",
    "ptilo.japanese": "Japanese",
    "ptilo.theme_colors": "Theme colors",
    "ptilo.appearance_details": "Appearance & Details",
    "ptilo.dark_mode": "Dark mode",
    "ptilo.light": "Light",
    "ptilo.dark": "Dark",
    "ptilo.follow_system": "Follow system",
    "ptilo.download_config": "Download Config",
    "ptilo.sync_backup": "Sync & Backup",
    "ptilo.about_ptilo": "About Ptilo",
    "ptilo.not_signed_in": "Not signed in",
    "ptilo.sign_in_now": "Sign in now",
    "ptilo.load_failed": "Failed to load",
    "ptilo.selected_count": "%{count} selected",
  },
  "zh-CN": {
    "common.ok": "确定",
    "common.cancel": "取消",
    "common.retry": "重试",
    "common.refresh": "刷新",
    "common.search": "搜索",
    "common.settings": "设置",
    "common.back": "返回",
    "common.close": "关闭",
    "common.loading": "加载中…",
    "common.empty": "暂无内容",
    "common.confirm": "确定",
    "common.apply": "应用",
    "common.reset": "重置",
    "common.save": "保存",
    "common.follow_system": "跟随系统",
    "common.collapse": "收起",
    "common.expand": "展开",
    "common.done": "完成",
    "common.delete": "删除",
    "common.clear": "清空",
    "common.copy": "复制",
    "common.all": "全部",
    "common.send": "发送",
    "common.sending": "发送中",
    "common.more": "更多",
    "common.other": "其他",
    "common.greeting": "你好，%{name}！",
    "sidebar.rail_expanded_a11y": "侧边导航栏（已展开）",
    "sidebar.rail_collapsed_a11y": "侧边导航栏（已收起）",
    "sidebar.dock_customize": "Dock 与导航定制",
    "sidebar.collapse_rail": "收起侧边导航栏",
    "sidebar.expand_rail": "展开侧边导航栏",
    "sidebar.manage_workspaces": "管理工作区",
    "detail.follow": "关注",
    "detail.following": "已关注",
    "detail.follow_artist": "关注画师",
    "detail.bookmark": "收藏",
    "detail.bookmarked": "已收藏",
    "detail.bookmark_work": "收藏作品",
    "detail.download": "下载",
    "detail.downloading": "下载中",
    "detail.download_work": "下载作品",
    "detail.downloading_original": "正在下载原图...",
    "detail.tags": "标签",
    "detail.artwork_tags": "作品标签",
    "detail.no_tags": "暂无标签",
    "detail.read": "阅读",
    "detail.no_comments": "暂无评论",
    "detail.comments_empty_prompt": "还没有评论，来写下第一条吧",
    "detail.loading_comments": "正在加载评论…",
    "detail.comments_load_failed": "评论加载失败：%{error}",
    "detail.retry_comments": "重试评论",
    "detail.retry_comments_a11y": "重试加载评论列表",
    "detail.retry_load": "重试加载",
    "detail.load_more_comments": "加载更多评论",
    "detail.all_comments": "全部评论 (%{count})",
    "detail.all_comments_a11y": "全部评论 共 %{count} 条",
    "detail.comment_placeholder": "写下你的评论…",
    "detail.comment_me": "我",
    "detail.comment_just_now": "刚刚",
    "detail.comment_user_fallback": "用户 #%{id}",
    "detail.comment_like": "点赞",
    "detail.comment_unlike": "取消点赞",
    "detail.replies_collapse": "收起回复",
    "detail.replies_expand": "展开 %{count} 条回复",
    "detail.intro_and_comments": "简介与评论",
    "detail.full_comments": "完整评论",
    "detail.related_works": "相关推荐",
    "detail.no_related_works": "暂无相关推荐",
    "detail.more_by_artist": "画师更多作品",
    "detail.no_more_by_artist": "暂无画师其他作品",
    "detail.shelf_load_failed": "%{title}加载失败：%{error}",
    "detail.open_artwork_a11y": "打开作品：%{title}",
    "detail.translate": "翻译",
    "detail.translate_tags_desc_a11y": "翻译标签与简介",
    "detail.synopsis": "简介",
    "detail.artwork_info": "作品信息",
    "detail.artwork_detail": "作品详情",
    "detail.untitled_work": "未命名作品",
    "detail.unknown_artist": "未知画师",
    "detail.artist_label": "画师 %{name}",
    "detail.series_label": "系列 %{title}",
    "detail.series_count": "%{count} 个系列",
    "detail.stat_views": "浏览",
    "detail.stat_likes": "点赞",
    "detail.stat_bookmarks": "收藏",
    "detail.stat_date": "日期",
    "detail.pin": "置顶",
    "detail.unpin": "取消置顶",
    "detail.customize": "自定义",
    "detail.customize_layout": "自定义布局",
    "detail.customize_detail": "详情页自定义",
    "detail.close_detail": "关闭详情",
    "detail.collapse_detail": "收起详情",
    "detail.close_panel": "关闭面板",
    "detail.open_source_link": "打开原站链接",
    "detail.toggle_layout": "切换布局",
    "detail.layout": "布局",
    "detail.keep": "暂存",
    "detail.watch_later": "稍后看",
    "detail.comments": "评论",
    "detail.external_link": "外链",
    "detail.featured": "精选",
    "detail.bubble": "气泡",
    "detail.danmaku": "弹幕",
    "detail.drag": "拖拽",
    "detail.drag_export": "拖拽导出",
    "detail.cover_load_failed": "封面加载失败",
    "detail.page_load_failed": "第 %{page} / %{total} 页加载失败",
    "detail.retry_cover": "重试封面",
    "detail.retry_cover_a11y": "重试加载封面图片",
    "detail.retry_page": "重试第 %{page} 页",
    "detail.retry_page_a11y": "重试加载第 %{page} 页，共 %{total} 页",
    "detail.missing_cover_a11y": "缺失封面占位",
    "detail.no_preview_images": "暂无可预览图片",
    "detail.page_of_total_a11y": "第 %{page} 页，共 %{total} 页",
    "detail.artwork_page_of_total_a11y": "%{title}，第 %{page} 页，共 %{total} 页",
    "detail.carousel_a11y": "%{title} 多图轮播",
    "detail.switch_to_page_a11y": "切换到第 %{page} 页",
    "detail.pages_open_grid_a11y": "共 %{total} 页，打开网格",
    "detail.zoom_out": "缩小图片",
    "detail.zoom_reset": "重置缩放为 100%",
    "detail.zoom_in": "放大图片",
    "detail.rotate_cw": "顺时针旋转 90°",
    "detail.retry_clear_error": "清除错误并重试",
    "detail.session_load_failed": "会话加载失败：%{error}",
    "detail.retry_session_a11y": "重试加载作品详情会话",
    "detail.quick_dial_a11y": "详情页快捷操作转盘",
    "detail.comments_count": "评论 (%{count})",
    "detail.unit_work": "作品",
    "detail.unit_item": "项",
    "detail.swipe_first_item": "已经是第一项",
    "detail.swipe_last_item": "已经是最后一项",
    "detail.swipe_container_a11y": "左右滑动切换容器 第 %{current} / %{total} %{unit}",
    "detail.swipe_prev": "上一%{unit}",
    "detail.swipe_next": "下一%{unit}",
    "detail.tag_mode_translated": "译名",
    "detail.tag_mode_original": "原语",
    "detail.tag_view_grouped": "按分类",
    "detail.tag_view_flat": "平铺",
    "detail.tag_group_character": "人物",
    "detail.tag_group_work": "作品",
    "detail.tag_group_style": "风格",
    "detail.tag_group_attribute": "属性",
    "detail.tag_group_other": "其他",
    "detail.tag_copied_toast": "已复制「%{tag}」",
    "detail.tag_copied_prefix": "已复制",
    "detail.tags_copied_count": "已复制 %{count} 个标签",
    "detail.batch_copied_count": "已复制 %{count} 个",
    "detail.batch_favorited_count": "已收藏 %{count} 个",
    "detail.batch_muted_count": "已屏蔽 %{count} 个",
    "detail.tags_selected_count": "已选 %{count} 个标签",
    "detail.tags_selected_with_feedback": "已选 %{count} 个标签 · %{feedback}",
    "detail.batch_merge_search": "合并搜索",
    "detail.batch_favorite": "批量收藏",
    "detail.batch_mute": "批量屏蔽",
    "detail.batch_copy": "批量复制",
    "detail.dismiss_hint": "关闭提示",
    "detail.panel_tabs": "关联标签页",
    "detail.panel_identity": "身份与操作卡",
    "detail.panel_hidden_suffix": "（隐藏）",
    "detail.mode_center": "居中",
    "detail.mode_docked_left": "左停靠",
    "detail.mode_docked_right": "右停靠",
    "detail.mode_floating_left": "左浮窗",
    "detail.mode_floating_right": "右浮窗",
    "detail.mode_expanded": "展开",
    "detail.layout_single_column": "单列流",
    "detail.layout_compact_sheet": "紧凑面板",
    "detail.layout_immersive": "沉浸",
    "detail.desktop_layout_mode": "桌面布局模式",
    "detail.mobile_layout_mode": "移动布局模式",
    "detail.desktop_inspector_preset": "桌面检视 (340)",
    "detail.landscape_split_preset": "横屏分栏 (320)",
    "detail.sidebar_width": "侧栏宽度",
    "detail.tap_main_collapse_sidebar": "点击主区收起侧栏",
    "detail.toolbar_order_visibility": "工具栏排序与显隐",
    "detail.module_order_visibility": "模块排序与显隐",
    "detail.move_tool_up": "上移工具 %{label}",
    "detail.move_tool_down": "下移工具 %{label}",
    "detail.toggle_tool": "切换工具 %{label}",
    "detail.move_module_up": "上移 %{label}",
    "detail.move_module_down": "下移 %{label}",
    "detail.toggle_module": "切换显示 %{label}",
    "detail.reset_default": "重置默认",
    "telegram.title": "Telegram",
    "telegram.chats": "会话",
    "telegram.messages": "消息",
    "telegram.account": "账号",
    "telegram.logout": "退出登录",
    "telegram.spoiler_reveal": "剧透遮罩，点击查看",
    "telegram.retry_media": "媒体加载失败",
    "telegram.video_preview": "视频预览",
    "telegram.open_in_reader": "在阅读器打开",
    "ptilo.tab_recommend": "推荐",
    "ptilo.tab_discover": "发现",
    "ptilo.tab_ranking": "榜单",
    "ptilo.tab_following": "动态",
    "ptilo.tab_search": "搜索",
    "ptilo.tab_library": "收藏",
    "ptilo.tab_review": "回顾",
    "ptilo.tab_data": "数据",
    "ptilo.tab_me": "我的",
    "ptilo.tab_downloads": "下载",
    "ptilo.tab_settings": "设置",
    "ptilo.tab_browser": "浏览器",
    "ptilo.interface_language": "界面语言（Language）",
    "ptilo.simplified_chinese": "简体中文",
    "ptilo.english": "English",
    "ptilo.japanese": "日本語",
    "ptilo.theme_colors": "主题配色",
    "ptilo.appearance_details": "外观与详情",
    "ptilo.dark_mode": "深色模式",
    "ptilo.light": "浅色",
    "ptilo.dark": "深色",
    "ptilo.follow_system": "跟随系统",
    "ptilo.download_config": "下载配置",
    "ptilo.sync_backup": "同步与备份",
    "ptilo.about_ptilo": "关于 Ptilo",
    "ptilo.not_signed_in": "未登录",
    "ptilo.sign_in_now": "立即登录",
    "ptilo.load_failed": "加载失败",
    "ptilo.selected_count": "%{count} 项已选",
  },
};

let registered = false;
const activeLocaleSig = signal<string | null>(null);

/**
 * Normalizes a persisted Flutter/NSH language value into a BCP 47 tag for `nsh/i18n`.
 * Returns `null` for `"system"`, empty, or unset values so `nsh/i18n` follows the OS.
 */
export function normalizeLocaleTag(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/_/g, "-");
  if (!cleaned || cleaned.toLowerCase() === "system" || cleaned.toLowerCase() === "auto") {
    return null;
  }
  const lower = cleaned.toLowerCase();
  if (lower === "zh" || lower === "zh-cn" || lower === "zh-hans" || lower === "zh-sg") {
    return "zh-CN";
  }
  if (lower === "en" || lower === "en-us" || lower === "en-gb") {
    return "en";
  }
  if (lower === "ja" || lower === "ja-jp") {
    return "ja-JP";
  }
  return cleaned;
}

/**
 * Maps any locale input to legacy Flutter's `~/.freya/` canonical `ui.language` value
 * (`"zh"` | `"en"` | `"ja"` | `"system"`).
 */
export function toFreyaLanguageValue(raw?: string | null): "zh" | "en" | "ja" | "system" {
  const tag = normalizeLocaleTag(raw);
  if (tag === "zh-CN") return "zh";
  if (tag === "en") return "en";
  if (tag === "ja-JP") return "ja";
  return "system";
}

/**
 * Maps any locale input to the settings-page BCP 47 form (`"zh-CN"` | `"en-US"` | `"ja-JP"` | `"system"`).
 */
export function toSettingsLanguageTag(raw?: string | null): "zh-CN" | "en-US" | "ja-JP" | "system" {
  const tag = normalizeLocaleTag(raw);
  if (tag === "zh-CN") return "zh-CN";
  if (tag === "en") return "en-US";
  if (tag === "ja-JP") return "ja-JP";
  return "system";
}

/** Returns the reactive normalized locale currently applied to `nsh/i18n` (`null` = follow OS). */
export function currentVenireLocale(): string | null {
  return activeLocaleSig();
}

/**
 * Registers the aligned Venire dictionary into `nsh/i18n` once per surface.
 * Safe to call repeatedly (idempotent unless `force` is true).
 */
export function registerVenireTranslations(force = false): void {
  if (registered && !force) return;
  addTranslations({
    en: { ...VENIRE_I18N_DICTIONARY.en },
    "zh-CN": { ...VENIRE_I18N_DICTIONARY["zh-CN"] },
  });
  registered = true;
}

/**
 * Reads the persisted language preference from a `~/.freya/` store.
 * Priority matches Flutter canonical key (`ui.language`) before NSH aliases.
 */
export function readFreyaLanguagePreference(store: FreyaLanguageStoreLike): string {
  const fromFlutter = store.stringValue(FREYA_LANGUAGE_PRIMARY_KEY, "").trim();
  if (fromFlutter) return fromFlutter;
  const fromSettings = store.stringValue("appearance.language", "").trim();
  if (fromSettings) return fromSettings;
  return store.stringValue("appearance.locale", "").trim();
}

/**
 * Sets the active `nsh/i18n` locale (or `null` to follow system language).
 */
export function setVenireLocale(raw?: string | null): string | null {
  registerVenireTranslations();
  const tag = normalizeLocaleTag(raw);
  setNshLocale(tag);
  activeLocaleSig.set(tag);
  return tag;
}

/**
 * Applies the language preference stored in `~/.freya/` (or a raw preference string)
 * to `nsh/i18n` so all views reading `t()` update reactively.
 */
export function applyFreyaLanguagePreference(
  source: FreyaLanguageStoreLike | string | null | undefined,
): string | null {
  const raw =
    typeof source === "string" || source == null
      ? source
      : readFreyaLanguagePreference(source);
  return setVenireLocale(raw);
}

/**
 * Switches `nsh/i18n` immediately and persists the language preference to `~/.freya/`
 * under Flutter's canonical `ui.language` key plus NSH `appearance.language` / `appearance.locale`.
 */
export async function writeFreyaLanguagePreference(
  store: FreyaLanguageWritableStoreLike,
  raw?: string | null,
): Promise<string | null> {
  const tag = setVenireLocale(raw);
  const freyaVal = toFreyaLanguageValue(raw);
  const settingsTag = toSettingsLanguageTag(raw);
  const localeAlias = tag === "ja-JP" ? "ja" : (tag ?? "system");
  await Promise.all([
    store.setSettingValue(FREYA_LANGUAGE_PRIMARY_KEY, freyaVal),
    store.setSettingValue("appearance.language", settingsTag),
    store.setSettingValue("appearance.locale", localeAlias),
  ]);
  return tag;
}

/** Returns sorted BCP 47 locale tags currently loaded in `nsh/i18n`. */
export function getVenireAvailableLocales(): string[] {
  registerVenireTranslations();
  return availableLocales();
}

/**
 * Translates a key via `nsh/i18n`.
 * Falls back through subtags (`zh-CN` -> `zh` -> `en`), then `<locale>.<key>`.
 */
export function tr(
  key: string,
  options?: { readonly locale?: string; readonly [name: string]: unknown },
): string {
  registerVenireTranslations();
  return nshT(key, options as Parameters<typeof nshT>[1]);
}

// Register translations eagerly when the module is loaded so `t()` works immediately.
registerVenireTranslations();
