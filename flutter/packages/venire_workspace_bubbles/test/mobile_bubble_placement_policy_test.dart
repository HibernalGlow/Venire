import 'package:flutter_test/flutter_test.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

void main() {
  group('resolveMobileBubblePlacement (GAP-WS-001)', () {
    test('returns all false when no workspaces exist', () {
      for (final placement in MobileBubblePlacement.values) {
        for (final barState in BubbleBarVisualState.values) {
          final decision = resolveMobileBubblePlacement(
            isPhone: true,
            hasWorkspaces: false,
            placement: placement,
            barState: barState,
          );
          expect(decision.activeHostCount, 0);
          expect(decision.hideBottomDock, isFalse);
          expect(decision.showQuickReviewBottomBarBubble, isFalse);
        }
      }
    });

    test('enforces single-host non-duplication across all phone placements', () {
      for (final placement in MobileBubblePlacement.values) {
        for (final barState in BubbleBarVisualState.values) {
          for (final topBarCollapsed in [false, true]) {
            final decision = resolveMobileBubblePlacement(
              isPhone: true,
              hasWorkspaces: true,
              placement: placement,
              barState: barState,
              topBarCollapsed: topBarCollapsed,
            );
            expect(
              decision.activeHostCount,
              1,
              reason:
                  'placement=$placement barState=$barState topBarCollapsed=$topBarCollapsed',
            );
          }
        }
      }
    });

    test('IN_TOP_BAR expands in place without hiding bottom dock', () {
      final decision = resolveMobileBubblePlacement(
        isPhone: true,
        hasWorkspaces: true,
        placement: MobileBubblePlacement.inTopBar,
        barState: BubbleBarVisualState.expanded,
      );
      expect(decision.showInTopBar, isTrue);
      expect(decision.showInBottomDock, isFalse);
      expect(decision.showFloatingCapsule, isFalse);
      expect(decision.hideBottomDock, isFalse);
      expect(decision.showQuickReviewBottomBarBubble, isFalse);
    });

    test('IN_TOP_BAR falls back to floating capsule when top bar collapsed', () {
      final decision = resolveMobileBubblePlacement(
        isPhone: true,
        hasWorkspaces: true,
        placement: MobileBubblePlacement.inTopBar,
        barState: BubbleBarVisualState.expanded,
        topBarCollapsed: true,
      );
      expect(decision.showInTopBar, isFalse);
      expect(decision.showFloatingCapsule, isTrue);
      expect(decision.hideBottomDock, isTrue);
    });

    test('IN_BOTTOM_DOCK suppresses floating capsule and hides dock when expanded', () {
      final collapsed = resolveMobileBubblePlacement(
        isPhone: true,
        hasWorkspaces: true,
        placement: MobileBubblePlacement.inBottomDock,
        barState: BubbleBarVisualState.collapsed,
      );
      expect(collapsed.showInBottomDock, isTrue);
      expect(collapsed.showFloatingCapsule, isFalse);
      expect(collapsed.hideBottomDock, isFalse);
      expect(collapsed.showQuickReviewBottomBarBubble, isTrue);

      final expanded = resolveMobileBubblePlacement(
        isPhone: true,
        hasWorkspaces: true,
        placement: MobileBubblePlacement.inBottomDock,
        barState: BubbleBarVisualState.expanded,
      );
      expect(expanded.hideBottomDock, isTrue);
    });

    test('FLOATING_ABOVE_DOCK shows floating capsule and hides dock when expanded', () {
      final decision = resolveMobileBubblePlacement(
        isPhone: true,
        hasWorkspaces: true,
        placement: MobileBubblePlacement.floatingAboveDock,
        barState: BubbleBarVisualState.expanded,
      );
      expect(decision.showFloatingCapsule, isTrue);
      expect(decision.showInTopBar, isFalse);
      expect(decision.showInBottomDock, isFalse);
      expect(decision.hideBottomDock, isTrue);
      expect(decision.showQuickReviewBottomBarBubble, isTrue);
    });
  });
}
