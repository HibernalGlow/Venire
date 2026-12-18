import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_media_player/venire_media_player.dart';

class _PortalProbe extends StatefulWidget {
  const _PortalProbe({super.key});

  @override
  State<_PortalProbe> createState() => _PortalProbeState();
}

class _PortalProbeState extends State<_PortalProbe> {
  @override
  Widget build(BuildContext context) => const SizedBox.expand();
}

void main() {
  testWidgets('portal keeps one video widget while its visible slot changes', (
    tester,
  ) async {
    final portal = VideoSurfacePortalController(
      mediaIdentity: 'https://cdn.example.invalid/portal.mp4',
    );
    addTearDown(portal.dispose);
    final location = ValueNotifier<bool>(false);
    addTearDown(location.dispose);
    final childKey = GlobalKey();
    final child = _PortalProbe(key: childKey);

    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: SizedBox(
          width: 600,
          height: 600,
          child: ValueListenableBuilder<bool>(
            valueListenable: location,
            builder: (context, inReader, _) => Column(
              children: [
                Expanded(
                  child: VideoSurfacePortal(controller: portal, child: child),
                ),
                if (inReader)
                  Expanded(
                    child: VideoSurfacePortalSlot(
                      controller: portal,
                      fallback: const SizedBox.shrink(),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump();

    final originalState = childKey.currentState;
    expect(originalState, isNotNull);
    expect(portal.isAvailable, isTrue);

    location.value = true;
    await tester.pump();
    await tester.pump();

    expect(childKey.currentState, same(originalState));
    expect(find.byType(VideoSurfacePortalSlot), findsOneWidget);
    expect(portal.isAvailable, isTrue);

    location.value = false;
    await tester.pump();
    await tester.pump();
    expect(find.byType(VideoSurfacePortalSlot), findsNothing);
  });
}
