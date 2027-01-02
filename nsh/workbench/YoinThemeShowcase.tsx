/**
 * Deterministic Yoin (`yoin_expressive`) Desktop Showcase (`1280×800`) for
 * isolated visual-parity screenshot capture against `ref/Yoin/screenshots/pc/`.
 *
 * Showcases all Yoin optical & structural signatures built on the shared base:
 * 1. Tinted Rooms (`surfaceContainer` frame, `8px` gap, `28px` rounded rooms).
 * 2. Sidebar room (`surfaceContainerLow`) with full-pill nav items (no left line).
 * 3. Main room top gradient (`42% primaryContainer -> surfaceContainerLowest`)
 *    plus GPU `VenireAmbientAurora` (still at rest, zero idle churn).
 * 4. Settings Grouped List (`20/4/2` segmented rows on `surfaceBright`, `primary` label).
 * 5. Cover-tinted Bento cards + Expressive tonal swatch strip.
 */

import { mount, signal, Text, View } from "nsh";
import {
  VenireAmbientAurora,
  VenireThemeProvider,
  YOIN_THEME_PACK_ID,
  useVenireTheme,
  type VenirePalettePreset,
} from "../packages/venire-ui/src/components/theme";
import { VenireSettingsToggleList } from "../packages/venire-ui/src/components/expressive/VenireSettingsToggleList";
import { VenireCoverTintedBentoCard } from "../packages/venire-ui/src/components/expressive/VenireCoverTintedBentoCard";
import { resolveShellRooms } from "../packages/venire-ui/src/tokens/theme_packs";

const NAV_ITEMS = [
  { id: "home", label: "首页", active: true },
  { id: "library", label: "收藏库", active: false },
  { id: "albums", label: "精选集", active: false },
  { id: "artists", label: "创作者", active: false },
  { id: "settings", label: "设置", active: false },
] as const;

const SAMPLE_CARDS = [
  { title: "暮紫光韵 · Nocturne", subtitle: "Expressive 封面染色", seed: "#6750A4", rank: "1" },
  { title: "樱岚回声 · Sakura", subtitle: "42% 顶 tint 渐变", seed: "#9C4146", rank: "2" },
  { title: "青岚静室 · Mist", subtitle: "连续超椭圆 28px", seed: "#2E6F5E", rank: "3" },
] as const;

function YoinShowcaseInner(props: { readonly onToggleAppearance?: () => void }) {
  const theme = useVenireTheme();
  const c = () => theme().colors;
  const rooms = () => resolveShellRooms(YOIN_THEME_PACK_ID, c(), theme().isDark);

  return (
    <View
      testID="yoin-showcase-root"
      style={{
        width: 1280,
        height: 800,
        backgroundColor: rooms().windowBg,
        flexDirection: "column",
        padding: 0,
      }}
    >
      {/* Top Row matching Yoin TitleRow */}
      <View
        style={{
          height: 52,
          paddingHorizontal: 18,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: c().primaryContainer,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onPrimaryContainer }}>
              {`Yoin 余韵 · ${theme().isDark ? "Dark" : "Light"}`}
            </Text>
          </View>
          <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>
            {`scheme=expressive · seed=${theme().seed} · room=${rooms().roomRadius}px / gap=${rooms().roomGap}px`}
          </Text>
        </View>
        <View
          style={{
            width: 320,
            height: 36,
            borderRadius: 999,
            backgroundColor: c().surfaceContainerHighest,
            justifyContent: "center",
            paddingHorizontal: 16,
          }}
        >
          <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>搜索作品、标签或创作者…</Text>
        </View>
      </View>

      {/* Tinted Rooms Body */}
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          paddingHorizontal: rooms().roomGap,
          paddingBottom: rooms().roomGap,
          columnGap: rooms().roomGap,
        }}
      >
        {/* Left Sidebar Room (surfaceContainerLow) */}
        <View
          testID="yoin-showcase-sidebar-room"
          style={{
            width: 248,
            borderRadius: rooms().roomRadius,
            backgroundColor: rooms().sidebarRoomBg,
            padding: 14,
            rowGap: 14,
            overflow: "hidden",
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "700", color: c().onSurface, paddingHorizontal: 10 }}>
            Library
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {[
              { label: "全部", active: true },
              { label: "专辑", active: false },
              { label: "画师", active: false },
            ].map((chip) => (
              <View
                style={{
                  height: 32,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  backgroundColor: chip.active ? c().primary : c().surfaceContainerHigh,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: chip.active ? "700" : "500",
                    color: chip.active ? c().onPrimary : c().onSurfaceVariant,
                  }}
                >
                  {chip.label}
                </Text>
              </View>
            ))}
          </View>
          <View style={{ rowGap: 4 }}>
            {NAV_ITEMS.map((item) => (
              <View
                style={{
                  height: 40,
                  borderRadius: 999,
                  backgroundColor: item.active ? c().secondaryContainer : "transparent",
                  paddingHorizontal: 16,
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: item.active ? "700" : "500",
                    color: item.active ? c().onSecondaryContainer : c().onSurfaceVariant,
                  }}
                >
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
          <View style={{ flex: 1 }} />
          <View style={{ flexDirection: "row", columnGap: 6 }}>
            {[c().primary, c().secondary, c().tertiary, c().primaryContainer].map((hex) => (
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 999,
                  backgroundColor: hex,
                  borderWidth: 1,
                  borderColor: c().outlineVariant,
                }}
              />
            ))}
          </View>
        </View>

        {/* Main Content Room (42% primaryContainer gradient + Ambient Aurora) */}
        <View
          testID="yoin-showcase-main-room"
          style={{
            flex: 1,
            borderRadius: rooms().roomRadius,
            backgroundColor: rooms().roomBg,
            backgroundImage: rooms().roomBackgroundImage,
            overflow: "hidden",
            position: "relative",
          }}
        >
          <VenireAmbientAurora
            testID="yoin-showcase-aurora"
            class="absolute inset-0"
            style={{ pointerEvents: "none" }}
            presence={0.82}
          />
          <View style={{ flex: 1, padding: 24, rowGap: 20 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ rowGap: 4 }}>
                <Text style={{ fontSize: 28, fontWeight: "700", color: c().onSurface }}>
                  Yoin 余韵设计语言
                </Text>
                <Text style={{ fontSize: 13.5, color: c().onSurfaceVariant }}>
                  着色房间层级 · 42% 顶 tint 渐变 · 静止极光 Shader · 20/4/2 分段设置组
                </Text>
              </View>
              <View
                role="button"
                accessibilityLabel={theme().isDark ? "切换浅色" : "切换深色"}
                onPress={props.onToggleAppearance}
                style={{
                  height: 40,
                  paddingHorizontal: 20,
                  borderRadius: 999,
                  backgroundColor: c().primary,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: c().onPrimary }}>
                  {theme().isDark ? "切换浅色" : "切换深色"}
                </Text>
              </View>
            </View>

            {/* Cover-Tinted Bento Row */}
            <View style={{ flexDirection: "row", columnGap: 14 }}>
              {SAMPLE_CARDS.map((card) => (
                <View style={{ flex: 1, minWidth: 0 }}>
                  <VenireCoverTintedBentoCard
                    title={card.title}
                    subtitle={card.subtitle}
                    coverSeedColor={card.seed}
                    rankBadgeText={card.rank}
                    coverHeight={116}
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

            {/* Settings Grouped List (20/4/2 on surfaceBright) */}
            <View style={{ rowGap: 8 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: c().primary,
                  paddingHorizontal: 8,
                }}
              >
                外观与光学特效
              </Text>
              <VenireSettingsToggleList
                items={[
                  {
                    id: "tinted-rooms",
                    title: "桌面着色房间",
                    description: "window=surfaceContainer · sidebar=surfaceContainerLow · main=42% gradient",
                    value: true,
                    onChange: () => {},
                  },
                  {
                    id: "ambient-aurora",
                    title: "静止极光背景（Ambient Aurora）",
                    description: "WGSL 3-bloom 极光着色器（静止帧零空转，支持 CSS 渐变回退）",
                    value: true,
                    onChange: () => {},
                  },
                  {
                    id: "pill-nav",
                    title: "胶囊导航项",
                    description: "999px 全圆角选中态，无左侧竖条遮挡",
                    value: true,
                    onChange: () => {},
                  },
                ]}
              />
            </View>

            <View
              style={{
                padding: 14,
                borderRadius: 20,
                backgroundColor: c().surfaceContainerHigh,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 12.5, color: c().onSurfaceVariant }}>
                {`window=${rooms().windowBg}  ·  sidebar=${rooms().sidebarRoomBg}  ·  main=${rooms().roomBg}  ·  topTint=${rooms().roomTopTint}`}
              </Text>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: c().secondaryContainer,
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onSecondaryContainer }}>
                  M3E / Energy 同级
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

export function YoinThemeShowcase(props: {
  readonly appearance?: "dark" | "light";
  readonly preset?: VenirePalettePreset;
  readonly customSeedColor?: string | null;
} = {}) {
  const mode = signal<"dark" | "light">(props.appearance ?? "dark");
  return (
    <VenireThemeProvider
      themePackId={YOIN_THEME_PACK_ID}
      preset={props.preset ?? "system"}
      customSeedColor={props.customSeedColor ?? "#6750A4"}
      appearanceOverride={mode()}
    >
      <YoinShowcaseInner
        onToggleAppearance={() => mode.update((m) => (m === "dark" ? "light" : "dark"))}
      />
    </VenireThemeProvider>
  );
}

mount(YoinThemeShowcase);
