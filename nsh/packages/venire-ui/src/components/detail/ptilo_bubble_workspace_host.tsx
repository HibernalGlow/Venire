// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_bubble_workspace_host.dart

import { Each, Pressable, Show, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";

export type BubbleWorkspaceKind =
  | "artist"
  | "novel"
  | "search"
  | "quickReview"
  | "settings"
  | "recommendedArtists"
  | "browser"
  | "telegram"
  | "catalog";

export interface BubbleWorkspaceItem {
  readonly workspaceId: string;
  readonly kind: BubbleWorkspaceKind;
  readonly displayTitle: string;
  readonly dormant?: boolean;
  readonly activeLocalDetailId?: string | null;
  readonly localDetailIds?: readonly string[];
}

export interface PtiloBubbleWorkspaceHostProps {
  readonly workspaces?: readonly BubbleWorkspaceItem[];
  readonly selectedWorkspaceId?: string | null;
  readonly isWorkspaceFocused?: boolean;
  readonly renderWorkspace?: (workspace: BubbleWorkspaceItem) => unknown;
  readonly renderLocalDetail?: (
    workspace: BubbleWorkspaceItem,
    detailId: string,
  ) => unknown;
  readonly renderPlaceholder?: (workspace: BubbleWorkspaceItem) => unknown;
  readonly onSelectDetailTab?: (workspaceId: string, detailId: string) => void;
  readonly onCloseLocalDetail?: (workspaceId: string) => void;
  readonly onBack?: () => void;
}

export function PtiloBubbleWithLocalDetail(props: {
  readonly workspace: BubbleWorkspaceItem;
  readonly body?: unknown;
  readonly detailContent?: unknown;
  readonly placeholderContent?: unknown;
  readonly showPlaceholder?: boolean;
  readonly onSelectDetailTab?: (workspaceId: string, detailId: string) => void;
  readonly onCloseLocalDetail?: (workspaceId: string) => void;
  readonly onBack?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const detailIds = () => props.workspace.localDetailIds ?? [];
  const activeDetailId = () => props.workspace.activeLocalDetailId ?? null;

  return (
    <Show
      when={() => Boolean(activeDetailId())}
      fallback={
        <Show
          when={() => Boolean(props.showPlaceholder && props.placeholderContent)}
          fallback={<View style={{ flex: 1 }}>{props.body as any}</View>}
        >
          <View style={{ flex: 1, flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>{props.body as any}</View>
            <View style={{ width: 320 }}>{props.placeholderContent as any}</View>
          </View>
        </Show>
      }
    >
      <View style={{ flex: 1, gap: 6 }}>
        <View
          style={() => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 10,
            paddingVertical: 6,
            backgroundColor: theme().scheme.surfaceContainerHigh,
            borderRadius: 999,
          })}
        >
          <Pressable
            onPress={() =>
              props.onBack?.() ??
              props.onCloseLocalDetail?.(props.workspace.workspaceId)
            }
            style={() => ({
              width: 30,
              height: 30,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.secondaryContainer,
            })}
          >
            <DetailGlyph
              name="back"
              size={15}
              color={() => theme().scheme.onSecondaryContainer}
            />
          </Pressable>
          <Each of={detailIds} key={(id, idx) => `${id}:${idx}`}>
            {(id) => {
              const active = () => activeDetailId() === id;
              return (
                <Pressable
                  onPress={() =>
                    props.onSelectDetailTab?.(props.workspace.workspaceId, id)
                  }
                  style={() => ({
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: active()
                      ? theme().scheme.primaryContainer
                      : theme().scheme.surfaceContainerHighest,
                  })}
                >
                  <Text
                    numberOfLines={1}
                    style={() => ({
                      fontSize: 12,
                      fontWeight: active() ? "800" : "600",
                      color: active()
                        ? theme().scheme.onPrimaryContainer
                        : theme().scheme.onSurfaceVariant,
                    })}
                  >
                    {id}
                  </Text>
                </Pressable>
              );
            }}
          </Each>
        </View>
        <View style={{ flex: 1 }}>{props.detailContent as any}</View>
      </View>
    </Show>
  );
}

export function PtiloBubbleWorkspaceView(props: {
  readonly workspace: BubbleWorkspaceItem;
  readonly renderWorkspace?: (workspace: BubbleWorkspaceItem) => unknown;
  readonly renderLocalDetail?: (
    workspace: BubbleWorkspaceItem,
    detailId: string,
  ) => unknown;
  readonly renderPlaceholder?: (workspace: BubbleWorkspaceItem) => unknown;
  readonly onSelectDetailTab?: (workspaceId: string, detailId: string) => void;
  readonly onCloseLocalDetail?: (workspaceId: string) => void;
  readonly onBack?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const body = () =>
    props.renderWorkspace ? (
      props.renderWorkspace(props.workspace)
    ) : (
      <Card variant="outlined">
        <View style={{ padding: 16, gap: 6 }}>
          <Text
            style={() => ({
              fontSize: 15,
              fontWeight: "800",
              color: theme().scheme.onSurface,
            })}
          >
            {props.workspace.displayTitle}
          </Text>
          <Text
            style={() => ({
              fontSize: 12,
              color: theme().scheme.onSurfaceVariant,
            })}
          >
            {`工作区类型：${props.workspace.kind}`}
          </Text>
        </View>
      </Card>
    );

  const detailContent = () => {
    const detailId = props.workspace.activeLocalDetailId;
    if (!detailId || !props.renderLocalDetail) return null;
    return props.renderLocalDetail(props.workspace, detailId);
  };

  return (
    <PtiloBubbleWithLocalDetail
      workspace={props.workspace}
      body={body()}
      detailContent={detailContent()}
      placeholderContent={props.renderPlaceholder?.(props.workspace)}
      onSelectDetailTab={props.onSelectDetailTab}
      onCloseLocalDetail={props.onCloseLocalDetail}
      onBack={props.onBack}
    />
  );
}

export function PtiloBubbleWorkspaceHost(props: PtiloBubbleWorkspaceHostProps) {
  const activeId = () =>
    props.isWorkspaceFocused !== false ? props.selectedWorkspaceId : null;
  const visibleWorkspaces = () =>
    (props.workspaces ?? []).filter(
      (ws) => !ws.dormant || ws.workspaceId === activeId(),
    );

  return (
    <View style={{ flex: 1, position: "relative" }}>
      <Each of={visibleWorkspaces} key={(ws, idx) => `${ws.workspaceId}:${idx}`}>
        {(workspace) => (
          <Show when={() => activeId() === workspace.workspaceId}>
            <View style={{ flex: 1 }}>
              <PtiloBubbleWorkspaceView
                workspace={workspace}
                renderWorkspace={props.renderWorkspace}
                renderLocalDetail={props.renderLocalDetail}
                renderPlaceholder={props.renderPlaceholder}
                onSelectDetailTab={props.onSelectDetailTab}
                onCloseLocalDetail={props.onCloseLocalDetail}
                onBack={props.onBack}
              />
            </View>
          </Show>
        )}
      </Each>
    </View>
  );
}

export function Tree__PtiloBubbleWorkspaceHostState_build(
  props: PtiloBubbleWorkspaceHostProps,
) {
  return <PtiloBubbleWorkspaceHost {...props} />;
}

export function Tree__PtiloBubbleWorkspaceHostState__buildWorkspace(props: {
  readonly workspace: BubbleWorkspaceItem;
  readonly renderWorkspace?: (workspace: BubbleWorkspaceItem) => unknown;
}) {
  return <PtiloBubbleWorkspaceView {...props} />;
}

export function Tree__PtiloBubbleWorkspaceHostState__buildWorkspace_buildSearch(props: {
  readonly workspace: BubbleWorkspaceItem;
  readonly renderWorkspace?: (workspace: BubbleWorkspaceItem) => unknown;
}) {
  return <PtiloBubbleWorkspaceView {...props} />;
}

export function Tree__PtiloBubbleWorkspaceHostState__withLocalDetail(props: {
  readonly workspace: BubbleWorkspaceItem;
  readonly body?: unknown;
  readonly detailContent?: unknown;
  readonly placeholderContent?: unknown;
  readonly showPlaceholder?: boolean;
  readonly onSelectDetailTab?: (workspaceId: string, detailId: string) => void;
  readonly onCloseLocalDetail?: (workspaceId: string) => void;
  readonly onBack?: () => void;
}) {
  return <PtiloBubbleWithLocalDetail {...props} />;
}
