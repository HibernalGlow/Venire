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
  VenireThemeRegistry,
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
    const pack = VenireThemeRegistry.I.resolve(seedCfg.themePack);
    if (!pack.capabilities.usesTintedRooms) {
      return resolveShellRooms(seedCfg.themePack, null, dark);
    }
    const opts = pack.buildThemeOptions({
      preset: seedCfg.preset as VenirePalettePreset,
      customSeedColor: seedCfg.source === "customSeedColor" ? seedCfg.seed : null,
      systemAccent: seedCfg.source === "systemAccent" ? seedCfg.seed : null,
      amoledBlack: seedCfg.amoledBlack,
    });
    const m3 = resolveVenireM3ThemeSafe(opts, pack.id);
    const colors = resolveVenireThemeColors(m3, dark ? "dark" : "light", pack.id);
    return resolveShellRooms(pack.id, colors, dark);
  });
}
