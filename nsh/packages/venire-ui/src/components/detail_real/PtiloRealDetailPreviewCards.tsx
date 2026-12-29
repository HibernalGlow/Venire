/**
 * Atomic Hero Carousel, Artist Works Strip, and Related Works Grid — 1:1 with
 * real Ptilo captures (`desktop/detail-center.png`, `desktop/detail-dockedRight.png`,
 * `mobile/detail-ranking.png`).
 */

import type { ImageAsset } from "nsh";
import { Image, signal, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { DetailGlyph } from "../detail/DetailGlyph";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  type VenireDetailPalette,
} from "../detail/detail_tokens";

export interface RealPreviewWorkItem {
  readonly id: string;
  readonly imageUri?: string | ImageAsset;
  readonly fallbackColor: string;
  readonly pageCount?: number;
}

export interface PtiloRealDetailHeroCarouselProps {
  readonly pageCount: number;
  readonly activePage: () => number;
  readonly pageImages?: readonly (string | ImageAsset)[];
  readonly pageColors?: readonly string[];
  readonly variant: "desktop" | "mobile";
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onSelectPage: (index: number) => void;
  readonly onOpenExternal?: () => void;
}

export function PtiloRealDetailHeroCarousel(
  props: PtiloRealDetailHeroCarouselProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );
  const count = Math.max(1, props.pageCount);
  const indices = Array.from({ length: count }, (_, i) => i);
  const fallbackPalette = () => [
    scheme().surfaceContainerHigh,
    scheme().primaryContainer,
    scheme().secondaryContainer,
    scheme().tertiaryContainer,
    scheme().surfaceContainerHighest,
    scheme().surfaceContainer,
  ];

  const colorAt = (i: number) =>
    props.pageColors?.[i] ?? fallbackPalette()[i % fallbackPalette().length];
  const imgAt = (i: number) => props.pageImages?.[i];

  const mainHeight = props.variant === "desktop" ? 216 : 210;
  const peekWidth = props.variant === "desktop" ? 68 : 26;

  return (
    <View class="flex-col gap-[8px] w-full">
      {/* Desktop translucent top page tab bar (`第 1 页 ... 第 8 页`) */}
      {props.variant === "desktop" ? (
        <View
          class="w-full h-[34px] px-[14px] rounded-full flex-row items-center justify-between"
          style={{
            backgroundColor: detailHexAlpha(scheme().surfaceContainerLow, 0.88),
            borderWidth: 1,
            borderColor: detailHexAlpha(scheme().outlineVariant, 0.35),
          }}
        >
          <View class="flex-row items-center gap-[16px]">
            {indices.slice(0, 8).map((i) => {
              const active = () => props.activePage() === i;
              return (
                <View
                  role="button"
                  onPress={() => props.onSelectPage(i)}
                  class="flex-col items-center justify-center h-[32px]"
                >
                  <Text
                    class="text-[12px] leading-[16px]"
                    style={{
                      fontWeight: active() ? "700" : "500",
                      color: active()
                        ? scheme().primary
                        : scheme().onSurfaceVariant,
                    }}
                  >
                    {`第 ${i + 1} 页`}
                  </Text>
                  {active() ? (
                    <View
                      class="w-[26px] h-[2.5px] rounded-full mt-[2px]"
                      style={{ backgroundColor: scheme().primary }}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
          <View
            role="button"
            onPress={() => props.onOpenExternal?.()}
            class="items-center justify-center"
          >
            <DetailGlyph
              name="openExternal"
              size={14}
              color={() => scheme().onSurfaceVariant}
            />
          </View>
        </View>
      ) : null}

      <View class="w-full overflow-hidden" style={{ height: mainHeight }}>
        {/* Peeking 3-panel carousel */}
        <View class="flex-row items-stretch gap-[12px] w-full h-full">
          {/* Left peek */}
          <View
            role="button"
            onPress={() => props.onSelectPage((props.activePage() + count - 1) % count)}
            class="overflow-hidden"
            style={{
              width: peekWidth,
              height: mainHeight,
              borderRadius: 18,
              backgroundColor: colorAt((props.activePage() + count - 1) % count),
            }}
          >
            {imgAt((props.activePage() + count - 1) % count) ? (
              <Image
                src={imgAt((props.activePage() + count - 1) % count)!}
                class="w-full h-full"
                style={{ objectFit: "cover", opacity: 0.78 }}
              />
            ) : null}
          </View>

          {/* Center active artwork */}
          <View
            class="flex-1 overflow-hidden"
            style={{
              height: mainHeight,
              borderRadius: 20,
              backgroundColor: colorAt(props.activePage()),
            }}
          >
            {imgAt(props.activePage()) ? (
              <Image
                src={imgAt(props.activePage())!}
                class="w-full h-full"
                style={{ objectFit: "cover" }}
              />
            ) : null}
          </View>

          {/* Right peek */}
          <View
            role="button"
            onPress={() => props.onSelectPage((props.activePage() + 1) % count)}
            class="overflow-hidden"
            style={{
              width: peekWidth,
              height: mainHeight,
              borderRadius: 18,
              backgroundColor: colorAt((props.activePage() + 1) % count),
            }}
          >
            {imgAt((props.activePage() + 1) % count) ? (
              <Image
                src={imgAt((props.activePage() + 1) % count)!}
                class="w-full h-full"
                style={{ objectFit: "cover", opacity: 0.78 }}
              />
            ) : null}
          </View>
        </View>
      </View>

      {/* Mobile thumbnail dock pill (`36x36` thumbnails + green `1/8` counter) */}
      {props.variant === "mobile" ? (
        <View class="w-full items-center">
          <View
            class="flex-row items-center px-[8px] py-[6px] rounded-full gap-[7px]"
            style={{
              backgroundColor: detailHexAlpha(scheme().surfaceContainerHigh, 0.8),
              borderWidth: 1,
              borderColor: detailHexAlpha(scheme().outlineVariant, 0.3),
            }}
          >
            {indices.slice(0, 6).map((i) => {
              const active = () => props.activePage() === i;
              return (
                <View
                  role="button"
                  onPress={() => props.onSelectPage(i)}
                  class="overflow-hidden"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: active() ? 18 : 11,
                    borderWidth: active() ? 2 : 0,
                    borderColor: active() ? scheme().primary : "transparent",
                    backgroundColor: colorAt(i),
                  }}
                >
                  {imgAt(i) ? (
                    <Image
                      src={imgAt(i)!}
                      class="w-full h-full"
                      style={{ objectFit: "cover" }}
                    />
                  ) : null}
                </View>
              );
            })}

            <View
              class="w-[36px] h-[36px] rounded-full items-center justify-center"
              style={{ backgroundColor: scheme().primaryContainer }}
            >
              <Text
                class="text-[11px] leading-[14px] font-bold"
                style={{ color: scheme().onPrimaryContainer }}
              >
                {`${props.activePage() + 1}/${count}`}
              </Text>
            </View>

            <View
              role="button"
              onPress={() => props.onOpenExternal?.()}
              class="items-center justify-center"
            >
              <DetailGlyph
                name="openExternal"
                size={14}
                color={() => scheme().onSurfaceVariant}
              />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export interface PtiloRealDetailArtistWorksCardProps {
  readonly artistTitle: string;
  readonly totalCount: number;
  readonly works: readonly RealPreviewWorkItem[];
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onOpenArtistHome?: () => void;
  readonly onSelectWork?: (workId: string) => void;
  readonly onToggleDensity?: (compact: boolean) => void;
}

export function PtiloRealDetailArtistWorksCard(
  props: PtiloRealDetailArtistWorksCardProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const compactMode = signal(false);
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );
  const visibleCount = () => (compactMode() ? 6 : 5);

  return (
    <View
      class="flex-col p-[14px] gap-[10px]"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: detailHexAlpha(scheme().outlineVariant, 0.28),
      }}
    >
      <View class="flex-row items-center justify-between">
        <View class="flex-row items-center gap-[8px]">
          <View
            class="w-[3px] h-[14px] rounded-full"
            style={{ backgroundColor: scheme().primary }}
          />
          <Text
            class="text-[14px] leading-[20px] font-extrabold"
            style={{ color: scheme().onSurface }}
          >
            {props.artistTitle}
          </Text>
          <View
            class="px-[7px] py-[1px] rounded-full"
            style={{ backgroundColor: scheme().surfaceContainerHigh }}
          >
            <Text
              class="text-[11px] leading-[15px] font-bold"
              style={{ color: scheme().onSurfaceVariant }}
            >
              {`${props.totalCount}`}
            </Text>
          </View>
        </View>

        <View class="flex-row items-center gap-[8px]">
          <View
            role="button"
            onPress={() => {
              const next = !compactMode();
              compactMode.set(next);
              props.onToggleDensity?.(next);
            }}
            class="px-[9px] py-[3px] rounded-full"
            style={{
              backgroundColor: compactMode()
                ? scheme().primaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: compactMode()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant,
              }}
            >
              {compactMode() ? "紧凑" : "自动"}
            </Text>
          </View>
          <View
            role="button"
            onPress={() => props.onOpenArtistHome?.()}
            class="flex-row items-center gap-[2px]"
          >
            <Text
              class="text-[12px] leading-[16px] font-bold"
              style={{ color: scheme().primary }}
            >
              主页
            </Text>
            <DetailGlyph
              name="chevronRight"
              size={14}
              color={() => scheme().primary}
            />
          </View>
        </View>
      </View>

      <View class="flex-row items-center gap-[8px]">
        {props.works.slice(0, visibleCount()).map((w) => (
          <View
            role="button"
            onPress={() => props.onSelectWork?.(w.id)}
            class="flex-1 relative overflow-hidden"
            style={{
              height: compactMode() ? 78 : 92,
              borderRadius: 16,
              backgroundColor: w.fallbackColor,
            }}
          >
            {w.imageUri ? (
              <Image
                src={w.imageUri}
                class="w-full h-full"
                style={{ objectFit: "cover" }}
              />
            ) : null}
            {w.pageCount && w.pageCount > 1 ? (
              <View
                class="absolute right-[6px] top-[6px] px-[6px] py-[1px] rounded-full"
                style={{ backgroundColor: detailHexAlpha(scheme().surfaceContainerLowest, 0.8) }}
              >
                <Text
                  class="text-[10px] leading-[13px] font-bold"
                  style={{ color: scheme().onSurface }}
                >
                  {`${w.pageCount}P`}
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

export interface PtiloRealDetailRelatedWorksCardProps {
  readonly totalCount: number;
  readonly works: readonly RealPreviewWorkItem[];
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onSelectWork?: (workId: string) => void;
  readonly onToggleEnlarge?: (enlarged: boolean) => void;
  readonly onToggleDensity?: (compact: boolean) => void;
  readonly onToggleCollapsed?: (collapsed: boolean) => void;
}

export function PtiloRealDetailRelatedWorksCard(
  props: PtiloRealDetailRelatedWorksCardProps,
) {
  const expressiveTheme = useVenireExpressiveTheme();
  const enlarged = signal(false);
  const compactMode = signal(false);
  const collapsed = signal(false);
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      expressiveTheme().colors,
      props.isDark(),
      expressiveTheme().amoledBlack,
    );
  const visibleCount = () => (compactMode() ? 6 : 4);
  const itemHeight = () => (enlarged() ? 156 : 118);

  return (
    <View
      class="flex-col p-[14px] gap-[10px]"
      style={{
        backgroundColor: scheme().surfaceContainerLow,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: detailHexAlpha(scheme().outlineVariant, 0.28),
      }}
    >
      <View class="flex-row items-center justify-between">
        <View class="flex-row items-center gap-[8px]">
          <View
            class="w-[3px] h-[14px] rounded-full"
            style={{ backgroundColor: scheme().primary }}
          />
          <Text
            class="text-[14px] leading-[20px] font-extrabold"
            style={{ color: scheme().onSurface }}
          >
            相关作品推荐
          </Text>
          <View
            class="px-[7px] py-[1px] rounded-full"
            style={{ backgroundColor: scheme().surfaceContainerHigh }}
          >
            <Text
              class="text-[11px] leading-[15px] font-bold"
              style={{ color: scheme().onSurfaceVariant }}
            >
              {`${props.totalCount}`}
            </Text>
          </View>
        </View>

        <View class="flex-row items-center gap-[5px]">
          <View
            role="button"
            onPress={() => {
              const next = !enlarged();
              enlarged.set(next);
              props.onToggleEnlarge?.(next);
            }}
            class="h-[26px] px-[9px] rounded-full items-center justify-center"
            style={{
              backgroundColor: enlarged()
                ? scheme().primaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: enlarged()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant,
              }}
            >
              {enlarged() ? "标准" : "放大"}
            </Text>
          </View>
          <View
            role="button"
            onPress={() => {
              const next = !compactMode();
              compactMode.set(next);
              props.onToggleDensity?.(next);
            }}
            class="h-[26px] px-[9px] rounded-full items-center justify-center"
            style={{
              backgroundColor: compactMode()
                ? scheme().primaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: compactMode()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant,
              }}
            >
              {compactMode() ? "紧凑" : "自动"}
            </Text>
          </View>
          <View
            role="button"
            onPress={() => {
              const next = !collapsed();
              collapsed.set(next);
              props.onToggleCollapsed?.(next);
            }}
            class="h-[26px] px-[9px] rounded-full flex-row items-center gap-[3px]"
            style={{
              backgroundColor: !collapsed()
                ? scheme().primaryContainer
                : scheme().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: !collapsed()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant,
              }}
            >
              {collapsed() ? "展开" : "收起"}
            </Text>
            <DetailGlyph
              name={collapsed() ? "chevronDown" : "chevronUp"}
              size={12}
              color={() =>
                !collapsed()
                  ? scheme().onPrimaryContainer
                  : scheme().onSurfaceVariant
              }
            />
          </View>
        </View>
      </View>

      {!collapsed() ? (
        <View class="flex-row items-center gap-[8px]">
          {props.works.slice(0, visibleCount()).map((w) => (
            <View
              role="button"
              onPress={() => props.onSelectWork?.(w.id)}
              class="flex-1 relative overflow-hidden"
              style={{
                height: itemHeight(),
                borderRadius: 16,
                backgroundColor: w.fallbackColor,
              }}
            >
              {w.imageUri ? (
                <Image
                  src={w.imageUri}
                  class="w-full h-full"
                  style={{ objectFit: "cover" }}
                />
              ) : null}
              {w.pageCount && w.pageCount > 1 ? (
                <View
                  class="absolute right-[6px] top-[6px] px-[6px] py-[1px] rounded-full"
                  style={{ backgroundColor: detailHexAlpha(scheme().surfaceContainerLowest, 0.8) }}
                >
                  <Text
                    class="text-[10px] leading-[13px] font-bold"
                    style={{ color: scheme().onSurface }}
                  >
                    {`${w.pageCount}P`}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
