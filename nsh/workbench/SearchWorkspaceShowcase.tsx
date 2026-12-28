import type { VenireThemeMode } from "../packages/venire-ui/src/tokens/venire_theme";
/**
 * Isolated `PtiloSearchBar` + `VenireEnergyHaloDecorator` +
 * `PtiloSearchSourceScopeStrip` 1:1 parity harness (`960×200`).
 *
 * Covers:
 * - Energy Dark & Energy Light static baselines (Pixiv default)
 * - Expressive (Calm M3E) Dark & Light baselines
 * - Cross-source unified mode (`all_prisma` + `MD5 去重` + `插画` lens)
 * - Empty / disconnected error / reconnect states (`0` / `x` / `r`)
 * - Deterministic Energy Halo focus fade-in keyframes (`t = 0, 40, 80, 120, 200, 300ms`)
 *   driven by `VenireEnergyMotion.recedeCurve = Cubic(0.05, 0.7, 0.1, 1.0)` over `240ms`.
 */

import { keymap, mount, signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import {
  PtiloSearchBar,
  PtiloSearchSourceScopeStrip,
  resolveSearchPalette,
  type PtiloMediaLensId,
  type PtiloSearchSourceId,
  type PtiloSearchTypeId,
} from "../packages/venire-ui/src/components/search_workspace";
import { FREYA_PTILO_DEFAULTS } from "../packages/venire-ui/src/tokens/freya_defaults";

/** Exact evaluation of Cubic(0.05, 0.7, 0.1, 1.0) (`VenireEnergyMotion.recedeCurve`). */
function cubicBezierY(t: number, x1: number, y1: number, x2: number, y2: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const bx = (u: number) =>
    3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const by = (u: number) =>
    3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    if (bx(mid) < t) lo = mid;
    else hi = mid;
  }
  return by((lo + hi) * 0.5);
}

type ConnectionState = "connected" | "empty" | "error";

const MOTION_TIMESTAMPS = [0, 40, 80, 120, 200, 300] as const;

function SearchWorkspaceShowcase() {
  const isDark = signal(FREYA_PTILO_DEFAULTS.appearance.brightness === "dark");
  const themeMode = signal<VenireThemeMode>(FREYA_PTILO_DEFAULTS.appearance.themeMode);
  const query = signal("原创 风景");
  const searchType = signal<PtiloSearchTypeId>("smart");
  const sourceId = signal<PtiloSearchSourceId>("pixiv");
  const mediaLens = signal<PtiloMediaLensId>("all");
  const md5Dedupe = signal(true);
  const booruChipMode = signal(true);
  const chips = signal<readonly string[]>(["星空", "赛博朋克", "10000users入り"]);
  const motionTimeMs = signal<number | null>(null);
  const connState = signal<ConnectionState>("connected");

  const palette = () => resolveSearchPalette(isDark(), themeMode());

  const isBooruSource = () =>
    sourceId() === "danbooru" ||
    sourceId() === "gelbooru" ||
    sourceId() === "yandere";

  const haloOpacityOverride = () => {
    const tMs = motionTimeMs();
    if (tMs === null) return 1;
    const norm = Math.max(0, Math.min(1, tMs / 240));
    return cubicBezierY(norm, 0.05, 0.7, 0.1, 1.0);
  };

  const resetDefaults = () => {
    connState.set("connected");
    query.set("原创 风景");
    chips.set(["星空", "赛博朋克", "10000users入り"]);
  };

  keymap.bind({
    t: () => isDark.update((v) => !v),
    e: () => themeMode.update((m) => (m === "energy" ? "calm_m3e" : "energy")),
    u: () => {
      motionTimeMs.set(null);
      connState.set("connected");
      sourceId.set("all_prisma");
      mediaLens.set("illust");
      md5Dedupe.set(true);
    },
    p: () => {
      motionTimeMs.set(null);
      connState.set("connected");
      sourceId.set("pixiv");
      mediaLens.set("all");
    },
    "0": () => {
      connState.set("empty");
      query.set("");
      chips.set([]);
    },
    x: () => connState.set("error"),
    r: resetDefaults,
    "1": () => motionTimeMs.set(MOTION_TIMESTAMPS[0]),
    "2": () => motionTimeMs.set(MOTION_TIMESTAMPS[1]),
    "3": () => motionTimeMs.set(MOTION_TIMESTAMPS[2]),
    "4": () => motionTimeMs.set(MOTION_TIMESTAMPS[3]),
    "5": () => motionTimeMs.set(MOTION_TIMESTAMPS[4]),
    "6": () => motionTimeMs.set(MOTION_TIMESTAMPS[5]),
  });

  return (
    <View
      class="flex-1 px-[20px] pt-[18px]"
      style={{ backgroundColor: palette().surface }}
    >
      <PtiloSearchBar
        query={query}
        onClear={() => {
          query.set("");
          chips.set([]);
          connState.set("empty");
        }}
        onSubmit={() => connState.set("connected")}
        searchType={searchType}
        onSelectSearchType={(t) => searchType.set(t)}
        isDark={isDark}
        themeMode={themeMode}
        focused={() => true}
        chips={chips}
        onRemoveChip={(c) =>
          chips.update((prev) => prev.filter((item) => item !== c))
        }
        onSavePreset={() => {}}
        isBooruSource={isBooruSource}
        booruChipMode={booruChipMode}
        onToggleBooruChipMode={() => booruChipMode.update((v) => !v)}
        haloOpacityOverride={haloOpacityOverride}
      />

      <View class="pt-[16px]">
        <PtiloSearchSourceScopeStrip
          activeSourceId={sourceId}
          onSelectSource={(s) => sourceId.set(s)}
          activeMediaLens={mediaLens}
          onSelectMediaLens={(m) => mediaLens.set(m)}
          md5Dedupe={md5Dedupe}
          onToggleMd5Dedupe={() => md5Dedupe.update((v) => !v)}
          isDark={isDark}
          themeMode={themeMode}
        />
      </View>

      {connState() === "empty" ? (
        <View
          testID="search-workspace-empty-banner"
          class="mt-[10px] px-[12px] py-[8px] rounded-[12px] flex-row items-center justify-between gap-[8px]"
          style={{
            backgroundColor: palette().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: palette().barBorder,
          }}
        >
          <Text style={{ fontSize: 12, color: palette().onSurfaceVariant }}>
            已清空关键词与筛选条件
          </Text>
          <Button
            testID="search-workspace-restore-btn"
            variant="tonal"
            size="extraSmall"
            label="恢复默认"
            accessibilityLabel="恢复默认搜索条件"
            onPress={resetDefaults}
          />
        </View>
      ) : connState() === "error" ? (
        <View
          testID="search-workspace-error-banner"
          class="mt-[10px] px-[12px] py-[8px] rounded-[12px] flex-row items-center justify-between gap-[8px]"
          style={{
            backgroundColor: palette().primaryContainer,
            borderWidth: 1,
            borderColor: palette().barBorder,
          }}
        >
          <Text style={{ fontSize: 12, color: palette().onPrimaryContainer }}>
            搜索服务连接已断开，请重试
          </Text>
          <Button
            testID="search-workspace-reconnect-btn"
            variant="filled"
            size="extraSmall"
            label="重连"
            accessibilityLabel="重连搜索服务"
            onPress={resetDefaults}
          />
        </View>
      ) : null}
    </View>
  );
}

mount(SearchWorkspaceShowcase);
