/**
 * `PtiloDetailImageLoadProgressCard` — 1:1 NSH port of Flutter's
 * `PtiloImageLoadFrameSettingsCard` / `VenireImageLoadSettings`
 * (`detail-customize.png`: 「图片加载进度」 6-style 2×3 visual preview grid + 「显示加载边框」 switch).
 *
 * Also exports `PtiloImageLoadProgressBadge` so the Live Preview Stage and real
 * `PtiloDetailMedia` loading overlay share identical vector rendering.
 */

import { Canvas, signal, Text, View, type CanvasRenderingContext2D } from "nsh";
import { tr } from "../../i18n/nsh_i18n";
import { loadStyleColumns } from "./PtiloDetailSpatialMetrics";
import { Button, Switch } from "nsh-m3";
import {
  type PtiloImageLoadFrameConfig,
  type PtiloImageLoadIndicatorStyle,
} from "./detail_customizer_contract";
import { detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";

// Keep the original labels on hosts whose detail dictionary predates this panel.
export function loadLabel(name: string, fallback: string) {
  const key = `detail.load_${name}`;
  const label = tr(key);
  return label === key || label.endsWith(`.${key}`) ? fallback : label;
}

export interface ImageLoadStyleOption {
  readonly id: PtiloImageLoadIndicatorStyle;
  readonly label: string;
}

export const PTILO_IMAGE_LOAD_STYLE_OPTIONS: readonly ImageLoadStyleOption[] = [
  { id: "circular_wavy", label: "波浪环" },
  { id: "circular", label: "圆环" },
  { id: "wavy", label: "波浪条" },
  { id: "morph", label: "变形徽章" },
  { id: "percent", label: "仅百分比" },
  { id: "wavy_ring", label: "环形 + 波浪条" },
];

export interface PtiloImageLoadProgressBadgeProps {
  readonly indicatorStyle: PtiloImageLoadIndicatorStyle;
  readonly progress?: number;
  readonly showPercentage?: boolean;
  readonly scheme: () => VenireDetailScheme;
}

function drawWavyRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  progress: number,
  activeColor: string,
  trackColor: string,
) {
  const lobes = 10;
  const amp = 1.35;
  const steps = 96;
  const startAngle = -Math.PI / 2;

  ctx.save();
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Muted track
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = startAngle + t * Math.PI * 2;
    const r = radius + Math.sin(t * Math.PI * 2 * lobes) * amp;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = trackColor;
  ctx.stroke();

  // Active arc
  const activeSteps = Math.ceil(steps * progress);
  ctx.beginPath();
  for (let i = 0; i <= activeSteps; i++) {
    const t = Math.min(progress, i / steps);
    const angle = startAngle + t * Math.PI * 2;
    const r = radius + Math.sin(t * Math.PI * 2 * lobes) * amp;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = activeColor;
  ctx.stroke();
  ctx.restore();
}

function drawSmoothRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  progress: number,
  lineWidth: number,
  activeColor: string,
  trackColor: string,
) {
  const startAngle = -Math.PI / 2;
  ctx.save();
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = trackColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, startAngle + Math.PI * 2 * progress);
  ctx.strokeStyle = activeColor;
  ctx.stroke();
  ctx.restore();
}

function drawWavyLinearBar(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y: number,
  width: number,
  progress: number,
  activeColor: string,
  trackColor: string,
) {
  const splitX = x0 + width * progress;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Remaining muted track + stop dot
  if (splitX + 4 < x0 + width) {
    ctx.beginPath();
    ctx.moveTo(splitX + 4, y);
    ctx.lineTo(x0 + width - 3, y);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = trackColor;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x0 + width - 1.5, y, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = activeColor;
  ctx.fill();

  // Sinusoidal active wave
  if (progress <= 0) { ctx.restore(); return; }
  const waveSteps = 32;
  const amp = 2.1;
  const freq = 3.2;
  ctx.beginPath();
  for (let i = 0; i <= waveSteps; i++) {
    const t = i / waveSteps;
    const px = x0 + t * (splitX - x0);
    const py = y + Math.sin(t * Math.PI * 2 * freq) * amp;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = activeColor;
  ctx.stroke();
  ctx.restore();
}

function drawScallopMorphBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fillColor: string,
) {
  const lobes = 8;
  const amp = radius * 0.14;
  const steps = 64;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 2;
    const r = radius + Math.cos(angle * lobes) * amp;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.restore();
}

export function PtiloImageLoadProgressBadge(props: PtiloImageLoadProgressBadgeProps) {
  // Read the style in a binding so the live preview changes without remounting its parent.
  return <>{renderBadge(props, props.indicatorStyle)}</>;
}

function renderBadge(props: PtiloImageLoadProgressBadgeProps, style: PtiloImageLoadIndicatorStyle) {
  const s = () => props.scheme();
  const pct = () => Math.max(0, Math.min(1, Number.isFinite(props.progress) ? props.progress! : 0));
  const pctInt = () => Math.round(pct() * 100);
  const showPct = () => props.showPercentage !== false;
  const badgeBg = () => detailHexAlpha(s().surfaceContainerLowest, 0.92);
  const trackColor = () => detailHexAlpha(s().onSurfaceVariant, 0.32);

  if (style === "circular_wavy" || style === "circular") {
    const isWavy = style === "circular_wavy";
    return (
      <View
        class="items-center justify-center relative"
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: badgeBg(),
        }}
      >
        <Canvas
          style={{width: 40, height: 40}}
          draw={(ctx) => {
            ctx.clearRect(0, 0, 40, 40);
            if (isWavy) {
              drawWavyRing(ctx, 20, 20, 15.2, pct(), s().primary, trackColor());
            } else {
              drawSmoothRing(ctx, 20, 20, 15.4, pct(), 2.6, s().primary, trackColor());
            }
          }}
        />
        {showPct() ? (
          <View class="absolute inset-0 items-center justify-center">
            <Text class="text-[10.5px] font-bold" style={{ color: s().onSurface }}>
              {`${pctInt()}%`}
            </Text>
          </View>
        ) : null}
      </View>
    );
  }

  if (style === "wavy") {
    return (
      <View
        class="items-center justify-center px-[8px] py-[5px] gap-[3px]"
        style={{
          minWidth: 74,
          height: 38,
          borderRadius: 13,
          backgroundColor: badgeBg(),
        }}
      >
        {showPct() ? (
          <Text class="text-[11px] leading-[13px] font-bold" style={{ color: s().onSurface }}>
            {`${pctInt()}%`}
          </Text>
        ) : null}
        <Canvas
          style={{width: 56, height: 10}}
          draw={(ctx) => {
            ctx.clearRect(0, 0, 56, 10);
            drawWavyLinearBar(ctx, 2, 5, 52, pct(), s().primary, trackColor());
          }}
        />
      </View>
    );
  }

  if (style === "morph") {
    return (
      <View
        class="flex-row items-center justify-center gap-[6px] px-[10px]"
        style={{
          minWidth: 74,
          height: 34,
          borderRadius: 17,
          backgroundColor: badgeBg(),
        }}
      >
        <Canvas
          style={{width: 18, height: 18}}
          draw={(ctx) => {
            ctx.clearRect(0, 0, 18, 18);
            drawScallopMorphBadge(ctx, 9, 9, 7.2, s().primary);
          }}
        />
        {showPct() ? (
          <Text class="text-[12px] font-bold" style={{ color: s().onSurface }}>
            {`${pctInt()}%`}
          </Text>
        ) : null}
      </View>
    );
  }

  if (style === "percent") {
    return (
      <View
        class="items-center justify-center px-[12px]"
        style={{
          minWidth: 54,
          height: 28,
          borderRadius: 14,
          backgroundColor: badgeBg(),
        }}
      >
        <Text class="text-[12px] font-extrabold" style={{ color: s().onSurface }}>
          {`${pctInt()}%`}
        </Text>
      </View>
    );
  }

  // "wavy_ring" — 环形 + 波浪条
  return (
    <View
      class="items-center justify-center px-[8px] py-[4px] gap-[3px]"
      style={{
        minWidth: 74,
        height: 38,
        borderRadius: 13,
        backgroundColor: badgeBg(),
      }}
    >
      <View class="flex-row items-center gap-[4px]">
        <Canvas
          style={{width: 13, height: 13}}
          draw={(ctx) => {
            ctx.clearRect(0, 0, 13, 13);
            drawSmoothRing(ctx, 6.5, 6.5, 4.8, pct(), 1.8, s().primary, trackColor());
          }}
        />
        {showPct() ? (
          <Text class="text-[11px] leading-[13px] font-bold" style={{ color: s().onSurface }}>
            {`${pctInt()}%`}
          </Text>
        ) : null}
      </View>
      <Canvas
        style={{width: 56, height: 10}}
        draw={(ctx) => {
          ctx.clearRect(0, 0, 56, 10);
          drawWavyLinearBar(ctx, 2, 5, 52, pct(), s().primary, trackColor());
        }}
      />
    </View>
  );
}

export interface PtiloDetailImageLoadProgressCardProps {
  readonly config: () => PtiloImageLoadFrameConfig;
  readonly scheme: () => VenireDetailScheme;
  readonly onChange: (next: PtiloImageLoadFrameConfig) => void;
}

export function PtiloDetailImageLoadProgressCard(props: PtiloDetailImageLoadProgressCardProps) {
  const s = () => props.scheme();
  const cfg = () => props.config();

  const columns = signal(3);
  const rows = () => Array.from({length: Math.ceil(PTILO_IMAGE_LOAD_STYLE_OPTIONS.length / columns())},
    (_, row) => PTILO_IMAGE_LOAD_STYLE_OPTIONS.slice(row * columns(), (row + 1) * columns()));
  const toggle = (field: "enabled" | "showPercentage" | "showCenterIndicator", id: string, label: string) =>
    <Switch testID={id} checked={cfg()[field]} label={label} accessibilityLabel={label}
      accessibilityState={{checked: cfg()[field]}}
      onChange={e => props.onChange({...cfg(), [field]: e.checked})}/>;

  const renderTile = (opt: ImageLoadStyleOption) => {
    const selected = () => cfg().indicatorStyle === opt.id;
    return (
      <View
        testID={`detail-load-style-${opt.id}`}
        role="button" focusable
        accessibilityLabel={loadLabel(opt.id, opt.label)}
        accessibilityState={{ selected: selected() }}
        class="flex-1 items-center justify-center py-[10px] px-[4px] gap-[6px]"
        style={{
          cursor: "pointer",
          minHeight: 82,
          borderRadius: selected() ? 28 : 22,
          backgroundColor: selected() ? s().secondaryContainer : "transparent",
        }}
        onPress={() =>
          props.onChange({
            ...cfg(),
            indicatorStyle: opt.id,
          })
        }
      >
        <View class="h-[40px] items-center justify-center">
          <PtiloImageLoadProgressBadge
            indicatorStyle={opt.id}
            progress={0.68}
            showPercentage={cfg().showPercentage}
            scheme={props.scheme}
          />
        </View>
        <Text
          class="text-[11px] font-semibold"
          style={{
            color: selected() ? s().onSecondaryContainer : s().onSurfaceVariant,
          }}
        >
          {loadLabel(opt.id, opt.label)}
        </Text>
      </View>
    );
  };

  return (
    <View
      testID="detail-image-load-progress-card"
      class="flex-col p-[14px] gap-[10px]"
      style={{
        borderRadius: 20,
        backgroundColor: s().surfaceContainerLow,
        borderWidth: 1,
        borderColor: detailHexAlpha(s().outlineVariant, 0.32),
      }}
    >
      <Text class="text-[13.5px] leading-[18px] font-bold" style={{ color: s().onSurface }}>
        {loadLabel("title", "图片加载进度")}
      </Text>

      <View class="flex-col gap-[4px]" onLayout={e => columns.set(loadStyleColumns(e.bounds.size.width))}>
        {rows().map(row => <View class="flex-row gap-[4px]">{row.map(renderTile)}</View>)}
      </View>
      {cfg().indicatorStyle !== "percent"
        ? toggle("showPercentage", "detail-load-percent-switch", loadLabel("show_percentage", "显示百分比"))
        : null}
      {toggle("enabled", "detail-image-load-frame-switch", loadLabel("border", "显示加载边框"))}
      {cfg().enabled ? (
        <>
          <View class="flex-row flex-wrap gap-[6px]">
            {([["auto", "自动"], ["energy", "能量"], ["expressive", "表现"], ["static", "静止"]] as const)
              .map(([style, label]) => (
                <Button testID={`detail-load-frame-${style}`} label={loadLabel(style, label)} size="extraSmall"
                  variant={cfg().style === style ? "filled" : "tonal"}
                  accessibilityState={{selected: cfg().style === style}}
                  onPress={() => props.onChange({...cfg(), style})}/>
              ))}
          </View>
          {toggle("showCenterIndicator", "detail-load-center-switch", loadLabel("center", "显示中心进度"))}
        </>
      ) : null}
    </View>
  );
}
