// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart (R44).
// Preserves legacy `Tree_*` exports while exposing typed `PtiloSiteLogoMark` and helpers.

import { context, Image, Text, View, type Accessor } from "nsh";
import { Icon } from "nsh-m3";
import {
  AUTO_AWESOME,
  EXPLORE,
  LAYERS,
  PUBLIC,
  STAR,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export const K_PTILO_USE_UNIFIED_SITE_GLYPH_ICONS_KEY =
  "navigation.useUnifiedSiteGlyphIcons";

const SiteIconStyleContext = context<Accessor<boolean>>(() => true);

export function PtiloSiteIconStyleProvider(props: {
  readonly useUnifiedGlyph: Accessor<boolean>;
  readonly children?: unknown;
}) {
  return (
    <SiteIconStyleContext.Provider value={props.useUnifiedGlyph}>
      {props.children as never}
    </SiteIconStyleContext.Provider>
  );
}

export function usePtiloUnifiedSiteGlyph(): boolean {
  return SiteIconStyleContext()();
}

const SITE_GLYPH_MAP: Readonly<Record<string, { readonly icon: string; readonly label: string; readonly short: string }>> = {
  pixiv: { icon: AUTO_AWESOME, label: "Pixiv", short: "P" },
  danbooru: { icon: LAYERS, label: "Danbooru", short: "D" },
  aibooru: { icon: LAYERS, label: "AIBooru", short: "AI" },
  gelbooru: { icon: EXPLORE, label: "Gelbooru", short: "G" },
  safebooru: { icon: EXPLORE, label: "Safebooru", short: "S" },
  yandere: { icon: STAR, label: "Yande.re", short: "Y" },
  konachan: { icon: STAR, label: "Konachan", short: "K" },
  konachan_com: { icon: STAR, label: "Konachan", short: "K" },
  e621: { icon: EXPLORE, label: "e621", short: "E6" },
  e926: { icon: EXPLORE, label: "e926", short: "E9" },
  wallhaven: { icon: PUBLIC, label: "Wallhaven", short: "W" },
  sankaku: { icon: STAR, label: "Sankaku", short: "SK" },
  zerochan: { icon: EXPLORE, label: "Zerochan", short: "Z" },
  kemono: { icon: LAYERS, label: "Kemono", short: "KM" },
  coomer: { icon: LAYERS, label: "Coomer", short: "CM" },
  pawchive: { icon: LAYERS, label: "Pawchive", short: "PW" },
  telegram: { icon: PUBLIC, label: "Telegram", short: "TG" },
  tg: { icon: PUBLIC, label: "Telegram", short: "TG" },
  x: { icon: PUBLIC, label: "X", short: "X" },
  twitter: { icon: PUBLIC, label: "X", short: "X" },
  derpibooru: { icon: EXPLORE, label: "Derpibooru", short: "DB" },
  philomena: { icon: EXPLORE, label: "Philomena", short: "PH" },
  furbooru: { icon: EXPLORE, label: "Furbooru", short: "FB" },
  rule34: { icon: EXPLORE, label: "Rule34", short: "R34" },
  rule34us: { icon: EXPLORE, label: "Rule34.us", short: "R34" },
  paheal: { icon: EXPLORE, label: "Paheal", short: "PH" },
  tbib: { icon: EXPLORE, label: "TBIB", short: "TB" },
  nozomi: { icon: EXPLORE, label: "Nozomi", short: "NZ" },
  realbooru: { icon: EXPLORE, label: "Realbooru", short: "RB" },
  fapello: { icon: EXPLORE, label: "Fapello", short: "FP" },
  anime_pictures: { icon: EXPLORE, label: "Anime-Pictures", short: "AP" },
  arena: { icon: EXPLORE, label: "Are.na", short: "AR" },
  eshuushuu: { icon: EXPLORE, label: "e-shuushuu", short: "ES" },
};

export const K_PTILO_BUILT_IN_SITE_KEYS: readonly string[] = Object.keys(SITE_GLYPH_MAP);

export function normalizePtiloSiteKey(siteKey: string): string {
  return siteKey.trim().toLowerCase().replaceAll("-", "_").replaceAll(".", "_");
}

export interface PtiloSiteLogoMarkProps {
  readonly siteKey?: string;
  readonly size?: number;
  readonly useUnifiedGlyph?: boolean;
  readonly assetUri?: string | null;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export function PtiloSiteLogoMark(props: PtiloSiteLogoMarkProps) {
  const theme = useVenireExpressiveTheme();
  const key = () => normalizePtiloSiteKey(props.siteKey ?? "pixiv");
  const size = () => Math.max(14, props.size ?? 24);
  const unified = () => props.useUnifiedGlyph ?? usePtiloUnifiedSiteGlyph();
  const meta = () => SITE_GLYPH_MAP[key()];

  return (
    <View
      testID={props.testID ?? `ptilo-site-logo-${key()}`}
      accessibilityLabel={props.accessibilityLabel ?? meta()?.label ?? props.siteKey ?? "站点"}
      style={{
        width: size(),
        height: size(),
        borderRadius: Math.round(size() * 0.24),
        backgroundColor: theme().colors.surfaceContainerHigh,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {!unified() && props.assetUri ? (
        <Image src={props.assetUri} class="w-full h-full object-contain" />
      ) : meta() ? (
        <Icon
          source={meta()!.icon}
          size={Math.max(11, Math.round(size() * 0.62))}
          color="onSurfaceVariant"
        />
      ) : (
        <Text
          style={{
            fontSize: Math.max(9, Math.round(size() * 0.42)),
            fontWeight: "800",
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {(props.siteKey ?? "?").slice(0, 2).toUpperCase()}
        </Text>
      )}
    </View>
  );
}

export function Tree_PtiloSiteIconStyleScope_useUnifiedGlyphOf(): boolean {
  return usePtiloUnifiedSiteGlyph();
}

export function Tree_PtiloSiteLogoMark_build(props: PtiloSiteLogoMarkProps = {}) {
  return <PtiloSiteLogoMark {...props} />;
}

export function Tree_ptiloSiteLogo(props: PtiloSiteLogoMarkProps = {}) {
  return <PtiloSiteLogoMark {...props} />;
}
