import 'package:flutter/widgets.dart';

/// Built-in bilingual (zh_CN / en_US) UI strings for standalone
/// `venire_telegram_ui`, keeping zero hardcoded CJK literals in widget files
/// while remaining independent of host app localization packages.
@immutable
class TelegramUiStrings {
  const TelegramUiStrings({
    required this.title,
    required this.chats,
    required this.messages,
    required this.allChats,
    required this.directChats,
    required this.groupChats,
    required this.channels,
    required this.pinned,
    required this.savedMessages,
    required this.userKind,
    required this.groupKind,
    required this.channelKind,
    required this.forumKind,
    required this.search,
    required this.findChats,
    required this.findMessages,
    required this.findInChat,
    this.readerHandoffSearch = 'Open search results in Rossi',
    this.readerHandoffArtist = 'Open media in Rossi',
    required this.chooseChat,
    required this.noChats,
    required this.noMessages,
    required this.noResults,
    required this.composeHint,
    required this.send,
    required this.refresh,
    required this.logout,
    required this.logoutConfirmTitle,
    required this.logoutConfirmBody,
    required this.cancel,
    required this.retry,
    required this.olderMessages,
    required this.details,
    required this.photo,
    required this.video,
    required this.media,
    required this.playVideo,
    required this.spoilerReveal,
    required this.welcomeSubtitle,
    required this.phoneLabel,
    required this.requestCode,
    required this.codeLabel,
    required this.verifyCode,
    required this.passwordLabel,
    required this.submitPassword,
    required this.backToPhone,
    required this.replyPrefix,
    required this.forwardedPrefix,
    required this.chatIdFallback,
    required this.senderIdFallback,
    required this.unreadSummary,
    this.chatMode = 'Chat',
    this.waterfallMode = 'Waterfall',
    this.feedMode = 'Feed',
    this.noMediaWorks = 'No photos or videos in this chat yet',
    this.layoutDensity = 'Layout & density',
    this.mentionsAndReplies = 'Mentions & replies',
    this.saveSearchAsBubble = 'Save search as bubble',
    this.mentionsCountLabel,
    this.typingLabel = 'typing...',
    this.draftPrefix = 'Draft:',
    this.youPrefix = 'You:',
    this.scamBadge = 'Scam',
    this.deletedMessage = 'Deleted message',
    this.pinnedBarTitle = 'Pinned',
    this.replyAction = 'Reply',
    this.copyTextAction = 'Copy text',
    this.copiedNotice = 'Copied to clipboard',
    this.bookmarkAction = 'Bookmark',
    this.bookmarkedNotice = 'Bookmarked',
    this.moreOptions = 'More options',
    this.emojiTooltip = 'Emoji',
    this.attachTooltip = 'Attach',
    this.voiceTooltip = 'Voice message',
    this.jumpToBottom = 'Jump to latest',
    this.unreadPostsLabel,
    this.replyingToLabel,
    this.searchAllFilter = 'All',
    this.searchMediaFilter = 'Media',
    this.selectedCountLabel,
    this.pinAction = 'Pin',
    this.unpinAction = 'Unpin',
    this.muteAction = 'Mute',
    this.unmuteAction = 'Unmute',
    this.markReadAction = 'Mark as read',
    this.editAction = 'Edit',
    this.editingLabel = 'Edit message',
    this.deleteAction = 'Delete',
    this.deleteConfirmTitle = 'Delete message?',
    this.deleteConfirmBody = 'This message will be permanently removed.',
    this.forwardAction = 'Forward',
    this.forwardToTitle = 'Forward to...',
    this.forwardedNotice = 'Message forwarded',
    this.archivedChats = 'Archived chats',
    this.chatInfoTitle = 'Chat info',
    this.membersLabel,
    this.usernameLabel = 'Username',
    this.chatTypeLabel = 'Type',
    this.editedBadge = 'edited',
    this.openLinkTitle = 'Open this link?',
    this.openLinkAction = 'Open link',
    this.copyLinkAction = 'Copy link',
    this.closeAction = 'Close',
  });

  final String title;
  final String chats;
  final String messages;
  final String allChats;
  final String directChats;
  final String groupChats;
  final String channels;
  final String pinned;
  final String savedMessages;
  final String userKind;
  final String groupKind;
  final String channelKind;
  final String forumKind;
  final String search;
  final String findChats;
  final String findMessages;
  final String findInChat;
  final String readerHandoffSearch;
  final String readerHandoffArtist;
  final String chooseChat;
  final String noChats;
  final String noMessages;
  final String noResults;
  final String composeHint;
  final String send;
  final String refresh;
  final String logout;
  final String logoutConfirmTitle;
  final String logoutConfirmBody;
  final String cancel;
  final String retry;
  final String olderMessages;
  final String details;
  final String photo;
  final String video;
  final String media;
  final String playVideo;
  final String spoilerReveal;
  final String welcomeSubtitle;
  final String phoneLabel;
  final String requestCode;
  final String codeLabel;
  final String verifyCode;
  final String passwordLabel;
  final String submitPassword;
  final String backToPhone;
  final String Function(int id) replyPrefix;
  final String Function(String source) forwardedPrefix;
  final String Function(int id) chatIdFallback;
  final String Function(int id) senderIdFallback;
  final String Function(int total, int unread) unreadSummary;
  final String chatMode;
  final String waterfallMode;
  final String feedMode;
  final String noMediaWorks;
  final String layoutDensity;
  final String mentionsAndReplies;
  final String saveSearchAsBubble;
  final String Function(int mentions)? mentionsCountLabel;
  final String typingLabel;
  final String draftPrefix;
  final String youPrefix;
  final String scamBadge;
  final String deletedMessage;
  final String pinnedBarTitle;
  final String replyAction;
  final String copyTextAction;
  final String copiedNotice;
  final String bookmarkAction;
  final String bookmarkedNotice;
  final String moreOptions;
  final String emojiTooltip;
  final String attachTooltip;
  final String voiceTooltip;
  final String jumpToBottom;
  final String Function(int count)? unreadPostsLabel;
  final String Function(String sender)? replyingToLabel;
  final String searchAllFilter;
  final String searchMediaFilter;
  final String Function(int count)? selectedCountLabel;
  final String pinAction;
  final String unpinAction;
  final String muteAction;
  final String unmuteAction;
  final String markReadAction;
  final String editAction;
  final String editingLabel;
  final String deleteAction;
  final String deleteConfirmTitle;
  final String deleteConfirmBody;
  final String forwardAction;
  final String forwardToTitle;
  final String forwardedNotice;
  final String archivedChats;
  final String chatInfoTitle;
  final String Function(int count)? membersLabel;
  final String usernameLabel;
  final String chatTypeLabel;
  final String editedBadge;
  final String openLinkTitle;
  final String openLinkAction;
  final String copyLinkAction;
  final String closeAction;

  String formatMentions(int mentions) =>
      mentionsCountLabel?.call(mentions) ?? '$mentions mentions';

  String formatUnreadPosts(int count) =>
      unreadPostsLabel?.call(count) ?? '$count unread posts';

  String formatReplyingTo(String sender) =>
      replyingToLabel?.call(sender) ?? 'Reply to $sender';

  String formatSelectedCount(int count) =>
      selectedCountLabel?.call(count) ?? '$count selected';

  String formatMembers(int count) =>
      membersLabel?.call(count) ?? '$count members';

  static TelegramUiStrings of(BuildContext context) {
    final locale = Localizations.maybeLocaleOf(context);
    final isZh = locale?.languageCode.toLowerCase() == 'zh';
    return isZh ? zh : en;
  }

  static final TelegramUiStrings en = TelegramUiStrings(
    title: 'Telegram',
    chats: 'Chats',
    messages: 'Messages',
    allChats: 'All chats',
    directChats: 'Direct',
    groupChats: 'Groups',
    channels: 'Channels',
    pinned: 'Pinned',
    savedMessages: 'Saved Messages',
    userKind: 'Direct',
    groupKind: 'Group',
    channelKind: 'Channel',
    forumKind: 'Forum',
    search: 'Search',
    findChats: 'Search chats',
    findMessages: 'Search messages',
    findInChat: 'Search in chat',
    readerHandoffSearch: 'Open search results in Rossi',
    readerHandoffArtist: 'Open media in Rossi',
    chooseChat: 'Select a chat to start reading',
    noChats: 'No chats yet',
    noMessages: 'No messages yet',
    noResults: 'No results',
    composeHint: 'Message',
    send: 'Send',
    refresh: 'Refresh',
    logout: 'Log out',
    logoutConfirmTitle: 'Log out of Telegram?',
    logoutConfirmBody: 'Active session data in this workspace will be cleared.',
    cancel: 'Cancel',
    retry: 'Retry',
    olderMessages: 'Load older messages',
    details: 'Details',
    photo: 'Photo',
    video: 'Video',
    media: 'Media',
    playVideo: 'Play video',
    spoilerReveal: 'Hidden media · Tap to view',
    welcomeSubtitle:
        'Sign in with your Telegram account in Material 3 Expressive.',
    phoneLabel: 'Phone number',
    requestCode: 'Send code',
    codeLabel: 'Verification code',
    verifyCode: 'Verify',
    passwordLabel: 'Two-step password',
    submitPassword: 'Sign in',
    backToPhone: 'Change phone',
    replyPrefix: (id) => 'Reply #$id',
    forwardedPrefix: (source) => 'Forwarded from $source',
    chatIdFallback: (id) => 'Chat $id',
    senderIdFallback: (id) => 'Sender $id',
    unreadSummary: (total, unread) =>
        unread > 0 ? '$unread unread · $total chats' : '$total chats',
    chatMode: 'Chat',
    waterfallMode: 'Waterfall',
    feedMode: 'Feed',
    noMediaWorks: 'No photos or videos in this chat yet',
    layoutDensity: 'Layout & density',
    mentionsAndReplies: 'Mentions & replies',
    saveSearchAsBubble: 'Save search as bubble',
    mentionsCountLabel: (m) => '$m mentions',
    typingLabel: 'typing...',
    draftPrefix: 'Draft:',
    youPrefix: 'You:',
    scamBadge: 'Scam',
    deletedMessage: 'Deleted message',
    pinnedBarTitle: 'Pinned',
    replyAction: 'Reply',
    copyTextAction: 'Copy text',
    copiedNotice: 'Copied to clipboard',
    bookmarkAction: 'Bookmark',
    bookmarkedNotice: 'Bookmarked',
    moreOptions: 'More options',
    emojiTooltip: 'Emoji',
    attachTooltip: 'Attach',
    voiceTooltip: 'Voice message',
    jumpToBottom: 'Jump to latest',
    unreadPostsLabel: (c) => '$c unread posts',
    replyingToLabel: (sender) => 'Reply to $sender',
    searchAllFilter: 'All',
    searchMediaFilter: 'Media',
    selectedCountLabel: (c) => '$c selected',
    pinAction: 'Pin',
    unpinAction: 'Unpin',
    muteAction: 'Mute',
    unmuteAction: 'Unmute',
    markReadAction: 'Mark as read',
    editAction: 'Edit',
    editingLabel: 'Edit message',
    deleteAction: 'Delete',
    deleteConfirmTitle: 'Delete message?',
    deleteConfirmBody: 'This message will be permanently removed.',
    forwardAction: 'Forward',
    forwardToTitle: 'Forward to...',
    forwardedNotice: 'Message forwarded',
    archivedChats: 'Archived chats',
    chatInfoTitle: 'Chat info',
    membersLabel: (c) => '$c members',
    usernameLabel: 'Username',
    chatTypeLabel: 'Type',
    editedBadge: 'edited',
    openLinkTitle: 'Open this link?',
    openLinkAction: 'Open link',
    copyLinkAction: 'Copy link',
    closeAction: 'Close',
  );

  static final TelegramUiStrings zh = TelegramUiStrings(
    title: 'Telegram',
    chats: '会话',
    messages: '消息',
    allChats: '全部会话',
    directChats: '私聊',
    groupChats: '群组',
    channels: '频道',
    pinned: '置顶',
    savedMessages: '我的收藏',
    userKind: '私聊',
    groupKind: '群组',
    channelKind: '频道',
    forumKind: '论坛',
    search: '搜索',
    findChats: '搜索会话',
    findMessages: '搜索消息',
    findInChat: '在会话中搜索',
    readerHandoffSearch: '将搜索结果移交给 Rossi',
    readerHandoffArtist: '将媒体移交给 Rossi',
    chooseChat: '选择一个会话开始浏览',
    noChats: '暂无会话',
    noMessages: '暂无消息',
    noResults: '无匹配结果',
    composeHint: '输入消息',
    send: '发送',
    refresh: '刷新',
    logout: '退出登录',
    logoutConfirmTitle: '退出 Telegram？',
    logoutConfirmBody: '退出后将清除当前工作区的临时会话状态。',
    cancel: '取消',
    retry: '重试',
    olderMessages: '加载更早消息',
    details: '作品详情',
    photo: '图片',
    video: '视频',
    media: '媒体',
    playVideo: '播放视频',
    spoilerReveal: '剧透媒体 · 点击查看',
    welcomeSubtitle: '以 Material 3 Expressive 体验登录你的 Telegram 账号。',
    phoneLabel: '手机号',
    requestCode: '获取验证码',
    codeLabel: '验证码',
    verifyCode: '验证登录',
    passwordLabel: '两步验证密码',
    submitPassword: '登录',
    backToPhone: '更换手机号',
    replyPrefix: (id) => '回复 #$id',
    forwardedPrefix: (source) => '转发自 $source',
    chatIdFallback: (id) => '会话 $id',
    senderIdFallback: (id) => '发送者 $id',
    unreadSummary: (total, unread) =>
        unread > 0 ? '$unread 条未读 · 共 $total 个会话' : '共 $total 个会话',
    chatMode: '对话',
    waterfallMode: '瀑布流',
    feedMode: '信息流',
    noMediaWorks: '当前会话暂无图片或视频作品',
    layoutDensity: '排版与密度',
    mentionsAndReplies: '提及与回复',
    saveSearchAsBubble: '保存为气泡',
    mentionsCountLabel: (m) => '$m 条提及',
    typingLabel: '正在输入...',
    draftPrefix: '草稿：',
    youPrefix: '我：',
    scamBadge: '诈骗',
    deletedMessage: '已删除的消息',
    pinnedBarTitle: '置顶消息',
    replyAction: '回复',
    copyTextAction: '复制文本',
    copiedNotice: '已复制到剪贴板',
    bookmarkAction: '收藏',
    bookmarkedNotice: '已收藏到本机书签',
    moreOptions: '更多选项',
    emojiTooltip: '表情',
    attachTooltip: '添加附件',
    voiceTooltip: '语音消息',
    jumpToBottom: '跳至最新消息',
    unreadPostsLabel: (c) => '$c 条未读动态',
    replyingToLabel: (sender) => '回复 $sender',
    searchAllFilter: '全部',
    searchMediaFilter: '媒体',
    selectedCountLabel: (c) => '已选择 $c 项',
    pinAction: '置顶',
    unpinAction: '取消置顶',
    muteAction: '静音',
    unmuteAction: '取消静音',
    markReadAction: '标为已读',
    editAction: '编辑',
    editingLabel: '编辑消息',
    deleteAction: '删除',
    deleteConfirmTitle: '删除消息？',
    deleteConfirmBody: '此消息将被永久删除。',
    forwardAction: '转发',
    forwardToTitle: '转发到...',
    forwardedNotice: '已转发消息',
    archivedChats: '已归档会话',
    chatInfoTitle: '会话信息',
    membersLabel: (c) => '$c 位成员',
    usernameLabel: '用户名',
    chatTypeLabel: '类型',
    editedBadge: '已编辑',
    openLinkTitle: '打开此链接？',
    openLinkAction: '打开链接',
    copyLinkAction: '复制链接',
    closeAction: '关闭',
  );
}
