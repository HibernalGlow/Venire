// Rewrite of vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_stage.dart
import { Image, Scroll, signal, Text, View, type JSX } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface StackReviewStageItem {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly previewUrl?: string;
  readonly pageCount?: number;
  readonly width?: number;
  readonly height?: number;
  readonly bookmarked?: boolean;
  readonly kept?: boolean;
}

export type StackReviewPhase = "collapsed" | "dragging" | "expanded" | "settlingReturn";
export type StackSettleTarget = "switchNext" | "expandStack" | "returnToCollapsed";

export interface DragThresholdIndicatorPillProps {
  readonly progress?: number;
  readonly target?: StackSettleTarget;
  readonly hasNext?: boolean;
}

export interface ExpandedCardsSpaceProps {
  readonly artworks?: readonly StackReviewStageItem[];
  readonly currentIndex?: number;
  readonly onSelectIndex?: (index: number) => void;
  readonly onCollapse?: () => void;
}

export interface SpringStackReviewStageProps {
  readonly artworks?: readonly StackReviewStageItem[];
  readonly currentIndex?: number;
  readonly onAdvanceIndex?: (nextIndex: number) => void;
  readonly onOpenDetail?: (item: StackReviewStageItem) => void;
  readonly onToggleBookmark?: (item: StackReviewStageItem) => void;
  readonly onToggleKeep?: (item: StackReviewStageItem) => void;
}

/**
 * Threshold indicator pill shown while dragging a card in the stack review stage.
 */
export function Tree__DragThresholdIndicatorPill_build(
  props: DragThresholdIndicatorPillProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const pct = Math.round(Math.max(0, Math.min(1, props.progress ?? 0)) * 100);
  const hasNext = props.hasNext ?? true;
  const target = props.target ?? "returnToCollapsed";
  const label = !hasNext
    ? "最后一张，松手回弹"
    : target === "expandStack"
      ? `松手展开多卡 (${pct}%)`
      : target === "switchNext"
        ? "松手切换下一张 · 继续下拉展开"
        : `下拉切换卡片 (${pct}%)`;

  return (
    <Card
      testID="drag-threshold-indicator-pill"
      variant="filled"
      shape="extraLarge"
      containerColor={
        !hasNext
          ? "surfaceContainerHighest"
          : target === "expandStack"
            ? "tertiaryContainer"
            : target === "switchNext"
              ? "primaryContainer"
              : "surfaceContainerHighest"
      }
      accessibilityLabel={label}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
      }}
    >
      <View
        style={{
          width: 42,
          height: 5,
          borderRadius: 999,
          backgroundColor: scheme().outlineVariant,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            width: `${Math.max(6, pct)}%`,
            height: "100%",
            borderRadius: 999,
            backgroundColor: scheme().primary,
          }}
        />
      </View>
      <Text
        style={{
          fontSize: 11,
          fontWeight: "700",
          color: scheme().onSurface,
        }}
      >
        {label}
      </Text>
    </Card>
  );
}

/**
 * Expanded multi-card space allowing quick selection of any remaining card in the stack.
 */
export function Tree__PtiloSpringStackReviewStageState__buildExpandedCardsSpace(
  props: ExpandedCardsSpaceProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const items = props.artworks ?? [];
  const safeIdx = items.length > 0 ? Math.max(0, (props.currentIndex ?? 0) % items.length) : 0;
  const remaining = items.slice(safeIdx);

  return (
    <View
      testID="ptilo_stack_expanded_space"
      accessibilityLabel="多卡展开视图"
      style={{ flex: 1, width: "100%", rowGap: 10 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
          <Text style={{ fontSize: 13.5, fontWeight: "700", color: scheme().primary }}>
            {`多卡展开视图 · 剩余 ${remaining.length} 张`}
          </Text>
          <Text style={{ fontSize: 11.5, color: scheme().onSurfaceVariant }}>
            点击任意卡片聚焦并返回堆叠视图
          </Text>
        </View>
        <Button
          testID="ptilo_stack_collapse_button"
          variant="tonal"
          size="extraSmall"
          label="收起堆叠"
          accessibilityLabel="收起多卡展开视图"
          onPress={() => props.onCollapse?.()}
        />
      </View>

      <Scroll style={{ flex: 1, width: "100%" }}>
        <View style={{ rowGap: 10, paddingBottom: 16 }}>
          {remaining.map((art, idx) => {
              const isFocused = idx === 0;
              return (
                <Card
                  testID={`ptilo_stack_expanded_card_${art.id}`}
                  variant={isFocused ? "filled" : "outlined"}
                  shape="large"
                  containerColor={isFocused ? "primaryContainer" : "surfaceContainerLow"}
                  accessibilityLabel={`选择卡片 ${art.title}，画师 ${art.artistName}`}
                  style={{ padding: 14, rowGap: 6 }}
                >
                  <View
                    role="button"
                    accessibilityLabel={`聚焦 ${art.title}`}
                    onPress={() => props.onSelectIndex?.(safeIdx + idx)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      columnGap: 8,
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "700",
                          color: isFocused ? scheme().onPrimaryContainer : scheme().onSurface,
                        }}
                      >
                        {art.title}
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          color: isFocused ? scheme().onPrimaryContainer : scheme().onSurfaceVariant,
                        }}
                      >
                        {art.artistName}
                      </Text>
                    </View>
                    {isFocused ? (
                      <Badge
                        inline
                        accessibilityLabel="当前聚焦卡片"
                        label="当前"
                        containerColor="primary"
                        contentColor="onPrimary"
                      />
                    ) : null}
                  </View>
                </Card>
              );
          })}
        </View>
      </Scroll>
    </View>
  );
}

/**
 * Interactive Quick Review card stack stage with history undo, bookmark/keep toggles,
 * and expand-to-grid mode.
 */
export function Tree__PtiloSpringStackReviewStageState_build(
  props: SpringStackReviewStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const scheme = () => theme().colors;
  const phase = signal<StackReviewPhase>("collapsed");
  const history = signal<readonly number[]>([]);
  const items = () => props.artworks ?? [];

  if (items().length === 0) {
    return (
      <Card
        testID="ptilo_stack_empty"
        variant="outlined"
        shape="large"
        containerColor="surfaceContainerLow"
        accessibilityLabel="无待回顾作品"
        style={{ padding: 24, alignItems: "center", justifyContent: "center" }}
      >
        <Text style={{ fontSize: 13.5, color: scheme().onSurfaceVariant }}>
          暂无可回顾作品，请先刷新推荐流。
        </Text>
      </Card>
    );
  }

  const safeIdx = () => Math.max(0, (props.currentIndex ?? 0) % Math.max(1, items().length));
  const currentArt = () => items()[safeIdx()];
  const progress = () => Math.max(0, Math.min(1, (history().length + 1) / items().length));

  const advanceTo = (nextIdx: number) => {
    history.set([...history(), safeIdx()]);
    props.onAdvanceIndex?.(nextIdx % items().length);
  };

  const undoLast = () => {
    const h = history();
    if (h.length === 0) return;
    const prev = h[h.length - 1];
    history.set(h.slice(0, -1));
    phase.set("collapsed");
    props.onAdvanceIndex?.(prev);
  };

  const phaseLabel = () =>
    phase() === "dragging"
      ? "拖拽中"
      : phase() === "expanded"
        ? "展开空间"
        : phase() === "settlingReturn"
          ? "回弹中"
          : "堆叠态";

  return (
    <View
      testID="ptilo_stack_review_engine"
      accessibilityLabel="快速回顾卡片栈"
      style={{ flex: 1, width: "100%", rowGap: 10 }}
    >
      {/* Header status bar */}
      <View style={{ rowGap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <Text
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 15,
              fontWeight: "700",
              color: scheme().onSurface,
            }}
          >
            {`快速回顾 ${safeIdx() + 1} / ${items().length}`}
          </Text>
          <Badge
            inline
            accessibilityLabel={`已回顾 ${history().length} 张`}
            label={`已回顾 ${history().length}`}
            containerColor="secondaryContainer"
            contentColor="onSecondaryContainer"
          />
          <Badge
            inline
            accessibilityLabel={`当前状态 ${phaseLabel()}`}
            label={phaseLabel()}
            containerColor="surfaceContainerHigh"
            contentColor="onSurfaceVariant"
          />
        </View>
        <View
          style={{
            height: 4,
            width: "100%",
            borderRadius: 999,
            backgroundColor: scheme().surfaceContainerHighest,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: `${Math.round(progress() * 100)}%`,
              height: "100%",
              borderRadius: 999,
              backgroundColor: scheme().primary,
            }}
          />
        </View>
      </View>

      {phase() === "expanded" ? (
        <Tree__PtiloSpringStackReviewStageState__buildExpandedCardsSpace
          artworks={items()}
          currentIndex={safeIdx()}
          onCollapse={() => phase.set("collapsed")}
          onSelectIndex={(idx) => {
            advanceTo(idx);
            phase.set("collapsed");
          }}
        />
      ) : (
        <Card
          testID={`ptilo_stack_card_${currentArt().id}`}
          variant="filled"
          shape="extraLarge"
          containerColor="surfaceContainer"
          accessibilityLabel={`当前卡片 ${currentArt().title}，画师 ${currentArt().artistName}`}
          style={{
            flex: 1,
            position: "relative",
            overflow: "hidden",
            justifyContent: "flex-end",
          }}
        >
          {currentArt().previewUrl ? (
            <Image
              src={currentArt().previewUrl}
              accessibilityLabel={`${currentArt().title} 作品大图`}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: "100%",
                height: "100%",
                objectFit: "contain",
                backgroundColor: scheme().surfaceContainerLowest,
              }}
            />
          ) : null}
          {(currentArt().pageCount ?? 1) > 1 ? (
            <View
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: "rgba(0,0,0,0.62)",
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#FFFFFF" }}>
                {`P${currentArt().pageCount}`}
              </Text>
            </View>
          ) : null}
          <View
            role="button"
            accessibilityLabel={`查看 ${currentArt().title} 详情`}
            onPress={() => props.onOpenDetail?.(currentArt())}
            style={{
              paddingHorizontal: 20,
              paddingVertical: 14,
              backgroundColor: "rgba(0,0,0,0.52)",
              rowGap: 4,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: "800", color: "#FFFFFF" }}>
              {currentArt().title}
            </Text>
            <Text style={{ fontSize: 12.5, color: "rgba(255,255,255,0.82)" }}>
              {currentArt().artistName}
            </Text>
          </View>
        </Card>
      )}

      {/* Bottom control capsule */}
      <Card
        variant="filled"
        shape="extraLarge"
        containerColor="surfaceContainerHigh"
        accessibilityLabel="卡片栈底部操作条"
        style={{
          paddingHorizontal: 10,
          paddingVertical: 6,
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "center",
          columnGap: 6,
          rowGap: 6,
        }}
      >
        <Button
          testID="ptilo_quick_review_undo_btn"
          variant="text"
          size="extraSmall"
          label="撤销"
          disabled={history().length === 0}
          accessibilityLabel={history().length === 0 ? "撤销（无历史记录）" : "撤销上一次切卡"}
          onPress={undoLast}
        />
        <Button
          testID="ptilo_quick_review_bookmark_btn"
          variant={currentArt().bookmarked ? "filled" : "tonal"}
          size="extraSmall"
          label={currentArt().bookmarked ? "已收藏" : "收藏"}
          accessibilityLabel={currentArt().bookmarked ? "取消收藏当前作品" : "收藏当前作品"}
          onPress={() => props.onToggleBookmark?.(currentArt())}
        />
        <Button
          testID="ptilo_quick_review_keep_btn"
          variant={currentArt().kept ? "filled" : "tonal"}
          size="extraSmall"
          label={currentArt().kept ? "已保留" : "保留"}
          accessibilityLabel={currentArt().kept ? "取消本地保留" : "本地保留当前作品"}
          onPress={() => props.onToggleKeep?.(currentArt())}
        />
        <Button
          testID="ptilo_quick_review_expand_btn"
          variant="outlined"
          size="extraSmall"
          label={phase() === "expanded" ? "收起" : "展开多卡"}
          accessibilityLabel="切换多卡展开视图"
          onPress={() => phase.set(phase() === "expanded" ? "collapsed" : "expanded")}
        />
        <Button
          testID="ptilo_quick_review_detail_btn"
          variant="tonal"
          size="extraSmall"
          label="详情"
          accessibilityLabel="查看作品详情"
          onPress={() => props.onOpenDetail?.(currentArt())}
        />
        <Button
          testID="ptilo_quick_review_next_btn"
          variant="filled"
          size="extraSmall"
          label="下一张"
          accessibilityLabel="切换到下一张卡片"
          onPress={() => advanceTo(safeIdx() + 1)}
        />
      </Card>
    </View>
  );
}
