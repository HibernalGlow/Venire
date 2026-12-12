import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_translation/venire_translation.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final messenger =
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
  tearDown(() {
    debugDefaultTargetPlatformOverride = null;
    messenger.setMockMethodCallHandler(AppleSystemTranslator.channel, null);
  });

  test('Apple tries translation directly even when the availability snapshot is stale', () async {
    debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
    final methods = <String>[];
    messenger.setMockMethodCallHandler(AppleSystemTranslator.channel, (
      call,
    ) async {
      methods.add(call.method);
      expect(call.arguments['source'], 'ja');
      expect(call.arguments['target'], 'zh-Hans');
      if (call.method == 'status') return {'status': 'supported'};
      expect(call.arguments['texts'], ['春', '海']);
      return {
        'texts': ['Spring', 'Sea'],
      };
    });
    final texts = await translateTextBatch(
      const AppleSystemTranslator().call,
      TranslationRequest(texts: ['春', '海'], source: 'ja', target: 'zh_CN'),
    );
    expect(texts, ['Spring', 'Sea']);
    expect(methods, ['translate']);
  });

  test(
    'Apple retries a transient notInstalled error with the same languages',
    () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      var attempts = 0;
      messenger.setMockMethodCallHandler(AppleSystemTranslator.channel, (
        call,
      ) async {
        expect(call.method, 'translate');
        expect(call.arguments['target'], 'zh-Hant');
        if (++attempts == 1) throw PlatformException(code: 'notInstalled');
        return {
          'texts': ['春天'],
        };
      });
      expect(
        await const AppleSystemTranslator().call(
          TranslationRequest(texts: ['春'], source: 'ja', target: 'zh-Hant-TW'),
        ),
        ['春天'],
      );
      expect(attempts, 2);
    },
  );

  for (final (code, reason, attemptCount) in [
    ('notInstalled', TranslationFailure.needsLanguagePack, 2),
    ('unsupported', TranslationFailure.unsupported, 1),
    ('unavailable', TranslationFailure.unavailable, 1),
  ]) {
    test('Apple reports $code after $attemptCount native attempts', () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      var attempts = 0;
      messenger.setMockMethodCallHandler(AppleSystemTranslator.channel, (
        call,
      ) async {
        expect(call.method, 'translate');
        attempts++;
        throw PlatformException(code: code);
      });
      await expectLater(
        const AppleSystemTranslator().call(
          TranslationRequest(texts: ['春'], source: 'ja', target: 'zh-TW'),
        ),
        throwsA(
          isA<TranslationException>().having(
            (error) => error.reason,
            'reason',
            reason,
          ),
        ),
      );
      expect(attempts, attemptCount);
    });
  }

  test(
    'Apple does not treat unrelated native failures as a missing language pack',
    () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      messenger.setMockMethodCallHandler(AppleSystemTranslator.channel, (
        call,
      ) async {
        expect(call.method, 'translate');
        throw PlatformException(code: 'translate');
      });
      await expectLater(
        const AppleSystemTranslator().call(
          TranslationRequest(texts: ['春'], source: 'ja', target: 'zh-CN'),
        ),
        throwsA(
          isA<PlatformException>().having((e) => e.code, 'code', 'translate'),
        ),
      );
    },
  );

  test('the shared contract rejects missing or blank nonempty slots', () async {
    final request = TranslationRequest(texts: ['one', 'two'], target: 'ja');
    for (final invalid in [
      ['one'],
      ['one', ' '],
    ]) {
      await expectLater(
        translateTextBatch((_) async => invalid, request),
        throwsA(isA<TranslationException>()),
      );
    }
  });
}
