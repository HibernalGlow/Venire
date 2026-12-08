import 'package:flutter/foundation.dart';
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

  test(
    'Apple reuses the Rossi channel and normalizes the target script',
    () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      final methods = <String>[];
      messenger.setMockMethodCallHandler(AppleSystemTranslator.channel, (
        call,
      ) async {
        methods.add(call.method);
        expect(call.arguments['source'], 'ja');
        expect(call.arguments['target'], 'zh-Hans');
        if (call.method == 'status') return {'status': 'installed'};
        expect(call.arguments['texts'], ['春', '海']);
        return {
          'texts': ['Spring', 'Sea'],
        };
      });
      final texts = await translateTextBatch(
        const AppleSystemTranslator().call,
        TranslationRequest(texts: ['春', '海'], source: 'ja', target: 'zh-CN'),
      );
      expect(texts, ['Spring', 'Sea']);
      expect(methods, ['status', 'translate']);
    },
  );

  test(
    'Apple needs a language pack and does not invoke translate when absent',
    () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      messenger.setMockMethodCallHandler(AppleSystemTranslator.channel, (
        call,
      ) async {
        expect(call.method, 'status');
        expect(call.arguments['target'], 'zh-Hant');
        return {'status': 'supported'};
      });
      await expectLater(
        const AppleSystemTranslator().call(
          TranslationRequest(texts: ['春'], source: 'ja', target: 'zh-TW'),
        ),
        throwsA(
          isA<TranslationException>().having(
            (error) => error.reason,
            'reason',
            TranslationFailure.needsLanguagePack,
          ),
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
