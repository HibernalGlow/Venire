// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_page.dart
import { Image, Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Card, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree__QuickReviewExpressiveHeader_build,
  Tree__QuickReviewStartCard_build,
} from "./ptilo_quick_review_chrome";
import {
  Tree_PtiloQuickReviewControlDial_build,
  Tree_showPtiloQuickReviewOptionsSheet,
} from "./ptilo_quick_review_control_dial";
import { Tree__PtiloQuickReviewPageActions__confirmEndBatch } from "./ptilo_quick_review_page_actions";
import { Tree__PtiloSpringStackReviewStageState_build } from "./ptilo_quick_review_stage";
import type { PtiloQuickReviewControlConfig, QuickReviewDialActionId } from "./ptilo_quick_review_models";

export interface QuickReviewArtworkItem {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly previewUrl?: string;
  readonly pageCount?: number;
  readonly width?: number;
  readonly height?: number;
  readonly readBadge?: string | null;
  readonly bookmarked?: boolean;
  readonly kept?: boolean;
}

export interface PtiloQuickReviewPageProps {
  readonly artworks?: readonly QuickReviewArtworkItem[];
  readonly hasActiveBatch?: boolean;
  readonly reviewedCount?: number;
  readonly currentIndex?: number;
  readonly presentation?: "masonry" | "grid" | "social" | "stack";
  readonly isPhone?: boolean;
  readonly busy?: boolean;
  readonly hasAccount?: boolean;
  readonly sourceLabel?: string | null;
  readonly mediaLabel?: string;
  readonly batchSize?: number;
  readonly filterRead?: boolean;
  readonly canGoPreviousBatch?: boolean;
  readonly canUndo?: boolean;
  readonly bubbleCount?: number;
  readonly error?: string | null;
  readonly autoAdvance?: boolean;
  readonly autoEnterReview?: boolean;
  readonly controlConfig?: PtiloQuickReviewControlConfig;
  readonly onStartBatch?: () => void;
  readonly onPreviousBatch?: () => void;
  readonly onNextBatch?: () => void;
  readonly onCompleteBatch?: () => void;
  readonly onEndBatch?: () => void;
  readonly onUndo?: () => void;
  readonly onOpenDetail?: (item: QuickReviewArtworkItem) => void;
  readonly onToggleBookmark?: (item: QuickReviewArtworkItem) => void;
  readonly onToggleKeep?: (item: QuickReviewArtworkItem) => void;
  readonly onAdvanceIndex?: (nextIndex: number) => void;
  readonly onChangePresentation?: (mode: "masonry" | "grid" | "social" | "stack") => void;
  readonly onAutoAdvanceChange?: (enabled: boolean) => void;
  readonly onAutoEnterReviewChange?: (enabled: boolean) => void;
  readonly onConfigChange?: (next: PtiloQuickReviewControlConfig) => void;
  readonly onResetConfig?: () => void;
  readonly onOpenBubbles?: () => void;
  readonly onDispatchDialAction?: (action: QuickReviewDialActionId) => void;
  readonly hideHeader?: boolean;
  readonly hideControlDial?: boolean;
}

/**
 * Full Quick Review page orchestrating expressive header, start card,
 * stack/feed modes, end-batch confirmation, options sheet, and control dial.
 */
export function Tree__PtiloQuickReviewPageState_build(
  props: PtiloQuickReviewPageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const showOptions = signal(false);
  const confirmEndOpen = signal(false);
  const localPresentation = signal<"masonry" | "grid" | "social" | "stack">(
    props.presentation ?? "masonry",
  );
  const localIndex = signal(props.currentIndex ?? 0);

  const items = props.artworks ?? [];
  const mode = props.presentation ?? localPresentation();
  const hasActiveBatch = props.hasActiveBatch ?? items.length > 0;
  const activeIdx = props.currentIndex ?? localIndex();
  const enabled = !props.busy;

  const setPresentation = (next: "masonry" | "grid" | "social" | "stack") => {
    localPresentation.set(next);
    props.onChangePresentation?.(next);
  };

  const handleDialAction = (action: QuickReviewDialActionId) => {
    if (props.onDispatchDialAction) {
      props.onDispatchDialAction(action);
      return;
    }
    switch (action) {
      case "complete_batch":
        props.onCompleteBatch?.();
        break;
      case "next_batch":
        props.onNextBatch?.();
        break;
      case "previous_batch":
        props.onPreviousBatch?.();
        break;
      case "open_bubbles":
        props.onOpenBubbles?.();
        break;
      case "end_batch":
        confirmEndOpen.set(true);
        break;
      case "toggle_layout":
        setPresentation(mode === "masonry" ? "social" : mode === "social" ? "stack" : "masonry");
        break;
      case "open_settings":
        showOptions.set(true);
        break;
      default:
        break;
    }
  };

  return (
    <View
      testID="quick-review-page"
      accessibilityLabel="快速回顾页面"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: scheme().surface,
        paddingHorizontal: props.isPhone ? 12 : 20,
        paddingBottom: 12,
        rowGap: 10,
      }}
    >
      {props.hideHeader ? null : (
      <Tree__QuickReviewExpressiveHeader_build
        reviewedCount={props.reviewedCount ?? 0}
        totalCount={items.length}
        hasActiveBatch={hasActiveBatch}
        busy={props.busy}
        hasAccount={props.hasAccount}
        isPhone={props.isPhone}
        mediaLabel={props.mediaLabel ?? "插画"}
        sourceLabel={props.sourceLabel}
        actions={[
          {
            id: "reviewUndo",
            label: "撤销",
            enabled: enabled && Boolean(props.canUndo),
            onPress: props.onUndo,
          },
          {
            id: "reviewSettings",
            label: "设置",
            enabled,
            onPress: () => showOptions.set(!showOptions()),
          },
          {
            id: "layout",
            label: mode === "stack" ? "卡片栈" : mode === "social" ? "信息流" : mode === "grid" ? "网格" : "瀑布流",
            enabled,
            onPress: () =>
              setPresentation(mode === "masonry" ? "social" : mode === "social" ? "stack" : "masonry"),
          },
        ]}
      />
      )}

      {props.hideHeader ? null : (
      <Divider orientation="horizontal" inset="fullWidth" color="outlineVariant" />
      )}

      {confirmEndOpen() ? (
        <Tree__PtiloQuickReviewPageActions__confirmEndBatch
          onCancel={() => confirmEndOpen.set(false)}
          onConfirmEnd={() => {
            confirmEndOpen.set(false);
            props.onEndBatch?.();
          }}
        />
      ) : null}

      {showOptions() ? (
        <Tree_showPtiloQuickReviewOptionsSheet
          config={props.controlConfig}
          presentation={mode}
          autoAdvance={props.autoAdvance}
          autoEnterReview={props.autoEnterReview}
          busy={props.busy}
          onPresentationChange={setPresentation}
          onAutoAdvanceChange={props.onAutoAdvanceChange}
          onAutoEnterReviewChange={props.onAutoEnterReviewChange}
          onConfigChange={props.onConfigChange}
          onResetConfig={props.onResetConfig}
          onDismiss={() => showOptions.set(false)}
          onSave={() => showOptions.set(false)}
        />
      ) : null}

      <View style={{ flex: 1, width: "100%" }}>
        {!hasActiveBatch || items.length === 0 ? (
          <Tree__QuickReviewStartCard_build
            sourceLabel={props.sourceLabel}
            mediaLabel={props.mediaLabel}
            batchSize={props.batchSize}
            filterRead={props.filterRead}
            hasAccount={props.hasAccount}
            compact={props.isPhone}
            enabled={enabled}
            canGoPreviousBatch={props.canGoPreviousBatch}
            error={props.error}
            onStart={props.onStartBatch}
            onPreviousBatch={props.onPreviousBatch}
            onSettings={() => showOptions.set(true)}
          />
        ) : mode === "stack" ? (
          <Tree__PtiloSpringStackReviewStageState_build
            artworks={items.map((a) => ({
              id: a.id,
              title: a.title,
              artistName: a.artistName,
              previewUrl: a.previewUrl,
              pageCount: a.pageCount,
              width: a.width,
              height: a.height,
              bookmarked: a.bookmarked,
              kept: a.kept,
            }))}
            currentIndex={activeIdx}
            onAdvanceIndex={(next) => {
              localIndex.set(next);
              props.onAdvanceIndex?.(next);
            }}
            onOpenDetail={(stageItem) => {
              const found = items.find((i) => i.id === stageItem.id);
              if (found) props.onOpenDetail?.(found);
            }}
            onToggleBookmark={(stageItem) => {
              const found = items.find((i) => i.id === stageItem.id);
              if (found) props.onToggleBookmark?.(found);
            }}
            onToggleKeep={(stageItem) => {
              const found = items.find((i) => i.id === stageItem.id);
              if (found) props.onToggleKeep?.(found);
            }}
          />
        ) : (
          <Scroll style={{ flex: 1, width: "100%" }}>
            <View
              testID="quick_review_feed"
              style={{
                flexDirection: mode === "social" ? "column" : "row",
                flexWrap: mode === "social" ? "nowrap" : "wrap",
                columnGap: 10,
                rowGap: 10,
                paddingBottom: 16,
              }}
            >
              {items.map((art) => {
                const rawRatio = art.width && art.height && art.width > 0 ? art.height / art.width : 1.05;
                const clampedRatio = Math.max(0.75, Math.min(1.42, rawRatio));
                const coverHeight = mode === "social"
                  ? Math.round(Math.min(420, Math.max(240, 360 * clampedRatio)))
                  : mode === "grid"
                    ? 210
                    : Math.round((props.isPhone ? 170 : 250) * clampedRatio);
                return (
                  <Card
                    testID={`qr-feed-card-${art.id}`}
                    variant="filled"
                    shape="large"
                    containerColor="surfaceContainer"
                    accessibilityLabel={`${art.title}，画师 ${art.artistName}`}
                    style={{
                      width: mode === "social" ? "100%" : props.isPhone ? "48%" : "31.5%",
                      overflow: "hidden",
                    }}
                  >
                    <View
                      role="button"
                      accessibilityLabel={`查看 ${art.title} 详情`}
                      onPress={() => props.onOpenDetail?.(art)}
                      style={{
                        width: "100%",
                        height: coverHeight,
                        position: "relative",
                        overflow: "hidden",
                        backgroundColor: scheme().surfaceContainerHigh,
                      }}
                    >
                      {art.previewUrl ? (
                        <Image
                          src={art.previewUrl}
                          accessibilityLabel={`${art.title} 缩略图`}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : null}
                      {art.pageCount && art.pageCount > 1 ? (
                        <View
                          style={{
                            position: "absolute",
                            top: 8,
                            right: 8,
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 999,
                            backgroundColor: "rgba(0,0,0,0.62)",
                          }}
                        >
                          <Text style={{ fontSize: 10, fontWeight: "700", color: "#FFFFFF" }}>
                            {`P${art.pageCount}`}
                          </Text>
                        </View>
                      ) : null}
                      {art.readBadge ? (
                        <View style={{ position: "absolute", top: 8, left: 8 }}>
                          <Badge
                            inline
                            accessibilityLabel={`已读状态 ${art.readBadge}`}
                            label={art.readBadge}
                            containerColor="secondaryContainer"
                            contentColor="onSecondaryContainer"
                          />
                        </View>
                      ) : null}
                    </View>
                    <View style={{ paddingHorizontal: 10, paddingVertical: 8, rowGap: 4 }}>
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: "700",
                          color: scheme().onSurface,
                        }}
                      >
                        {art.title}
                      </Text>
                      <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
                        {art.artistName}
                      </Text>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 4, rowGap: 4, paddingTop: 2 }}>
                        <Button
                          testID={`qr-card-open-${art.id}`}
                          variant="tonal"
                          size="extraSmall"
                          label="详情"
                          accessibilityLabel={`查看 ${art.title} 详情`}
                          onPress={() => props.onOpenDetail?.(art)}
                        />
                        <Button
                          testID={`qr-card-bookmark-${art.id}`}
                          variant={art.bookmarked ? "filled" : "outlined"}
                          size="extraSmall"
                          label={art.bookmarked ? "已收藏" : "收藏"}
                          accessibilityLabel={`${art.bookmarked ? "取消收藏" : "收藏"} ${art.title}`}
                          onPress={() => props.onToggleBookmark?.(art)}
                        />
                        <View
                          style={{
                            borderRadius: 999,
                            borderCurve: "continuous",
                            borderWidth: art.kept ? 0 : 1,
                            borderColor: scheme().outlineVariant,
                            backgroundColor: art.kept
                              ? "transparent"
                              : scheme().surfaceContainerHigh,
                          }}
                        >
                          <Button
                            testID={`qr-card-keep-${art.id}`}
                            variant={art.kept ? "filled" : "outlined"}
                            size="extraSmall"
                            label={art.kept ? "已保留" : "保留"}
                            accessibilityLabel={`${art.kept ? "取消本地保留" : "本地保留"} ${art.title}`}
                            onPress={() => props.onToggleKeep?.(art)}
                          />
                        </View>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          </Scroll>
        )}
      </View>

      {props.hideControlDial ? null : (
      <Tree_PtiloQuickReviewControlDial_build
        config={props.controlConfig}
        isPhone={props.isPhone}
        enabled={enabled}
        hasActiveBatch={hasActiveBatch}
        canGoPreviousBatch={props.canGoPreviousBatch}
        bubbleCount={props.bubbleCount}
        onDispatchAction={handleDialAction}
      />
      )}
    </View>
  );
}
