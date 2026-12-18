import 'package:flutter/widgets.dart';
import 'package:otoban_browser/otoban_browser.dart';

import 'i18n/strings.g.dart';

Translations _translations(BuildContext context) =>
    (Localizations.localeOf(context).languageCode == 'zh'
            ? AppLocale.zhCn
            : AppLocale.enUs)
        .translations;

String browserLabel(BuildContext context) =>
    _translations(context).browserTitle;

String browserDownloadResult(BuildContext context, {required bool success}) {
  final strings = _translations(context);
  return success ? strings.webMediaSaved : strings.webMediaSaveFailed;
}

OtobanBrowserStrings browserStrings(BuildContext context) {
  final strings = _translations(context);
  return OtobanBrowserStrings(
    browserTitle: strings.browserTitle,
    searchHint: strings.searchHint,
    back: strings.back,
    forward: strings.forward,
    refresh: strings.refresh,
    close: strings.close,
    done: strings.done,
    retry: strings.retry,
    newTab: strings.newTab,
    newIncognitoTab: strings.newIncognitoTab,
    incognitoLabel: strings.incognitoLabel,
    closeTab: strings.closeTab,
    closeOtherTabs: strings.closeOtherTabs,
    reopenClosedTab: strings.reopenClosedTab,
    tabsTitle: strings.tabsTitle,
    tabsEmpty: strings.tabsEmpty,
    sidebarToggle: strings.sidebarToggle,
    expandToolbar: strings.expandToolbar,
    bookmarksTitle: strings.bookmarksTitle,
    bookmarkAdd: strings.bookmarkAdd,
    bookmarkRemove: strings.bookmarkRemove,
    historyTitle: strings.historyTitle,
    historyClear: strings.historyClear,
    historyEmpty: strings.historyEmpty,
    bookmarksEmpty: strings.bookmarksEmpty,
    findHint: strings.findHint,
    findNone: strings.findNone,
    findPrevious: strings.findPrevious,
    findNext: strings.findNext,
    findClose: strings.findClose,
    copyLink: strings.copyLink,
    copiedToClipboard: strings.copiedToClipboard,
    openExternal: strings.openExternal,
    openExternalFailed: strings.openExternalFailed,
    desktopSite: strings.desktopSite,
    darkMode: strings.darkMode,
    textSize: strings.textSize,
    textSizeDecrease: strings.textSizeDecrease,
    textSizeIncrease: strings.textSizeIncrease,
    tabStyle: strings.tabStyle,
    tabStyleSidebar: strings.tabStyleSidebar,
    tabStyleTop: strings.tabStyleTop,
    useTopTabs: strings.useTopTabs,
    useSidebarTabs: strings.useSidebarTabs,
    readerModeEnter: strings.readerModeEnter,
    readerModeExit: strings.readerModeExit,
    readerModeEmpty: strings.readerModeEmpty,
    readerModeFailed: strings.readerModeFailed,
    readerModeTimeout: strings.readerModeTimeout,
    scanMedia: strings.scanMedia,
    scanMediaRunning: strings.scanMediaRunning,
    scanMediaTitle: strings.scanMediaTitle,
    scanMediaEmpty: strings.scanMediaEmpty,
    scanMediaFailed: strings.scanMediaFailed,
    scanMediaAllFilter: strings.scanMediaAllFilter,
    scanMediaImagesFilter: strings.scanMediaImagesFilter,
    scanMediaVideosFilter: strings.scanMediaVideosFilter,
    scanMediaSelectAll: strings.scanMediaSelectAll,
    scanMediaClearSelection: strings.scanMediaClearSelection,
    scanMediaArticleFilter: strings.scanMediaArticleFilter,
    scanMediaOutsideFilter: strings.scanMediaOutsideFilter,
    scanMediaUnknownFilter: strings.scanMediaUnknownFilter,
    scanMediaInvertSelection: strings.scanMediaInvertSelection,
    scanMediaRangeHint: strings.scanMediaRangeHint,
    downloadOnSend: strings.downloadOnSend,
    sendToReader: strings.sendToReader,
    skippedUnsupportedNotice: strings.skippedUnsupportedNotice,
    rejectedReasonBlob: strings.rejectedReasonBlob,
    rejectedReasonMse: strings.rejectedReasonMse,
    rejectedReasonDrm: strings.rejectedReasonDrm,
    rejectedReasonSummaryPrefix: strings.rejectedReasonSummaryPrefix,
    openNewTab: strings.openNewTab,
    openBackgroundTab: strings.openBackgroundTab,
    openIncognitoTab: strings.openIncognitoTab,
    openImageNewTab: strings.openImageNewTab,
    copyImageUrl: strings.copyImageUrl,
    sendImageToReader: strings.sendImageToReader,
    popupBlocked: strings.popupBlocked,
    popupAllowAndOpen: strings.popupAllowAndOpen,
    permissionRemember: strings.permissionRemember,
    permissionAllow: strings.permissionAllow,
    permissionBlock: strings.permissionBlock,
    errorTitle: strings.errorTitle,
    errorOfflineTitle: strings.errorOfflineTitle,
    errorOfflineBody: strings.errorOfflineBody,
    errorDnsTitle: strings.errorDnsTitle,
    errorDnsBody: strings.errorDnsBody,
    errorConnectionTitle: strings.errorConnectionTitle,
    errorConnectionBody: strings.errorConnectionBody,
    errorTimeoutTitle: strings.errorTimeoutTitle,
    errorTimeoutBody: strings.errorTimeoutBody,
    errorCertificateTitle: strings.errorCertificateTitle,
    errorCertificateBody: strings.errorCertificateBody,
    errorResponseTitle: strings.errorResponseTitle,
    errorResponseBody: strings.errorResponseBody,
    errorRedirectTitle: strings.errorRedirectTitle,
    errorRedirectBody: strings.errorRedirectBody,
    errorGenericBody: strings.errorGenericBody,
    errorDetailsShow: strings.errorDetailsShow,
    errorDetailsHide: strings.errorDetailsHide,
  );
}
