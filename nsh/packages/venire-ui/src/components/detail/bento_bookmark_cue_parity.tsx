/**
 * 1:1 Flutter → NSH parity port for `flutter/packages/venire_bento_detail/lib/src/`:
 * - `bookmark_artist_cue.dart`: `kBookmarkArtistCueDuration`, `kBookmarkArtistCueHoverGrace`,
 *   `BookmarkArtistCuePlacement`, `ActiveBookmarkArtistCue`, `shouldTriggerBookmarkArtistCue`,
 *   `BookmarkArtistCueStore`
 * - `bookmark_artist_cue_widget.dart`: `resolveBookmarkArtistPlacement`, `BookmarkArtistAnchor`
 */

import { Text, View } from "nsh";
import {
  VENIRE_DETAIL_SCHEME_CALM_DARK,
  detailHexAlpha,
  detailHeartBounceScale,
  type VenireDetailScheme,
} from "./detail_tokens";

// ---------------------------------------------------------------------------
// 1. bookmark_artist_cue.dart
// ---------------------------------------------------------------------------

/** 自动弹性收回时长（3.2 秒） */
export const kBookmarkArtistCueDuration = 3200;
/** 桌面端悬停移出后的宽限收回时长（800 毫秒） */
export const kBookmarkArtistCueHoverGrace = 800;

export const BookmarkArtistCuePlacement = {
  startAttached: "startAttached",
  aboveCenter: "aboveCenter",
} as const;

export type BookmarkArtistCuePlacement =
  (typeof BookmarkArtistCuePlacement)[keyof typeof BookmarkArtistCuePlacement];

export interface ActiveBookmarkArtistCue {
  readonly sourceKey: string;
  readonly workId: string;
  readonly artistName: string;
  readonly token: number;
}

export function shouldTriggerBookmarkArtistCue(params: {
  readonly wasBookmarked: boolean;
  readonly nowBookmarked: boolean;
  readonly hasArtistTarget: boolean;
}): boolean {
  return !params.wasBookmarked && params.nowBookmarked && params.hasArtistTarget;
}

export type BookmarkArtistCueListener = () => void;

/**
 * 全局单一活跃收藏快跳胶囊协调器（1:1 复刻 `BookmarkArtistCueStore`）。
 */
export class BookmarkArtistCueStore {
  private _nextToken = 1;
  private _activeCue: ActiveBookmarkArtistCue | null = null;
  private _disposed = false;
  private readonly _listeners = new Set<BookmarkArtistCueListener>();

  get activeCue(): ActiveBookmarkArtistCue | null {
    return this._activeCue;
  }

  addListener(listener: BookmarkArtistCueListener): void {
    if (this._disposed) return;
    this._listeners.add(listener);
  }

  removeListener(listener: BookmarkArtistCueListener): void {
    this._listeners.delete(listener);
  }

  private notifyListeners(): void {
    for (const listener of this._listeners) {
      listener();
    }
  }

  show(params: {
    readonly sourceKey: string;
    readonly workId: string;
    readonly artistName: string;
  }): void {
    if (this._disposed) return;
    this._activeCue = {
      sourceKey: params.sourceKey,
      workId: params.workId,
      artistName: params.artistName,
      token: this._nextToken++,
    };
    this.notifyListeners();
  }

  dismiss(sourceKey?: string): void {
    if (this._disposed) return;
    const current = this._activeCue;
    if (current === null) return;
    if (sourceKey === undefined || current.sourceKey === sourceKey) {
      this._activeCue = null;
      this.notifyListeners();
    }
  }

  isActive(sourceKey: string, workId: string): boolean {
    const current = this._activeCue;
    return (
      current !== null &&
      current.sourceKey === sourceKey &&
      current.workId === workId
    );
  }

  dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    this._activeCue = null;
    this._listeners.clear();
  }
}

// ---------------------------------------------------------------------------
// 2. bookmark_artist_cue_widget.dart
// ---------------------------------------------------------------------------

export interface CueRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface CueSize {
  readonly width: number;
  readonly height: number;
}

export interface CueOffset {
  readonly dx: number;
  readonly dy: number;
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * 1:1 移植 `resolveBookmarkArtistPlacement`：
 * 胶囊在目标 Overlay 坐标系内定位，统一 `margin = 8px` 夹取；
 * `startAttached` 贴合按钮左侧，左侧空间不足翻到正上方（顶部不足翻下方）；
 * `aboveCenter` 悬于按钮正上方，顶部空间不足自动翻到下方。
 */
export function resolveBookmarkArtistPlacement(params: {
  readonly anchorBounds: CueRect;
  readonly popupSize: CueSize;
  readonly overlaySize: CueSize;
  readonly placement: BookmarkArtistCuePlacement;
  readonly gap: number;
  readonly margin?: number;
}): CueOffset {
  const { anchorBounds, popupSize, overlaySize, placement, gap } = params;
  const margin = params.margin ?? 8;
  if (
    !Number.isFinite(overlaySize.width) ||
    !Number.isFinite(overlaySize.height) ||
    overlaySize.width <= 0 ||
    overlaySize.height <= 0
  ) {
    return { dx: 0, dy: 0 };
  }
  const maxX = Math.max(margin, overlaySize.width - popupSize.width - margin);
  const maxY = Math.max(margin, overlaySize.height - popupSize.height - margin);
  const anchorBottom = anchorBounds.top + anchorBounds.height;

  let x: number;
  let y: number;
  if (placement === BookmarkArtistCuePlacement.aboveCenter) {
    x = anchorBounds.left + (anchorBounds.width - popupSize.width) / 2;
    const aboveY = anchorBounds.top - popupSize.height - gap;
    y = aboveY >= margin ? aboveY : anchorBottom + gap;
  } else {
    const leftX = anchorBounds.left - popupSize.width - gap;
    if (leftX >= margin) {
      x = leftX;
      y = anchorBounds.top + (anchorBounds.height - popupSize.height) / 2;
    } else {
      x = anchorBounds.left + (anchorBounds.width - popupSize.width) / 2;
      const aboveY = anchorBounds.top - popupSize.height - gap;
      y = aboveY >= margin ? aboveY : anchorBottom + gap;
    }
  }

  return {
    dx: clamp(x, margin, maxX),
    dy: clamp(y, margin, maxY),
  };
}

export interface BookmarkArtistAnchorProps {
  readonly store: BookmarkArtistCueStore;
  readonly sourceKey: string;
  readonly workId: string;
  readonly artistName: string;
  readonly bookmarked: boolean;
  readonly onToggleBookmark: () => void;
  readonly onOpenArtist: () => void;
  readonly placement?: BookmarkArtistCuePlacement;
  readonly compact?: boolean;
  readonly hovered?: boolean;
  readonly reactionHoldActive?: boolean;
  readonly countdownProgress?: number;
  readonly heartAnimationProgress?: number;
  readonly onCueHoverChange?: (hovered: boolean) => void;
  readonly scheme?: VenireDetailScheme;
  readonly testID?: string;
}

/**
 * 1:1 复刻 `BookmarkArtistAnchor`：
 * - 不改变收藏按钮占位；
 * - 仅「未收藏 → 已收藏」且存在画师目标时激活 `BookmarkArtistCueStore` 并触发心形弹性缩放；
 * - 底部 `2px` 进度条展示剩余倒计时（3.2s / 悬停移出后 800ms 宽限）；
 * - 反应轮盘长按活跃期间自动抑制快跳胶囊避免浮层重叠。
 */
export function BookmarkArtistAnchor(props: BookmarkArtistAnchorProps) {
  const s = props.scheme ?? VENIRE_DETAIL_SCHEME_CALM_DARK;
  const compact = Boolean(props.compact);
  const placement = props.placement ?? BookmarkArtistCuePlacement.startAttached;
  const hovered = Boolean(props.hovered);
  const reactionHoldActive = Boolean(props.reactionHoldActive);
  const cueActive =
    !reactionHoldActive &&
    props.bookmarked &&
    props.store.isActive(props.sourceKey, props.workId);
  const progress = clamp(props.countdownProgress ?? 1, 0, 1);
  const heartScale = detailHeartBounceScale(props.heartAnimationProgress ?? 0);
  const buttonSize = compact ? 32 : 40;
  const iconSize = compact ? 16 : 18;
  const gap = placement === BookmarkArtistCuePlacement.aboveCenter ? 8 : 6;
  const initial = props.artistName.length > 0 ? props.artistName.charAt(0) : "?";

  const handleToggle = () => {
    const nextBookmarked = !props.bookmarked;
    props.onToggleBookmark();
    if (
      shouldTriggerBookmarkArtistCue({
        wasBookmarked: props.bookmarked,
        nowBookmarked: nextBookmarked,
        hasArtistTarget: props.artistName.length > 0,
      })
    ) {
      props.store.show({
        sourceKey: props.sourceKey,
        workId: props.workId,
        artistName: props.artistName,
      });
    } else {
      props.store.dismiss(props.sourceKey);
    }
  };

  const handleOpenArtist = () => {
    props.store.dismiss(props.sourceKey);
    props.onOpenArtist();
  };

  return (
    <View testID={props.testID} style={{ position: "relative", alignItems: "center", justifyContent: "center" }}>
      {cueActive ? (
        <View
          role="button"
          accessibilityLabel={`前往画师${props.artistName || "主页"}`}
          onPress={handleOpenArtist}
          style={{
            position: "absolute",
            right: placement === BookmarkArtistCuePlacement.startAttached ? buttonSize + gap : undefined,
            bottom: placement === BookmarkArtistCuePlacement.aboveCenter ? buttonSize + gap : undefined,
            maxWidth: 196,
            borderRadius: 999,
            backgroundColor: hovered ? s.secondaryContainer : s.surfaceContainerHighest,
            borderWidth: 1,
            borderColor: detailHexAlpha(s.tertiary, 0.34),
            overflow: "hidden",
            zIndex: 20,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 6,
              paddingTop: 5,
              paddingRight: 9,
              paddingBottom: 7,
            }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: s.primaryContainer,
                alignItems: "center",
                justifyContent: "center",
                marginRight: 6,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "700", color: s.onPrimaryContainer }}>
                {initial}
              </Text>
            </View>
            <Text
              class="truncate"
              style={{
                fontSize: 12,
                lineHeight: 16,
                fontWeight: "600",
                color: s.onSurface,
                flexShrink: 1,
              }}
            >
              {props.artistName}
            </Text>
            <Text style={{ fontSize: 14, color: s.tertiary, marginLeft: 3 }}>›</Text>
          </View>
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 2,
              backgroundColor: detailHexAlpha(s.tertiary, 0.14),
            }}
          >
            <View
              style={{
                width: `${Math.round(progress * 100)}%`,
                height: 2,
                backgroundColor: detailHexAlpha(s.tertiary, 0.75),
              }}
            />
          </View>
        </View>
      ) : null}

      <View
        role="button"
        accessibilityLabel={props.bookmarked ? "取消收藏并隐藏画师提示" : "收藏并显示画师快跳提示"}
        accessibilityState={{ selected: props.bookmarked, disabled: false }}
        onPress={handleToggle}
        style={{
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonSize / 2,
          alignItems: "center",
          justifyContent: "center",
          transform: heartScale !== 1 ? [{ scale: heartScale }] : undefined,
        }}
      >
        <Text
          style={{
            fontSize: iconSize,
            lineHeight: iconSize + 2,
            color: props.bookmarked ? s.primary : detailHexAlpha(s.onSurface, 0.72),
          }}
        >
          {props.bookmarked ? "♥" : "♡"}
        </Text>
      </View>
    </View>
  );
}
