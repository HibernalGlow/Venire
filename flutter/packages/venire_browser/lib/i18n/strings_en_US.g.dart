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
	@override String get browserTitle => 'Browser';
	@override String get searchHint => 'Search or enter URL';
	@override String get back => 'Back';
	@override String get forward => 'Forward';
	@override String get refresh => 'Refresh';
	@override String get close => 'Close';
	@override String get done => 'Done';
	@override String get retry => 'Retry';
	@override String get newTab => 'New tab';
	@override String get newIncognitoTab => 'New incognito tab';
	@override String get incognitoLabel => 'Incognito';
	@override String get closeTab => 'Close tab';
	@override String get closeOtherTabs => 'Close other tabs';
	@override String get reopenClosedTab => 'Reopen closed tab';
	@override String get tabsTitle => 'Tabs';
	@override String get tabsEmpty => 'No open tabs';
	@override String get sidebarToggle => 'Toggle sidebar';
	@override String get expandToolbar => 'Expand toolbar';
	@override String get bookmarksTitle => 'Bookmarks';
	@override String get bookmarkAdd => 'Add bookmark';
	@override String get bookmarkRemove => 'Remove bookmark';
	@override String get historyTitle => 'History';
	@override String get historyClear => 'Clear history';
	@override String get historyEmpty => 'No browsing history';
	@override String get bookmarksEmpty => 'No bookmarks';
	@override String get findHint => 'Find in page';
	@override String get findNone => '0/0';
	@override String get findPrevious => 'Previous match';
	@override String get findNext => 'Next match';
	@override String get findClose => 'Close find bar';
	@override String get copyLink => 'Copy link';
	@override String get copiedToClipboard => 'Copied to clipboard';
	@override String get openExternal => 'Open in external browser';
	@override String get openExternalFailed => 'Unable to open link externally';
	@override String get desktopSite => 'Desktop site';
	@override String get darkMode => 'Force dark web page';
	@override String get textSize => 'Text size';
	@override String get textSizeDecrease => 'Decrease text size';
	@override String get textSizeIncrease => 'Increase text size';
	@override String get tabStyle => 'Tab layout';
	@override String get tabStyleSidebar => 'Sidebar';
	@override String get tabStyleTop => 'Top bar';
	@override String get useTopTabs => 'Use top tab bar';
	@override String get useSidebarTabs => 'Use sidebar tabs';
	@override String get readerModeEnter => 'Reader mode';
	@override String get readerModeExit => 'Exit reader mode';
	@override String get readerModeEmpty => 'No readable article found on this page';
	@override String get scanMedia => 'Scan page media';
	@override String get scanMediaRunning => 'Scanning page media...';
	@override String get scanMediaTitle => 'Page Media';
	@override String get scanMediaEmpty => 'No directly deliverable images or videos found on this page.';
	@override String get scanMediaFailed => 'Failed to scan page media';
	@override String get scanMediaAllFilter => 'All';
	@override String get scanMediaImagesFilter => 'Images';
	@override String get scanMediaVideosFilter => 'Videos';
	@override String get scanMediaSelectAll => 'Select all';
	@override String get scanMediaClearSelection => 'Clear';
	@override String get scanMediaArticleFilter => 'Article';
	@override String get scanMediaOutsideFilter => 'Outside article';
	@override String get scanMediaUnknownFilter => 'Uncertain';
	@override String get scanMediaInvertSelection => 'Invert';
	@override String get scanMediaRangeHint => 'Tap the first item, then long-press or Shift-click the last to select or clear a range.';
	@override String get downloadOnSend => 'Start downloading when sending';
	@override String get sendToReader => 'Send to Reader';
	@override String get skippedUnsupportedNotice => 'Excluded unsupported streams that cannot be sent directly to Reader';
	@override String get rejectedReasonBlob => 'blob: URLs are bound to the in-page session and cannot be sent directly';
	@override String get rejectedReasonMse => 'MSE / segmented streams (MediaSource or DASH) cannot be sent directly';
	@override String get rejectedReasonDrm => 'DRM-protected streams (EME) cannot be extracted or sent to Reader';
	@override String get rejectedReasonSummaryPrefix => 'Excluded';
	@override String get openNewTab => 'Open in new tab';
	@override String get openBackgroundTab => 'Open in background tab';
	@override String get openIncognitoTab => 'Open in incognito tab';
	@override String get openImageNewTab => 'Open image in new tab';
	@override String get copyImageUrl => 'Copy image URL';
	@override String get sendImageToReader => 'Send image to Reader';
	@override String get popupBlocked => 'Pop-up blocked';
	@override String get popupAllowAndOpen => 'Allow & open';
	@override String get permissionRemember => 'Remember for this site';
	@override String get permissionAllow => 'Allow';
	@override String get permissionBlock => 'Block';
	@override String get errorTitle => 'Page failed to load';
	@override String get errorOfflineTitle => 'You are offline';
	@override String get errorOfflineBody => 'Check your network connection and try again.';
	@override String get errorDnsTitle => 'Site cannot be reached';
	@override String get errorDnsBody => 'Server IP address could not be found.';
	@override String get errorConnectionTitle => 'Connection failed';
	@override String get errorConnectionBody => 'The server refused or reset the connection.';
	@override String get errorTimeoutTitle => 'Connection timed out';
	@override String get errorTimeoutBody => 'The page took too long to respond.';
	@override String get errorCertificateTitle => 'Your connection is not private';
	@override String get errorCertificateBody => 'The site security certificate could not be verified.';
	@override String get errorResponseTitle => 'Invalid server response';
	@override String get errorResponseBody => 'The server sent an unexpected or empty response.';
	@override String get errorRedirectTitle => 'Too many redirects';
	@override String get errorRedirectBody => 'This page redirected too many times.';
	@override String get errorGenericBody => 'An error occurred while loading this page.';
	@override String get errorDetailsShow => 'Show technical details';
	@override String get errorDetailsHide => 'Hide technical details';
	@override String get readerModeFailed => 'Could not switch reader mode. Try again.';
	@override String get readerModeTimeout => 'Reader mode timed out. Try again.';
	@override String get webMediaSaved => 'Web media downloaded';
	@override String get webMediaSaveFailed => 'Some or all downloads failed. Retry in the reader.';
}

/// The flat map containing all translations for locale <en-US>.
/// Only for edge cases! For simple maps, use the map function of this library.
///
/// The Dart AOT compiler has issues with very large switch statements,
/// so the map is split into smaller functions (512 entries each).
extension on TranslationsEnUs {
	dynamic _flatMapFunction(String path) {
		return switch (path) {
			'browserTitle' => 'Browser',
			'searchHint' => 'Search or enter URL',
			'back' => 'Back',
			'forward' => 'Forward',
			'refresh' => 'Refresh',
			'close' => 'Close',
			'done' => 'Done',
			'retry' => 'Retry',
			'newTab' => 'New tab',
			'newIncognitoTab' => 'New incognito tab',
			'incognitoLabel' => 'Incognito',
			'closeTab' => 'Close tab',
			'closeOtherTabs' => 'Close other tabs',
			'reopenClosedTab' => 'Reopen closed tab',
			'tabsTitle' => 'Tabs',
			'tabsEmpty' => 'No open tabs',
			'sidebarToggle' => 'Toggle sidebar',
			'expandToolbar' => 'Expand toolbar',
			'bookmarksTitle' => 'Bookmarks',
			'bookmarkAdd' => 'Add bookmark',
			'bookmarkRemove' => 'Remove bookmark',
			'historyTitle' => 'History',
			'historyClear' => 'Clear history',
			'historyEmpty' => 'No browsing history',
			'bookmarksEmpty' => 'No bookmarks',
			'findHint' => 'Find in page',
			'findNone' => '0/0',
			'findPrevious' => 'Previous match',
			'findNext' => 'Next match',
			'findClose' => 'Close find bar',
			'copyLink' => 'Copy link',
			'copiedToClipboard' => 'Copied to clipboard',
			'openExternal' => 'Open in external browser',
			'openExternalFailed' => 'Unable to open link externally',
			'desktopSite' => 'Desktop site',
			'darkMode' => 'Force dark web page',
			'textSize' => 'Text size',
			'textSizeDecrease' => 'Decrease text size',
			'textSizeIncrease' => 'Increase text size',
			'tabStyle' => 'Tab layout',
			'tabStyleSidebar' => 'Sidebar',
			'tabStyleTop' => 'Top bar',
			'useTopTabs' => 'Use top tab bar',
			'useSidebarTabs' => 'Use sidebar tabs',
			'readerModeEnter' => 'Reader mode',
			'readerModeExit' => 'Exit reader mode',
			'readerModeEmpty' => 'No readable article found on this page',
			'scanMedia' => 'Scan page media',
			'scanMediaRunning' => 'Scanning page media...',
			'scanMediaTitle' => 'Page Media',
			'scanMediaEmpty' => 'No directly deliverable images or videos found on this page.',
			'scanMediaFailed' => 'Failed to scan page media',
			'scanMediaAllFilter' => 'All',
			'scanMediaImagesFilter' => 'Images',
			'scanMediaVideosFilter' => 'Videos',
			'scanMediaSelectAll' => 'Select all',
			'scanMediaClearSelection' => 'Clear',
			'scanMediaArticleFilter' => 'Article',
			'scanMediaOutsideFilter' => 'Outside article',
			'scanMediaUnknownFilter' => 'Uncertain',
			'scanMediaInvertSelection' => 'Invert',
			'scanMediaRangeHint' => 'Tap the first item, then long-press or Shift-click the last to select or clear a range.',
			'downloadOnSend' => 'Start downloading when sending',
			'sendToReader' => 'Send to Reader',
			'skippedUnsupportedNotice' => 'Excluded unsupported streams that cannot be sent directly to Reader',
			'rejectedReasonBlob' => 'blob: URLs are bound to the in-page session and cannot be sent directly',
			'rejectedReasonMse' => 'MSE / segmented streams (MediaSource or DASH) cannot be sent directly',
			'rejectedReasonDrm' => 'DRM-protected streams (EME) cannot be extracted or sent to Reader',
			'rejectedReasonSummaryPrefix' => 'Excluded',
			'openNewTab' => 'Open in new tab',
			'openBackgroundTab' => 'Open in background tab',
			'openIncognitoTab' => 'Open in incognito tab',
			'openImageNewTab' => 'Open image in new tab',
			'copyImageUrl' => 'Copy image URL',
			'sendImageToReader' => 'Send image to Reader',
			'popupBlocked' => 'Pop-up blocked',
			'popupAllowAndOpen' => 'Allow & open',
			'permissionRemember' => 'Remember for this site',
			'permissionAllow' => 'Allow',
			'permissionBlock' => 'Block',
			'errorTitle' => 'Page failed to load',
			'errorOfflineTitle' => 'You are offline',
			'errorOfflineBody' => 'Check your network connection and try again.',
			'errorDnsTitle' => 'Site cannot be reached',
			'errorDnsBody' => 'Server IP address could not be found.',
			'errorConnectionTitle' => 'Connection failed',
			'errorConnectionBody' => 'The server refused or reset the connection.',
			'errorTimeoutTitle' => 'Connection timed out',
			'errorTimeoutBody' => 'The page took too long to respond.',
			'errorCertificateTitle' => 'Your connection is not private',
			'errorCertificateBody' => 'The site security certificate could not be verified.',
			'errorResponseTitle' => 'Invalid server response',
			'errorResponseBody' => 'The server sent an unexpected or empty response.',
			'errorRedirectTitle' => 'Too many redirects',
			'errorRedirectBody' => 'This page redirected too many times.',
			'errorGenericBody' => 'An error occurred while loading this page.',
			'errorDetailsShow' => 'Show technical details',
			'errorDetailsHide' => 'Hide technical details',
			'readerModeFailed' => 'Could not switch reader mode. Try again.',
			'readerModeTimeout' => 'Reader mode timed out. Try again.',
			'webMediaSaved' => 'Web media downloaded',
			'webMediaSaveFailed' => 'Some or all downloads failed. Retry in the reader.',
			_ => null,
		};
	}
}
