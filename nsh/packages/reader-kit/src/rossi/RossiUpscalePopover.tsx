// 1:1 Rossi MD3E Bento popover for Super Resolution (`reader_upscale_detail_popover.dart`).
// Uses compact Bento cards, master M3 Switch, Force Upscale card, Quick Auto-Upscale
// card (auto switch, resolution threshold ButtonGroup, conditional switch), Upscale &
// Denoise telemetry metric cards, model selector, and connected quick-action group.
// Zero hardcoded hex colors — strictly bound to `useVenireExpressiveTheme()`.

import { Scroll, Text, View, signal } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Icon,
  IconButton,
  Switch,
} from "nsh-m3";
import {
  AUTO_AWESOME,
  CLOSE,
  LAYERS,
  TUNE,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { readerLabel, registerReaderLabels } from "./rossi_reader_i18n";
import { RossiUpscaleModels } from "./RossiUpscaleModels";
import type { ReaderUpscaleState } from "./rossi_native_session";

const RESOLUTION_THRESHOLDS = ["720P", "1080P", "1440P", "不限"] as const;
export type UpscaleResolutionThreshold = (typeof RESOLUTION_THRESHOLDS)[number];

export interface RossiUpscalePopoverProps {
  readonly upscale: ReaderUpscaleState;
  readonly maxHeight?: number;
  readonly autoUpscaleEnabled?: boolean;
  readonly resolutionThreshold?: UpscaleResolutionThreshold;
  readonly conditionalUpscaleEnabled?: boolean;
  readonly onSetAutoUpscale?: (enabled: boolean) => void;
  readonly onSetResolutionThreshold?: (threshold: UpscaleResolutionThreshold) => void;
  readonly onSetConditionalUpscale?: (enabled: boolean) => void;
  readonly onClose: () => void;
  readonly onToggleUpscale?: () => void;
  readonly onToggleForceUpscale?: () => void;
  readonly onToggleDenoise?: () => void;
  readonly onToggleColorize?: () => void;
  readonly onSetColorizeMonochromeOnly?: (enabled: boolean) => void;
  readonly onSetColorizeChroma?: (chroma: number) => void;
  readonly onSetColorizeLight?: (light: number) => void;
  readonly onToggleOriginalPreview?: () => void;
  readonly onSelectModel?: (modelId: string) => void;
  readonly onOpenFullSettings?: () => void;
}

function StatusPill(props: {
  readonly text: string;
  readonly active?: boolean;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      style={{
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: props.active
          ? theme().colors.secondaryContainer
          : theme().colors.surfaceContainerHighest,
      }}
    >
      <Text
        style={{
          fontSize: 10.5,
          lineHeight: 13,
          fontWeight: "700",
          color: props.active
            ? theme().colors.onSecondaryContainer
            : theme().colors.onSurfaceVariant,
        }}
      >
        {props.text}
      </Text>
    </View>
  );
}

function MetricRow(props: {
  readonly label: string;
  readonly value: string;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View class="flex-row items-center justify-between gap-[10px]">
      <Text
        style={{
          fontSize: 11,
          color: theme().colors.onSurfaceVariant,
        }}
      >
        {props.label}
      </Text>
      <Text
        class="truncate"
        style={{
          fontSize: 11,
          fontWeight: "600",
          color: theme().colors.onSurface,
        }}
      >
        {props.value}
      </Text>
    </View>
  );
}

function ProgressBar(props: {
  readonly percent: number;
  readonly testID?: string;
}) {
  const theme = useVenireExpressiveTheme();
  const clamped = Math.max(0, Math.min(100, Math.round(props.percent)));
  return (
    <View
      testID={props.testID}
      style={{
        height: 4,
        width: "100%",
        borderRadius: 999,
        overflow: "hidden",
        backgroundColor: theme().colors.surfaceContainerHighest,
      }}
    >
      <View
        style={{
          height: 4,
          width: `${clamped}%`,
          borderRadius: 999,
          backgroundColor: theme().colors.primary,
        }}
      />
    </View>
  );
}

/**
 * 1:1 port of `ReaderUpscaleDetailPopover` (`reader_upscale_detail_popover.dart`),
 * extended with Manga Colorization (`manga_color_section.dart`) & queue progress.
 */
export function RossiUpscalePopover(props: RossiUpscalePopoverProps) {
  registerReaderLabels();
  const theme = useVenireExpressiveTheme();
  const localAutoUpscale = signal(false);
  const localThreshold = signal<UpscaleResolutionThreshold>("720P");
  const localConditionalEnabled = signal(false);
  const autoUpscale = () => props.autoUpscaleEnabled ?? localAutoUpscale();
  const threshold = () => props.resolutionThreshold ?? localThreshold();
  const conditionalEnabled = () => props.conditionalUpscaleEnabled ?? localConditionalEnabled();
  const setAutoUpscale = (next: boolean) => {
    if (props.onSetAutoUpscale) props.onSetAutoUpscale(next);
    else localAutoUpscale.set(next);
  };
  const setThreshold = (next: UpscaleResolutionThreshold) => {
    if (props.onSetResolutionThreshold) props.onSetResolutionThreshold(next);
    else localThreshold.set(next);
  };
  const setConditionalEnabled = (next: boolean) => {
    if (props.onSetConditionalUpscale) props.onSetConditionalUpscale(next);
    else localConditionalEnabled.set(next);
  };

  const u = () => props.upscale;
  const effectiveForce = () => u().forceUpscale;
  const effectiveOn = () => u().bookEnabled || effectiveForce();
  const denoiseActive = () => u().denoiseEnabled;
  const colorizeActive = () => Boolean(u().colorizeEnabled);
  const colorizeMonoOnly = () => u().colorizeMonochromeOnly ?? true;
  const colorizeChroma = () => Math.max(0, Math.min(100, Math.round(u().colorizeChroma ?? 100)));
  const colorizeLight = () => Math.max(0, Math.min(25, Math.round(u().colorizeLight ?? 0)));
  const colorizePhase = () => u().colorizePhase ?? (colorizeActive() ? "queued" : "disabled");
  const colorizeProgress = () => Math.max(0, Math.min(100, Math.round(u().colorizeProgressPercent ?? 0)));
  const isUpscaledActive = () =>
    !u().originalPreview && u().phase === "applied" && u().enhancedWidth > u().sourceWidth;
  const isDenoisedActive = () =>
    !u().originalPreview && u().phase === "applied" && u().denoiseEnabled;
  const isColorizedActive = () =>
    !u().originalPreview && colorizeActive() && colorizePhase() === "applied";
  const isQueueBusy = () =>
    u().phase === "processing" || u().phase === "queued"
    || colorizePhase() === "processing" || colorizePhase() === "queued";
  const queueProgress = () => {
    const raw = u().progressPercent;
    if (typeof raw === "number" && Number.isFinite(raw)) {
      return Math.max(0, Math.min(100, Math.round(raw)));
    }
    if (u().phase === "applied" || isColorizedActive()) return 100;
    if (u().phase === "processing") return 50;
    return 0;
  };

  const headerBadge = () => {
    if (u().originalPreview) return "原图";
    if (isUpscaledActive()) return `${u().scale}×`;
    if (u().phase === "processing" || u().phase === "queued") return "处理中";
    if (u().phase === "failed") return "失败";
    if (u().phase === "skipped") return "已跳过";
    return effectiveOn() ? "待超分" : "未生效";
  };

  const headerTitle = () => {
    if (u().originalPreview) return "正在对比原图";
    if (u().phase === "failed") return "超分增强失败";
    if (u().phase === "processing" || u().phase === "queued") return "正在增强当前页";
    if (isUpscaledActive()) return "超分已生效";
    if (effectiveForce()) return "强制超分已开启";
    if (effectiveOn()) return "本书超分已开启";
    return "超分与降噪";
  };

  const headerSubtitle = () => {
    if (u().phase === "failed") {
      return u().error?.includes("model missing")
        ? readerLabel("upscaleMissing")
        : readerLabel("upscaleFallback");
    }
    if (effectiveForce()) return "仅当前阅读会话有效，忽略阈值限制";
    if (u().originalPreview) return "当前显示原图，点击「原图」恢复";
    return `生效阈值 ${threshold()} · 切换参数即时生效`;
  };

  const upscaleStageBadge = () => {
    if (u().originalPreview) return "原图对比";
    if (isUpscaledActive()) return "已超分";
    if ((u().phase === "processing" || u().phase === "queued") && effectiveOn()) return "超分中";
    if (u().phase === "skipped") return "已跳过";
    if (u().phase === "failed" && effectiveOn()) return "失败";
    if (effectiveOn()) return "待超分";
    return "未开启";
  };

  const denoiseStageBadge = () => {
    if (u().originalPreview && denoiseActive()) return "原图对比";
    if (isDenoisedActive()) return "已降噪";
    if ((u().phase === "processing" || u().phase === "queued") && denoiseActive()) return "降噪中";
    if (denoiseActive()) return "待降噪";
    return "未开启";
  };

  const upscaleResText = () => {
    const src = u().sourceWidth > 0 && u().sourceHeight > 0
      ? `${u().sourceWidth}×${u().sourceHeight}`
      : null;
    const enh = u().enhancedWidth > 0 && u().enhancedHeight > 0
      ? `${u().enhancedWidth}×${u().enhancedHeight}`
      : null;
    if (src && enh && src !== enh) return `${src} → ${enh}`;
    if (enh && isUpscaledActive()) return enh;
    if (src) return `原图 ${src}`;
    return "—";
  };

  const denoiseResText = () => {
    if (!denoiseActive()) return "—";
    return u().enhancedWidth > 0 && u().enhancedHeight > 0
      ? `${u().enhancedWidth}×${u().enhancedHeight}`
      : "原尺寸";
  };

  return (
    <Card
      testID="rossi-topbar-panel-upscale"
      variant="filled"
      radius={22}
      containerColor="surfaceContainerLow"
      style={{ width: 328, maxWidth: "100%" }}
    >
      <Scroll style={{ maxHeight: props.maxHeight ?? 540 }}>
        <View class="flex-col gap-[8px] p-[14px]">
          {/* 1. Expressive status header card + master Switch */}
          <View class="flex-row items-center gap-[10px]">
            <View
              class="items-center justify-center"
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: effectiveOn()
                  ? theme().colors.primaryContainer
                  : theme().colors.surfaceContainerHighest,
              }}
            >
              <Icon
                source={AUTO_AWESOME}
                size={19}
                color={effectiveOn() ? "onPrimaryContainer" : "onSurfaceVariant"}
              />
            </View>
            <View class="flex-1 flex-col gap-[2px]" style={{ minWidth: 0 }}>
              <View class="flex-row items-center gap-[6px]">
                <Text
                  class="truncate"
                  style={{
                    fontSize: 13.5,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  {headerTitle()}
                </Text>
                <StatusPill text={headerBadge()} active={effectiveOn()} />
              </View>
              <Text
                class="truncate"
                style={{ fontSize: 10.5, color: theme().colors.onSurfaceVariant }}
              >
                {headerSubtitle()}
              </Text>
            </View>
            <Switch
              testID="rossi-upscale-book-toggle"
              checked={effectiveOn()}
              icons
              accessibilityLabel={readerLabel("upscaleBook")}
              onChange={() => props.onToggleUpscale?.()}
            />
          </View>

          {isQueueBusy() || (u().queueTotal ?? 0) > 0 ? (
            <View class="flex-col gap-[4px] px-[2px]">
              <View class="flex-row items-center justify-between">
                <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
                  {(u().queuePending ?? 0) > 0
                    ? `队列处理中 · 待处理 ${u().queuePending}/${u().queueTotal ?? u().queuePending}`
                    : "增强任务进度"}
                </Text>
                <Text style={{ fontSize: 10, fontWeight: "600", color: theme().colors.primary }}>
                  {`${queueProgress()}%`}
                </Text>
              </View>
              <ProgressBar testID="rossi-upscale-progress-bar" percent={queueProgress()} />
            </View>
          ) : null}

          {/* 2. Temporary Force Upscale quick card */}
          <View
            testID="reader-force-upscale-card"
            class="flex-row items-center justify-between gap-[8px] px-[11px] py-[9px]"
            style={{
              borderRadius: 14,
              borderWidth: effectiveForce() ? 1 : 0,
              borderColor: theme().colors.tertiary,
              backgroundColor: effectiveForce()
                ? theme().colors.tertiaryContainer
                : theme().colors.surfaceContainerHigh,
            }}
          >
            <View class="flex-1 flex-col gap-[1px]" style={{ minWidth: 0 }}>
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: "700",
                  color: effectiveForce()
                    ? theme().colors.onTertiaryContainer
                    : theme().colors.onSurface,
                }}
              >
                允许强制超分
              </Text>
              <Text
                class="truncate"
                style={{
                  fontSize: 10.5,
                  color: effectiveForce()
                    ? theme().colors.onTertiaryContainer
                    : theme().colors.onSurfaceVariant,
                }}
              >
                仅本次阅读生效，跳过阈值限制
              </Text>
            </View>
            <Switch
              testID="rossi-upscale-force-toggle"
              checked={effectiveForce()}
              icons
              accessibilityLabel={readerLabel("upscaleForce")}
              onChange={() => props.onToggleForceUpscale?.()}
            />
          </View>

          {/* 3. Quick Auto-Upscale Settings Bento card */}
          <View
            class="flex-col gap-[8px] px-[11px] py-[9px]"
            style={{
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          >
            <View class="flex-row items-center justify-between">
              <View class="flex-row items-center gap-[6px]">
                <Icon
                  source={TUNE}
                  size={15}
                  color={autoUpscale() ? "primary" : "onSurfaceVariant"}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  自动超分设置
                </Text>
              </View>
              <IconButton
                testID="rossi-topbar-panel-close-btn"
                size="small"
                accessibilityLabel={readerLabel("closePanel")}
                onPress={props.onClose}
              >
                <Icon source={CLOSE} size={16} color="onSurfaceVariant" />
              </IconButton>
            </View>

            <View class="flex-row items-center justify-between gap-[8px]">
              <View class="flex-1 flex-col" style={{ minWidth: 0 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
                  全局自动超分
                </Text>
                <Text
                  class="truncate"
                  style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}
                >
                  打开漫画时按分辨率阈值自动增强
                </Text>
              </View>
              <Switch
                testID="reader-quick-auto-upscale-switch"
                checked={autoUpscale()}
                icons
                accessibilityLabel="全局自动超分"
                onChange={e => setAutoUpscale(e.checked)}
              />
            </View>

            <View class="flex-col gap-[5px]">
              <View class="flex-row items-center justify-between">
                <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
                  分辨率阈值
                </Text>
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: "600",
                    color: effectiveForce()
                      ? theme().colors.primary
                      : theme().colors.onSurfaceVariant,
                  }}
                >
                  {effectiveForce() ? "强制模式已忽略" : threshold()}
                </Text>
              </View>
              <ButtonGroup variant="connected" size="extraSmall" class="w-full">
                {RESOLUTION_THRESHOLDS.map(item => (
                  <ButtonGroupItem
                    class="flex-1"
                    label={item}
                    selected={threshold() === item}
                    onPress={() => setThreshold(item)}
                  />
                ))}
              </ButtonGroup>
            </View>

            <View class="flex-row items-center justify-between gap-[8px]">
              <Text style={{ fontSize: 11, fontWeight: "600", color: theme().colors.onSurface }}>
                条件超分（按画质/体积筛选）
              </Text>
              <Switch
                testID="reader-quick-conditional-upscale-switch"
                checked={conditionalEnabled()}
                icons
                accessibilityLabel="条件超分"
                onChange={e => setConditionalEnabled(e.checked)}
              />
            </View>
          </View>

          {/* 4. Upscale Telemetry Bento card + Model Picker */}
          <View
            class="flex-col gap-[6px] px-[11px] py-[9px]"
            style={{
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          >
            <View class="flex-row items-center justify-between">
              <View class="flex-row items-center gap-[6px]">
                <Icon
                  source={AUTO_AWESOME}
                  size={15}
                  color={isUpscaledActive() ? "primary" : "onSurfaceVariant"}
                />
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                  超分
                </Text>
              </View>
              <StatusPill text={upscaleStageBadge()} active={isUpscaledActive()} />
            </View>
            <MetricRow label="分辨率" value={upscaleResText()} />
            <MetricRow label="模型" value={u().modelId || "—"} />
            <MetricRow label="超分倍数" value={u().scale > 0 ? `${u().scale}×` : "—"} />
            <View style={{ marginTop: 4 }}>
              <Scroll horizontal>
                <View class="flex-row items-center gap-[6px]">
                  <RossiUpscaleModels selected={u().modelId} onSelect={props.onSelectModel} />
                </View>
              </Scroll>
            </View>
          </View>

          {/* 5. Denoise Telemetry Bento card */}
          <View
            class="flex-col gap-[6px] px-[11px] py-[9px]"
            style={{
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          >
            <View class="flex-row items-center justify-between">
              <View class="flex-row items-center gap-[6px]">
                <Icon
                  source={LAYERS}
                  size={15}
                  color={isDenoisedActive() ? "primary" : "onSurfaceVariant"}
                />
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                  降噪
                </Text>
              </View>
              <StatusPill text={denoiseStageBadge()} active={isDenoisedActive()} />
            </View>
            <MetricRow label="降噪分辨率" value={denoiseResText()} />
            <MetricRow label="模型" value={denoiseActive() ? "Real-CUGAN 降噪" : "—"} />
            <MetricRow label="降噪倍数" value={denoiseActive() ? "1×" : "—"} />
          </View>

          {/* 5b. Manga Colorization Bento card (mirrors MangaColorSection) */}
          <View
            testID="rossi-colorize-card"
            class="flex-col gap-[6px] px-[11px] py-[9px]"
            style={{
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerHigh,
            }}
          >
            <View class="flex-row items-center justify-between gap-[8px]">
              <View class="flex-row items-center gap-[6px]">
                <Icon
                  source={AUTO_AWESOME}
                  size={15}
                  color={isColorizedActive() ? "primary" : "onSurfaceVariant"}
                />
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
                  漫画上色
                </Text>
              </View>
              <View class="flex-row items-center gap-[6px]">
                <StatusPill
                  text={
                    u().originalPreview && colorizeActive()
                      ? "原图对比"
                      : isColorizedActive()
                        ? "已上色"
                        : colorizePhase() === "processing" || colorizePhase() === "queued"
                          ? "上色中"
                          : colorizePhase() === "skipped"
                            ? "已跳过"
                            : colorizePhase() === "failed"
                              ? "失败"
                              : colorizeActive()
                                ? "待上色"
                                : "未开启"
                  }
                  active={isColorizedActive()}
                />
                <Switch
                  testID="rossi-colorize-toggle"
                  checked={colorizeActive()}
                  icons
                  accessibilityLabel={readerLabel("colorize")}
                  onChange={() => props.onToggleColorize?.()}
                />
              </View>
            </View>

            <MetricRow label="模型" value={colorizeActive() ? "manga_light_colorizer_v6" : "—"} />

            {colorizePhase() === "processing" || colorizePhase() === "queued" ? (
              <View class="flex-col gap-[3px]">
                <MetricRow label="上色进度" value={`${colorizeProgress()}%`} />
                <ProgressBar testID="rossi-colorize-progress-bar" percent={colorizeProgress()} />
              </View>
            ) : null}

            {colorizeActive() ? (
              <View class="flex-col gap-[6px]">
                <View class="flex-row items-center justify-between gap-[8px]">
                  <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                    {readerLabel("colorizeMonoOnly")}
                  </Text>
                  <Switch
                    testID="rossi-colorize-mono-toggle"
                    checked={colorizeMonoOnly()}
                    icons
                    accessibilityLabel={readerLabel("colorizeMonoOnly")}
                    onChange={e => props.onSetColorizeMonochromeOnly?.(e.checked)}
                  />
                </View>
                <View class="flex-row items-center justify-between gap-[8px]">
                  <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                    {`${readerLabel("colorizeChroma")} ${colorizeChroma()}%`}
                  </Text>
                  <ButtonGroup variant="connected" size="extraSmall">
                    <ButtonGroupItem
                      label="−"
                      disabled={colorizeChroma() <= 0}
                      onPress={() => props.onSetColorizeChroma?.(Math.max(0, colorizeChroma() - 10))}
                    />
                    <ButtonGroupItem
                      label="+"
                      disabled={colorizeChroma() >= 100}
                      onPress={() => props.onSetColorizeChroma?.(Math.min(100, colorizeChroma() + 10))}
                    />
                  </ButtonGroup>
                </View>
                <View class="flex-row items-center justify-between gap-[8px]">
                  <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
                    {`${readerLabel("colorizeLight")} ${colorizeLight()}%`}
                  </Text>
                  <ButtonGroup variant="connected" size="extraSmall">
                    <ButtonGroupItem
                      label="−"
                      disabled={colorizeLight() <= 0}
                      onPress={() => props.onSetColorizeLight?.(Math.max(0, colorizeLight() - 5))}
                    />
                    <ButtonGroupItem
                      label="+"
                      disabled={colorizeLight() >= 25}
                      onPress={() => props.onSetColorizeLight?.(Math.min(25, colorizeLight() + 5))}
                    />
                  </ButtonGroup>
                </View>
              </View>
            ) : null}

            {u().colorizeError ? (
              <Text style={{ fontSize: 10.5, color: theme().colors.error }}>
                {u().colorizeError}
              </Text>
            ) : null}
          </View>

          {/* 6. Connected quick-action group (live update without closing popover) */}
          <ButtonGroup variant="connected" size="extraSmall" class="w-full">
            <ButtonGroupItem
              class="flex-1"
              label={effectiveOn() ? "超分已开" : "超分"}
              selected={effectiveOn()}
              onPress={props.onToggleUpscale}
            />
            <ButtonGroupItem
              testID="rossi-upscale-denoise-toggle"
              class="flex-1"
              label={denoiseActive() ? "降噪已开" : "降噪"}
              selected={denoiseActive()}
              onPress={props.onToggleDenoise}
            />
            <ButtonGroupItem
              testID="rossi-upscale-colorize-quick-toggle"
              class="flex-1"
              label={colorizeActive() ? "上色已开" : "上色"}
              selected={colorizeActive()}
              onPress={props.onToggleColorize}
            />
            <ButtonGroupItem
              testID="rossi-upscale-compare-toggle"
              class="flex-1"
              label="原图"
              selected={u().originalPreview}
              disabled={!effectiveOn() && !denoiseActive() && !colorizeActive()}
              onPress={props.onToggleOriginalPreview}
            />
          </ButtonGroup>

          {props.onOpenFullSettings ? (
            <Button
              testID="reader-upscale-open-drawer-button"
              variant="tonal"
              size="small"
              label="拓展面板"
              class="w-full"
              onPress={() => {
                props.onClose();
                props.onOpenFullSettings?.();
              }}
            />
          ) : null}
        </View>
      </Scroll>
    </Card>
  );
}
