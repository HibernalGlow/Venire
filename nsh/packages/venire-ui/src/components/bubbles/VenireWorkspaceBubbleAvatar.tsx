/**
 * Atomic `VenireWorkspaceBubbleAvatar` component.
 * Ported 1:1 from `flutter/packages/venire_workspace_bubbles/lib/src/workspace_bubble_avatar.dart`.
 *
 * Renders:
 * - Artist: circle (unselected) -> rounded squircle `14px` (selected) with 2-char initials
 * - Novel / NovelSeries / Manga: rounded square (`10px` / `12px`) with openBook glyph + Canvas 2D progress arc
 * - SpecialPanel: asymmetric leaf (`TL: 0.38s, TR: 0.16s, BL: 0.16s, BR: 0.38s`) with special glyph
 * - Dormant opacity (`0.58`)
 */

import { RossiPageAvatar } from "./RossiPageAvatar";
import { Icon } from "nsh-m3";
import { RECOMMEND, PLAY_ARROW, SEARCH, VIEW_DAY, SETTINGS } from "nsh-m3/icons/rounded";
import { Canvas, View, context, signal, Image, cleanup } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  getBubbleScheme,
  hexWithAlpha,
  lerpHex,
  resolveBubbleInitials,
  resolveNovelProgressRing,
  type BubbleThemeMode,
  type VenireEnergyBubbleScheme,
  type WorkspaceBubbleItem,
} from "./types";

export interface VenireWorkspaceBubbleAvatarProps {
  readonly item: WorkspaceBubbleItem;
  readonly size: number;
  readonly selected: () => boolean;
  /** Optional 0..1 interpolation for deterministic motion keyframe capture. */
  readonly selectionProgress?: () => number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => BubbleThemeMode;
  readonly scheme?: () => VenireEnergyBubbleScheme;
}

function traceAsymmetricRoundRect(
  cx: any,
  x: number,
  y: number,
  w: number,
  h: number,
  tl: number,
  tr: number,
  br: number,
  bl: number,
) {
  const maxR = Math.min(w, h) / 2;
  const rTL = Math.min(tl, maxR);
  const rTR = Math.min(tr, maxR);
  const rBR = Math.min(br, maxR);
  const rBL = Math.min(bl, maxR);
  cx.beginPath();
  cx.moveTo(x + rTL, y);
  cx.lineTo(x + w - rTR, y);
  cx.quadraticCurveTo(x + w, y, x + w, y + rTR);
  cx.lineTo(x + w, y + h - rBR);
  cx.quadraticCurveTo(x + w, y + h, x + w - rBR, y + h);
  cx.lineTo(x + rBL, y + h);
  cx.quadraticCurveTo(x, y + h, x, y + h - rBL);
  cx.lineTo(x, y + rTL);
  cx.quadraticCurveTo(x, y, x + rTL, y);
  cx.closePath();
}

function drawOpenBookIcon(cx: any, centerX: number, centerY: number, iconSize: number, color: string) {
  const s = iconSize;
  const left = centerX - s * 0.44;
  const right = centerX + s * 0.44;
  const top = centerY - s * 0.34;
  const bottom = centerY + s * 0.34;
  const mid = centerX;

  cx.save();
  cx.fillStyle = color;
  // Left page
  cx.beginPath();
  cx.moveTo(left + s * 0.04, top);
  cx.quadraticCurveTo(left + s * 0.24, top - s * 0.04, mid - s * 0.035, top + s * 0.08);
  cx.lineTo(mid - s * 0.035, bottom);
  cx.quadraticCurveTo(left + s * 0.24, bottom - s * 0.1, left + s * 0.04, bottom - s * 0.04);
  cx.closePath();
  cx.fill();

  // Right page
  cx.beginPath();
  cx.moveTo(right - s * 0.04, top);
  cx.quadraticCurveTo(right - s * 0.24, top - s * 0.04, mid + s * 0.035, top + s * 0.08);
  cx.lineTo(mid + s * 0.035, bottom);
  cx.quadraticCurveTo(right - s * 0.24, bottom - s * 0.1, right - s * 0.04, bottom - s * 0.04);
  cx.closePath();
  cx.fill();
  cx.restore();
}

const panelIcons = {
  recommendedArtists: RECOMMEND, quickReview: PLAY_ARROW, search: SEARCH, localRanking: VIEW_DAY, settings: SETTINGS,
};

export const BubbleImageResolver = context<((url: string) => Promise<string | null>) | null>(null);

export function VenireWorkspaceBubbleAvatar(props: VenireWorkspaceBubbleAvatarProps) {
  const { item, size } = props;
  if (item.rossiBadge) return <RossiPageAvatar id={item.workspaceId} size={size}
    selected={props.selected} badge={item.rossiBadge} cover={item.avatarUrl} />;
  const expressive = useVenireExpressiveTheme();
  const resolveImage = BubbleImageResolver();
  const portrait = signal<string | null>(null);
  if (item.avatarUrl && resolveImage && !item.dormant && !item.specialPanelKind) {
    let live = true;
    cleanup(() => { live = false; });
    void resolveImage(item.avatarUrl).then(uri => { if (live) portrait.set(uri); }, () => {});
  }
  const panel = item.specialPanelKind ?? (item.customKind === "search_query" ? "search" : undefined);
  const opacity = item.dormant ? 0.58 : 1.0;

  const resolveScheme = (): VenireEnergyBubbleScheme =>
    props.scheme
      ? props.scheme()
      : getBubbleScheme(props.isDark(), props.themeMode?.() ?? "energy", expressive().colors);

  return (
    <View
      style={{
        width: size,
        height: size,
        opacity,
      }}
    >
      <Canvas
        style={{ width: size, height: size }}
        draw={(cx, sz) => {
          const w = sz.width;
          const h = sz.height;
          const s = Math.min(w, h);
          const scheme = resolveScheme();
          const selT = props.selectionProgress
            ? Math.max(0, Math.min(1, props.selectionProgress()))
            : props.selected()
              ? 1
              : 0;

          const isNovel = item.kind === "novel" || item.kind === "manga";
          const isSeries = item.kind === "novelSeries";
          const isSpecial = !!panel;

          // Container fill color
          const fillCol = isNovel
            ? scheme.tertiaryContainer
            : isSpecial
              ? scheme.secondaryContainer
              : scheme.primaryContainer;

          // Border color & thickness
          const activeBorderCol = isNovel
            ? scheme.tertiary
            : isSpecial
              ? scheme.secondary
              : scheme.primary;
          const borderCol = lerpHex(scheme.surfaceContainerLowest, activeBorderCol, selT);
          const borderWidth = 1.5 + (2.5 - 1.5) * selT;

          // Corner radii
          let tl: number, tr: number, br: number, bl: number;
          if (isSpecial) {
            tl = 0.38 * s;
            tr = 0.16 * s;
            br = 0.38 * s;
            bl = 0.16 * s;
          } else if (isNovel) {
            tl = tr = br = bl = 10;
          } else if (isSeries) {
            tl = tr = br = bl = 12;
          } else {
            // Artist: circle (s/2) -> rounded squircle (14px) when selected
            const r = s / 2 + (14 - s / 2) * selT;
            tl = tr = br = bl = r;
          }

          // 1. Background fill
          const inset = borderWidth / 2;
          traceAsymmetricRoundRect(
            cx,
            inset,
            inset,
            w - borderWidth,
            h - borderWidth,
            tl,
            tr,
            br,
            bl,
          );
          cx.fillStyle = fillCol;
          cx.fill();

          // 2. Border stroke
          cx.strokeStyle = borderCol;
          cx.lineWidth = borderWidth;
          cx.stroke();

          // 3. Novel / Manga progress ring (2.5px stroke, track + arc from -pi/2)
          // Matches Flutter `_NovelProgressRingPainter`: draw rounded-rect track
          // for all novel/manga items, and draw arc only when `progress > 0.005`.
          if (isNovel) {
            const ring = resolveNovelProgressRing(item.progress, s);
            cx.save();
            traceAsymmetricRoundRect(
              cx,
              ring.inset,
              ring.inset,
              w - ring.inset * 2,
              h - ring.inset * 2,
              10,
              10,
              10,
              10,
            );
            cx.strokeStyle = hexWithAlpha(scheme.tertiary, 0.22);
            cx.lineWidth = ring.strokeWidth;
            cx.stroke();

            if (ring.showArc) {
              cx.beginPath();
              cx.arc(w / 2, h / 2, ring.radius, ring.startAngle, ring.endAngle);
              cx.strokeStyle = scheme.tertiary;
              cx.lineWidth = ring.strokeWidth;
              cx.lineCap = "round";
              cx.stroke();
            }
            cx.restore();
          }

          // 4. Inner glyph or 2-char initials
          if (isSpecial || portrait()) return;
          if (isNovel || isSeries) {
            const fg = isNovel ? scheme.onTertiaryContainer : scheme.onPrimaryContainer;
            drawOpenBookIcon(cx, w / 2, h / 2, s * 0.48, fg);
          } else {
            const initials = resolveBubbleInitials(item.displayTitle);
            cx.save();
            cx.fillStyle = scheme.onPrimaryContainer;
            const fontSize = Math.round(s * 0.34 * 10) / 10;
            cx.font = `800 ${fontSize}px "PingFang SC", -apple-system, sans-serif`;
            cx.textAlign = "center";
            cx.textBaseline = "middle";
            cx.fillText(initials, w / 2, h / 2 + 0.5);
            cx.restore();
          }
        }}
      />
      {panel ? <Icon source={panelIcons[panel]} size={Math.round(size / 2)} color="onSecondaryContainer"
        style={{position:"absolute", left:size / 4, top:size / 4}} /> : null}
      {portrait() ? <Image src={portrait()!} class="absolute object-cover" style={{
        left: 2, top: 2, width: size - 4, height: size - 4,
        borderRadius: item.kind === "artist" ? (props.selected() ? 12 : size / 2) : 9,
      }} /> : null}
    </View>
  );
}
