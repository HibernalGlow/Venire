/**
 * Atomic 1:1 adapter for `PtiloSpringStackReviewStage` and `_DragThresholdIndicatorPill`
 * (`vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_stage.dart`).
 *
 * Detail call chain boundary: `onOpenDetail` and `onOpenArtist` are passed as
 * read-only navigation callbacks; no detail page code is imported or modified.
 */

import { signal, Text, View } from "nsh";
import { DownloadGlyph } from "../downloads/DownloadGlyph";
import {
  clampDownloadProgress,
  getDownloadScheme,
  PTILO_DOWNLOAD_SCHEME_DARK,
  PTILO_DOWNLOAD_SCHEME_LIGHT,
} from "../downloads/ptilo_download_models";

function isLightHexColor(color: string): boolean {
  const hex = color.trim().replace(/^#/, "");
  let r: number;
  let g: number;
  let b: number;
  if (hex.length === 3 && /^[0-9a-fA-F]{3}$/.test(hex)) {
    r = parseInt(hex[0] + hex[0], 16);
    g = parseInt(hex[1] + hex[1], 16);
    b = parseInt(hex[2] + hex[2], 16);
  } else if ((hex.length === 6 || hex.length === 8) && /^[0-9a-fA-F]+$/.test(hex)) {
    r = parseInt(hex.slice(0, 2), 16);
    g = parseInt(hex.slice(2, 4), 16);
    b = parseInt(hex.slice(4, 6), 16);
  } else {
    return false;
  }
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

function cardTextColor(topColor: string | undefined, fallbackColor: string): string {
  if (!topColor) return fallbackColor;
  return isLightHexColor(topColor)
    ? PTILO_DOWNLOAD_SCHEME_LIGHT.onSurface
    : PTILO_DOWNLOAD_SCHEME_DARK.onSurface;
}

export type QuickReviewStagePhase =
  | "collapsed"
  | "dragging"
  | "expanded"
  | "settlingReturn"
  | "switching";

export type QuickReviewSettleTarget =
  | "returnToCollapsed"
  | "switchNext"
  | "expandStack";

export interface PtiloQuickReviewArtworkItem {
  readonly id: string;
  readonly numericId: number;
  readonly title: string;
  readonly artistId: string;
  readonly artistName: string;
  readonly pageCount?: number;
  readonly topColor?: string;
  readonly bottomColor?: string;
}

export interface PtiloDragThresholdIndicatorPillProps {
  readonly progress: () => number;
  readonly target: () => QuickReviewSettleTarget;
  readonly hasNext: () => boolean;
  readonly isDark: () => boolean;
  readonly testID?: string;
}

/** 1:1 port of `_DragThresholdIndicatorPill` (`ptilo_quick_review_stage.dart` L688-750). */
export function PtiloDragThresholdIndicatorPill(props: PtiloDragThresholdIndicatorPillProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const pct = () => Math.round(clampDownloadProgress(props.progress()) * 100);

  const label = () => {
    if (!props.hasNext()) return "已是最后一张，松手回弹";
    if (props.target() === "expandStack") return `松手展开多卡 (${pct()}%)`;
    if (props.target() === "switchNext") return "松手切换下一张 · 继续下拉展开";
    return `下拉切换卡片 (${pct()}%)`;
  };

  const palette = () => {
    const s = scheme();
    if (!props.hasNext()) return { bg: s.surfaceContainerHighest, fg: s.onSurfaceVariant };
    if (props.target() === "expandStack") return { bg: s.tertiaryContainer, fg: s.onTertiaryContainer };
    if (props.target() === "switchNext") return { bg: s.primaryContainer, fg: s.onPrimaryContainer };
    return { bg: s.surfaceContainerHighest, fg: s.onSurface };
  };

  return (
    <View
      testID={props.testID ?? "quick_review_drag_threshold_pill"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: palette().bg,
      }}
    >
      <View style={{ width: 42, height: 5, borderRadius: 999, overflow: "hidden", backgroundColor: scheme().surfaceContainerHigh }}>
        <View
          style={{
            height: 5,
            width: `${Math.max(6, pct())}%`,
            borderRadius: 999,
            backgroundColor: scheme().primary,
          }}
        />
      </View>
      <Text style={{ fontSize: 11, fontWeight: "700", color: palette().fg }}>{label()}</Text>
    </View>
  );
}

export interface PtiloSpringStackReviewStageProps {
  readonly artworks: () => readonly PtiloQuickReviewArtworkItem[];
  readonly currentIndex: () => number;
  readonly onAdvanceIndex: (nextIndex: number) => void;
  readonly bookmarkedIds?: () => ReadonlySet<string>;
  readonly keptIds?: () => ReadonlySet<number>;
  readonly isDark: () => boolean;
  readonly onOpenDetail?: (artwork: PtiloQuickReviewArtworkItem) => void;
  readonly onToggleBookmark?: (artwork: PtiloQuickReviewArtworkItem) => void;
  readonly onToggleKeep?: (artwork: PtiloQuickReviewArtworkItem) => void;
  readonly onOpenArtist?: (artistId: string, artistName: string) => void;
  readonly testID?: string;
}

export function PtiloSpringStackReviewStageAdapter(props: PtiloSpringStackReviewStageProps) {
  const scheme = () => getDownloadScheme(props.isDark());
  const phase = signal<QuickReviewStagePhase>("collapsed");
  const history = signal<number[]>([]);

  const safeIdx = () => {
    const list = props.artworks();
    if (list.length === 0) return 0;
    return ((props.currentIndex() % list.length) + list.length) % list.length;
  };

  const currentArt = (): PtiloQuickReviewArtworkItem | null => {
    const list = props.artworks();
    if (list.length === 0) return null;
    return list[safeIdx()] ?? null;
  };

  const advanceWithHistory = (fromIdx: number, toIdx: number) => {
    history.update((h) => [...h.slice(-199), fromIdx]);
    props.onAdvanceIndex(toIdx);
  };

  const undoLast = () => {
    const h = history();
    if (h.length === 0) return;
    const prevIdx = h[h.length - 1];
    history.set(h.slice(0, -1));
    phase.set("collapsed");
    props.onAdvanceIndex(prevIdx);
  };

  const phaseLabel = () => {
    switch (phase()) {
      case "collapsed":
        return "堆叠态";
      case "dragging":
        return "拖拽中";
      case "expanded":
        return "展开空间";
      case "settlingReturn":
        return "回弹中";
      default:
        return "切换中";
    }
  };

  const progressPct = () => {
    const total = props.artworks().length;
    if (total === 0) return 0;
    return Math.round(clampDownloadProgress((history().length + 1) / total) * 100);
  };

  const remainingArtworks = () => props.artworks().slice(safeIdx());

  return (
    <View
      testID={props.testID ?? "ptilo_stack_review_engine"}
      style={{ flexDirection: "column", rowGap: 10 }}
    >
      {props.artworks().length === 0 ? (
        <View
          testID="ptilo_stack_review_empty"
          style={{
            padding: 24,
            borderRadius: 18,
            backgroundColor: scheme().surfaceContainerLow,
            alignItems: "center",
          }}
        >
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>
            暂无可回顾作品，请先刷新推荐流
          </Text>
        </View>
      ) : (
        <View style={{ flexDirection: "column", rowGap: 10 }}>
          {/* Header + progress */}
          <View style={{ flexDirection: "column", rowGap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <DownloadGlyph name="layers" size={16} color={() => scheme().primary} />
              <Text style={{ flex: 1, fontSize: 14, fontWeight: "700", color: scheme().onSurface }}>
                {`快速回顾 (${safeIdx() + 1}/${props.artworks().length})`}
              </Text>
              <View
                testID="stack_review_history_badge"
                style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
              >
                <Text style={{ fontSize: 11, color: scheme().onSecondaryContainer }}>
                  {`已回顾 ${history().length}`}
                </Text>
              </View>
              <View
                testID="stack_review_phase_badge"
                style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: scheme().surfaceContainerHigh }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurfaceVariant }}>
                  {phaseLabel()}
                </Text>
              </View>
            </View>
            <View style={{ height: 4, borderRadius: 999, overflow: "hidden", backgroundColor: scheme().surfaceContainerHigh }}>
              <View style={{ height: 4, width: `${progressPct()}%`, borderRadius: 999, backgroundColor: scheme().primary }} />
            </View>
          </View>

          {/* Expanded Space vs Collapsed Stack */}
          <If when={phase() === "expanded"}>
            <View testID="ptilo_stack_expanded_space" style={{ rowGap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: scheme().primary }}>
                    {`多卡展开视图 · 剩余 ${remainingArtworks().length} 张`}
                  </Text>
                  <Text style={{ fontSize: 10, color: scheme().onSurfaceVariant }}>
                    点击任意卡片聚焦并返回卡堆
                  </Text>
                </View>
                <View
                  testID="ptilo_stack_collapse_button"
                  role="button"
                  onPress={() => phase.set("collapsed")}
                  style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>收起堆叠</Text>
                </View>
              </View>

              <Each of={remainingArtworks()} key={(a) => a.id}>
                {(art, relIdx) => (
                  <View
                    testID={`ptilo_stack_expanded_card_${art().id}`}
                    role="button"
                    onPress={() => {
                      advanceWithHistory(safeIdx(), safeIdx() + relIdx());
                      phase.set("collapsed");
                    }}
                    style={{
                      padding: 14,
                      borderRadius: 18,
                      backgroundColor: art().topColor ?? scheme().surfaceContainerHigh,
                      borderWidth: relIdx() === 0 ? 1.5 : 1,
                      borderColor: relIdx() === 0 ? scheme().primary : scheme().outlineVariant,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: cardTextColor(art().topColor, scheme().onSurface),
                      }}
                    >
                      {`${art().title} · ${art().artistName}`}
                    </Text>
                  </View>
                )}
              </Each>
            </View>
          </If>

          <If when={phase() !== "expanded"}>
            <View
              testID="ptilo_stack_top_card"
              role="button"
              onPress={() => {
                const art = currentArt();
                if (art) props.onOpenDetail?.(art);
              }}
              style={{
                padding: 18,
                minHeight: 168,
                borderRadius: 22,
                backgroundColor: currentArt()?.topColor ?? scheme().primaryContainer,
                justifyContent: "flex-end",
                rowGap: 4,
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "800",
                  color: cardTextColor(currentArt()?.topColor, scheme().onPrimaryContainer),
                }}
              >
                {currentArt()?.title ?? ""}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: cardTextColor(currentArt()?.topColor, scheme().onPrimaryContainer),
                  opacity: 0.82,
                }}
              >
                {`${currentArt()?.artistName ?? ""} · 下滑切换 / 深拉展开`}
              </Text>
            </View>
          </If>

          {/* Bottom Action Capsule */}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "center",
              columnGap: 6,
              rowGap: 6,
              padding: 8,
              borderRadius: 999,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <View
              testID="ptilo_quick_review_undo_btn"
              role="button"
              onPress={undoLast}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: scheme().surfaceContainerLow,
                opacity: history().length > 0 ? 1 : 0.42,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>撤销</Text>
            </View>

            <View
              testID="ptilo_quick_review_bookmark_btn"
              role="button"
              onPress={() => {
                const art = currentArt();
                if (art) props.onToggleBookmark?.(art);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor:
                  currentArt() && props.bookmarkedIds?.().has(currentArt()!.id)
                    ? scheme().errorContainer
                    : scheme().surfaceContainerLow,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color:
                    currentArt() && props.bookmarkedIds?.().has(currentArt()!.id)
                      ? scheme().onErrorContainer
                      : scheme().onSurface,
                }}
              >
                {currentArt() && props.bookmarkedIds?.().has(currentArt()!.id) ? "已收藏" : "收藏"}
              </Text>
            </View>

            <View
              testID="ptilo_quick_review_keep_btn"
              role="button"
              onPress={() => {
                const art = currentArt();
                if (art) props.onToggleKeep?.(art);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor:
                  currentArt() && props.keptIds?.().has(currentArt()!.numericId)
                    ? scheme().primaryContainer
                    : scheme().surfaceContainerLow,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color:
                    currentArt() && props.keptIds?.().has(currentArt()!.numericId)
                      ? scheme().onPrimaryContainer
                      : scheme().onSurface,
                }}
              >
                {currentArt() && props.keptIds?.().has(currentArt()!.numericId) ? "已留存" : "留存"}
              </Text>
            </View>

            <View
              testID="ptilo_quick_review_artist_btn"
              role="button"
              onPress={() => {
                const art = currentArt();
                if (art) props.onOpenArtist?.(art.artistId, art.artistName);
              }}
              style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().surfaceContainerLow }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>画师</Text>
            </View>

            <View
              testID="ptilo_quick_review_detail_btn"
              role="button"
              onPress={() => {
                const art = currentArt();
                if (art) props.onOpenDetail?.(art);
              }}
              style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().secondaryContainer }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSecondaryContainer }}>查看详情</Text>
            </View>

            <View
              testID="ptilo_quick_review_expand_btn"
              role="button"
              onPress={() => phase.update((p) => (p === "expanded" ? "collapsed" : "expanded"))}
              style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().surfaceContainerLow }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onSurface }}>
                {phase() === "expanded" ? "收起" : "展开多卡"}
              </Text>
            </View>

            <View
              testID="ptilo_quick_review_next_btn"
              role="button"
              onPress={() => {
                const total = props.artworks().length;
                if (total > 0) advanceWithHistory(safeIdx(), (safeIdx() + 1) % total);
              }}
              style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: scheme().primaryContainer }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme().onPrimaryContainer }}>下一张</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}
