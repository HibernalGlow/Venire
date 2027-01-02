/**
 * Reactive desktop shell-room resolver for `App.tsx`.
 *
 * Non-Yoin theme packs receive exact legacy window/content hexes with
 * `enabled: false`. Yoin (`yoin_expressive`) resolves live `nsh-m3` expressive
 * surfaces into rounded tinted rooms (`windowBg = surfaceContainer`,
 * `roomBg = surfaceContainerLowest` in dark / `surface` in light).
 */

import { computed, type Accessor } from "nsh";
import {
  YOIN_THEME_PACK,
  YOIN_THEME_PACK_ID,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  type VenirePalettePreset,
} from "../../packages/venire-ui/src/components/theme";
import {
  resolveShellRooms,
  type VenireShellRoomsSpec,
} from "../../packages/venire-ui/src/tokens/theme_packs";
import type { FreyaThemeSeedConfig } from "./freyaSharedStoreTypes";

export function createShellRooms(
  resolvedSeed: Accessor<FreyaThemeSeedConfig>,
  isDark: Accessor<boolean>,
): Accessor<VenireShellRoomsSpec> {
  return computed(() => {
    const seedCfg = resolvedSeed();
    const dark = isDark();
    if (seedCfg.themePack !== YOIN_THEME_PACK_ID) {
      return resolveShellRooms(seedCfg.themePack, null, dark);
    }
    const opts = YOIN_THEME_PACK.buildThemeOptions({
      preset: seedCfg.preset as VenirePalettePreset,
      customSeedColor: seedCfg.source === "customSeedColor" ? seedCfg.seed : null,
      systemAccent: seedCfg.source === "systemAccent" ? seedCfg.seed : null,
      amoledBlack: seedCfg.amoledBlack,
    });
    const m3 = resolveVenireM3ThemeSafe(opts, YOIN_THEME_PACK_ID);
    const colors = resolveVenireThemeColors(m3, dark ? "dark" : "light", YOIN_THEME_PACK_ID);
    return resolveShellRooms(YOIN_THEME_PACK_ID, colors, dark);
  });
}
