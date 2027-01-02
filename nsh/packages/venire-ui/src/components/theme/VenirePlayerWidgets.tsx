/**
 * Reusable music-player & optical backdrop primitives shared across Yoin,
 * M3E, EnergyUI, and any `VenireThemePack`.
 *
 * Ports visual structure from `ref/Yoin`:
 * - `WaveProgressBar.kt` (wavy played indicator + flat track + tabular timestamps + preview bubble)
 * - `RatingBar.kt` (standing & lying two-tone capsule fill sliders)
 * - `FocusBackdrop.kt` (5-wash aurora + hexagonal dot matrix + undulating border dot band)
 * - `home-bubble` / `album-overview` halftone bottom-edge dissolve
 * - `BottomBar.kt` (framed 72px desktop bar with 2-row transport, volume, utility keys, score cookie & thumb)
 * - `Common.kt` (`Kbd` keycaps & `TipBubble`)
 */

import { Canvas, Text, View, type JSX, type ViewStyle } from "nsh";
import { LinearProgressIndicator } from "nsh-m3";
import { VenireScoreCookie } from "./VenireMediaArtwork";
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

export function VenireKbdCap(props: {
  readonly label: string;
  readonly bg?: string;
  readonly fg?: string;
  readonly border?: string;
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        minWidth: 20,
        height: 20,
        borderRadius: 5,
        backgroundColor: props.bg ?? c().surfaceContainerHighest,
        borderWidth: 1,
        borderColor: props.border ?? rgbaHex(c().outlineVariant, 0.55),
        paddingHorizontal: 5,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: 10.5, fontWeight: "600", color: props.fg ?? c().onSurfaceVariant }}>
        {props.label}
      </Text>
    </View>
  );
}

export function VenireTipBubble(props: {
  readonly label: string;
  readonly keys?: readonly string[];
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        borderRadius: 8,
        backgroundColor: c().inverseSurface,
        paddingLeft: 10,
        paddingRight: 8,
        paddingVertical: 5,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 6,
      }}
    >
      <Text style={{ fontSize: 11.5, fontWeight: "500", color: c().inverseOnSurface }}>
        {props.label}
      </Text>
      {props.keys && props.keys.length > 0 ? (
        <View style={{ flexDirection: "row", columnGap: 2 }}>
          {props.keys.map((k) => (
            <View
              style={{
                minWidth: 18,
                height: 18,
                borderRadius: 5,
                backgroundColor: rgbaHex(c().inverseOnSurface, 0.16),
                paddingHorizontal: 5,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "700", color: c().inverseOnSurface }}>
                {k}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface VenireWaveProgressBarProps {
  readonly progress: number;
  readonly elapsed: string;
  readonly total: string;
  readonly isPlaying?: boolean;
  readonly width?: number;
  readonly trackColor?: string;
  readonly progressColor?: string;
  readonly showPreviewBubble?: string;
}

export function VenireWaveProgressBar(props: VenireWaveProgressBarProps): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const pct = () => Math.max(0, Math.min(1, props.progress));

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: 8,
        position: "relative",
      }}
    >
      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, minWidth: 30 }}>
        {props.elapsed}
      </Text>
      <View
        style={{
          width: props.width ?? 160,
          height: 20,
          justifyContent: "center",
          position: "relative",
        }}
      >
        {props.showPreviewBubble ? (
          <View
            style={{
              position: "absolute",
              top: -22,
              left: Math.max(0, Math.round((props.width ?? 160) * pct()) - 20),
              borderRadius: 999,
              backgroundColor: c().secondaryContainer,
              paddingHorizontal: 8,
              paddingVertical: 2,
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: "600", color: c().onSecondaryContainer }}>
              {props.showPreviewBubble}
            </Text>
          </View>
        ) : null}
        <LinearProgressIndicator
          value={pct()}
          wavy={props.isPlaying !== false}
          wavelength={24}
          amplitude={3}
          thickness={3.5}
          gap={2}
          stopIndicator={false}
          style={{ width: props.width ?? 160, height: 14 }}
        />
      </View>
      <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant, minWidth: 30, textAlign: "right" }}>
        {props.total}
      </Text>
    </View>
  );
}

export interface VenireRatingBarProps {
  readonly rating: number;
  readonly orientation: "vertical" | "horizontal";
  readonly thickness?: number;
  readonly length?: number;
  readonly trackColor?: string;
  readonly fillColor?: string;
}

export function VenireRatingBar(props: VenireRatingBarProps): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const frac = () => Math.max(0, Math.min(1, props.rating / 10));
  const thickness = () => props.thickness ?? 44;
  const length = () => props.length ?? (props.orientation === "vertical" ? 168 : 220);
  const label = () => {
    const tenths = Math.round(Math.max(0, Math.min(10, props.rating)) * 10);
    return tenths >= 100 ? "10" : `${Math.floor(tenths / 10)}.${tenths % 10}`;
  };
  const track = () => props.trackColor ?? c().surfaceContainerHighest;
  const fill = () => props.fillColor ?? c().primary;

  if (props.orientation === "vertical") {
    const fillH = () => Math.round(length() * frac());
    const labelInsideFill = () => frac() >= 0.8;
    return (
      <View
        style={{
          width: thickness(),
          height: length(),
          borderRadius: 999,
          backgroundColor: track(),
          overflow: "hidden",
          position: "relative",
          alignItems: "center",
        }}
      >
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: fillH(),
            borderRadius: 999,
            backgroundColor: fill(),
          }}
        />
        <Text
          style={{
            position: "absolute",
            top: labelInsideFill() ? Math.round((1 - frac()) * length()) + 10 : 10,
            fontSize: Math.round(thickness() * 0.34),
            fontWeight: "700",
            color: labelInsideFill() ? c().onPrimary : c().onSurfaceVariant,
          }}
        >
          {label()}
        </Text>
      </View>
    );
  }

  const fillW = () => Math.round(length() * frac());
  const labelInsideFill = () => frac() >= 0.82;
  return (
    <View
      style={{
        width: length(),
        height: thickness(),
        borderRadius: 999,
        backgroundColor: track(),
        overflow: "hidden",
        position: "relative",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: fillW(),
          borderRadius: 999,
          backgroundColor: fill(),
        }}
      />
      <Text
        style={{
          position: "absolute",
          right: 14,
          fontSize: Math.round(thickness() * 0.38),
          fontWeight: "700",
          color: labelInsideFill() ? c().onPrimary : c().onSurfaceVariant,
        }}
      >
        {label()}
      </Text>
    </View>
  );
}

/** Static deterministic port of `FocusBackdrop.kt` (5 radial aurora washes + hex dot band). */
export function VenireFocusBackdrop(props: {
  readonly class?: string;
  readonly style?: ViewStyle;
  readonly seedColors?: readonly [string, string, string];
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;

  return (
    <View
      class={props.class}
      style={{
        pointerEvents: "none",
        ...props.style,
      }}
    >
      <Canvas
        style={{ width: "100%", height: "100%" }}
        draw={(cx, { width: w, height: h }) => {
          cx.clearRect(0, 0, w, h);
          cx.fillStyle = c().surface;
          cx.fillRect(0, 0, w, h);

          const baseWashes = props.seedColors
            ? [
                { col: props.seedColors[0], alpha: 0.42 },
                { col: props.seedColors[1], alpha: 0.34 },
                { col: props.seedColors[2], alpha: 0.28 },
                { col: c().primary, alpha: 0.24 },
                { col: c().tertiaryContainer, alpha: 0.22 },
              ]
            : [
                { col: c().primaryContainer, alpha: theme().isDark ? 0.32 : 0.38 },
                { col: c().tertiaryContainer, alpha: theme().isDark ? 0.24 : 0.30 },
                { col: c().secondaryContainer, alpha: theme().isDark ? 0.26 : 0.30 },
                { col: c().primary, alpha: theme().isDark ? 0.22 : 0.18 },
                { col: c().tertiary, alpha: theme().isDark ? 0.16 : 0.14 },
              ];

          const t = 0.18;
          const tau = Math.PI * 2;
          for (let i = 0; i < baseWashes.length; i++) {
            const ph = t * tau + i * 1.3;
            const washX = w * (0.5 + 0.36 * Math.sin(ph * (1 + (i % 2)) + i));
            const washY = h * (0.5 + 0.32 * Math.cos(ph * (1 + ((i + 1) % 2)) * 0.8 + i * 0.7));
            const radius = Math.max(w, h) * (0.44 + 0.06 * Math.sin(ph + i));
            const grad = cx.createRadialGradient(washX, washY, 0, washX, washY, radius);
            grad.addColorStop(0, rgbaHex(baseWashes[i].col, baseWashes[i].alpha));
            grad.addColorStop(1, "rgba(0,0,0,0)");
            cx.fillStyle = grad;
            cx.beginPath();
            cx.arc(washX, washY, radius, 0, tau);
            cx.fill();
          }

          // Hexagonal dot matrix + undulating edge dot band
          const step = 12;
          const bandBase = Math.min(w, h) * 0.22;
          const dotColor = c().onSurface;
          const maxR = 2.1;
          let row = 0;
          for (let y = step / 2; y < h; y += step * 0.866) {
            for (let x = step / 2 + (row % 2 === 1 ? step / 2 : 0); x < w; x += step) {
              const edge = Math.min(x, y, w - x, h - y);
              const ang = Math.atan2(y - h / 2, x - w / 2);
              const band =
                bandBase *
                (1 + 0.32 * Math.sin(ang * 3 + t * tau * 2) + 0.18 * Math.sin(ang * 5 - t * tau * 3));
              if (edge < band) {
                const k = 1 - edge / band;
                const r = maxR * Math.sqrt(k);
                if (r > 0.35) {
                  cx.fillStyle = rgbaHex(dotColor, 0.09 + 0.16 * k);
                  cx.beginPath();
                  cx.arc(x, y, r, 0, tau);
                  cx.fill();
                }
              } else {
                cx.fillStyle = rgbaHex(dotColor, 0.045);
                cx.beginPath();
                cx.arc(x, y, 0.75, 0, tau);
                cx.fill();
              }
            }
            row++;
          }
        }}
      />
    </View>
  );
}

/** Halftone bottom-edge dissolve behind mobile floating pill nav bars. */
export function VenireHalftoneEdgeDissolve(props: {
  readonly color?: string;
  readonly style?: ViewStyle;
}): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  return (
    <Canvas
      style={{ width: "100%", height: "100%", pointerEvents: "none", ...props.style }}
      draw={(cx, { width: w, height: h }) => {
        cx.clearRect(0, 0, w, h);
        const dotCol = props.color ?? c().primaryContainer;
        const step = 10;
        let row = 0;
        for (let y = step / 2; y < h; y += step * 0.9) {
          const k = Math.max(0, Math.min(1, y / h));
          const r = 0.55 + k * k * 2.9;
          const alpha = 0.05 + k * 0.38;
          cx.fillStyle = rgbaHex(dotCol, alpha);
          for (let x = step / 2 + (row % 2 === 1 ? step / 2 : 0); x < w; x += step) {
            cx.beginPath();
            cx.arc(x, y, r, 0, Math.PI * 2);
            cx.fill();
          }
          row++;
        }
      }}
    />
  );
}

export interface VenirePlayerBottomBarProps {
  readonly title: string;
  readonly artist: string;
  readonly score: number;
  readonly liked?: boolean;
  readonly playing?: boolean;
  readonly progress: number;
  readonly elapsed: string;
  readonly total: string;
  readonly coverSeed?: string;
}

export function VenirePlayerBottomBar(props: VenirePlayerBottomBarProps): JSX.Element {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const playing = () => props.playing !== false;

  return (
    <View
      style={{
        width: "100%",
        height: 76,
        borderRadius: 20,
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: rgbaHex(c().outlineVariant, 0.25),
        paddingLeft: 14,
        paddingRight: 10,
        flexDirection: "row",
        alignItems: "center",
        columnGap: 14,
      }}
    >
      {/* Left 2-row transport column */}
      <View style={{ rowGap: 2 }}>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4, height: 34 }}>
          <View
            style={{
              width: playing() ? 58 : 34,
              height: 32,
              borderRadius: 999,
              backgroundColor: c().primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: c().onPrimary }}>
              {playing() ? "❚❚" : "▶"}
            </Text>
          </View>
          <View style={{ width: 30, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 13, color: c().onSurface }}>⏭</Text>
          </View>
          <View style={{ flex: 1 }} />
          {/* Shuffle lit with dot */}
          <View style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center", position: "relative" }}>
            <Text style={{ fontSize: 12.5, color: c().primary, fontWeight: "700" }}>⇄</Text>
            <View
              style={{
                position: "absolute",
                bottom: 2,
                width: 4,
                height: 4,
                borderRadius: 999,
                backgroundColor: c().primary,
              }}
            />
          </View>
          <View style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 12.5, color: c().onSurfaceVariant }}>↻</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4, height: 22 }}>
          <View style={{ width: 24, height: 22, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 12, color: c().onSurface }}>⏮</Text>
          </View>
          <VenireWaveProgressBar
            progress={props.progress}
            elapsed={props.elapsed}
            total={props.total}
            isPlaying={playing()}
            width={168}
          />
        </View>
      </View>

      {/* Volume compact slider */}
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
        <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>♪</Text>
        <View style={{ width: 68, height: 4, borderRadius: 999, backgroundColor: rgbaHex(c().onSurfaceVariant, 0.24), position: "relative" }}>
          <View style={{ width: 46, height: 4, borderRadius: 999, backgroundColor: c().primary }} />
          <View
            style={{
              position: "absolute",
              left: 42,
              top: -4,
              width: 12,
              height: 12,
              borderRadius: 999,
              backgroundColor: c().primary,
            }}
          />
        </View>
      </View>

      <View style={{ flex: 1 }} />

      {/* Right utility round keys */}
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 2 }}>
        {["⤢", "≡", "⎚", "✎"].map((glyph) => (
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 14, color: c().onSurfaceVariant }}>{glyph}</Text>
          </View>
        ))}
      </View>

      {/* Score cookie stacked above heart */}
      <View style={{ alignItems: "center", rowGap: 2 }}>
        <VenireScoreCookie score={props.score} size={28} />
        <Text style={{ fontSize: 12.5, color: props.liked !== false ? c().primary : c().onSurfaceVariant }}>
          {props.liked !== false ? "♥" : "♡"}
        </Text>
      </View>

      {/* Track meta right-aligned */}
      <View style={{ alignItems: "flex-end", width: 152 }}>
        <Text style={{ fontSize: 13.5, fontWeight: "600", color: c().onSurface }}>
          {props.title}
        </Text>
        <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
          {props.artist}
        </Text>
      </View>

      {/* Mini cover artwork thumb */}
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 10,
          backgroundImage: `linear-gradient(135deg, ${props.coverSeed ?? "#6750A4"} 0%, ${c().primaryContainer} 65%, ${c().tertiaryContainer} 100%)`,
          borderWidth: 1,
          borderColor: rgbaHex(c().outlineVariant, 0.35),
        }}
      />
    </View>
  );
}
