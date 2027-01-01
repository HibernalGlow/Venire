/**
 * NSH-39 Card Information Density & Waterfall Columns Customizer Showcase.
 *
 * Reuses `nsh-m3@0.3.3`, `PtiloMasonryGrid` (aligned 1:1 with Flutter
 * `computeVenireAdaptiveColumnCount` / `resolvePtiloGridSpacing`), and
 * `expressive/` (`VenireExpressiveThemeProvider`, `VenireMotionScope`).
 *
 * Mirrors `freyaSharedStore.ts` card keys:
 * - `cards.cardCornerRadiusDp`
 * - `cards.cardGridSpacingDp`
 * - `cards.feedLayoutMode` (`masonry` | `stream`)
 * - `cards.aspectMode` (`masonry` | `square` | `portrait` | `landscape`)
 * - `cards.infoStyle` (`overlay` | `below` | `minimal`)
 * - `cards.densityOffset` (`-1..2`)
 * - `cards.cardMinWidthDp` (`140..320`)
 */

import { mount, Scroll, signal, Text, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Divider,
} from "nsh-m3";
import {
  PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
  PTILO_WATERFALL_MIN_WIDTH_MAX,
  PTILO_WATERFALL_MIN_WIDTH_MIN,
  PTILO_WATERFALL_SPACING_DEFAULT,
  PTILO_WATERFALL_SPACING_MAX,
  PTILO_WATERFALL_SPACING_MIN,
  PtiloMasonryGrid,
  normalizePtiloFeedLayoutMode,
  resolvePtiloGridSpacing,
  resolvePtiloWaterfallColumns,
  type PtiloCardAspectMode,
  type PtiloCardInfoStyle,
  type PtiloFeedLayoutMode,
} from "../packages/venire-ui/src/components/discover/PtiloMasonryGrid";
import {
  VenireExpressiveThemeProvider,
  VenireMotionScope,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/expressive";

export const K_CARD_LAYOUT_MODE_KEY = "cards.feedLayoutMode";
export const K_CARD_ASPECT_MODE_KEY = "cards.cardAspectMode";
export const K_CARD_INFO_STYLE_KEY = "cards.cardInfoStyle";
export const K_CARD_DENSITY_OFFSET_KEY = "cards.densityOffset";
export const K_CARD_CORNER_RADIUS_KEY = "cards.cardCornerRadiusDp";
export const K_CARD_GRID_SPACING_KEY = "cards.cardGridSpacingDp";
export const K_CARD_MIN_WIDTH_KEY = "cards.cardMinWidthDp";

export interface CardDensityConfig {
  readonly layoutMode: PtiloFeedLayoutMode;
  readonly aspectMode: PtiloCardAspectMode;
  readonly infoStyle: PtiloCardInfoStyle;
  readonly densityOffset: number;
  readonly cornerRadiusDp: number;
  readonly gridSpacingDp: number;
  readonly cardMinWidthDp: number;
}

export const DEFAULT_CARD_DENSITY_CONFIG: CardDensityConfig = {
  layoutMode: "masonry",
  aspectMode: "masonry",
  infoStyle: "overlay",
  densityOffset: 0,
  cornerRadiusDp: 8,
  gridSpacingDp: PTILO_WATERFALL_SPACING_DEFAULT,
  cardMinWidthDp: PTILO_WATERFALL_MIN_WIDTH_DEFAULT,
};

export interface CardDensitySharedStoreLike {
  stringValue?(key: string, fallback: string): string;
  numberValue?(key: string, fallback: number): number;
  setSettingValue(key: string, value: unknown): Promise<void>;
}

interface SampleFeedCard {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly tags: string;
  readonly width: number;
  readonly height: number;
  readonly tone: "primaryContainer" | "secondaryContainer" | "tertiaryContainer" | "surfaceContainerHigh";
}

const SAMPLE_FEED_CARDS: readonly SampleFeedCard[] = [
  { id: "c1", title: "晴空栈道", author: "Aoi", tags: "风景 · 蓝天", width: 900, height: 1280, tone: "primaryContainer" },
  { id: "c2", title: "晨雾茶园", author: "Sora", tags: "建筑 · 清晨", width: 1200, height: 1000, tone: "secondaryContainer" },
  { id: "c3", title: "夜色霓虹", author: "Ren", tags: "街景 · 赛博", width: 900, height: 1420, tone: "tertiaryContainer" },
  { id: "c4", title: "冬日书店", author: "Mina", tags: "室内 · 暖光", width: 1100, height: 1100, tone: "surfaceContainerHigh" },
  { id: "c5", title: "海风灯塔", author: "Haru", tags: "海岸 · 黄昏", width: 880, height: 1220, tone: "primaryContainer" },
  { id: "c6", title: "雨后石阶", author: "Yui", tags: "植物 · 胶片", width: 1260, height: 920, tone: "secondaryContainer" },
  { id: "c7", title: "山间电车", author: "Kaito", tags: "旅途 · 铁道", width: 920, height: 1300, tone: "tertiaryContainer" },
  { id: "c8", title: "云端温室", author: "Nana", tags: "玻璃 · 光影", width: 1040, height: 1040, tone: "surfaceContainerHigh" },
];

const LAYOUT_OPTIONS: readonly { readonly id: PtiloFeedLayoutMode; readonly label: string }[] = [
  { id: "masonry", label: "瀑布流" },
  { id: "stream", label: "单列流" },
];

const ASPECT_OPTIONS: readonly { readonly id: PtiloCardAspectMode; readonly label: string }[] = [
  { id: "masonry", label: "比例·原图" },
  { id: "square", label: "比例·方图" },
  { id: "portrait", label: "比例·竖图" },
  { id: "landscape", label: "比例·横图" },
];

const INFO_STYLE_OPTIONS: readonly { readonly id: PtiloCardInfoStyle; readonly label: string }[] = [
  { id: "overlay", label: "信息·浮层" },
  { id: "below", label: "信息·底部" },
  { id: "minimal", label: "信息·极简" },
];

const DENSITY_OFFSET_OPTIONS: readonly { readonly value: number; readonly label: string }[] = [
  { value: -1, label: "列-1" },
  { value: 0, label: "列0" },
  { value: 1, label: "列+1" },
  { value: 2, label: "列+2" },
];

const SPACING_OPTIONS: readonly number[] = [4, 8, 12, 20];
const RADIUS_OPTIONS: readonly number[] = [8, 14, 20, 28];
const VIEWPORT_PRESETS: readonly number[] = [390, 720, 1020];

function clampNum(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function parseLayoutMode(raw: string): PtiloFeedLayoutMode {
  if (raw === "stream") return "stream";
  if (raw === "grid") return normalizePtiloFeedLayoutMode("grid");
  return "masonry";
}

function parseAspectMode(raw: string): PtiloCardAspectMode {
  if (raw === "square" || raw === "portrait" || raw === "landscape") return raw;
  return "masonry";
}

function parseInfoStyle(raw: string): PtiloCardInfoStyle {
  if (raw === "below" || raw === "minimal") return raw;
  return "overlay";
}

export function clampCardDensityConfig(config: CardDensityConfig): CardDensityConfig {
  return {
    layoutMode: normalizePtiloFeedLayoutMode(config.layoutMode),
    aspectMode: config.aspectMode,
    infoStyle: config.infoStyle,
    densityOffset: clampNum(config.densityOffset, -1, 2),
    cornerRadiusDp: clampNum(config.cornerRadiusDp, 0, 32),
    gridSpacingDp: resolvePtiloGridSpacing(config.gridSpacingDp),
    cardMinWidthDp: clampNum(
      config.cardMinWidthDp,
      PTILO_WATERFALL_MIN_WIDTH_MIN,
      PTILO_WATERFALL_MIN_WIDTH_MAX,
    ),
  };
}

export function readCardDensityFromStore(
  store: CardDensitySharedStoreLike,
): CardDensityConfig {
  const readStr = (k: string, fb: string) => store.stringValue?.(k, fb) ?? fb;
  const readNum = (k: string, fb: number) => {
    if (store.numberValue) return store.numberValue(k, fb);
    const parsed = Number(store.stringValue?.(k, String(fb)) ?? String(fb));
    return Number.isFinite(parsed) ? parsed : fb;
  };
  return clampCardDensityConfig({
    layoutMode: parseLayoutMode(readStr(K_CARD_LAYOUT_MODE_KEY, DEFAULT_CARD_DENSITY_CONFIG.layoutMode)),
    aspectMode: parseAspectMode(readStr(K_CARD_ASPECT_MODE_KEY, DEFAULT_CARD_DENSITY_CONFIG.aspectMode)),
    infoStyle: parseInfoStyle(readStr(K_CARD_INFO_STYLE_KEY, DEFAULT_CARD_DENSITY_CONFIG.infoStyle)),
    densityOffset: readNum(K_CARD_DENSITY_OFFSET_KEY, DEFAULT_CARD_DENSITY_CONFIG.densityOffset),
    cornerRadiusDp: readNum(K_CARD_CORNER_RADIUS_KEY, DEFAULT_CARD_DENSITY_CONFIG.cornerRadiusDp),
    gridSpacingDp: readNum(K_CARD_GRID_SPACING_KEY, DEFAULT_CARD_DENSITY_CONFIG.gridSpacingDp),
    cardMinWidthDp: readNum(K_CARD_MIN_WIDTH_KEY, DEFAULT_CARD_DENSITY_CONFIG.cardMinWidthDp),
  });
}

export async function saveCardDensityToStore(
  store: CardDensitySharedStoreLike,
  config: CardDensityConfig,
): Promise<void> {
  const safe = clampCardDensityConfig(config);
  await store.setSettingValue(K_CARD_LAYOUT_MODE_KEY, safe.layoutMode);
  await store.setSettingValue(K_CARD_ASPECT_MODE_KEY, safe.aspectMode);
  await store.setSettingValue(K_CARD_INFO_STYLE_KEY, safe.infoStyle);
  await store.setSettingValue(K_CARD_DENSITY_OFFSET_KEY, safe.densityOffset);
  await store.setSettingValue(K_CARD_CORNER_RADIUS_KEY, safe.cornerRadiusDp);
  await store.setSettingValue(K_CARD_GRID_SPACING_KEY, safe.gridSpacingDp);
  await store.setSettingValue(K_CARD_MIN_WIDTH_KEY, safe.cardMinWidthDp);
}

function createInMemoryCardDensityStore(): CardDensitySharedStoreLike & {
  writeCount: () => number;
} {
  const data: Record<string, unknown> = {};
  let writes = 0;
  return {
    writeCount: () => writes,
    stringValue: (key, fallback) => {
      const val = data[key];
      if (val === undefined || val === null) return fallback;
      return typeof val === "string" ? val : String(val);
    },
    numberValue: (key, fallback) => {
      const val = data[key];
      if (typeof val === "number" && Number.isFinite(val)) return val;
      return fallback;
    },
    async setSettingValue(key, value) {
      writes += 1;
      data[key] = value;
    },
  };
}

export default function CardDensityCustomizerShowcase() {
  const preset = signal<VenirePalettePreset>("ptiloSage");
  const isDark = signal(true);
  const draft = signal<CardDensityConfig>(DEFAULT_CARD_DENSITY_CONFIG);
  const previewWidth = signal<number>(720);
  const status = signal("未修改（默认 masonry · overlay · offset:0 · gap:12 · r:8）");
  const store = createInMemoryCardDensityStore();

  const resolvedColumns = () =>
    resolvePtiloWaterfallColumns({
      width: previewWidth(),
      layoutMode: draft().layoutMode,
      densityOffset: draft().densityOffset,
      spacing: draft().gridSpacingDp,
    });

  const handleSave = async () => {
    await saveCardDensityToStore(store, draft());
    const readBack = readCardDensityFromStore(store);
    const cols = resolvePtiloWaterfallColumns({
      width: previewWidth(),
      layoutMode: readBack.layoutMode,
      densityOffset: readBack.densityOffset,
      spacing: readBack.gridSpacingDp,
    });
    status.set(
      `已保存(${store.writeCount()}次写回) · mode:${readBack.layoutMode} · aspect:${readBack.aspectMode} · info:${readBack.infoStyle} · cols:${cols} · gap:${readBack.gridSpacingDp} · r:${readBack.cornerRadiusDp}`,
    );
  };

  const handleReset = () => {
    draft.set(DEFAULT_CARD_DENSITY_CONFIG);
    previewWidth.set(720);
    status.set("已重置为默认草稿（点击保存应用写回）");
  };

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <VenireMotionScope>
        <CardDensityCustomizerContent
          preset={preset}
          isDark={isDark}
          draft={draft}
          previewWidth={previewWidth}
          status={status}
          resolvedColumns={resolvedColumns}
          onTogglePreset={() => preset.set(preset() === "ptiloSage" ? "energy" : "ptiloSage")}
          onToggleTheme={() => isDark.set(!isDark())}
          onSave={() => { void handleSave(); }}
          onReset={handleReset}
        />
      </VenireMotionScope>
    </VenireExpressiveThemeProvider>
  );
}

interface CardDensityCustomizerContentProps {
  readonly preset: () => VenirePalettePreset;
  readonly isDark: () => boolean;
  readonly draft: { (): CardDensityConfig; set: (value: CardDensityConfig) => void };
  readonly previewWidth: { (): number; set: (value: number) => void };
  readonly status: () => string;
  readonly resolvedColumns: () => number;
  readonly onTogglePreset: () => void;
  readonly onToggleTheme: () => void;
  readonly onSave: () => void;
  readonly onReset: () => void;
}

function CardDensityCustomizerContent(props: CardDensityCustomizerContentProps) {
  const { preset, isDark, draft, previewWidth, status, resolvedColumns } = props;
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <Scroll class="flex-1">
      <View
        class="w-full px-[16px] py-[14px]"
        style={{
          gap: 14,
          backgroundColor: colors().surface,
        }}
      >
            {/* Header */}
            <View class="w-full flex-row items-center justify-between">
              <View style={{ gap: 2 }}>
                <Text
                  class="text-[18px] font-bold"
                  style={{ color: colors().onSurface }}
                >
                  卡片密度与瀑布流列数（NSH-39 R14）
                </Text>
                <Text
                  testID="density-customizer-status"
                  class="text-[12px]"
                  style={{ color: colors().onSurfaceVariant }}
                >
                  {status()}
                </Text>
              </View>
              <View class="flex-row items-center" style={{ gap: 8 }}>
                <Button
                  accessibilityLabel="切换主题预设"
                testID="density-toggle-preset"
                  variant="tonal"
                  size="small"
                  label={preset() === "ptiloSage" ? "切 Energy" : "切 Sage"}
                  onPress={props.onTogglePreset}
                />
                <Button
                  accessibilityLabel="切换深浅色"
                testID="density-toggle-theme"
                  variant="outlined"
                  size="small"
                  label={isDark() ? "切浅色" : "切深色"}
                  onPress={props.onToggleTheme}
                />
              </View>
            </View>

            {/* Controls Card */}
            <Card variant="outlined" radius={22} containerColor="surfaceContainerLow" class="w-full">
              <View class="w-full px-[16px] py-[14px]" style={{ gap: 12 }}>
                <View class="w-full flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                  <View class="flex-row items-center" style={{ gap: 8 }}>
                    <Badge
                      inline={true}
                      label={`当前 ${resolvedColumns()} 列`}
                      containerColor="secondaryContainer"
                      contentColor="onSecondaryContainer"
                    />
                    <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                      {LAYOUT_OPTIONS.map((opt) => (
                        <ButtonGroupItem
                          testID={`density-layout-${opt.id}`}
                          label={opt.label}
                          selected={draft().layoutMode === opt.id}
                          onPress={() => draft.set({ ...draft(), layoutMode: opt.id })}
                        />
                      ))}
                    </ButtonGroup>
                  </View>

                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {INFO_STYLE_OPTIONS.map((opt) => (
                      <ButtonGroupItem
                        testID={`density-info-${opt.id}`}
                        label={opt.label}
                        selected={draft().infoStyle === opt.id}
                        onPress={() => draft.set({ ...draft(), infoStyle: opt.id })}
                      />
                    ))}
                  </ButtonGroup>
                </View>

                <View class="w-full flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {ASPECT_OPTIONS.map((opt) => (
                      <ButtonGroupItem
                        testID={`density-aspect-${opt.id}`}
                        label={opt.label}
                        selected={draft().aspectMode === opt.id}
                        onPress={() => draft.set({ ...draft(), aspectMode: opt.id })}
                      />
                    ))}
                  </ButtonGroup>

                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {DENSITY_OFFSET_OPTIONS.map((opt) => (
                      <ButtonGroupItem
                        testID={`density-offset-${opt.value}`}
                        label={opt.label}
                        selected={draft().densityOffset === opt.value}
                        onPress={() => draft.set({ ...draft(), densityOffset: opt.value })}
                      />
                    ))}
                  </ButtonGroup>
                </View>

                <View class="w-full flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {SPACING_OPTIONS.map((gap) => (
                      <ButtonGroupItem
                        testID={`density-gap-${gap}`}
                        label={`间距${gap}`}
                        selected={draft().gridSpacingDp === gap}
                        onPress={() => draft.set({ ...draft(), gridSpacingDp: gap })}
                      />
                    ))}
                  </ButtonGroup>

                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {RADIUS_OPTIONS.map((radius) => (
                      <ButtonGroupItem
                        testID={`density-radius-${radius}`}
                        label={`圆角${radius}`}
                        selected={draft().cornerRadiusDp === radius}
                        onPress={() => draft.set({ ...draft(), cornerRadiusDp: radius })}
                      />
                    ))}
                  </ButtonGroup>

                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {VIEWPORT_PRESETS.map((vw) => (
                      <ButtonGroupItem
                        testID={`density-viewport-${vw}`}
                        label={`宽·${vw}`}
                        selected={previewWidth() === vw}
                        onPress={() => previewWidth.set(vw)}
                      />
                    ))}
                  </ButtonGroup>
                </View>

                <Divider orientation="horizontal" inset="fullWidth" />

                {/* Live PtiloMasonryGrid Preview */}
                <Text class="text-[11px]" style={{ color: colors().onSurfaceVariant }}>
                  实时预览 · 视口 {previewWidth()}px · 间距 {draft().gridSpacingDp}dp（范围 {PTILO_WATERFALL_SPACING_MIN}..{PTILO_WATERFALL_SPACING_MAX}）· 圆角 {draft().cornerRadiusDp}dp
                </Text>

                <View class="w-full items-center">
                  <View style={{ width: previewWidth(), maxWidth: "100%" }}>
                    <PtiloMasonryGrid
                      testID="density-live-masonry"
                      items={SAMPLE_FEED_CARDS}
                      viewportWidth={previewWidth()}
                      layoutMode={draft().layoutMode}
                      densityOffset={draft().densityOffset}
                      spacing={draft().gridSpacingDp}
                      aspectMode={draft().aspectMode}
                      getItemSize={(item) => ({ width: item.width, height: item.height })}
                      renderItem={(item, geom) => {
                        const infoStyle = draft().infoStyle;
                        return (
                          <Card
                            variant="filled"
                            radius={draft().cornerRadiusDp}
                            containerColor={item.tone}
                            class="w-full"
                          >
                            <View
                              class="w-full justify-between px-[10px] py-[10px]"
                              style={{ minHeight: Math.min(260, Math.round(geom.height)) }}
                            >
                              {infoStyle === "overlay" ? (
                                <View style={{ gap: 2 }}>
                                  <Text
                                    class="text-[12px] font-bold"
                                    style={{ color: colors().onSurface }}
                                  >
                                    {item.title}
                                  </Text>
                                  <Text
                                    class="text-[10px]"
                                    style={{ color: colors().onSurface }}
                                  >
                                    {item.author} · {item.tags}
                                  </Text>
                                </View>
                              ) : infoStyle === "minimal" ? (
                                <Text
                                  class="text-[11px] font-semibold"
                                  style={{ color: colors().onSurface }}
                                >
                                  {item.title}
                                </Text>
                              ) : (
                                <View />
                              )}

                              {infoStyle === "below" ? (
                                <View
                                  class="px-[6px] py-[4px]"
                                  style={{
                                    gap: 1,
                                    borderRadius: 8,
                                    backgroundColor: colors().surfaceContainer,
                                  }}
                                >
                                  <Text
                                    class="text-[12px] font-bold"
                                    style={{ color: colors().onSurface }}
                                  >
                                    {item.title}
                                  </Text>
                                  <Text
                                    class="text-[10px]"
                                    style={{ color: colors().onSurfaceVariant }}
                                  >
                                    {item.author} · {item.tags}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          </Card>
                        );
                      }}
                    />
                  </View>
                </View>

                <Divider orientation="horizontal" inset="fullWidth" />

                {/* Footer Actions */}
                <View class="w-full flex-row items-center justify-between pt-[2px]">
                  <Button
                    accessibilityLabel="重置卡片密度默认配置"
                  testID="density-reset"
                    variant="text"
                    size="small"
                    label="重置默认"
                    onPress={props.onReset}
                  />
                  <Button
                    accessibilityLabel="保存卡片密度配置"
                  testID="density-save"
                    variant="filled"
                    size="small"
                    label="保存应用"
                    onPress={props.onSave}
                  />
                </View>
              </View>
            </Card>
          </View>
        </Scroll>
  );
}

mount(CardDensityCustomizerShowcase);
