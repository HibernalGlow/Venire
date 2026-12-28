// vendor/ptilo/flutter/lib/workspace/ptilo_quick_hub_overlay.dart
import { Each, Text, View } from "nsh";
import { Badge, ButtonGroup, ButtonGroupItem, Card, IconButton } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";

export interface PtiloQuickHubWorkspaceItem {
  readonly workspaceId: string;
  readonly displayTitle: string;
  readonly badgeLabel?: string;
}

export interface PtiloQuickHubContextAction {
  readonly id: string;
  readonly label: string;
  readonly onPress: () => void;
}

export interface PtiloQuickHubOverlayProps {
  readonly visible?: boolean;
  readonly isPhone?: boolean;
  readonly activeLayout?: number;
  readonly workspaces?: readonly PtiloQuickHubWorkspaceItem[];
  readonly selectedWorkspaceId?: string | null;
  readonly isWorkspaceFocused?: boolean;
  readonly contextActions?: readonly PtiloQuickHubContextAction[];
  readonly onChangeLayout?: (layoutIndex: number) => void;
  readonly onSelectWorkspace?: (workspaceId: string) => void;
  readonly onDismissWorkspace?: (workspaceId: string) => void;
  readonly onOpenDiscoverFeed?: () => void;
  readonly onDismiss?: () => void;
}

const LAYOUT_LABELS = ["双列", "扇形", "分层"] as const;

export function Tree__PtiloQuickHubOverlay_build(
  props: PtiloQuickHubOverlayProps,
) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;

  if (props.visible === false) {
    return null;
  }

  const workspaces = () => props.workspaces ?? [];
  const contextActions = () => props.contextActions ?? [];
  const activeLayout = () => props.activeLayout ?? 0;

  return (
    <View
      testID="ptilo_quick_hub_sheet"
      style={{
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        paddingHorizontal: props.isPhone ? 12 : 24,
        paddingVertical: 16,
      }}
    >
      <Card variant="elevated" radius={28} containerColor="surfaceContainerLow">
        <View
          style={{
            padding: 14,
            rowGap: 12,
            minWidth: 300,
            maxWidth: 440,
            width: "100%",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 8,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 14.5,
                fontWeight: "800",
                color: c().onSurface,
              }}
            >
              快捷中枢
            </Text>
            <ButtonGroup variant="connected" size="extraSmall">
              <Each
                of={LAYOUT_LABELS}
                key={(label, idx) => `layout-${label}-${idx}`}
              >
                {(label, idx) => (
                  <ButtonGroupItem
                    testID={`quick-hub-layout-${idx()}`}
                    label={label()}
                    selected={activeLayout() === idx()}
                    onPress={() => props.onChangeLayout?.(idx())}
                  />
                )}
              </Each>
            </ButtonGroup>
            <IconButton
              testID="quick-hub-close-btn"
              variant="tonal"
              size="extraSmall"
              shape="round"
              accessibilityLabel="关闭快捷中枢"
              onPress={props.onDismiss}
            >
              <VenireGlyph name="close" size={14} color={() => c().onSurface} />
            </IconButton>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              columnGap: 12,
            }}
          >
            <View style={{ flex: 1, rowGap: 6 }}>
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: "700",
                  color: c().primary,
                }}
              >
                上下文菜单
              </Text>
              {contextActions().length === 0 ? (
                <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                  当前页面暂无额外操作
                </Text>
              ) : (
                <Each
                  of={contextActions()}
                  key={(item) => `ctx-${item.id}`}
                >
                  {(item) => (
                    <View
                      role="button"
                      testID={`quick-hub-ctx-${item().id}`}
                      onPress={item().onPress}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 12,
                        backgroundColor: c().surfaceContainerHigh,
                      }}
                    >
                      <Text style={{ fontSize: 12, color: c().onSurface }}>
                        {item().label}
                      </Text>
                    </View>
                  )}
                </Each>
              )}
            </View>

            <View style={{ flex: 1, rowGap: 6 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: "700",
                    color: c().tertiary,
                  }}
                >
                  {`工作区气泡 (${workspaces().length})`}
                </Text>
                {props.onOpenDiscoverFeed ? (
                  <IconButton
                    testID="quick-hub-add-workspace"
                    variant="tonal"
                    size="extraSmall"
                    shape="round"
                    accessibilityLabel="新建或打开发现页"
                    onPress={props.onOpenDiscoverFeed}
                  >
                    <VenireGlyph
                      name="plus"
                      size={14}
                      color={() => c().onSurface}
                    />
                  </IconButton>
                ) : null}
              </View>

              <Each
                of={workspaces()}
                key={(ws) => `ws-${ws.workspaceId}`}
              >
                {(ws) => {
                  const isSelected = () =>
                    Boolean(props.isWorkspaceFocused) &&
                    ws().workspaceId === props.selectedWorkspaceId;
                  return (
                    <View
                      role="button"
                      testID={`quick-hub-ws-${ws().workspaceId}`}
                      onPress={() =>
                        props.onSelectWorkspace?.(ws().workspaceId)
                      }
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        columnGap: 6,
                        paddingHorizontal: 8,
                        paddingVertical: 6,
                        borderRadius: 12,
                        backgroundColor: isSelected()
                          ? c().primaryContainer
                          : c().surfaceContainerHigh,
                      }}
                    >
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 12,
                          fontWeight: isSelected() ? "700" : "500",
                          color: isSelected()
                            ? c().onPrimaryContainer
                            : c().onSurface,
                        }}
                      >
                        {ws().displayTitle}
                      </Text>
                      {ws().badgeLabel ? (
                        <Badge
                          inline
                          label={ws().badgeLabel!}
                          containerColor="secondaryContainer"
                          contentColor="onSecondaryContainer"
                        />
                      ) : null}
                      {props.onDismissWorkspace ? (
                        <IconButton
                          testID={`quick-hub-ws-close-${ws().workspaceId}`}
                          variant="standard"
                          size="extraSmall"
                          shape="round"
                          accessibilityLabel={`关闭 ${ws().displayTitle}`}
                          onPress={() =>
                            props.onDismissWorkspace?.(ws().workspaceId)
                          }
                        >
                          <VenireGlyph
                            name="close"
                            size={13}
                            color={() => c().onSurfaceVariant}
                          />
                        </IconButton>
                      ) : null}
                    </View>
                  );
                }}
              </Each>
            </View>
          </View>
        </View>
      </Card>
    </View>
  );
}
