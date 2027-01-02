/**
 * Reusable 4-Page Multi-Theme Component & Color-Role Gallery for ANY
 * `VenireThemePack` (`yoin_expressive`, `material_3_expressive`,
 * `venire_energy`, or custom packs).
 *
 * Mirrors `YoinGalleryShotsUiTest.kt` + `YoinGalleryPages.kt` (`1280×800` per
 * page, `1280×3200` stitched) section-for-section across all 12 custom Yoin
 * music-player component sections.
 */

import { Text, View, type JSX } from "nsh";
import { resolveShellRooms } from "../../tokens/theme_packs";
import { GalleryPage1, GalleryPage2, hex6 } from "./VenireThemeGalleryPages12";
import { GalleryPage3, GalleryPage4 } from "./VenireThemeGalleryPages34";
import {
  VenireThemeProvider,
  useVenireTheme,
  type VenireThemeProviderProps,
} from "./venire_theme_provider";

export type VenireThemeGalleryPage = 1 | 2 | 3 | 4 | "all";

export interface VenireThemeGalleryProps extends Omit<VenireThemeProviderProps, "children"> {
  readonly width?: number;
  readonly height?: number;
  readonly page?: VenireThemeGalleryPage;
  readonly testID?: string;
}

function GalleryInner(props: {
  readonly width: number;
  readonly height: number;
  readonly page: VenireThemeGalleryPage;
  readonly testID: string;
}) {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const rooms = () => resolveShellRooms(theme().packId, c(), theme().isDark);
  const pageTag = () =>
    props.page === "all" ? "Full Gallery" : `Page ${props.page}/4`;

  return (
    <View
      testID={props.testID}
      style={{
        width: props.width,
        height: props.height,
        backgroundColor: c().surfaceContainer,
        padding: 12,
        rowGap: 10,
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Header Bar */}
      <View
        style={{
          width: "100%",
          height: 42,
          borderRadius: 14,
          backgroundColor: c().surfaceContainerLow,
          paddingHorizontal: 14,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
          <View
            style={{
              borderRadius: 999,
              backgroundColor: c().primaryContainer,
              paddingHorizontal: 11,
              paddingVertical: 3,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onPrimaryContainer }}>
              {`NSH ${theme().pack.displayName} · ${theme().isDark ? "Dark" : "Light"}`}
            </Text>
          </View>
          <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>
            {`pack=${theme().packId} · seed=${hex6(theme().seed)} · room=${rooms().roomRadius}px / gap=${rooms().roomGap}px`}
          </Text>
        </View>
        <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().primary }}>
          {`1280×800 · ${pageTag()}`}
        </Text>
      </View>

      {props.page === "all" || props.page === 1 ? <GalleryPage1 theme={theme} /> : null}
      {props.page === "all" || props.page === 2 ? <GalleryPage2 theme={theme} /> : null}
      {props.page === "all" || props.page === 3 ? <GalleryPage3 theme={theme} /> : null}
      {props.page === "all" || props.page === 4 ? <GalleryPage4 theme={theme} /> : null}
    </View>
  );
}

/**
 * Drop-in 4-page component & token gallery usable by ANY registered `VenireThemePack`.
 */
export function VenireThemeGallery(props: VenireThemeGalleryProps): JSX.Element {
  return (
    <VenireThemeProvider
      themePackId={props.themePackId}
      preset={props.preset}
      customSeedColor={props.customSeedColor}
      amoledBlack={props.amoledBlack}
      desktopFeel={props.desktopFeel}
      contrast={props.contrast}
      scheme={props.scheme}
      typography={props.typography}
      extraColors={props.extraColors}
      components={props.components}
      containerColor={props.containerColor}
      appearanceOverride={props.appearanceOverride}
    >
      <GalleryInner
        width={props.width ?? 1280}
        height={props.height ?? 800}
        page={props.page ?? "all"}
        testID={props.testID ?? "venire-theme-gallery"}
      />
    </VenireThemeProvider>
  );
}
