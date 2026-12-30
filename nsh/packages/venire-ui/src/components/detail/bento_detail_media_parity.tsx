/**
 * 1:1 parity port from `flutter/packages/venire_bento_detail/lib/src/`:
 * - `centered_media_carousel.dart` -> `MediaCarouselLayout`, `CenteredMediaCarousel`
 * - `danmaku_overlay.dart` -> `DanmakuSource`, `DanmakuRegion`, `DanmakuEntry`, `isDanmakuSpamText`, `DanmakuOverlay`
 * - `detail_edge_drag_scroll_controller.dart` -> `DetailEdgeDragScrollController`
 */

import { signal, Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { detailSchemeFromExpressiveColors } from "./detail_tokens";

// ---------------------------------------------------------------------------
// 1. CenteredMediaCarousel (from centered_media_carousel.dart)
// ---------------------------------------------------------------------------

export const MediaCarouselLayout = {
  centered: "centered",
  leading: "leading",
} as const;

export type MediaCarouselLayout =
  (typeof MediaCarouselLayout)[keyof typeof MediaCarouselLayout];

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Computes native M3 Expressive flex weights matching Flutter's `_weights`.
 * Interior pages use `[1, 8, 1]`; boundaries clip the outer slot naturally.
 */
export function computeCarouselWeights(
  count: number,
  currentIndex: number,
  layout: MediaCarouselLayout,
): readonly number[] {
  const safeCount = clampInt(count, 1, 200);
  if (safeCount <= 1) return [1];
  if (layout !== MediaCarouselLayout.centered) return [8, 2];
  if (safeCount === 2) return currentIndex === 0 ? [8, 1] : [1, 8];
  return [1, 8, 1];
}

export interface CarouselSlotItem {
  readonly index: number;
  readonly weight: number;
  readonly active: boolean;
}

export function buildCarouselSlots(
  count: number,
  currentIndex: number,
  layout: MediaCarouselLayout,
): readonly CarouselSlotItem[] {
  const safeCount = clampInt(count, 1, 200);
  const idx = clampInt(currentIndex, 0, safeCount - 1);
  if (safeCount <= 1) {
    return [{ index: 0, weight: 1, active: true }];
  }
  if (layout !== MediaCarouselLayout.centered) {
    const slots: CarouselSlotItem[] = [{ index: idx, weight: 8, active: true }];
    if (idx + 1 < safeCount) {
      slots.push({ index: idx + 1, weight: 2, active: false });
    }
    return slots;
  }
  if (safeCount === 2) {
    return idx === 0
      ? [
          { index: 0, weight: 8, active: true },
          { index: 1, weight: 1, active: false },
        ]
      : [
          { index: 0, weight: 1, active: false },
          { index: 1, weight: 8, active: true },
        ];
  }
  const slots: CarouselSlotItem[] = [];
  if (idx > 0) slots.push({ index: idx - 1, weight: 1, active: false });
  slots.push({ index: idx, weight: 8, active: true });
  if (idx + 1 < safeCount) slots.push({ index: idx + 1, weight: 1, active: false });
  return slots;
}

export interface CenteredMediaCarouselProps {
  readonly pageCount: number;
  readonly pageBuilder: (index: number, active: boolean) => any;
  readonly mediaKey?: string | number | null;
  readonly initialPage?: number;
  readonly showThumbnailStrip?: boolean;
  readonly onPageTap?: (index: number) => void;
  readonly onPageChanged?: (index: number) => void;
  readonly activePage?: number;
  readonly focusBeforeOpen?: boolean;
  readonly layout?: MediaCarouselLayout;
  readonly wheelScrollsHorizontally?: boolean;
  readonly isDark?: () => boolean;
}

export function CenteredMediaCarousel(props: CenteredMediaCarouselProps) {
  const theme = useVenireExpressiveTheme();
  const isDark = props.isDark ? props.isDark() : false;
  const scheme = detailSchemeFromExpressiveColors(
    theme().colors,
    isDark,
    theme().amoledBlack,
  );

  const count = clampInt(props.pageCount, 1, 200);
  const layout = props.layout ?? MediaCarouselLayout.centered;
  const showStrip = (props.showThumbnailStrip ?? true) && count > 1;
  const wheelEnabled = props.wheelScrollsHorizontally ?? true;

  const initialIdx = clampInt(props.activePage ?? props.initialPage ?? 0, 0, count - 1);
  const focusedIndex = signal(initialIdx);
  const lastMediaKey = signal<string | number | null | undefined>(props.mediaKey);
  const lastCount = signal(count);
  const lastLayout = signal<MediaCarouselLayout>(layout);

  if (
    lastMediaKey() !== props.mediaKey ||
    lastCount() !== count ||
    lastLayout() !== layout
  ) {
    lastMediaKey.set(props.mediaKey);
    lastCount.set(count);
    lastLayout.set(layout);
    const nextTarget =
      props.activePage !== undefined
        ? clampInt(props.activePage, 0, count - 1)
        : lastMediaKey() !== props.mediaKey
          ? clampInt(props.initialPage ?? 0, 0, count - 1)
          : clampInt(focusedIndex(), 0, count - 1);
    focusedIndex.set(nextTarget);
  } else if (props.activePage !== undefined) {
    const clampedTarget = clampInt(props.activePage, 0, count - 1);
    if (clampedTarget !== focusedIndex()) {
      focusedIndex.set(clampedTarget);
    }
  }

  const setFocusedIndex = (index: number, notify = true) => {
    const clamped = clampInt(index, 0, count - 1);
    if (clamped === focusedIndex()) return;
    focusedIndex.set(clamped);
    if (notify) props.onPageChanged?.(clamped);
  };

  const handleTap = (index: number) => {
    if (props.focusBeforeOpen && index !== focusedIndex()) {
      setFocusedIndex(index);
      return;
    }
    props.onPageTap?.(index);
  };

  const handleWheel = (event: { deltaX?: number; deltaY?: number }) => {
    if (!wheelEnabled || count <= 1) return;
    const dy = event?.deltaY ?? 0;
    const dx = event?.deltaX ?? 0;
    if (dy === 0 || Math.abs(dy) <= Math.abs(dx)) return;
    setFocusedIndex(focusedIndex() + (dy > 0 ? 1 : -1));
  };

  const activeIdx = clampInt(focusedIndex(), 0, count - 1);
  const slots = buildCarouselSlots(count, activeIdx, layout);
  const indices = Array.from({ length: count }, (_, i) => i);

  return (
    <View class="flex-col w-full flex-1" style={{ minHeight: 0 }}>
      <View
        class="flex-row flex-1 w-full gap-[8px]"
        style={{ minHeight: 0, overflow: "hidden" }}
        onWheel={handleWheel}
      >
        {slots.map((slot) => (
          <View
            key={`slot-${slot.index}`}
            accessibilityLabel={`第 ${slot.index + 1} 页媒体，共 ${count} 页`}
            accessibilityState={{ selected: slot.active }}
            onClick={() => handleTap(slot.index)}
            class="overflow-hidden"
            style={{ cursor: "pointer",
              flexGrow: slot.weight,
              flexShrink: 1,
              flexBasis: 0,
              minWidth: 0,
              borderRadius: slot.active ? 20 : 14,
            }}
          >
            {props.pageBuilder(slot.index, slot.active)}
          </View>
        ))}
      </View>

      {showStrip ? (
        <View
          class="flex-row items-center justify-center gap-[6px]"
          style={{ height: 44, marginTop: 8, overflow: "hidden" }}
        >
          {indices.map((idx) => {
            const selected = idx === activeIdx;
            return (
              <View
                key={`thumb-${idx}`}
                accessibilityLabel={`切换到第 ${idx + 1} 页`}
                accessibilityState={{ selected }}
                onClick={() => setFocusedIndex(idx)}
                class="items-center justify-center"
                style={{ cursor: "pointer",
                  width: selected ? 44 : 36,
                  height: 36,
                  flexShrink: 0,
                  borderRadius: 10,
                  backgroundColor: selected
                    ? scheme.primaryContainer
                    : scheme.surfaceContainerHigh,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? scheme.primary : scheme.outlineVariant,
                }}
              >
                <Text
                  class="text-[11px] leading-[14px]"
                  style={{
                    fontWeight: selected ? "700" : "400",
                    color: selected
                      ? scheme.onPrimaryContainer
                      : scheme.onSurfaceVariant,
                  }}
                >
                  {`${idx + 1}`}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

CenteredMediaCarousel.leading = function CenteredMediaCarouselLeading(
  props: Omit<CenteredMediaCarouselProps, "layout">,
) {
  return <CenteredMediaCarousel {...props} layout={MediaCarouselLayout.leading} />;
};

// ---------------------------------------------------------------------------
// 2. DanmakuOverlay (from danmaku_overlay.dart)
// ---------------------------------------------------------------------------

export const DanmakuSource = {
  comments: "comments",
  tags: "tags",
  artistWorks: "artistWorks",
  recommendations: "recommendations",
} as const;

export type DanmakuSource = (typeof DanmakuSource)[keyof typeof DanmakuSource];

export const DANMAKU_SOURCE_LABELS: Record<DanmakuSource, string> = {
  [DanmakuSource.comments]: "评论",
  [DanmakuSource.tags]: "标签",
  [DanmakuSource.artistWorks]: "画师",
  [DanmakuSource.recommendations]: "推荐",
};

export function danmakuSourceLabel(source: DanmakuSource): string {
  return DANMAKU_SOURCE_LABELS[source];
}

export const DanmakuRegion = {
  topHalf: "topHalf",
  full: "full",
  bottomStrip: "bottomStrip",
} as const;

export type DanmakuRegion = (typeof DanmakuRegion)[keyof typeof DanmakuRegion];

export class DanmakuEntry {
  readonly text: string;
  readonly source: DanmakuSource;
  readonly isSpam: boolean;

  constructor(params: {
    readonly text: string;
    readonly source: DanmakuSource;
    readonly isSpam?: boolean;
  }) {
    this.text = params.text;
    this.source = params.source;
    this.isSpam = params.isSpam ?? false;
  }
}

const MEANINGFUL_TEXT_RE = /[A-Za-z\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;
const REPEATED_CHAR_RE = /(.)\1{5,}/;

/**
 * Sync mirror of Rust `ptilo_domain::is_danmaku_spam` rule used for
 * immediate first-frame spam filtering.
 */
export function isDanmakuSpamText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0) return false;
  if (!MEANINGFUL_TEXT_RE.test(trimmed)) return true;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes("http://") ||
    lower.includes("https://") ||
    lower.includes("www.")
  ) {
    return true;
  }
  return REPEATED_CHAR_RE.test(trimmed);
}

export interface DanmakuTrackItem {
  readonly entry: DanmakuEntry;
  readonly track: number;
  readonly label: string;
  readonly estimatedWidth: number;
}

/**
 * Filters danmaku entries and assigns non-overlapping horizontal lanes
 * according to the active `DanmakuRegion`.
 */
export function layoutDanmakuTracks(
  entries: readonly DanmakuEntry[],
  enabledSources: ReadonlySet<DanmakuSource>,
  region: DanmakuRegion = DanmakuRegion.topHalf,
  filterSpam = true,
  filterEmpty = true,
  maxItems = 6,
): readonly DanmakuTrackItem[][] {
  const laneCount =
    region === DanmakuRegion.bottomStrip
      ? 1
      : region === DanmakuRegion.full
        ? 3
        : 2;

  const visible = entries
    .filter(
      (e) =>
        enabledSources.has(e.source) &&
        (!filterSpam || !(e.isSpam || isDanmakuSpamText(e.text))) &&
        (!filterEmpty || e.text.trim().length > 0),
    )
    .slice(0, maxItems);

  const lanes: DanmakuTrackItem[][] = Array.from({ length: laneCount }, () => []);
  const laneWidths = new Array<number>(laneCount).fill(0);

  for (const entry of visible) {
    const label = `${danmakuSourceLabel(entry.source)} · ${entry.text}`;
    const estimatedWidth = Math.max(48, label.length * 10 + 20);
    let targetLane = 0;
    for (let i = 1; i < laneCount; i++) {
      if (laneWidths[i] < laneWidths[targetLane]) {
        targetLane = i;
      }
    }
    lanes[targetLane].push({ entry, track: targetLane, label, estimatedWidth });
    laneWidths[targetLane] += estimatedWidth + 8;
  }

  return lanes.filter((lane) => lane.length > 0);
}

export interface DanmakuOverlayProps {
  readonly entries: readonly DanmakuEntry[];
  readonly enabledSources: ReadonlySet<DanmakuSource>;
  readonly region?: DanmakuRegion;
  readonly filterSpam?: boolean;
  readonly filterEmpty?: boolean;
}

export function DanmakuOverlay(props: DanmakuOverlayProps) {
  const theme = useVenireExpressiveTheme();
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      theme().colors,
      theme().isDark,
      theme().amoledBlack,
    );
  const region = props.region ?? DanmakuRegion.topHalf;
  const lanes = layoutDanmakuTracks(
    props.entries,
    props.enabledSources,
    region,
    props.filterSpam ?? true,
    props.filterEmpty ?? true,
    6,
  );

  if (lanes.length === 0) return null;

  const justifyContent =
    region === DanmakuRegion.bottomStrip
      ? "flex-end"
      : region === DanmakuRegion.full
        ? "center"
        : "flex-start";

  return (
    <View
      class="flex-col w-full h-full"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        padding: 12,
        justifyContent,
        alignItems: "flex-start",
        pointerEvents: "none",
      }}
    >
      <View class="flex-col gap-[6px]" style={{ maxWidth: "100%" }}>
        {lanes.map((lane, laneIdx) => (
          <View
            key={`lane-${laneIdx}`}
            class="flex-row flex-wrap items-center gap-[8px]"
            style={{ maxWidth: "100%" }}
          >
            {lane.map((item, itemIdx) => (
              <View
                key={`dm-${laneIdx}-${itemIdx}`}
                style={{
                  paddingLeft: 10,
                  paddingRight: 10,
                  paddingTop: 4,
                  paddingBottom: 4,
                  borderRadius: 999,
                  backgroundColor: scheme().mediaScrim,
                }}
              >
                <Text
                  class="text-[12px]"
                  style={{
                    color: scheme().onMediaScrim,
                    lineHeight: 14.4,
                  }}
                >
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 3. DetailEdgeDragScrollController (from detail_edge_drag_scroll_controller.dart)
// ---------------------------------------------------------------------------

export interface EdgeDragDetails {
  readonly primaryDelta: number;
  readonly timestampMs?: number;
}

export interface EdgeDragEndDetails {
  readonly primaryVelocity: number;
}

export interface EdgeDragHandle {
  update(details: EdgeDragDetails): void;
  end(details: EdgeDragEndDetails): void;
  cancel(): void;
}

export interface DetailEdgeDragScrollControllerOptions {
  readonly onPull: () => EdgeDragHandle | null;
  readonly minScrollExtent?: number;
  readonly maxScrollExtent?: number;
  readonly initialPixels?: number;
  readonly axisDirection?: "down" | "up" | "left" | "right";
}

/**
 * Lets a detail panel hand an outward drag starting at its top edge to the
 * surrounding canvas without competing against the scroll view for the gesture.
 * All other drags keep the scroll view's native physics and velocity.
 */
export class DetailEdgeDragScrollController {
  readonly onPull: () => EdgeDragHandle | null;
  axisDirection: "down" | "up" | "left" | "right";
  minScrollExtent: number;
  maxScrollExtent: number;
  private _pixels: number;
  private _velocity = 0;

  constructor(options: DetailEdgeDragScrollControllerOptions) {
    this.onPull = options.onPull;
    this.axisDirection = options.axisDirection ?? "down";
    this.minScrollExtent = options.minScrollExtent ?? 0;
    this.maxScrollExtent = options.maxScrollExtent ?? 0;
    this._pixels = this.clampOffset(options.initialPixels ?? 0);
  }

  get pixels(): number {
    return this._pixels;
  }

  get velocity(): number {
    return this._velocity;
  }

  clampOffset(offset: number): number {
    if (!Number.isFinite(offset)) return this.minScrollExtent;
    return Math.max(this.minScrollExtent, Math.min(this.maxScrollExtent, offset));
  }

  setExtents(minScrollExtent: number, maxScrollExtent: number): void {
    this.minScrollExtent = minScrollExtent;
    this.maxScrollExtent = Math.max(minScrollExtent, maxScrollExtent);
    this._pixels = this.clampOffset(this._pixels);
  }

  jumpTo(offset: number): number {
    this._pixels = this.clampOffset(offset);
    this._velocity = 0;
    return this._pixels;
  }

  /**
   * Mirrors `_DetailEdgeDragPosition.drag` and `_DetailEdgeDrag` handover logic.
   * When dragging downward from `pixels === minScrollExtent`, the first non-zero
   * positive motion hands control to `onPull()` and prevents fling bleed on end.
   */
  drag(onCancel?: () => void): EdgeDragHandle {
    const canPull =
      this.axisDirection === "down" && this._pixels === this.minScrollExtent;

    let pullDrag: EdgeDragHandle | null = null;
    let directionDecided = false;
    let lastTimestampMs: number | undefined;
    let cancelled = false;

    const scrollDrag: EdgeDragHandle = {
      update: (details) => {
        if (cancelled) return;
        const dy = details.primaryDelta;
        const nextPixels = this.clampOffset(this._pixels - dy);
        if (details.timestampMs !== undefined && lastTimestampMs !== undefined) {
          const dtSec = (details.timestampMs - lastTimestampMs) / 1000;
          if (dtSec > 0) {
            this._velocity = -dy / dtSec;
          }
        }
        lastTimestampMs = details.timestampMs;
        this._pixels = nextPixels;
      },
      end: (details) => {
        if (cancelled) return;
        this._velocity = -details.primaryVelocity;
      },
      cancel: () => {
        if (cancelled) return;
        cancelled = true;
        this._velocity = 0;
        onCancel?.();
      },
    };

    if (!canPull) return scrollDrag;

    return {
      update: (details) => {
        const dy = details.primaryDelta;
        if (!directionDecided && dy !== 0) {
          directionDecided = true;
          if (dy > 0) {
            pullDrag = this.onPull();
          }
        }
        (pullDrag ?? scrollDrag).update(details);
      },
      end: (details) => {
        if (pullDrag) {
          pullDrag.end(details);
          // Do not send canvas velocity to the scroll view as a fling.
          scrollDrag.cancel();
        } else {
          scrollDrag.end(details);
        }
      },
      cancel: () => {
        pullDrag?.cancel();
        scrollDrag.cancel();
      },
    };
  }
}
