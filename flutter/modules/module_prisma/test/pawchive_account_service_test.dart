import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/module_prisma.dart';

final class _Fake implements PawchiveAccountTransport {
  _Fake(this.handler);
  final PawchiveRawResponse Function(String, Uri, Map<String, String>?) handler;
  final calls = <(String, Uri, Map<String, String>, Map<String, String>?)>[];

  @override
  Future<PawchiveRawResponse> send(
    String method,
    Uri uri, {
    Map<String, String> headers = const {},
    Map<String, String>? form,
  }) async {
    calls.add((method, uri, headers, form));
    return handler(method, uri, form);
  }
}

String _session(String payload) =>
    '${base64Url.encode(utf8.encode(payload)).replaceAll('=', '')}.sig.mac';

final _favs = jsonEncode([
  {'id': '11', 'service': 'patreon', 'name': 'River', 'favorited': 7},
  {'id': '', 'service': 'fanbox'},
  {'id': '22', 'service': 'fanbox', 'count': '3', 'updated': '2026-01-02'},
]);

void main() {
  test('normalizeCookie strips prefix and attributes', () {
    expect(
      PawchiveAccountService.normalizeCookie(' session=abc.def; Path=/ '),
      'abc.def',
    );
  });

  test(
    'credential login extracts session and verifies via favorites',
    () async {
      final good = _session('{"_user_id":"1"}');
      final t = _Fake((m, uri, form) {
        if (m == 'POST') {
          return PawchiveRawResponse(
            statusCode: 302,
            headers: {
              'set-cookie': ['session=$good; HttpOnly; Path=/'],
              'location': ['/artists'],
            },
          );
        }
        return PawchiveRawResponse(statusCode: 200, body: _favs);
      });
      final s = await PawchiveAccountService(transport: t)
          .loginWithCredentials(username: ' River ', password: ' pw ');
      expect(s.cookie, good);
      expect(s.accountId, 'river');
      expect(t.calls.first.$4, {
        'username': 'River',
        'password': ' pw ',
        'location': '/artists',
      });
      expect(t.calls.last.$3['Cookie'], 'session=$good');
      expect(t.calls.last.$2.queryParameters['type'], 'artist');
      expect(s.favorites.map((f) => f.pairKey), ['patreon:11', 'fanbox:22']);
      expect(s.favorites.first.postCount, 7);
      expect(s.favorites.last.postCount, 3);
      expect(
        s.favorites.first.avatarUrl,
        'https://pawchive.pw/icons/patreon/11',
      );
    },
  );

  test('flash in session or redirect to login means bad password', () async {
    for (final (cookie, loc) in [
      (
        _session(
          '{"_flashes":[["error","Username or password is incorrect"]]}',
        ),
        '/artists',
      ),
      (_session('{}'), '/account/login'),
    ]) {
      final t = _Fake(
        (_, _, _) => PawchiveRawResponse(
          statusCode: 302,
          headers: {
            'set-cookie': ['session=$cookie'],
            'location': [loc],
          },
        ),
      );
      await expectLater(
        PawchiveAccountService(transport: t)
            .loginWithCredentials(username: 'a', password: 'b'),
        throwsA(
          isA<PawchiveAccountException>().having(
            (e) => e.kind,
            'kind',
            PawchiveAccountError.invalidCredentials,
          ),
        ),
      );
      expect(t.calls, hasLength(1));
    }
  });

  test('cookie login maps 401 to sessionExpired', () async {
    final t = _Fake((_, _, _) => const PawchiveRawResponse(statusCode: 401));
    await expectLater(
      PawchiveAccountService(transport: t).loginWithCookie(cookie: 'x'),
      throwsA(
        isA<PawchiveAccountException>().having(
          (e) => e.kind,
          'kind',
          PawchiveAccountError.sessionExpired,
        ),
      ),
    );
  });

  test(
    'only a favorites list confirms a session, including an empty list',
    () async {
      for (final body in ['<html>Login</html>', '{"error":"unauthorized"}']) {
        final site = _Fake(
          (_, _, _) => PawchiveRawResponse(statusCode: 200, body: body),
        );
        await expectLater(
          PawchiveAccountService(transport: site).loginWithCookie(cookie: 'x'),
          throwsA(
            isA<PawchiveAccountException>().having(
              (e) => e.kind,
              'kind',
              PawchiveAccountError.server,
            ),
          ),
        );
      }
      final site = _Fake(
        (_, _, _) => const PawchiveRawResponse(statusCode: 200, body: '[]'),
      );
      final session = await PawchiveAccountService(transport: site)
          .loginWithCookie(cookie: 'x');
      expect(session.favorites, isEmpty);
    },
  );

  test('pushMissing only favorites creators absent remotely', () async {
    final t = _Fake(
      (m, _, _) => m == 'GET'
          ? PawchiveRawResponse(statusCode: 200, body: _favs)
          : const PawchiveRawResponse(statusCode: 204),
    );
    final n = await PawchiveAccountService(transport: t).pushMissing(
      cookie: 'c',
      local: [
        (service: 'Patreon', id: '11'),
        (service: 'fanbox', id: '99'),
        (service: 'fanbox', id: '99'),
      ],
    );
    expect(n, 1);
    final posts = t.calls.where((c) => c.$1 == 'POST').toList();
    expect(posts.single.$2.path, '/api/v1/favorites/creator/fanbox/99');
  });
}
