// vendor/ptilo/flutter/lib/workspace/ptilo_workspace_sites.dart
import { Text, View, type JSX } from "nsh";
import { Badge, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";

export interface PtiloWorkspaceSiteShellProps {
  readonly title?: string;
  readonly badgeLabel?: string;
  readonly children?: JSX.Element;
  readonly onBack?: () => void;
  readonly testID?: string;
}

export function Tree__PtiloWorkspaceSites__buildWorkspace(
  props: PtiloWorkspaceSiteShellProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      testID={props.testID ?? "ptilo-workspace-sites-root"}
      style={{ flex: 1, backgroundColor: c().surface }}
    >
      {props.children}
    </View>
  );
}

export function Tree__PtiloWorkspaceSites__buildWorkspaceBody(
  props: PtiloWorkspaceSiteShellProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View style={{ flex: 1, backgroundColor: c().surface }}>
      {props.title ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 14,
            paddingVertical: 10,
          }}
        >
          <Text
            style={{
              fontSize: 15,
              fontWeight: "800",
              color: c().onSurface,
            }}
          >
            {props.title}
          </Text>
          {props.badgeLabel ? (
            <Badge
              inline
              label={props.badgeLabel}
              containerColor="secondaryContainer"
              contentColor="onSecondaryContainer"
            />
          ) : null}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>{props.children}</View>
    </View>
  );
}

export function Tree__PtiloWorkspaceSites__wrapStandaloneSite(
  props: PtiloWorkspaceSiteShellProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      testID={props.testID ?? "ptilo-standalone-site-wrap"}
      style={{ flex: 1, backgroundColor: c().surface }}
    >
      {props.children}
    </View>
  );
}

export function Tree__PtiloWorkspaceSites__buildStandaloneSiteShell(
  props: PtiloWorkspaceSiteShellProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      testID={props.testID ?? "ptilo-standalone-site-shell"}
      style={{ flex: 1, flexDirection: "column", backgroundColor: c().surface }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
          paddingHorizontal: 12,
          paddingVertical: 8,
          backgroundColor: c().surfaceContainerLow,
        }}
      >
        {props.onBack ? (
          <IconButton
            testID="standalone-site-back"
            variant="tonal"
            size="extraSmall"
            shape="round"
            accessibilityLabel="返回工作空间"
            onPress={props.onBack}
          >
            <VenireGlyph
              name="arrowBack"
              size={15}
              color={() => c().onSurface}
            />
          </IconButton>
        ) : null}
        <Text
          style={{
            flex: 1,
            fontSize: 14,
            fontWeight: "700",
            color: c().onSurface,
          }}
        >
          {props.title ?? "独立站点"}
        </Text>
      </View>
      <View style={{ flex: 1 }}>{props.children}</View>
    </View>
  );
}

export function Tree__PtiloWorkspaceSites__buildStandaloneSettingsView(
  props: PtiloWorkspaceSiteShellProps,
) {
  return (
    <Tree__PtiloWorkspaceSites__buildStandaloneSiteShell
      {...props}
      title={props.title ?? "站点设置"}
      testID={props.testID ?? "ptilo-standalone-settings-view"}
    />
  );
}

export function Tree__PtiloWorkspaceSites__buildStandaloneBubbleStage(
  props: PtiloWorkspaceSiteShellProps,
) {
  return (
    <Card variant="elevated" radius={20} containerColor="surfaceContainerLow">
      <View
        testID={props.testID ?? "ptilo-standalone-bubble-stage"}
        style={{ flex: 1, padding: 8 }}
      >
        {props.children}
      </View>
    </Card>
  );
}

export function Tree__PtiloWorkspaceSites__telegramSite(
  props: PtiloWorkspaceSiteShellProps,
) {
  return (
    <Tree__PtiloWorkspaceSites__buildStandaloneSiteShell
      {...props}
      title={props.title ?? "Telegram"}
      testID={props.testID ?? "ptilo-standalone-telegram"}
    />
  );
}

export function Tree__PtiloWorkspaceSites__xSite(
  props: PtiloWorkspaceSiteShellProps,
) {
  return (
    <Tree__PtiloWorkspaceSites__buildStandaloneSiteShell
      {...props}
      title={props.title ?? "X"}
      testID={props.testID ?? "ptilo-standalone-x"}
    />
  );
}

export function Tree__StandaloneSettingsBackGuardState_build(
  props: PtiloWorkspaceSiteShellProps,
) {
  return (
    <View
      testID={props.testID ?? "ptilo-standalone-settings-back-guard"}
      style={{ flex: 1 }}
    >
      {props.children}
    </View>
  );
}
