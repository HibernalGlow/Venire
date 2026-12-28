// vendor/ptilo/flutter/lib/workspace/ptilo_interactive_workspace.dart
import { signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";

export interface PtiloWorkspaceToastProps {
  readonly visible?: boolean;
  readonly message?: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly onDismiss?: () => void;
}

export function Tree__PtiloInteractiveWorkspaceState_initState(
  props: PtiloWorkspaceToastProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  if (!props.visible || !props.message) {
    return null;
  }

  return (
    <Card variant="elevated" radius={16} containerColor="surfaceContainerHigh">
      <View
        testID="ptilo-workspace-toast"
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 10,
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        <Text
          style={{
            flex: 1,
            fontSize: 12.5,
            color: c().onSurface,
          }}
        >
          {props.message}
        </Text>
        {props.actionLabel && props.onAction ? (
          <Button
            testID="ptilo-workspace-toast-action"
            variant="text"
            size="extraSmall"
            label={props.actionLabel}
            onPress={props.onAction}
          />
        ) : null}
        {props.onDismiss ? (
          <IconButton
            testID="ptilo-workspace-toast-dismiss"
            variant="standard"
            size="extraSmall"
            shape="round"
            accessibilityLabel="关闭提示"
            onPress={props.onDismiss}
          >
            <VenireGlyph
              name="close"
              size={14}
              color={() => c().onSurfaceVariant}
            />
          </IconButton>
        ) : null}
      </View>
    </Card>
  );
}

export interface PtiloInteractiveWorkspaceBuildProps {
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function Tree__PtiloInteractiveWorkspaceState_build(
  props: PtiloInteractiveWorkspaceBuildProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      testID={props.testID ?? "ptilo-interactive-workspace-root"}
      style={{ flex: 1, backgroundColor: c().surface }}
    >
      {props.children}
    </View>
  );
}

export interface PtiloDesktopMoreMenuItem {
  readonly id: string;
  readonly label: string;
  readonly onPress: () => void;
}

export interface PtiloDesktopMoreMenuProps {
  readonly items?: readonly PtiloDesktopMoreMenuItem[];
  readonly accessibilityLabel?: string;
}

export function Tree__PtiloInteractiveWorkspaceState__buildDesktopMoreMenu(
  props: PtiloDesktopMoreMenuProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const open = signal(false);
  const items = () => props.items ?? [];

  return (
    <View style={{ position: "relative" }}>
      <IconButton
        testID="ptilo-desktop-more-menu-trigger"
        variant="tonal"
        size="small"
        shape="round"
        accessibilityLabel={props.accessibilityLabel ?? "更多操作"}
        onPress={() => open.set(!open())}
      >
        <VenireGlyph
          name="moreHoriz"
          size={18}
          color={() => c().onSurface}
        />
      </IconButton>
      {open() && items().length > 0 ? (
        <Card variant="elevated" radius={16} containerColor="surfaceContainerHigh">
          <View
            testID="ptilo-desktop-more-menu-panel"
            style={{ padding: 6, rowGap: 4, minWidth: 160 }}
          >
            {items().map((item) => (
              <Button
                testID={`ptilo-more-menu-item-${item.id}`}
                variant="text"
                size="extraSmall"
                label={item.label}
                onPress={() => {
                  open.set(false);
                  item.onPress();
                }}
              />
            ))}
          </View>
        </Card>
      ) : null}
    </View>
  );
}

export interface PtiloMobileTopBarBubbleProps {
  readonly count?: number;
  readonly activeTitle?: string;
  readonly onPress?: () => void;
}

export function Tree__PtiloInteractiveWorkspaceState__buildMobileTopBarBubble(
  props: PtiloMobileTopBarBubbleProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const count = () => props.count ?? 0;

  return (
    <View
      role="button"
      testID="ptilo-mobile-topbar-bubble"
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: c().secondaryContainer,
      }}
    >
      <VenireGlyph
        name="layers"
        size={14}
        color={() => c().onSecondaryContainer}
      />
      {props.activeTitle ? (
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: "600",
            color: c().onSecondaryContainer,
          }}
        >
          {props.activeTitle}
        </Text>
      ) : null}
      {count() > 0 ? (
        <Badge
          inline
          label={`${count()}`}
          containerColor="primaryContainer"
          contentColor="onPrimaryContainer"
        />
      ) : null}
    </View>
  );
}

export interface PtiloBubbleAvatarImageProps {
  readonly label?: string;
  readonly size?: number;
}

export function Tree__PtiloInteractiveWorkspaceState__buildBubbleAvatarImage(
  props: PtiloBubbleAvatarImageProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  const size = () => props.size ?? 26;
  const glyph = () => (props.label?.trim().slice(0, 1).toUpperCase() || "P");

  return (
    <View
      testID="ptilo-bubble-avatar-badge"
      style={{
        width: size(),
        height: size(),
        borderRadius: 999,
        backgroundColor: c().primaryContainer,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontSize: Math.max(10, Math.round(size() * 0.45)),
          fontWeight: "800",
          color: c().onPrimaryContainer,
        }}
      >
        {glyph()}
      </Text>
    </View>
  );
}
