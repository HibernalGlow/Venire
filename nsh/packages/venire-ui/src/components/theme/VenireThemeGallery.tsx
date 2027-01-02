/**
 * Reusable Multi-Theme Component & Color-Role Gallery for ANY `VenireThemePack`
 * (`yoin_expressive`, `material_3_expressive`, `venire_energy`, or custom packs).
 *
 * Supports `page={1}` (Palette, Tinted Rooms, Controls), `page={2}` (Shapes,
 * Cover-Tinted Cards, Settings Grouped List), or `page="all"` (full vertical stack).
 * Mirrors `YoinGalleryShotsUiTest.kt` (`1280×800` per page, `1280×1600` stitched)
 * section-for-section for 1:1 visual and hex-level calibration.
 */

import { Text, View, type JSX } from "nsh";
import { Shape, Switch } from "nsh-m3";
import {
  VENIRE_ENTITY_SHAPES,
  type VenireEntityShapeKey,
} from "../expressive/expressive_shapes";
import { VenireCoverTintedBentoCard } from "../expressive/VenireCoverTintedBentoCard";
import { VenireSettingsToggleList } from "../expressive/VenireSettingsToggleList";
import { resolveShellRooms } from "../../tokens/theme_packs";
import { VenireAmbientAurora } from "./VenireAmbientAurora";
import {
  VenireThemeProvider,
  useVenireTheme,
  type VenireThemeProviderProps,
} from "./venire_theme_provider";

export type VenireThemeGalleryPage = 1 | 2 | "all";

export interface VenireThemeGalleryProps extends Omit<VenireThemeProviderProps, "children"> {
  readonly width?: number;
  readonly height?: number;
  readonly page?: VenireThemeGalleryPage;
  readonly testID?: string;
}

const SHAPE_ENTRIES: readonly {
  readonly label: string;
  readonly role: string;
  readonly key: VenireEntityShapeKey;
}[] = [
  { label: "Bun", role: "Album", key: "album" },
  { label: "Circle", role: "Item", key: "itemOrCreator" },
  { label: "Triangle", role: "Active", key: "activeOrPlaying" },
  { label: "Ghostish", role: "Pool", key: "collectionOrPool" },
  { label: "Cookie12", role: "Score", key: "honorScoreSelected" },
  { label: "Cookie9", role: "Clear", key: "destructiveClear" },
];

const SAMPLE_COVERS = [
  { title: "暮紫光韵 · Nocturne", subtitle: "Expressive 封面染色", seed: "#6750A4", rank: "1" },
  { title: "樱岚回声 · Sakura", subtitle: "32% 封面 tint", seed: "#9C4146", rank: "2" },
  { title: "青岚静室 · Mist", subtitle: "28dp 连续圆角", seed: "#2E6F5E", rank: "3" },
] as const;

function hex6(raw: string): string {
  const s = raw.trim();
  if (/^#[0-9a-fA-F]{8}$/.test(s)) return s.slice(0, 7).toUpperCase();
  return s.toUpperCase();
}

function SectionBox(props: {
  readonly title: string;
  readonly primary: string;
  readonly bg: string;
  readonly padding?: number;
  readonly gap?: number;
  readonly children: JSX.Element;
}) {
  return (
    <View
      style={{
        width: "100%",
        borderRadius: 20,
        backgroundColor: props.bg,
        padding: props.padding ?? 14,
        rowGap: props.gap ?? 8,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "700", color: props.primary }}>
        {props.title}
      </Text>
      {props.children}
    </View>
  );
}

function SwatchTile(props: {
  readonly name: string;
  readonly color: string;
  readonly onSurface: string;
  readonly onSurfaceVariant: string;
  readonly outlineVariant: string;
}) {
  return (
    <View style={{ flex: 1, minWidth: 0, rowGap: 3 }}>
      <View
        style={{
          width: "100%",
          height: 32,
          borderRadius: 9,
          backgroundColor: props.color,
          borderWidth: 1,
          borderColor: props.outlineVariant,
        }}
      />
      <Text style={{ fontSize: 9.5, fontWeight: "600", color: props.onSurface }}>
        {props.name}
      </Text>
      <Text style={{ fontSize: 9, color: props.onSurfaceVariant }}>
        {hex6(props.color)}
      </Text>
    </View>
  );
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
  const showPage1 = () => props.page === "all" || props.page === 1;
  const showPage2 = () => props.page === "all" || props.page === 2;
  const pageTag = () =>
    props.page === 1 ? "Page 1/2" : props.page === 2 ? "Page 2/2" : "Full Gallery";

  const accentRoles = () => [
    { name: "primary", color: c().primary },
    { name: "onPrimary", color: c().onPrimary },
    { name: "primaryContainer", color: c().primaryContainer },
    { name: "onPrimaryContainer", color: c().onPrimaryContainer },
    { name: "secondary", color: c().secondary },
    { name: "secondaryContainer", color: c().secondaryContainer },
    { name: "tertiary", color: c().tertiary },
    { name: "tertiaryContainer", color: c().tertiaryContainer },
    { name: "error", color: c().error },
    { name: "outlineVariant", color: c().outlineVariant },
  ];

  const surfaceRoles = () => [
    { name: "surfaceContainerLowest", color: c().surfaceContainerLowest },
    { name: "surfaceContainerLow", color: c().surfaceContainerLow },
    { name: "surface", color: c().surface },
    { name: "surfaceContainer", color: c().surfaceContainer },
    { name: "surfaceContainerHigh", color: c().surfaceContainerHigh },
    { name: "surfaceContainerHighest", color: c().surfaceContainerHighest },
    { name: "surfaceBright", color: c().surfaceBright },
  ];

  const roomRadius = () => (rooms().enabled ? rooms().roomRadius : 16);
  const roomGap = () => (rooms().enabled ? rooms().roomGap : 8);

  return (
    <View
      testID={props.testID}
      style={{
        width: props.width,
        height: props.height,
        backgroundColor: c().surfaceContainer,
        padding: 14,
        rowGap: 12,
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Header Bar */}
      <View
        style={{
          width: "100%",
          height: 46,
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
              paddingVertical: 4,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onPrimaryContainer }}>
              {`NSH ${theme().pack.displayName} · ${theme().isDark ? "Dark" : "Light"}`}
            </Text>
          </View>
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            {`pack=${theme().packId} · seed=${hex6(theme().seed)} · room=${rooms().roomRadius}px / gap=${rooms().roomGap}px`}
          </Text>
        </View>
        <Text style={{ fontSize: 12, fontWeight: "700", color: c().primary }}>
          {`1280×800 · ${pageTag()}`}
        </Text>
      </View>

      {/* Page 1: Color Roles, Tinted Rooms & Controls */}
      {showPage1() ? (
        <View style={{ rowGap: 12 }}>
          <SectionBox
            title="1. Color Roles & 7-Step Surface Ladder"
            primary={c().primary}
            bg={c().surfaceContainerLow}
          >
            <View style={{ flexDirection: "row", columnGap: 8 }}>
              {accentRoles().map((r) => (
                <SwatchTile
                  name={r.name}
                  color={r.color}
                  onSurface={c().onSurface}
                  onSurfaceVariant={c().onSurfaceVariant}
                  outlineVariant={c().outlineVariant}
                />
              ))}
            </View>
            <View style={{ flexDirection: "row", columnGap: 8, marginTop: 4 }}>
              {surfaceRoles().map((r) => (
                <SwatchTile
                  name={r.name}
                  color={r.color}
                  onSurface={c().onSurface}
                  onSurfaceVariant={c().onSurfaceVariant}
                  outlineVariant={c().outlineVariant}
                />
              ))}
            </View>
          </SectionBox>

          <SectionBox
            title="2. Desktop Tinted Rooms · 42% Top Gradient · Ambient Aurora"
            primary={c().primary}
            bg={c().surfaceContainerLow}
          >
            <View
              style={{
                width: "100%",
                height: 242,
                borderRadius: 20,
                backgroundColor: rooms().windowBg,
                padding: 8,
                flexDirection: "row",
                columnGap: roomGap(),
              }}
            >
              {/* Sidebar Room */}
              <View
                style={{
                  width: 220,
                  height: "100%",
                  borderRadius: roomRadius(),
                  backgroundColor: rooms().sidebarRoomBg,
                  padding: 14,
                  rowGap: 6,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: c().onSurface,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                  }}
                >
                  Library
                </Text>
                {[
                  { label: "首页", active: true },
                  { label: "收藏库", active: false },
                  { label: "设置", active: false },
                ].map((item) => (
                  <View
                    style={{
                      width: "100%",
                      height: 38,
                      borderRadius: theme().tokens.navItemRadius,
                      backgroundColor: item.active ? c().secondaryContainer : "transparent",
                      paddingHorizontal: 14,
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13.5,
                        fontWeight: item.active ? "700" : "500",
                        color: item.active ? c().onSecondaryContainer : c().onSurfaceVariant,
                      }}
                    >
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Main Content Room */}
              <View
                style={{
                  flex: 1,
                  height: "100%",
                  borderRadius: roomRadius(),
                  backgroundColor: rooms().roomBg,
                  backgroundImage: rooms().roomBackgroundImage,
                  overflow: "hidden",
                  position: "relative",
                  padding: 20,
                  justifyContent: "space-between",
                }}
              >
                {theme().capabilities.supportsAmbientAurora ? (
                  <VenireAmbientAurora
                    class="absolute inset-0"
                    style={{ pointerEvents: "none" }}
                    presence={0.82}
                  />
                ) : null}
                <View style={{ rowGap: 4 }}>
                  <Text style={{ fontSize: 22, fontWeight: "700", color: c().onSurface }}>
                    Main Room Surface
                  </Text>
                  <Text style={{ fontSize: 12.5, color: c().onSurfaceVariant }}>
                    {`window=${hex6(rooms().windowBg)} · sidebar=${hex6(rooms().sidebarRoomBg)} · room=${hex6(rooms().roomBg)} · topTint=${hex6(rooms().roomTopTint)}`}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", columnGap: 10 }}>
                  <View
                    style={{
                      borderRadius: 999,
                      backgroundColor: c().primaryContainer,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "600", color: c().onPrimaryContainer }}>
                      {`RoomRadius = ${rooms().roomRadius}px`}
                    </Text>
                  </View>
                  <View
                    style={{
                      borderRadius: 999,
                      backgroundColor: c().tertiaryContainer,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "600", color: c().onTertiaryContainer }}>
                      {theme().capabilities.supportsAmbientAurora
                        ? `Aurora alpha=${theme().isDark ? "0.26" : "0.20"}`
                        : `Optical=${theme().capabilities.usesOpticalShaders ? "on" : "off"}`}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </SectionBox>

          <SectionBox
            title="3. Buttons · Chips · Search Pill · Round Keys · Badges"
            primary={c().primary}
            bg={c().surfaceContainerLow}
          >
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
              <View style={{ height: 38, borderRadius: 999, backgroundColor: c().primary, paddingHorizontal: 18, justifyContent: "center" }}>
                <Text style={{ fontSize: 13.5, fontWeight: "600", color: c().onPrimary }}>Filled</Text>
              </View>
              <View style={{ height: 38, borderRadius: 999, backgroundColor: c().secondaryContainer, paddingHorizontal: 18, justifyContent: "center" }}>
                <Text style={{ fontSize: 13.5, fontWeight: "600", color: c().onSecondaryContainer }}>Tonal</Text>
              </View>
              <View style={{ height: 38, borderRadius: 999, borderWidth: 1, borderColor: c().outline, paddingHorizontal: 18, justifyContent: "center" }}>
                <Text style={{ fontSize: 13.5, fontWeight: "600", color: c().primary }}>Outlined</Text>
              </View>
              <View style={{ height: 38, paddingHorizontal: 10, justifyContent: "center" }}>
                <Text style={{ fontSize: 13.5, fontWeight: "600", color: c().primary }}>Text</Text>
              </View>
              {[
                { label: "全部", active: true },
                { label: "专辑", active: false },
                { label: "画师", active: false },
              ].map((chip) => (
                <View
                  style={{
                    height: 32,
                    borderRadius: theme().tokens.chipRadius,
                    paddingHorizontal: 14,
                    backgroundColor: chip.active ? c().secondaryContainer : "transparent",
                    borderWidth: chip.active ? 0 : 1,
                    borderColor: c().outlineVariant,
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: "600",
                      color: chip.active ? c().onSecondaryContainer : c().onSurfaceVariant,
                    }}
                  >
                    {chip.label}
                  </Text>
                </View>
              ))}
              <View style={{ flex: 1 }} />
              <View
                style={{
                  width: 280,
                  height: 38,
                  borderRadius: 999,
                  backgroundColor: c().surfaceContainerHighest,
                  paddingHorizontal: 16,
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>搜索作品、标签或创作者…</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10, marginTop: 2 }}>
              {[
                { label: "‹", active: false },
                { label: "›", active: false },
                { label: "⚙", active: true },
              ].map((k) => (
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 999,
                    backgroundColor: k.active ? c().secondaryContainer : c().surfaceContainerHigh,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "700",
                      color: k.active ? c().onSecondaryContainer : c().onSurfaceVariant,
                    }}
                  >
                    {k.label}
                  </Text>
                </View>
              ))}
              <View style={{ width: 8 }} />
              {[
                { label: "primaryContainer", bg: c().primaryContainer, fg: c().onPrimaryContainer },
                { label: "secondaryContainer", bg: c().secondaryContainer, fg: c().onSecondaryContainer },
                { label: "tertiaryContainer", bg: c().tertiaryContainer, fg: c().onTertiaryContainer },
              ].map((b) => (
                <View style={{ borderRadius: 999, backgroundColor: b.bg, paddingHorizontal: 12, paddingVertical: 5 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: "600", color: b.fg }}>{b.label}</Text>
                </View>
              ))}
            </View>
          </SectionBox>
        </View>
      ) : null}

      {/* Page 2: Expressive Entity Shapes, Cover-Tinted Cards & Settings Grouped List */}
      {showPage2() ? (
        <View style={{ rowGap: 12 }}>
          <SectionBox
            title="4. Expressive Entity Shapes & Cover-Tinted Cards"
            primary={c().primary}
            bg={c().surfaceContainerLow}
          >
            <View style={{ flexDirection: "row", columnGap: 16 }}>
              {SHAPE_ENTRIES.map((entry) => (
                <View style={{ flex: 1, alignItems: "center", rowGap: 5 }}>
                  <Shape
                    shape={VENIRE_ENTITY_SHAPES[entry.key]}
                    size={56}
                    containerColor="primaryContainer"
                    contentColor="onPrimaryContainer"
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700" }}>
                      {entry.label.slice(0, 2)}
                    </Text>
                  </Shape>
                  <Text style={{ fontSize: 12, fontWeight: "600", color: c().onSurface }}>
                    {entry.label}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: c().onSurfaceVariant }}>
                    {entry.role}
                  </Text>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: "row", columnGap: 14, marginTop: 4 }}>
              {SAMPLE_COVERS.map((card) => (
                <View style={{ flex: 1, minWidth: 0 }}>
                  <VenireCoverTintedBentoCard
                    title={card.title}
                    subtitle={card.subtitle}
                    coverSeedColor={card.seed}
                    rankBadgeText={card.rank}
                    coverHeight={92}
                    cover={
                      <View
                        style={{
                          width: "100%",
                          height: "100%",
                          backgroundImage: `linear-gradient(135deg, ${card.seed} 0%, ${c().primaryContainer} 60%, ${c().tertiaryContainer} 100%)`,
                        }}
                      />
                    }
                  />
                </View>
              ))}
            </View>
          </SectionBox>

          <SectionBox
            title={`5. Settings Grouped List (${theme().tokens.listGroupOuterRadius} / ${theme().tokens.listGroupInnerRadius} / ${theme().tokens.listGroupGap})`}
            primary={c().primary}
            bg={c().surfaceContainerLow}
          >
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: c().primary, paddingHorizontal: 8 }}>
              外观与光学特效
            </Text>
            <VenireSettingsToggleList
              items={[
                {
                  id: "gallery-rooms",
                  title: "桌面着色房间",
                  description: "window=surfaceContainer · sidebar=surfaceContainerLow · main=42% gradient",
                  value: theme().capabilities.usesTintedRooms,
                  onChange: () => {},
                },
                {
                  id: "gallery-aurora",
                  title: "静止极光背景（Ambient Aurora）",
                  description: `WGSL 3-bloom aurora · alpha=${theme().isDark ? "0.26" : "0.20"}`,
                  value: theme().capabilities.supportsAmbientAurora,
                  onChange: () => {},
                },
                {
                  id: "gallery-reduced",
                  title: "减弱动态效果",
                  description: "关闭空间位移与粒子扩散",
                  value: false,
                  onChange: () => {},
                },
              ]}
            />
            <View
              style={{
                borderRadius: theme().tokens.listGroupOuterRadius,
                backgroundColor: theme().isDark ? c().surfaceContainerHigh : c().surfaceContainer,
                paddingHorizontal: 16,
                paddingVertical: 10,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: "600", color: c().onSurface, marginRight: 8 }}>
                  设计语言切换
                </Text>
                {[
                  { id: "yoin_expressive", label: "Yoin" },
                  { id: "material_3_expressive", label: "M3E" },
                  { id: "venire_energy", label: "EnergyUI" },
                ].map((p) => {
                  const active = theme().packId === p.id;
                  return (
                    <View
                      style={{
                        height: 32,
                        borderRadius: 999,
                        paddingHorizontal: 14,
                        backgroundColor: active ? c().secondaryContainer : "transparent",
                        borderWidth: active ? 0 : 1,
                        borderColor: c().outlineVariant,
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: "600",
                          color: active ? c().onSecondaryContainer : c().onSurfaceVariant,
                        }}
                      >
                        {p.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <Switch checked={theme().isDark} onChange={() => {}} />
            </View>
          </SectionBox>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Drop-in component & token gallery usable by ANY registered `VenireThemePack`.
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
