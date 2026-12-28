// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher.dart (R44).
// Preserves all 14 legacy `Tree_*` exports while exposing typed workspace switcher components.

import { context, signal, Text, View, type Accessor } from "nsh";
import {
  Badge,
  Button,
  Card,
  Divider,
  Icon,
  IconButton,
} from "nsh-m3";
import { CHECK_CIRCLE, CLOSE, LAYERS, SETTINGS } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { PtiloSiteLogoMark } from "./ptilo_site_logo.gen";

export interface PtiloWorkspaceItem {
  readonly id: string;
  readonly siteKey: string;
  readonly name: string;
  readonly subtitle?: string;
  readonly enabled?: boolean;
  readonly badge?: string;
}

export interface PtiloWorkspaceSwitcherState {
  readonly activeId: string;
  readonly workspaces: readonly PtiloWorkspaceItem[];
  readonly onSelect: (id: string) => void;
}

const WorkspaceSwitcherContext = context<Accessor<PtiloWorkspaceSwitcherState | null>>(
  () => null,
);
const WorkspaceEntryContext = context<Accessor<boolean>>(() => true);

export function buildPtiloSidebarWorkspaceConfig(
  workspaces: readonly PtiloWorkspaceItem[] = [],
  activeId = "pixiv",
) {
  return {
    activeId,
    workspaces: workspaces.filter((w) => w.enabled !== false),
  };
}

export function PtiloActiveLogo(props: {
  readonly siteKey?: string;
  readonly size?: number;
}) {
  return <PtiloSiteLogoMark siteKey={props.siteKey ?? "pixiv"} size={props.size ?? 22} />;
}

export function PtiloMobileWorkspacePill(props: {
  readonly activeWorkspace?: PtiloWorkspaceItem;
  readonly onPress?: () => void;
  readonly testID?: string;
}) {
  const theme = useVenireExpressiveTheme();
  const ws = () => props.activeWorkspace;
  return (
    <View
      testID={props.testID ?? "ptilo-mobile-workspace-pill"}
      role="button"
      accessibilityLabel={`切换工作区：${ws()?.name ?? "Pixiv"}`}
      onPress={props.onPress}
      style={{
        height: 36,
        paddingHorizontal: 10,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        backgroundColor: theme().colors.surfaceContainerHigh,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
      }}
    >
      <PtiloActiveLogo siteKey={ws()?.siteKey ?? "pixiv"} size={20} />
      <Text
        style={{
          fontSize: 12,
          fontWeight: "700",
          color: theme().colors.onSurface,
          textOverflow: "ellipsis",
        }}
      >
        {ws()?.name ?? "Pixiv"}
      </Text>
      <Icon source={LAYERS} size={14} color="onSurfaceVariant" />
    </View>
  );
}

export function PtiloWorkspaceTitleAnchor(props: {
  readonly title?: string;
  readonly siteKey?: string;
  readonly onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role={props.onPress ? "button" : undefined}
      accessibilityLabel={props.title ?? "工作区"}
      onPress={props.onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0, flexShrink: 1 }}
    >
      <PtiloActiveLogo siteKey={props.siteKey ?? "pixiv"} size={24} />
      <Text
        style={{
          fontSize: 16,
          fontWeight: "800",
          color: theme().colors.onSurface,
          textOverflow: "ellipsis",
          flexShrink: 1,
        }}
      >
        {props.title ?? "Pixiv"}
      </Text>
    </View>
  );
}

export function PtiloWorkspaceRow(props: {
  readonly workspace?: PtiloWorkspaceItem;
  readonly active?: boolean;
  readonly onSelect?: () => void;
  readonly onToggleEnabled?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const ws = () => props.workspace;
  if (!ws()) return null;

  return (
    <View
      testID={`ptilo-workspace-row-${ws()!.id}`}
      role="button"
      accessibilityLabel={ws()!.name}
      onPress={props.onSelect}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: props.active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerLowest,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0, flexShrink: 1 }}>
        <PtiloActiveLogo siteKey={ws()!.siteKey} size={22} />
        <View style={{ minWidth: 0, flexShrink: 1 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: props.active ? "800" : "600",
              color: props.active
                ? theme().colors.onSecondaryContainer
                : theme().colors.onSurface,
              textOverflow: "ellipsis",
            }}
          >
            {ws()!.name}
          </Text>
          {ws()!.subtitle ? (
            <Text
              style={{
                fontSize: 11,
                color: theme().colors.onSurfaceVariant,
                textOverflow: "ellipsis",
              }}
            >
              {ws()!.subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 }}>
        {ws()!.badge ? <Badge label={ws()!.badge!} /> : null}
        {props.active ? (
          <Icon source={CHECK_CIRCLE} size={18} color="primary" />
        ) : props.onToggleEnabled ? (
          <Button
            variant="text"
            size="small"
            label={ws()!.enabled === false ? "启用" : "停用"}
            onPress={props.onToggleEnabled}
          />
        ) : null}
      </View>
    </View>
  );
}

export function PtiloWorkspaceSwitcherAnchor(props: {
  readonly workspaces?: readonly PtiloWorkspaceItem[];
  readonly activeId?: string;
  readonly onSelect?: (id: string) => void;
  readonly onOpenManager?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const open = signal(false);
  const list = () => props.workspaces ?? [];
  const active = () => list().find((w) => w.id === props.activeId) ?? list()[0];

  return (
    <View style={{ gap: 6 }}>
      <PtiloMobileWorkspacePill
        activeWorkspace={active()}
        onPress={() => open.set(!open())}
      />
      {open() ? (
        <Card
          testID="ptilo-workspace-popover"
          variant="outlined"
          style={{ padding: 10, gap: 6, backgroundColor: theme().colors.surfaceContainerLow }}
        >
          {list().map((ws) => (
            <PtiloWorkspaceRow
              workspace={ws}
              active={ws.id === active()?.id}
              onSelect={() => {
                props.onSelect?.(ws.id);
                open.set(false);
              }}
            />
          ))}
          {props.onOpenManager ? (
            <>
              <Divider orientation="horizontal" color="outlineVariant" />
              <Button
                variant="tonal"
                size="small"
                label="管理工作区"
                onPress={() => {
                  open.set(false);
                  props.onOpenManager?.();
                }}
              />
            </>
          ) : null}
        </Card>
      ) : null}
    </View>
  );
}

export function PtiloSettingsWorkspaceCard(props: {
  readonly workspaces?: readonly PtiloWorkspaceItem[];
  readonly activeId?: string;
  readonly onSelect?: (id: string) => void;
  readonly onToggleEnabled?: (id: string) => void;
  readonly onOpenManager?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const list = () => props.workspaces ?? [];
  return (
    <Card variant="outlined" style={{ padding: 14, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 15, fontWeight: "800", color: theme().colors.onSurface }}>
          站点工作区
        </Text>
        {props.onOpenManager ? (
          <IconButton accessibilityLabel="管理工作区" variant="tonal" size="small" onPress={props.onOpenManager}>
            <Icon source={SETTINGS} size={16} color="onSecondaryContainer" />
          </IconButton>
        ) : null}
      </View>
      <View style={{ gap: 6 }}>
        {list().map((ws) => (
          <PtiloWorkspaceRow
            workspace={ws}
            active={ws.id === props.activeId}
            onSelect={() => props.onSelect?.(ws.id)}
            onToggleEnabled={props.onToggleEnabled ? () => props.onToggleEnabled?.(ws.id) : undefined}
          />
        ))}
      </View>
    </Card>
  );
}

export function PtiloWorkspaceManagerDialog(props: {
  readonly workspaces?: readonly PtiloWorkspaceItem[];
  readonly activeId?: string;
  readonly onSelect?: (id: string) => void;
  readonly onToggleEnabled?: (id: string) => void;
  readonly onClose?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const list = () => props.workspaces ?? [];
  return (
    <Card
      testID="ptilo-workspace-manager-dialog"
      variant="outlined"
      style={{ padding: 14, gap: 10, backgroundColor: theme().colors.surfaceContainerLow }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 16, fontWeight: "800", color: theme().colors.onSurface }}>
          管理站点工作区
        </Text>
        {props.onClose ? (
          <IconButton accessibilityLabel="关闭工作区管理" variant="text" size="small" onPress={props.onClose}>
            <Icon source={CLOSE} size={18} color="onSurfaceVariant" />
          </IconButton>
        ) : null}
      </View>
      <Divider orientation="horizontal" color="outlineVariant" />
      <View style={{ gap: 6 }}>
        {list().map((ws) => (
          <PtiloWorkspaceRow
            workspace={ws}
            active={ws.id === props.activeId}
            onSelect={() => props.onSelect?.(ws.id)}
            onToggleEnabled={props.onToggleEnabled ? () => props.onToggleEnabled?.(ws.id) : undefined}
          />
        ))}
      </View>
    </Card>
  );
}

export function PtiloRossiBreezeSitesToggleTile(props: {
  readonly enabled?: boolean;
  readonly onToggle?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <Card
      variant="filled"
      style={{
        padding: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
        同步 Rossi / Breeze 站点
      </Text>
      <Button
        variant={props.enabled ? "filled" : "tonal"}
        size="small"
        label={props.enabled ? "已启用" : "启用"}
        onPress={props.onToggle}
      />
    </Card>
  );
}

export function Tree__activeLogo(props: { readonly siteKey?: string; readonly size?: number } = {}) {
  return <PtiloActiveLogo {...props} />;
}

export function Tree_buildPtiloSidebarWorkspaceConfig(
  props: { readonly workspaces?: readonly PtiloWorkspaceItem[]; readonly activeId?: string } = {},
) {
  return buildPtiloSidebarWorkspaceConfig(props.workspaces, props.activeId);
}

export function Tree_PtiloMobileWorkspacePill_build(
  props: { readonly activeWorkspace?: PtiloWorkspaceItem; readonly onPress?: () => void; readonly testID?: string } = {},
) {
  return <PtiloMobileWorkspacePill {...props} />;
}

export function Tree_PtiloWorkspaceSwitcherAnchor__openPopover(
  props: { readonly workspaces?: readonly PtiloWorkspaceItem[]; readonly activeId?: string; readonly onSelect?: (id: string) => void } = {},
) {
  return <PtiloWorkspaceSwitcherAnchor {...props} />;
}

export function Tree_PtiloWorkspaceSwitcherAnchor_build(
  props: { readonly workspaces?: readonly PtiloWorkspaceItem[]; readonly activeId?: string; readonly onSelect?: (id: string) => void; readonly onOpenManager?: () => void } = {},
) {
  return <PtiloWorkspaceSwitcherAnchor {...props} />;
}

export function Tree_PtiloWorkspaceSwitcherScope_maybeOf() {
  return WorkspaceSwitcherContext()();
}

export function Tree_PtiloWorkspaceEntryScope_headerEntryEnabledOf() {
  return WorkspaceEntryContext()();
}

export function Tree_PtiloWorkspaceTitleAnchor_build(
  props: { readonly title?: string; readonly siteKey?: string; readonly onPress?: () => void } = {},
) {
  return <PtiloWorkspaceTitleAnchor {...props} />;
}

export function Tree__RossiBreezeSitesToggleTile_build(
  props: { readonly enabled?: boolean; readonly onToggle?: () => void } = {},
) {
  return <PtiloRossiBreezeSitesToggleTile {...props} />;
}

export function Tree_PtiloSettingsWorkspaceCard_build(
  props: {
    readonly workspaces?: readonly PtiloWorkspaceItem[];
    readonly activeId?: string;
    readonly onSelect?: (id: string) => void;
    readonly onToggleEnabled?: (id: string) => void;
    readonly onOpenManager?: () => void;
  } = {},
) {
  return <PtiloSettingsWorkspaceCard {...props} />;
}

export function Tree_PtiloWorkspaceSwitcherWidget_build(
  props: { readonly workspaces?: readonly PtiloWorkspaceItem[]; readonly activeId?: string; readonly onSelect?: (id: string) => void; readonly onOpenManager?: () => void } = {},
) {
  return <PtiloWorkspaceSwitcherAnchor {...props} />;
}

export function Tree__SettingsWorkspaceTile_build(
  props: { readonly workspace?: PtiloWorkspaceItem; readonly active?: boolean; readonly onSelect?: () => void; readonly onToggleEnabled?: () => void } = {},
) {
  return <PtiloWorkspaceRow {...props} />;
}

export function Tree_showPtiloWorkspaceManagerDialog(
  props: {
    readonly workspaces?: readonly PtiloWorkspaceItem[];
    readonly activeId?: string;
    readonly onSelect?: (id: string) => void;
    readonly onToggleEnabled?: (id: string) => void;
    readonly onClose?: () => void;
  } = {},
) {
  return <PtiloWorkspaceManagerDialog {...props} />;
}

export function Tree__WorkspaceManagerRow_build(
  props: { readonly workspace?: PtiloWorkspaceItem; readonly active?: boolean; readonly onSelect?: () => void; readonly onToggleEnabled?: () => void } = {},
) {
  return <PtiloWorkspaceRow {...props} />;
}
