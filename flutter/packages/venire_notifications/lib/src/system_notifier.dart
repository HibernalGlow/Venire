import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

/// 系统通知上的操作按钮。
@immutable
class VenireSystemNotificationAction {
  const VenireSystemNotificationAction({
    required this.id,
    required this.label,
    this.opensApp = true,
  });

  final String id;
  final String label;
  final bool opensApp;
}

/// 用户点击通知或按钮后的回调载荷。
@immutable
class VenireSystemNotificationTap {
  const VenireSystemNotificationTap({
    required this.payload,
    this.actionId,
  });

  /// 去掉路由前缀之后的业务载荷。
  final String payload;

  /// `null` 表示点击了通知本体。
  final String? actionId;
}

typedef VenireSystemNotificationHandler =
    FutureOr<void> Function(VenireSystemNotificationTap tap);

/// 系统通知渠道描述（Android 渠道 / 其他平台忽略）。
@immutable
class VenireSystemNotificationChannel {
  const VenireSystemNotificationChannel({
    required this.id,
    required this.name,
    this.description,
    this.highImportance = false,
  });

  final String id;
  final String name;
  final String? description;
  final bool highImportance;

  static const downloadProgress = VenireSystemNotificationChannel(
    id: 'venire_download_progress',
    name: 'Download progress',
  );

  static const downloadResult = VenireSystemNotificationChannel(
    id: 'venire_download_result',
    name: 'Download result',
    highImportance: true,
  );
}

/// 跨 Rossi / Ptilo / Unified 共享的系统通知后端。
///
/// - 进程内唯一初始化入口：插件只能持有一个点击回调，重复初始化会覆盖先注册的回调，
///   因此所有宿主都必须经由 [ensureInitialized]，并通过 [registerHandler] 按前缀认领载荷；
/// - 通知 ID 由稳定键派生，同一下载任务反复更新同一条通知；
/// - 尽力而为：权限缺失、平台不支持时静默降级，不抛给业务层。
class VenireSystemNotifier {
  VenireSystemNotifier._(this._plugin);

  static VenireSystemNotifier? _instance;

  static VenireSystemNotifier get instance =>
      _instance ??= VenireSystemNotifier._(FlutterLocalNotificationsPlugin());

  /// 测试或宿主复用既有插件实例时注入。
  @visibleForTesting
  static void overrideInstance(VenireSystemNotifier? notifier) =>
      _instance = notifier;

  final FlutterLocalNotificationsPlugin _plugin;
  final Map<String, VenireSystemNotificationHandler> _handlers = {};
  Future<bool>? _initFuture;

  FlutterLocalNotificationsPlugin get plugin => _plugin;

  static bool get isSupportedPlatform =>
      !kIsWeb &&
      (Platform.isAndroid ||
          Platform.isIOS ||
          Platform.isMacOS ||
          Platform.isLinux ||
          Platform.isWindows);

  /// 幂等初始化；后续调用返回同一个结果。
  Future<bool> ensureInitialized({
    String androidIcon = '@mipmap/ic_launcher',
    String appName = 'Venire',
    String windowsAppUserModelId = 'com.hibernalglow.venire',
    String windowsGuid = '3f1b0a52-7c2e-4f7e-9a7d-6a4f1e2c9b10',
    String? windowsIconPath,
    String linuxDefaultAction = 'Open',
  }) {
    return _initFuture ??= _initialize(
      androidIcon: androidIcon,
      appName: appName,
      windowsAppUserModelId: windowsAppUserModelId,
      windowsGuid: windowsGuid,
      windowsIconPath: windowsIconPath,
      linuxDefaultAction: linuxDefaultAction,
    );
  }

  Future<bool> _initialize({
    required String androidIcon,
    required String appName,
    required String windowsAppUserModelId,
    required String windowsGuid,
    required String? windowsIconPath,
    required String linuxDefaultAction,
  }) async {
    if (!isSupportedPlatform) return false;
    _androidIcon = androidIcon;
    const darwin = DarwinInitializationSettings(
      requestAlertPermission: false,
      requestBadgePermission: false,
      requestSoundPermission: false,
    );
    final settings = InitializationSettings(
      android: AndroidInitializationSettings(androidIcon),
      iOS: darwin,
      macOS: darwin,
      linux: LinuxInitializationSettings(defaultActionName: linuxDefaultAction),
      windows: WindowsInitializationSettings(
        appName: appName,
        appUserModelId: windowsAppUserModelId,
        guid: windowsGuid,
        iconPath: windowsIconPath,
      ),
    );
    try {
      final ok = await _plugin.initialize(
        settings: settings,
        onDidReceiveNotificationResponse: _dispatch,
      );
      final launch = await _plugin.getNotificationAppLaunchDetails();
      final response = launch?.notificationResponse;
      if (launch?.didNotificationLaunchApp == true && response != null) {
        _pendingLaunch = response;
      }
      return ok ?? true;
    } catch (e) {
      debugPrint('VenireSystemNotifier init failed: $e');
      return false;
    }
  }

  String _androidIcon = '@mipmap/ic_launcher';
  NotificationResponse? _pendingLaunch;

  /// 请求通知权限（Android 13+ / iOS / macOS）。
  Future<bool> requestPermission() async {
    if (!await ensureInitialized()) return false;
    try {
      if (Platform.isAndroid) {
        return await _plugin
                .resolvePlatformSpecificImplementation<
                  AndroidFlutterLocalNotificationsPlugin
                >()
                ?.requestNotificationsPermission() ??
            false;
      }
      if (Platform.isIOS) {
        return await _plugin
                .resolvePlatformSpecificImplementation<
                  IOSFlutterLocalNotificationsPlugin
                >()
                ?.requestPermissions(alert: true, badge: true, sound: true) ??
            false;
      }
      if (Platform.isMacOS) {
        return await _plugin
                .resolvePlatformSpecificImplementation<
                  MacOSFlutterLocalNotificationsPlugin
                >()
                ?.requestPermissions(alert: true, badge: true, sound: true) ??
            false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  /// 按载荷前缀认领点击事件，例如 `ptilo.download`。
  void registerHandler(String prefix, VenireSystemNotificationHandler handler) {
    _handlers[prefix] = handler;
    final pending = _pendingLaunch;
    if (pending != null && (pending.payload ?? '').startsWith('$prefix|')) {
      _pendingLaunch = null;
      _dispatch(pending);
    }
  }

  void unregisterHandler(String prefix) => _handlers.remove(prefix);

  static String encodePayload(String prefix, String payload) =>
      '$prefix|$payload';

  void _dispatch(NotificationResponse response) {
    final raw = response.payload ?? '';
    final sep = raw.indexOf('|');
    if (sep <= 0) return;
    final handler = _handlers[raw.substring(0, sep)];
    if (handler == null) return;
    final actionId = response.actionId;
    unawaited(
      Future<void>.sync(
        () => handler(
          VenireSystemNotificationTap(
            payload: raw.substring(sep + 1),
            actionId: (actionId == null || actionId.isEmpty) ? null : actionId,
          ),
        ),
      ).catchError((Object e) {
        debugPrint('VenireSystemNotifier handler failed: $e');
      }),
    );
  }

  /// 由稳定键派生 31 位正整数通知 ID（FNV-1a）。
  static int stableId(String key) {
    var hash = 0x811c9dc5;
    for (final unit in key.codeUnits) {
      hash ^= unit;
      hash = (hash * 0x01000193) & 0xffffffff;
    }
    return hash & 0x7fffffff;
  }

  /// 发布或更新进度通知（静默、常驻，同一 [key] 复用同一条）。
  Future<void> showProgress({
    required String key,
    required String title,
    String? body,
    double? progress,
    VenireSystemNotificationChannel channel =
        VenireSystemNotificationChannel.downloadProgress,
    String? payload,
    List<VenireSystemNotificationAction> actions = const [],
  }) async {
    if (!await ensureInitialized()) return;
    // 进度条仅 Android 原生支持；桌面端只在完成时提醒，避免刷屏。
    if (!Platform.isAndroid) return;
    final value = progress?.clamp(0.0, 1.0);
    await _safeShow(
      id: stableId(key),
      title: title,
      body: body,
      payload: payload,
      details: NotificationDetails(
        android: AndroidNotificationDetails(
          channel.id,
          channel.name,
          channelDescription: channel.description,
          importance: Importance.low,
          priority: Priority.low,
          icon: _androidIcon,
          ongoing: true,
          onlyAlertOnce: true,
          autoCancel: false,
          showProgress: true,
          maxProgress: 100,
          progress: value == null ? 0 : (value * 100).round(),
          indeterminate: value == null,
          category: AndroidNotificationCategory.progress,
          actions: _androidActions(actions),
        ),
      ),
    );
  }

  /// 发布一次性结果通知（完成 / 失败）。会替换同 [key] 的进度通知。
  Future<void> showResult({
    required String key,
    required String title,
    String? body,
    VenireSystemNotificationChannel channel =
        VenireSystemNotificationChannel.downloadResult,
    String? payload,
    List<VenireSystemNotificationAction> actions = const [],
  }) async {
    if (!await ensureInitialized()) return;
    final darwin = DarwinNotificationDetails(
      presentAlert: true,
      presentSound: channel.highImportance,
    );
    await _safeShow(
      id: stableId(key),
      title: title,
      body: body,
      payload: payload,
      details: NotificationDetails(
        android: AndroidNotificationDetails(
          channel.id,
          channel.name,
          channelDescription: channel.description,
          importance: channel.highImportance
              ? Importance.high
              : Importance.defaultImportance,
          priority: channel.highImportance
              ? Priority.high
              : Priority.defaultPriority,
          icon: _androidIcon,
          autoCancel: true,
          actions: _androidActions(actions),
        ),
        iOS: darwin,
        macOS: darwin,
        linux: const LinuxNotificationDetails(),
        windows: const WindowsNotificationDetails(),
      ),
    );
  }

  Future<void> cancel(String key) async {
    if (!await ensureInitialized()) return;
    try {
      await _plugin.cancel(id: stableId(key));
    } catch (_) {}
  }

  List<AndroidNotificationAction>? _androidActions(
    List<VenireSystemNotificationAction> actions,
  ) {
    if (actions.isEmpty) return null;
    return [
      for (final a in actions)
        AndroidNotificationAction(
          a.id,
          a.label,
          showsUserInterface: a.opensApp,
          cancelNotification: true,
        ),
    ];
  }

  Future<void> _safeShow({
    required int id,
    required String title,
    required String? body,
    required String? payload,
    required NotificationDetails details,
  }) async {
    try {
      await _plugin.show(
        id: id,
        title: title,
        body: body,
        notificationDetails: details,
        payload: payload,
      );
    } catch (e) {
      debugPrint('VenireSystemNotifier show failed: $e');
    }
  }
}
