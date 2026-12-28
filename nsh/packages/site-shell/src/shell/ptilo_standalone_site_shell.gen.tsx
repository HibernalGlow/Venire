// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_standalone_site_shell.dart
import { Scroll, Text, View, type Accessor, type JSX } from "nsh";
import { Button, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { resolveMobileBottomPadding } from "../../../venire-ui/src/components/mobile/VenireEnergyFloatingDock";
import { usePtiloBottomDockSuppression } from "./ptilo_bottom_dock_suppression.gen";

export interface PtiloStandaloneNavItem {
  readonly id: string;
  readonly label: string;
  readonly accessibilityLabel?: string;
  readonly badgeText?: string;
}

export interface PtiloStandaloneSiteShellProps {
  readonly siteTitle?: string;
  readonly navItems?: readonly PtiloStandaloneNavItem[];
  readonly activeNavId?: string;
  readonly isCompact?: boolean;
  readonly safeAreaBottom?: number | Accessor<number>;
  readonly dockSuppressed?: boolean;
  readonly onSelectNav?: (navId: string) => void;
  readonly children?: JSX.Element;
}

export function Tree_PtiloStandaloneSiteShell__buildNavigation(
  props: PtiloStandaloneSiteShellProps = {},
) {
  const themeState = useVenireExpressiveTheme();
  const items = () => props.navItems ?? [];
  const activeId = () => props.activeNavId ?? items()[0]?.id ?? "";

  if (props.isCompact) {
    return (
      <Card
        testID="standalone-shell-mobile-dock"
        variant="filled"
        shape="extraLarge"
        containerColor="surfaceContainerHigh"
      >
        <Scroll horizontal={true}>
          <View
            class="flex-row items-center justify-center"
            style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 6 }}
          >
            {items().map((item) => {
              const selected = item.id === activeId();
              return (
                <Button
                  testID={`standalone-nav-${item.id}`}
                  variant={selected ? "tonal" : "text"}
                  size="extraSmall"
                  shape="round"
                  accessibilityLabel={item.accessibilityLabel ?? item.label}
                  label={item.label}
                  onPress={() => props.onSelectNav?.(item.id)}
                />
              );
            })}
          </View>
        </Scroll>
      </Card>
    );
  }

  return (
    <View
      testID="standalone-shell-sidebar"
      style={{
        width: 212,
        padding: 12,
        gap: 6,
        backgroundColor: themeState().colors.surfaceContainerLow,
      }}
    >
      {props.siteTitle ? (
        <Text
          style={{
            fontSize: 15,
            fontWeight: "800",
            color: themeState().colors.onSurface,
            paddingHorizontal: 8,
            paddingVertical: 6,
          }}
        >
          {props.siteTitle}
        </Text>
      ) : null}
      <Divider />
      <View class="flex-col" style={{ gap: 4, paddingTop: 6 }}>
        {items().map((item) => {
          const selected = item.id === activeId();
          return (
            <Button
              testID={`standalone-nav-${item.id}`}
              variant={selected ? "tonal" : "text"}
              size="small"
              shape="round"
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              label={item.badgeText ? `${item.label} · ${item.badgeText}` : item.label}
              onPress={() => props.onSelectNav?.(item.id)}
            />
          );
        })}
      </View>
    </View>
  );
}

export function Tree__StandalonePhoneBottomDockScaffoldState_build(
  props: PtiloStandaloneSiteShellProps = {},
) {
  const themeState = useVenireExpressiveTheme();
  const suppression = usePtiloBottomDockSuppression();
  const dockHidden = () => Boolean(props.dockSuppressed) || Boolean(suppression?.isSuppressed());

  return (
    <View
      testID="standalone-phone-dock-scaffold"
      style={{
        flex: 1,
        position: "relative",
        backgroundColor: themeState().colors.surface,
      }}
    >
      <View
        style={{
          flex: 1,
          paddingBottom: dockHidden() ? 0 : resolveMobileBottomPadding(props.safeAreaBottom),
        }}
      >
        {props.children}
      </View>
      {!dockHidden() && (props.navItems?.length ?? 0) > 0 ? (
        <View
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: 16,
          }}
        >
          <Tree_PtiloStandaloneSiteShell__buildNavigation {...props} isCompact={true} />
        </View>
      ) : null}
    </View>
  );
}

export function Tree_PtiloStandaloneSiteShell_build(props: PtiloStandaloneSiteShellProps = {}) {
  const themeState = useVenireExpressiveTheme();
  if (props.isCompact) {
    return <Tree__StandalonePhoneBottomDockScaffoldState_build {...props} />;
  }
  return (
    <View
      testID="ptilo-standalone-site-shell"
      class="flex-row"
      style={{ flex: 1, backgroundColor: themeState().colors.surface }}
    >
      <Tree_PtiloStandaloneSiteShell__buildNavigation {...props} isCompact={false} />
      <View style={{ width: 1, backgroundColor: themeState().colors.outlineVariant }} />
      <View style={{ flex: 1, minWidth: 0 }}>{props.children}</View>
    </View>
  );
}
