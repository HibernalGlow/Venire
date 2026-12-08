import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_diagnostics/venire_diagnostics.dart';

void main() {
  test('VenireLogSanitizer redacts tokens, cookies and passwords', () {
    final cleaned = VenireLogSanitizer.sanitize(
      'GET /v1?access_token=abc123&ok=1 Authorization: Bearer xyz.999 "refreshToken":"secret_ref"',
    );
    expect(cleaned, contains('access_token=<redacted>&ok=1'));
    expect(cleaned, contains('Authorization: <redacted>'));
    expect(cleaned, contains('"refreshToken":"<redacted>"'));
    expect(cleaned, isNot(contains('abc123')));
    expect(cleaned, isNot(contains('secret_ref')));
  });

  test('VenireLogHub merges Rust and Flutter logs and builds feedback bundle', () async {
    final hub = VenireLogHub.instance;
    await hub.clearAll();
    hub.record('flutter startup ok', tag: 'boot');
    hub.recordRpc(
      method: 'bookmark.add',
      durationMs: 420,
      ok: false,
      errorCode: 'VENDOR_PIXIV_ERROR',
      errorMessage: '400 Bad Request',
    );
    hub.registerRustLogProvider(
      fetcher: () async => [
        VenireLogEntry(
          id: 'rs_1',
          timestamp: DateTime.now(),
          level: VenireLogLevel.error,
          source: VenireLogSource.rust,
          tag: 'rpc',
          message: 'recommendation_bookmark failed (400)',
          durationMs: 418,
        ),
      ],
    );
    final synced = await hub.syncRustLogs();
    expect(synced, 1);
    expect(hub.entries.value.any((e) => e.source == VenireLogSource.rust), isTrue);
    expect(hub.entries.value.any((e) => e.source == VenireLogSource.rpc), isTrue);

    final bundle = hub.buildFeedbackBundle(
      title: '推荐历史操作失败',
      error: '400 Bad Request',
    );
    expect(bundle, contains('推荐历史操作失败'));
    expect(bundle, contains('recommendation_bookmark failed'));
    expect(bundle, contains('bookmark.add'));
  });

  testWidgets('VenireDiagnosticsCenterView switches tabs and shows error feedback', (
    tester,
  ) async {
    VenirePerformanceMonitor.instance.recordNetworkRequest(
      target: 'bookmark.add',
      method: 'RPC',
      durationMs: 1800,
      isError: true,
      statusLabel: '400',
    );
    await VenirePerformanceMonitor.instance.sampleNow();

    await tester.pumpWidget(
      MaterialApp(
        home: VenireScreenshotHost(
          child: Scaffold(
            body: Builder(
              builder: (context) => Column(
                children: [
                  ElevatedButton(
                    key: const ValueKey('trigger_err'),
                    onPressed: () {
                      VenireErrorFeedback.showErrorSnackBar(
                        context,
                        title: '推荐历史操作失败',
                        error: StateError('400 Bad Request'),
                      );
                    },
                    child: const Text('Trigger'),
                  ),
                  const Expanded(
                    child: VenireDiagnosticsCenterView(appName: 'Ptilo'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pump();

    expect(find.text('调试与性能监控中心'), findsOneWidget);
    expect(find.byKey(const ValueKey('diag_one_click_copy_logs_btn')), findsOneWidget);
    expect(find.byKey(const ValueKey('diag_one_click_screenshot_btn')), findsOneWidget);

    await tester.tap(find.text('Rust + Flutter 日志'));
    await tester.pump();
    expect(find.byKey(const ValueKey('diag_log_search_input')), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('trigger_err')));
    await tester.pump();
    expect(find.text('日志/截图'), findsOneWidget);
  });
}
