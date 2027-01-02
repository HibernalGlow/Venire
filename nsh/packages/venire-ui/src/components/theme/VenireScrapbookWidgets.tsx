/**
 * Reusable scrapbook, receipt, and editorial note primitives shared across
 * Yoin, M3E, EnergyUI, and any `VenireThemePack`.
 *
 * Ports visual geometry from `ref/Yoin`:
 * - `ScrapbookPieces.kt` (`dotPaper`, `Sticky` w/ folded corner, `DashedSticky`, `Ticket`, `NotesClipping`)
 * - `AboutReceipt.kt` (`AboutReceipt` + `DashedRule`)
 * - `AlbumAboutCard.kt` (editorial card w/ dark-mode glare guard on bright `tertiaryContainer`)
 */

import { Canvas, Text, View, type JSX } from "nsh";
import { lerpPackHexColor } from "../../tokens/theme_packs";
import { formatScoreLabel } from "./VenireMediaArtwork";
import { useVenireTheme } from "./venire_theme_provider";

function rgbaHex(raw: string, alpha: number): string {
  const s = raw.trim();
  const h = /^#[0-9a-fA-F]{8}$/.test(s) ? s.slice(0, 7) : s;
  if (!/^#[0-9a-fA-F]{6}$/.test(h)) return raw;
  const r = Number.parseInt(h.slice(1, 3), 16);
  const g = Number.parseInt(h.slice(3, 5), 16);
  const b = Number.parseInt(h.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function relativeLum(raw: string): number {
  const h = /^#[0-9a-fA-F]{8}$/.test(raw.trim()) ? raw.trim().slice(0, 7) : raw.trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(h)) return 0.5;
  const ch = (idx: number) => {
    const v = Number.parseInt(h.slice(idx, idx + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5);
}

export function VenireDotPaper(props: {
  readonly children: JSX.Element;
  readonly padding?: number;
  readonly radius?: number;
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        width: "100%",
        borderRadius: props.radius ?? 16,
        backgroundColor: c().surfaceContainerLow,
        overflow: "hidden",
        position: "relative",
        padding: props.padding ?? 12,
      }}
    >
      <Canvas
        style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none" }}
        draw={(cx, { width: w, height: h }) => {
          cx.clearRect(0, 0, w, h);
          const step = 14;
          cx.fillStyle = rgbaHex(c().outlineVariant, 0.55);
          for (let y = step / 2; y < h; y += step) {
            for (let x = step / 2; x < w; x += step) {
              cx.beginPath();
              cx.arc(x, y, 1, 0, Math.PI * 2);
              cx.fill();
            }
          }
        }}
      />
      {props.children}
    </View>
  );
}

export function VenireStickyNote(props: {
  readonly text: string;
  readonly meta?: string;
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        width: "100%",
        borderTopLeftRadius: 6,
        borderTopRightRadius: 6,
        borderBottomLeftRadius: 6,
        borderBottomRightRadius: 0,
        backgroundColor: c().primaryContainer,
        paddingLeft: 14,
        paddingRight: 16,
        paddingTop: 10,
        paddingBottom: 14,
        position: "relative",
        rowGap: 4,
      }}
    >
      <Text style={{ fontSize: 12.5, fontWeight: "500", color: c().onPrimaryContainer, lineHeight: 17 }}>
        {props.text}
      </Text>
      {props.meta ? (
        <Text style={{ fontSize: 10.5, color: rgbaHex(c().onPrimaryContainer, 0.72) }}>
          {props.meta}
        </Text>
      ) : null}
      {/* Folded corner triangle matching stickyFoldPath */}
      <Canvas
        style={{ position: "absolute", right: 0, bottom: 0, width: 14, height: 14, pointerEvents: "none" }}
        draw={(cx, { width: w, height: h }) => {
          cx.clearRect(0, 0, w, h);
          cx.fillStyle = rgbaHex(c().primary, 0.24);
          cx.beginPath();
          cx.moveTo(0, h);
          cx.lineTo(0, 4);
          cx.quadraticCurveTo(0, 0, 4, 0);
          cx.lineTo(w, 0);
          cx.closePath();
          cx.fill();
        }}
      />
    </View>
  );
}

export function VenireDashedSticky(props: { readonly label?: string }): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        width: 58,
        height: 50,
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Canvas
        style={{ position: "absolute", left: 0, top: 0, width: 58, height: 50, pointerEvents: "none" }}
        draw={(cx, { width: w, height: h }) => {
          cx.clearRect(0, 0, w, h);
          cx.setLineDash([5, 4]);
          cx.strokeStyle = c().outline;
          cx.lineWidth = 1.4;
          cx.beginPath();
          cx.roundRect(1, 1, w - 2, h - 2, 6);
          cx.stroke();
        }}
      />
      <Text style={{ fontSize: 16, color: c().onSurfaceVariant }}>
        {props.label ?? "✎"}
      </Text>
    </View>
  );
}

export interface VenireTrackTicketProps {
  readonly number: number;
  readonly title: string;
  readonly meta: string;
  readonly score?: number | null;
  readonly best?: boolean;
  readonly playing?: boolean;
  readonly liked?: boolean;
}

export function VenireTrackTicket(props: VenireTrackTicketProps): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const bg = () =>
    props.best ? c().primary : props.playing ? c().secondaryContainer : c().surfaceContainerHighest;
  const fg = () =>
    props.best ? c().onPrimary : props.playing ? c().onSecondaryContainer : c().onSurface;
  const scoreFg = () => (props.best || props.playing ? fg() : c().primary);

  return (
    <View
      style={{
        width: "100%",
        minHeight: 50,
        borderRadius: 10,
        backgroundColor: bg(),
        flexDirection: "row",
        alignItems: "center",
        position: "relative",
        paddingRight: 12,
      }}
    >
      <View style={{ width: 46, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 15, fontWeight: "600", color: rgbaHex(fg(), 0.72) }}>
          {String(props.number).padStart(2, "0")}
        </Text>
      </View>
      <Canvas
        style={{ width: 2, height: 34, pointerEvents: "none" }}
        draw={(cx, { width: w, height: h }) => {
          cx.clearRect(0, 0, w, h);
          cx.setLineDash([4, 4]);
          cx.strokeStyle = rgbaHex(fg(), 0.24);
          cx.lineWidth = 1.4;
          cx.beginPath();
          cx.moveTo(w / 2, 0);
          cx.lineTo(w / 2, h);
          cx.stroke();
        }}
      />
      <View style={{ flex: 1, minWidth: 0, paddingLeft: 10, paddingVertical: 6 }}>
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: fg() }}>{props.title}</Text>
        <Text style={{ fontSize: 10.5, color: rgbaHex(fg(), 0.72) }}>{props.meta}</Text>
      </View>
      {props.score !== null && props.score !== undefined ? (
        <Text
          style={{
            fontSize: props.best ? 18 : 14.5,
            fontWeight: "700",
            color: scoreFg(),
          }}
        >
          {formatScoreLabel(props.score)}
        </Text>
      ) : null}
      {props.liked ? (
        <Text
          style={{
            position: "absolute",
            left: 5,
            top: 2,
            fontSize: 9.5,
            color: props.best ? c().onPrimary : c().primary,
          }}
        >
          ♥
        </Text>
      ) : null}
    </View>
  );
}

export function VenireNotesClipping(props: {
  readonly lines: readonly { readonly time: string; readonly text: string; readonly mention?: string }[];
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        width: "100%",
        borderRadius: 12,
        backgroundColor: c().surfaceContainerHigh,
        paddingLeft: 10,
        paddingRight: 12,
        paddingVertical: 8,
        flexDirection: "row",
        alignItems: "stretch",
        columnGap: 10,
      }}
    >
      <View style={{ width: 3, borderRadius: 2, backgroundColor: c().primary }} />
      <View style={{ flex: 1, rowGap: 5 }}>
        {props.lines.map((line) => (
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <Text style={{ fontSize: 10.5, fontWeight: "600", color: c().onSurfaceVariant, width: 32 }}>
              {line.time}
            </Text>
            <Text style={{ fontSize: 11.5, color: c().onSurface }}>{line.text}</Text>
            {line.mention ? (
              <View
                style={{
                  borderRadius: 999,
                  backgroundColor: c().surfaceContainerHighest,
                  paddingHorizontal: 7,
                  paddingVertical: 1,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: "600", color: c().primary }}>
                  {line.mention}
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

export function VenireDashedRule(props: { readonly color?: string }): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <Canvas
      style={{ width: "100%", height: 1, pointerEvents: "none" }}
      draw={(cx, { width: w, height: h }) => {
        cx.clearRect(0, 0, w, h);
        cx.setLineDash([4, 3]);
        cx.strokeStyle = props.color ?? c().outlineVariant;
        cx.lineWidth = 1;
        cx.beginPath();
        cx.moveTo(0, h / 2);
        cx.lineTo(w, h / 2);
        cx.stroke();
      }}
    />
  );
}

export function VenireAboutReceipt(props: {
  readonly rows: readonly { readonly label: string; readonly value: string }[];
  readonly notice?: string;
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        width: "100%",
        borderRadius: 16,
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: rgbaHex(c().outlineVariant, 0.3),
        paddingHorizontal: 14,
        paddingVertical: 6,
      }}
    >
      {props.rows.map((row, idx) => (
        <View>
          {idx > 0 ? <VenireDashedRule /> : null}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 6,
            }}
          >
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>{row.label}</Text>
            <Text style={{ fontSize: 11.5, fontWeight: "600", color: c().onSurface }}>{row.value}</Text>
          </View>
        </View>
      ))}
      {props.notice ? (
        <View>
          <VenireDashedRule />
          <Text
            style={{
              fontSize: 10,
              color: c().onSurfaceVariant,
              textAlign: "center",
              paddingVertical: 6,
            }}
          >
            {props.notice}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Editorial About card matching `AlbumAboutCard.kt` dark-mode glare guard. */
export function VenireAlbumAboutCard(props: {
  readonly title?: string;
  readonly body: string;
  readonly actionLabel?: string;
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const glaring = () => theme().isDark && relativeLum(c().tertiaryContainer) > 0.2;
  const bg = () =>
    glaring() ? lerpPackHexColor(c().tertiaryContainer, "#000000", 0.74) : c().tertiaryContainer;
  const ink = () =>
    glaring() ? lerpPackHexColor(c().tertiaryContainer, "#FFFFFF", 0.55) : c().onTertiaryContainer;

  return (
    <View
      style={{
        width: "100%",
        borderRadius: 16,
        backgroundColor: bg(),
        paddingHorizontal: 14,
        paddingVertical: 10,
        rowGap: 4,
      }}
    >
      <Text style={{ fontSize: 11.5, fontWeight: "700", color: ink() }}>
        {`✦ ${props.title ?? "关于"}`}
      </Text>
      <Text style={{ fontSize: 11.5, color: ink(), lineHeight: 16 }}>
        {props.body}
      </Text>
      {props.actionLabel ? (
        <Text style={{ fontSize: 11, fontWeight: "700", color: ink(), marginTop: 2 }}>
          {props.actionLabel}
        </Text>
      ) : null}
    </View>
  );
}
