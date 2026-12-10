import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  const request = VenireCreatorPageRequest(
    providerId: 'host_test_provider',
    service: 'patreon',
    creatorId: '42',
    name: 'Creator',
  );

  tearDown(() => VenireCreatorPageHost.unregister(request.providerId));

  testWidgets('returns null and canBuild is false when nothing is registered', (
    tester,
  ) async {
    late BuildContext ctx;
    await tester.pumpWidget(
      Builder(
        builder: (c) {
          ctx = c;
          return const SizedBox.shrink();
        },
      ),
    );
    expect(VenireCreatorPageHost.canBuild(request.providerId), isFalse);
    expect(VenireCreatorPageHost.build(ctx, request), isNull);
  });

  testWidgets('builds the registered page and passes the request through', (
    tester,
  ) async {
    VenireCreatorPageRequest? seen;
    VenireCreatorPageHost.register(request.providerId, (context, req) {
      seen = req;
      return const SizedBox(key: ValueKey('hosted_creator_page'));
    });
    late BuildContext ctx;
    await tester.pumpWidget(
      Builder(
        builder: (c) {
          ctx = c;
          return const SizedBox.shrink();
        },
      ),
    );
    expect(VenireCreatorPageHost.canBuild(request.providerId), isTrue);
    final page = VenireCreatorPageHost.build(ctx, request);
    expect(page, isA<SizedBox>());
    expect(seen?.service, 'patreon');
    expect(seen?.creatorId, '42');
    expect(seen?.name, 'Creator');
  });

  testWidgets('returns null when the builder declines the request', (
    tester,
  ) async {
    VenireCreatorPageHost.register(request.providerId, (_, _) => null);
    late BuildContext ctx;
    await tester.pumpWidget(
      Builder(
        builder: (c) {
          ctx = c;
          return const SizedBox.shrink();
        },
      ),
    );
    expect(VenireCreatorPageHost.canBuild(request.providerId), isTrue);
    expect(VenireCreatorPageHost.build(ctx, request), isNull);
  });

  testWidgets('unregister removes the builder', (tester) async {
    VenireCreatorPageHost.register(
      request.providerId,
      (_, _) => const SizedBox.shrink(),
    );
    VenireCreatorPageHost.unregister(request.providerId);
    expect(VenireCreatorPageHost.canBuild(request.providerId), isFalse);
  });
}
