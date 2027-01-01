/**
 * Reusable `venire-ui` TSX components for Detail Page dynamic color scopes
 * (`comic` / `illust` / `video`) built on `nsh-m3 0.3.3` `ThemeProvider`.
 *
 * Zero hardcoded hex colors: all surfaces, borders, text, and swatch controls
 * read live semantic tokens from `useVenireExpressiveTheme()`.
 */

import { computed, Text, View, type JSX } from "nsh";
import { Chip, Switch } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../expressive/expressive_theme";
import {
  detailMediaKindLabel,
  detailSeedSourceLabel,
  extractDetailCoverSeed,
  type DetailMediaKind,
  type DetailSeedSource,
} from "./detail_dynamic_color";
import { detailHexAlpha, detailSchemeFromExpressiveColors } from "./detail_tokens";

export interface DetailDynamicColorScopeProps {
  readonly mediaKind: DetailMediaKind;
  readonly coverSamples?: readonly string[];
  readonly enabled?: boolean;
  readonly isDark: boolean;
  readonly amoledBlack?: boolean;
  readonly presetFallback?: VenirePalettePreset;
  readonly fallbackSeedHex?: string | null;
  readonly testID?: string;
  readonly children?: JSX.Element;
}

/**
 * Wraps Comic / Illust / Video detail page sections in `nsh-m3 0.3.3`
 * `VenireExpressiveThemeProvider` with cover-derived dynamic color seed.
 */
export function DetailDynamicColorScope(props: DetailDynamicColorScopeProps) {
  const enabled = computed(() => props.enabled !== false);
  const extracted = computed(() =>
    enabled() && props.coverSamples ? extractDetailCoverSeed(props.coverSamples) : null,
  );
  const preset = computed<VenirePalettePreset>(() =>
    extracted() ? "system" : (props.presetFallback ?? "ptiloSage"),
  );
  const seedOverride = computed<string | null>(() =>
    extracted() ? extracted()!.seedHex : (props.fallbackSeedHex ?? null),
  );

  return (
    <VenireExpressiveThemeProvider
      preset={preset()}
      customSeedColor={seedOverride()}
      amoledBlack={props.amoledBlack ?? false}
      appearanceOverride={props.isDark ? "dark" : "light"}
    >
      <View
        testID={props.testID ?? "detail-dynamic-color-scope"}
        class="flex-1 flex-col"
        style={{ backgroundColor: "transparent" }}
      >
        {props.children}
      </View>
    </VenireExpressiveThemeProvider>
  );
}

export interface DetailDynamicColorSwatchBarProps {
  readonly mediaKind: DetailMediaKind;
  readonly source: DetailSeedSource;
  readonly seedHex: string;
  readonly swatches?: readonly string[];
  readonly enabled: boolean;
  readonly onToggleEnabled?: (next: boolean) => void;
  readonly testID?: string;
}

/**
 * Compact dynamic-color status & swatch strip for Detail Page inspector / preview stages.
 * Reuses `nsh-m3` `Chip` and `Switch` with live semantic tokens from enclosing provider.
 */
export function DetailDynamicColorSwatchBar(props: DetailDynamicColorSwatchBarProps) {
  const theme = useVenireExpressiveTheme();
  const scheme = computed(() =>
    detailSchemeFromExpressiveColors(
      theme().colors,
      theme().isDark,
      theme().amoledBlack,
    ),
  );

  return (
    <View
      testID={props.testID ?? "detail-dynamic-color-swatch-bar"}
      class="flex-row items-center justify-between gap-[8px] px-[12px] py-[8px] rounded-[16px]"
      style={{
        backgroundColor: scheme().surfaceContainer,
        borderWidth: 1,
        borderColor: detailHexAlpha(scheme().outlineVariant, 0.4),
      }}
    >
      <View class="flex-row items-center gap-[8px] flex-1" style={{ minWidth: 0 }}>
        <View
          testID="detail-dynamic-seed-dot"
          class="rounded-full shrink-0"
          style={{
            width: 18,
            height: 18,
            backgroundColor: props.seedHex,
            borderWidth: 1,
            borderColor: detailHexAlpha(scheme().outline, 0.45),
          }}
        />
        <Chip
          label={detailMediaKindLabel(props.mediaKind)}
          variant="assist"
          selected={false}
        />
        <Chip
          label={detailSeedSourceLabel(props.source)}
          variant="filter"
          selected={props.source === "cover"}
        />
        <Text
          class="text-[11px] font-bold"
          style={{ color: scheme().onSurfaceVariant }}
        >
          {props.seedHex}
        </Text>
      </View>

      {props.swatches && props.swatches.length > 0 ? (
        <View class="flex-row items-center gap-[4px] shrink-0">
          {props.swatches.slice(0, 4).map((hex) => (
            <View
              key={hex}
              class="rounded-full"
              style={{
                width: 12,
                height: 12,
                backgroundColor: hex,
                borderWidth: 1,
                borderColor: detailHexAlpha(scheme().outlineVariant, 0.5),
              }}
            />
          ))}
        </View>
      ) : null}

      {props.onToggleEnabled ? (
        <Switch
          testID="detail-dynamic-color-toggle"
          checked={props.enabled}
          onChange={(next: boolean) => props.onToggleEnabled?.(next)}
        />
      ) : null}
    </View>
  );
}

export interface DetailDynamicColorSectionFrameProps {
  readonly title: string;
  readonly accentRole?: "primary" | "secondary" | "tertiary";
  readonly testID?: string;
  readonly children?: JSX.Element;
}

/**
 * Applies active dynamic background, accent bar, and outline tokens uniformly to any
 * detail page section (identity, tags, chapters, playback controls, comments, related).
 */
export function DetailDynamicColorSectionFrame(props: DetailDynamicColorSectionFrameProps) {
  const theme = useVenireExpressiveTheme();
  const scheme = computed(() =>
    detailSchemeFromExpressiveColors(
      theme().colors,
      theme().isDark,
      theme().amoledBlack,
    ),
  );
  const accentColor = computed(() => {
    const s = scheme();
    if (props.accentRole === "secondary") return s.secondary;
    if (props.accentRole === "tertiary") return s.tertiary;
    return s.primary;
  });

  return (
    <View
      testID={props.testID ?? "detail-dynamic-section-frame"}
      class="flex-col gap-[8px] p-[12px] rounded-[20px]"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: detailHexAlpha(accentColor(), 0.24),
      }}
    >
      <View class="flex-row items-center gap-[8px]">
        <View
          class="rounded-full"
          style={{
            width: 4,
            height: 14,
            backgroundColor: accentColor(),
          }}
        />
        <Text
          class="text-[13px] font-bold"
          style={{ color: scheme().onSurface }}
        >
          {props.title}
        </Text>
      </View>
      {props.children}
    </View>
  );
}
