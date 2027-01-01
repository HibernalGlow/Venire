// vendor/ptilo/flutter/lib/features/reader/ptilo_novel_workspace_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { Scroll, signal, Text, View } from "nsh";
import { Button, Card, Icon, IconButton, LoadingIndicator } from "nsh-m3";
import {
  ARROW_BACK,
  BOOKMARK,
  BOOKMARK_BORDER,
  DOWNLOAD,
  MORE_VERT,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../../../venire-ui/src/components/expressive/VenireSuperellipseButtons";

export interface PtiloNovelWorkspaceViewProps {
  /** Whether novel content is currently loading from backend. */
  isLoading?: boolean;
  /** Optional error message; renders error recovery panel when non-empty. */
  errorMessage?: string | null;
  /** Title displayed in header or fallback surface. */
  title?: string;
  /** Novel body text rendered when no external Fushi host slot is supplied. */
  bodyText?: string;
  /** Whether current novel is bookmarked. */
  isBookmarked?: boolean;
  /** Optional external Fushi novel reader host slot. */
  renderNovelHost?: () => unknown;
  /** Callback when user taps back / close. */
  onBack?: () => void;
  /** Callback when user toggles bookmark state. */
  onToggleBookmark?: () => void;
  /** Callback when user triggers download/export. */
  onDownload?: () => void;
  /** Callback when user opens more actions menu. */
  onOpenMoreMenu?: () => void;
  /** Callback when user retries after error. */
  onRetry?: () => void;
}

/**
 * Novel workspace host supporting loading, error, Fushi host, and floating action capsule.
 */
export function Tree__PtiloNovelWorkspaceViewState_build(
  props: PtiloNovelWorkspaceViewProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const localBookmarked = signal(Boolean(props.isBookmarked));
  const bookmarked = () =>
    props.isBookmarked !== undefined ? props.isBookmarked : localBookmarked();

  if (props.errorMessage && props.errorMessage.trim().length > 0) {
    return (
      <View
        testID="ptilo-novel-workspace-error"
        class="w-full h-full flex-col p-[20px] gap-[12px]"
        style={{ backgroundColor: theme().colors.surface }}
      >
        <View class="flex-row items-center gap-[12px]">
          {props.onBack ? (
            <IconButton
              testID="novel-workspace-error-back-btn"
              size="small"
              tooltip="返回"
              icon={<Icon source={ARROW_BACK} size={20} color="onSurface" />}
              onPress={props.onBack}
            />
          ) : null}
          <Text
            class="text-[16px] font-bold truncate"
            style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}
          >
            {props.title ?? "加载失败"}
          </Text>
          {props.onRetry ? (
            <Button variant="tonal" size="small" label="重试" onPress={props.onRetry} />
          ) : null}
        </View>
        <Card
          variant="outlined"
          radius={18}
          containerColor="surfaceContainerHigh"
          style={{ flex: 1, minHeight: 0 }}
        >
          <Scroll style={{ flex: 1 }}>
            <View class="p-[20px]">
              <Text
                class="text-[13px]"
                style={{ color: theme().colors.error }}
              >
                {props.errorMessage}
              </Text>
            </View>
          </Scroll>
        </Card>
      </View>
    );
  }

  if (props.isLoading) {
    return (
      <View
        testID="ptilo-novel-workspace-loading"
        class="w-full h-full items-center justify-center gap-[10px]"
        style={{ backgroundColor: theme().colors.surface }}
      >
        <LoadingIndicator size="medium" />
        <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
          正在加载小说内容…
        </Text>
      </View>
    );
  }

  return (
    <View
      testID="ptilo-novel-workspace"
      accessibilityLabel={`小说工作台 ${props.title ?? ""}`}
      class="w-full h-full"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {/* Main novel host or fallback scrollable reader card */}
      <View class="w-full h-full">
        {props.renderNovelHost ? (
          (props.renderNovelHost() as any)
        ) : (
          <Scroll style={{ flex: 1 }}>
            <View class="p-[16px]">
              <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
                <View class="p-[20px] gap-[10px]">
                  {props.title ? (
                    <Text
                      class="text-[18px] font-bold"
                      style={{ color: theme().colors.onSurface }}
                    >
                      {props.title}
                    </Text>
                  ) : null}
                  <Text
                    class="text-[15px]"
                    style={{
                      color: theme().colors.onSurface,
                      lineHeight: 26,
                    }}
                  >
                    {props.bodyText?.trim() || "暂无可显示的小说正文，请通过阅读器宿主或导入文本加载。"}
                  </Text>
                </View>
              </Card>
            </View>
          </Scroll>
        )}
      </View>

      {/* Floating top-right connected action group */}
      <View
        style={{
          position: "absolute",
          top: 12,
          right: 12,
        }}
      >
        {(() => {
          const actions: {
            testID?: string;
            label: string;
            selected?: boolean;
            icon: any;
            onPress: () => void;
          }[] = [];
          if (props.onBack) {
            actions.push({
              label: "返回",
              icon: <Icon source={ARROW_BACK} size={18} color="onSurface" />,
              onPress: props.onBack,
            });
          }
          actions.push({
            testID: "novel-workspace-bookmark-btn",
            label: bookmarked() ? "取消收藏" : "收藏小说",
            selected: bookmarked(),
            icon: (
              <Icon
                source={bookmarked() ? BOOKMARK : BOOKMARK_BORDER}
                size={18}
                color={bookmarked() ? "onPrimary" : "onSurfaceVariant"}
              />
            ),
            onPress: () => {
              if (props.onToggleBookmark) {
                props.onToggleBookmark();
              } else {
                localBookmarked.update((v) => !v);
              }
            },
          });
          if (props.onDownload) {
            actions.push({
              testID: "novel-workspace-download-btn",
              label: "导出或合并下载",
              icon: <Icon source={DOWNLOAD} size={18} color="onSurfaceVariant" />,
              onPress: props.onDownload,
            });
          }
          if (props.onOpenMoreMenu) {
            actions.push({
              testID: "novel-workspace-more-btn",
              label: "更多操作",
              icon: <Icon source={MORE_VERT} size={18} color="onSurfaceVariant" />,
              onPress: props.onOpenMoreMenu,
            });
          }
          return (
            <VenireSuperellipseConnectedGroup perItemContours spacing={2}>
              {actions.map((act, idx) => (
                <VenireSuperellipseConnectedItem
                  testID={act.testID}
                  index={idx}
                  count={actions.length}
                  size={34}
                  outerRadius={17}
                  selected={act.selected}
                  label=""
                  accessibilityLabel={act.label}
                  leadingIcon={act.icon}
                  onPress={act.onPress}
                />
              ))}
            </VenireSuperellipseConnectedGroup>
          );
        })()}
      </View>
    </View>
  );
}

export const PtiloNovelWorkspaceView = Tree__PtiloNovelWorkspaceViewState_build;
