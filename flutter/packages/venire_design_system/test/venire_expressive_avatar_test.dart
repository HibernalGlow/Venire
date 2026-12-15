import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

void main() {
  Widget wrap(VenireShapeConfig config, Widget child) => MaterialApp(
    home: VenireShapeScope(
      config: config,
      child: Scaffold(body: Center(child: child)),
    ),
  );

  testWidgets('uses semantic default shape in FIXED mode and rotates onLaunch/periodic', (
    tester,
  ) async {
    // 1. FIXED mode keeps semantic default per kind (group -> cookie9Sided)
    await tester.pumpWidget(
      wrap(
        const VenireShapeConfig(
          morphEnabled: true,
          randomTrigger: VenireShapeRandomTrigger.fixed,
          fixedHeroPreset: VenireShapePreset.flower,
        ),
        const VenireExpressiveAvatar(
          label: 'Compose Devs',
          kind: VenireAvatarKind.group,
          seed: 7,
        ),
      ),
    );
    var box = tester.widget<M3EShapeContainer>(find.byType(M3EShapeContainer));
    expect(box.kind, M3EShapeKind.cookie9Sided);

    // 2. ON_LAUNCH mode rotates with launchSeed + seed
    await tester.pumpWidget(
      wrap(
        const VenireShapeConfig(
          morphEnabled: true,
          randomTrigger: VenireShapeRandomTrigger.onLaunch,
          launchSeed: 2,
        ),
        const VenireExpressiveAvatar(
          label: 'Compose Devs',
          kind: VenireAvatarKind.group,
          seed: 1,
        ),
      ),
    );
    box = tester.widget<M3EShapeContainer>(find.byType(M3EShapeContainer));
    // cookie9Sided (index 1) + launchSeed(2) + seed(1) = index 4 -> flower
    expect(box.kind, M3EShapeKind.flower);

    // 3. PERIODIC mode advances with periodicTick
    await tester.pumpWidget(
      wrap(
        const VenireShapeConfig(
          morphEnabled: true,
          randomTrigger: VenireShapeRandomTrigger.periodic,
          launchSeed: 2,
          periodicTick: 1,
        ),
        const VenireExpressiveAvatar(
          label: 'Compose Devs',
          kind: VenireAvatarKind.group,
          seed: 1,
        ),
      ),
    );
    box = tester.widget<M3EShapeContainer>(find.byType(M3EShapeContainer));
    // index 4 + periodicTick(1) = index 5 -> softBurst
    expect(box.kind, M3EShapeKind.softBurst);

    // 4. morphEnabled: false disables expressive clipping
    await tester.pumpWidget(
      wrap(
        const VenireShapeConfig(morphEnabled: false),
        const VenireExpressiveAvatar(
          label: 'Compose Devs',
          kind: VenireAvatarKind.group,
          seed: 1,
        ),
      ),
    );
    expect(find.byType(M3EShapeContainer), findsNothing);
  });
}
