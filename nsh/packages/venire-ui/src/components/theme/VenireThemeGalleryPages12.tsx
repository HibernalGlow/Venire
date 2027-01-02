/**
 * Pages 1 & 2 of the reusable multi-theme `VenireThemeGallery` (`1280×800` each).
 *
 * - Page 1: Color Roles (10) & 7-Step Surface Ladder, Desktop Tinted Rooms
 *   (42% Oklab Gradient + Ambient Aurora), TitleRow (`⌘ F` keycaps, shaped
 *   service avatars), Connected Filter Pill group, Buttons, FAB, TipBubble.
 * - Page 2: `VenireBackdropArtwork` (`bun`/`circle`/`ghostish`/`artist`/`triangle`),
 *   `LetterCover`, `ScoreCookie` & `ScoreSeal`, Floating Activity Bubble + Home
 *   Activity Bento + Echoes card, Album Header + Tracklist + `ReleaseMarks`.
 */

import { Text, View, type JSX } from "nsh";
import { resolveShellRooms } from "../../tokens/theme_packs";
import { VenireAmbientAurora } from "./VenireAmbientAurora";
import {
  VenireBackdropArtwork,
  VenireExplicitBadge,
  VenireReleaseLabel,
  VenireScoreCookie,
  VenireScoreSeal,
  VenireServiceAvatar,
} from "./VenireMediaArtwork";
import { VenireKbdCap, VenireTipBubble } from "./VenirePlayerWidgets";
import type { VenireResolvedColors, VenireThemeState } from "./venire_theme_provider";

export function hex6(raw: string): string {
  const s = raw.trim();
  if (/^#[0-9a-fA-F]{8}$/.test(s)) return s.slice(0, 7).toUpperCase();
  return s.toUpperCase();
}

export function rgbaHex(raw: string, alpha: number): string {
  const h = hex6(raw);
  if (!/^#[0-9a-fA-F]{6}$/.test(h)) return raw;
  const r = Number.parseInt(h.slice(1, 3), 16);
  const g = Number.parseInt(h.slice(3, 5), 16);
  const b = Number.parseInt(h.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export function GallerySectionBox(props: {
  readonly title: string;
  readonly primary: string;
  readonly bg: string;
  readonly padding?: number;
  readonly gap?: number;
  readonly children: JSX.Element;
}): JSX.Element {
  return (
    <View
      style={{
        width: "100%",
        borderRadius: 20,
        backgroundColor: props.bg,
        padding: props.padding ?? 12,
        rowGap: props.gap ?? 8,
      }}
    >
      <Text style={{ fontSize: 12.5, fontWeight: "700", color: props.primary }}>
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
}): JSX.Element {
  return (
    <View style={{ flex: 1, minWidth: 0, rowGap: 2 }}>
      <View
        style={{
          width: "100%",
          height: 28,
          borderRadius: 8,
          backgroundColor: props.color,
          borderWidth: 1,
          borderColor: props.outlineVariant,
        }}
      />
      <Text style={{ fontSize: 9, fontWeight: "600", color: props.onSurface }}>
        {props.name}
      </Text>
      <Text style={{ fontSize: 8.5, color: props.onSurfaceVariant }}>
        {hex6(props.color)}
      </Text>
    </View>
  );
}

function ArtworkGradient(props: { readonly from: string; readonly to: string; readonly accent: string }): JSX.Element {
  return (
    <View
      style={{
        width: "100%",
        height: "100%",
        backgroundImage: `linear-gradient(135deg, ${props.from} 0%, ${props.to} 60%, ${props.accent} 100%)`,
      }}
    />
  );
}

export function GalleryPage1(props: { readonly theme: () => VenireThemeState }): JSX.Element {
  const c = (): VenireResolvedColors => props.theme().colors;
  const rooms = () => resolveShellRooms(props.theme().packId, c(), props.theme().isDark);
  const roomRadius = () => (rooms().enabled ? rooms().roomRadius : 16);
  const roomGap = () => (rooms().enabled ? rooms().roomGap : 8);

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

  return (
    <View style={{ rowGap: 10 }}>
      <GallerySectionBox
        title="1. Color Roles & 7-Step Surface Ladder"
        primary={c().primary}
        bg={c().surfaceContainerLow}
      >
        <View style={{ flexDirection: "row", columnGap: 7 }}>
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
        <View style={{ flexDirection: "row", columnGap: 7 }}>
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
      </GallerySectionBox>

      <GallerySectionBox
        title="2. Desktop Tinted Rooms · 42% Oklab Top Gradient · Ambient Aurora"
        primary={c().primary}
        bg={c().surfaceContainerLow}
      >
        <View
          style={{
            width: "100%",
            height: 214,
            borderRadius: 20,
            backgroundColor: rooms().windowBg,
            padding: 8,
            flexDirection: "row",
            columnGap: roomGap(),
          }}
        >
          <View
            style={{
              width: 210,
              height: "100%",
              borderRadius: roomRadius(),
              backgroundColor: rooms().sidebarRoomBg,
              padding: 12,
              rowGap: 5,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface, paddingHorizontal: 10, paddingVertical: 2 }}>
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
                  height: 36,
                  borderRadius: props.theme().tokens.navItemRadius,
                  backgroundColor: item.active ? c().secondaryContainer : "transparent",
                  paddingHorizontal: 14,
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: item.active ? "700" : "500",
                    color: item.active ? c().onSecondaryContainer : c().onSurfaceVariant,
                  }}
                >
                  {item.label}
                </Text>
              </View>
            ))}
          </View>

          <View
            style={{
              flex: 1,
              height: "100%",
              borderRadius: roomRadius(),
              backgroundColor: rooms().roomBg,
              backgroundImage: rooms().roomBackgroundImage,
              overflow: "hidden",
              position: "relative",
              padding: 18,
              justifyContent: "space-between",
            }}
          >
            {props.theme().capabilities.supportsAmbientAurora ? (
              <VenireAmbientAurora
                class="absolute inset-0"
                style={{ pointerEvents: "none" }}
                presence={0.82}
              />
            ) : null}
            <View style={{ rowGap: 4 }}>
              <Text style={{ fontSize: 21, fontWeight: "700", color: c().onSurface }}>
                Main Room Surface
              </Text>
              <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
                {`window=${hex6(rooms().windowBg)} · sidebar=${hex6(rooms().sidebarRoomBg)} · room=${hex6(rooms().roomBg)} · topTint=${hex6(rooms().roomTopTint)}`}
              </Text>
            </View>
            <View style={{ flexDirection: "row", columnGap: 10 }}>
              <View style={{ borderRadius: 999, backgroundColor: c().primaryContainer, paddingHorizontal: 12, paddingVertical: 5 }}>
                <Text style={{ fontSize: 11.5, fontWeight: "600", color: c().onPrimaryContainer }}>
                  {`RoomRadius = ${rooms().roomRadius}px`}
                </Text>
              </View>
              <View style={{ borderRadius: 999, backgroundColor: c().tertiaryContainer, paddingHorizontal: 12, paddingVertical: 5 }}>
                <Text style={{ fontSize: 11.5, fontWeight: "600", color: c().onTertiaryContainer }}>
                  {props.theme().capabilities.supportsAmbientAurora
                    ? `Aurora alpha=${props.theme().isDark ? "0.26" : "0.20"}`
                    : `Optical=${props.theme().capabilities.usesOpticalShaders ? "on" : "off"}`}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </GallerySectionBox>

      <GallerySectionBox
        title="3. Top TitleRow (⌘ F Keycaps · Service Avatars) · Connected Filter Pills · Buttons · FAB · TipBubble"
        primary={c().primary}
        bg={c().surfaceContainerLow}
        gap={10}
      >
        {/* Row A: TitleRow */}
        <View
          style={{
            width: "100%",
            height: 50,
            borderRadius: 16,
            backgroundColor: c().surfaceContainer,
            paddingHorizontal: 12,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            {["‹", "›"].map((g) => (
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  backgroundColor: c().surfaceContainerHigh,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurfaceVariant }}>{g}</Text>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 999,
                backgroundColor: c().secondaryContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 15, color: c().onSecondaryContainer }}>⌂</Text>
            </View>
            <View
              style={{
                width: 360,
                height: 38,
                borderRadius: 999,
                backgroundColor: c().surfaceContainerHigh,
                paddingLeft: 14,
                paddingRight: 8,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 12.5, color: c().onSurfaceVariant }}>⌕  搜索作品、标签或创作者…</Text>
              <View style={{ flexDirection: "row", columnGap: 4 }}>
                <VenireKbdCap label="⌘" />
                <VenireKbdCap label="F" />
              </View>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                backgroundColor: c().secondaryContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 14, color: c().onSecondaryContainer }}>⚙</Text>
            </View>
            <VenireServiceAvatar service="navidrome" initial="D" size={32} />
            <VenireServiceAvatar service="apple_music" initial="A" size={32} />
            <VenireServiceAvatar service="spotify" initial="M" size={32} />
          </View>
        </View>

        {/* Row B: Buttons, Connected Filter Pill Group, FAB & TipBubble */}
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
          <View style={{ height: 34, borderRadius: 999, backgroundColor: c().primary, paddingHorizontal: 15, justifyContent: "center" }}>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: c().onPrimary }}>Filled</Text>
          </View>
          <View style={{ height: 34, borderRadius: 999, backgroundColor: c().secondaryContainer, paddingHorizontal: 15, justifyContent: "center" }}>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: c().onSecondaryContainer }}>Tonal</Text>
          </View>
          <View style={{ height: 34, borderRadius: 999, borderWidth: 1, borderColor: c().outline, paddingHorizontal: 15, justifyContent: "center" }}>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: c().primary }}>Outlined</Text>
          </View>
          <View style={{ height: 34, paddingHorizontal: 8, justifyContent: "center" }}>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: c().primary }}>Text</Text>
          </View>

          <View style={{ width: 4 }} />
          {/* Connected Expandable Filter Pill Group */}
          <View style={{ width: 32, height: 32, borderRadius: 999, backgroundColor: c().surfaceContainerHigh, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>×</Text>
          </View>
          <View
            style={{
              height: 34,
              borderRadius: 999,
              backgroundColor: c().primaryContainer,
              paddingHorizontal: 4,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onPrimaryContainer, paddingLeft: 10, paddingRight: 4 }}>
              专辑 ›
            </Text>
            <View style={{ height: 26, borderRadius: 999, backgroundColor: rgbaHex(c().onPrimaryContainer, 0.14), paddingHorizontal: 10, justifyContent: "center" }}>
              <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onPrimaryContainer }}>✓ 全部</Text>
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: "600", color: c().onPrimaryContainer, paddingHorizontal: 6 }}>单曲与 EP</Text>
          </View>
          <View style={{ height: 32, borderRadius: 999, backgroundColor: c().surfaceContainerHigh, paddingHorizontal: 12, justifyContent: "center" }}>
            <Text style={{ fontSize: 11.5, fontWeight: "600", color: c().onSurfaceVariant }}>收件箱</Text>
          </View>

          <View style={{ flex: 1 }} />
          {/* Squircle Extended FAB */}
          <View style={{ height: 38, borderRadius: 14, backgroundColor: c().primaryContainer, paddingHorizontal: 14, justifyContent: "center" }}>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onPrimaryContainer }}>+ 添加</Text>
          </View>
          <VenireTipBubble label="Play / Pause" keys={["Space"]} />
        </View>
      </GallerySectionBox>
    </View>
  );
}

export function GalleryPage2(props: { readonly theme: () => VenireThemeState }): JSX.Element {
  const c = (): VenireResolvedColors => props.theme().colors;

  return (
    <View style={{ rowGap: 10 }}>
      <GallerySectionBox
        title="4. Entity BackdropArtwork (Bun / Circle / Ghostish / Artist / Triangle) · LetterCover · ScoreCookie & ScoreSeal"
        primary={c().primary}
        bg={c().surfaceContainerLow}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 6 }}>
          {[
            { kind: "album" as const, label: "Album · Bun", sub: "SOLID mark", seed: "#D97542", mark: "solid" as const, cover: true },
            { kind: "song" as const, label: "Song · Circle", sub: "RING mark", seed: "#C44545", mark: "ring" as const, cover: true },
            { kind: "playlist" as const, label: "Playlist · Ghostish", sub: "LetterCover", seed: "#3B7A8C", mark: "dash" as const, cover: false },
            { kind: "artist" as const, label: "Artist · Circle", sub: "Clean crop", seed: "#9C4146", mark: null, cover: true },
            { kind: "hoverMorph" as const, label: "Hover · Triangle", sub: "Morph state", seed: "#6750A4", mark: null, cover: true },
          ].map((item) => (
            <View style={{ alignItems: "center", rowGap: 4 }}>
              <VenireBackdropArtwork
                kind={item.kind}
                size={76}
                seedColor={item.seed}
                memoryMark={item.mark}
                letterName={item.cover ? undefined : "Night Mix"}
                cover={
                  item.cover ? (
                    <ArtworkGradient from={item.seed} to={c().primaryContainer} accent={c().tertiaryContainer} />
                  ) : undefined
                }
              />
              <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface }}>{item.label}</Text>
              <Text style={{ fontSize: 9.5, color: c().onSurfaceVariant }}>{item.sub}</Text>
            </View>
          ))}

          {/* Divider */}
          <View style={{ width: 1, height: 86, backgroundColor: rgbaHex(c().outlineVariant, 0.5) }} />

          <View style={{ alignItems: "center", rowGap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
              <VenireScoreCookie score={9.2} size={46} />
              <VenireScoreCookie score={8.4} size={46} average />
              <VenireScoreCookie score={null} size={46} />
              <VenireScoreSeal score={8.4} prefix="Avg." size={66} />
            </View>
            <Text style={{ fontSize: 10.5, color: c().onSurfaceVariant }}>
              Rated (primary) · Average (secondary) · Unrated (dashed) · Groove Seal
            </Text>
          </View>
        </View>
      </GallerySectionBox>

      <GallerySectionBox
        title="5. Home Activity Bento · Floating Activity Bubble · Echoes Memory Card"
        primary={c().primary}
        bg={c().surfaceContainerLow}
        gap={8}
      >
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              height: 44,
              borderRadius: 999,
              backgroundColor: rgbaHex(c().primaryContainer, props.theme().isDark ? 0.28 : 0.65),
              borderWidth: 1,
              borderColor: rgbaHex(c().outlineVariant, 0.35),
              paddingLeft: 7,
              paddingRight: 10,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 10,
            }}
          >
            <View style={{ width: 30, height: 30, borderRadius: 999, backgroundImage: `linear-gradient(135deg, #4B2E6E 0%, #F4A261 100%)` }} />
            <View>
              <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>Harbor Lights</Text>
              <Text style={{ fontSize: 10.5, color: c().onSurfaceVariant }}>You rated it 8.4 · 18h ago</Text>
            </View>
            <VenireScoreCookie score={8.4} size={26} />
          </View>
        </View>

        <View style={{ flexDirection: "row", columnGap: 10 }}>
          {/* Wide Album Card */}
          <View
            style={{
              flex: 1.35,
              borderRadius: 22,
              backgroundColor: c().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: rgbaHex(c().outlineVariant, 0.35),
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 12,
            }}
          >
            <VenireBackdropArtwork
              kind="album"
              size={74}
              seedColor="#9C4146"
              cover={<ArtworkGradient from="#5E1F2A" to="#F07167" accent="#FED9B7" />}
            />
            <View style={{ flex: 1, rowGap: 2 }}>
              <Text style={{ fontSize: 10.5, color: c().onSurfaceVariant }}>17h ago</Text>
              <Text style={{ fontSize: 16, fontWeight: "700", color: c().onSurface }}>Glass Orchard</Text>
              <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>The Meridians</Text>
              <Text style={{ fontSize: 11, fontWeight: "600", color: c().primary }}>2019 · 9 songs · 35 min</Text>
            </View>
          </View>

          {/* Artist Card */}
          <View
            style={{
              flex: 0.9,
              borderRadius: 22,
              backgroundColor: c().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: rgbaHex(c().outlineVariant, 0.35),
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 12,
            }}
          >
            <VenireBackdropArtwork
              kind="artist"
              size={64}
              seedColor="#8E3B46"
              cover={<ArtworkGradient from="#6B2737" to="#D4A373" accent="#F2CC8F" />}
            />
            <View style={{ flex: 1, rowGap: 2 }}>
              <Text style={{ fontSize: 10.5, color: c().onSurfaceVariant }}>1w ago</Text>
              <Text style={{ fontSize: 14.5, fontWeight: "700", color: c().onSurface }}>The Meridians</Text>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>Artist</Text>
            </View>
          </View>

          {/* Echoes Card */}
          <View
            style={{
              flex: 1.45,
              borderRadius: 22,
              backgroundColor: rgbaHex(c().secondaryContainer, props.theme().isDark ? 0.85 : 0.72),
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 12,
            }}
          >
            <VenireBackdropArtwork
              kind="album"
              size={70}
              seedColor="#D97542"
              cover={<ArtworkGradient from="#3D2B56" to="#F4A261" accent="#E9C46A" />}
            />
            <View style={{ flex: 1, rowGap: 2 }}>
              <Text style={{ fontSize: 10, fontWeight: "600", color: c().primary }}>1 年前的今天 · 你写下</Text>
              <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>Paper Lanterns</Text>
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>"the hum under the second verse"</Text>
            </View>
            <View style={{ borderRadius: 999, backgroundColor: c().primaryContainer, paddingHorizontal: 10, paddingVertical: 6 }}>
              <Text style={{ fontSize: 10.5, fontWeight: "700", color: c().onPrimaryContainer }}>打开 ›</Text>
            </View>
          </View>
        </View>
      </GallerySectionBox>

      <GallerySectionBox
        title="6. Album Header · Tracklist Rows · ReleaseMarks (Explicit E · ReleaseLabel)"
        primary={c().primary}
        bg={c().surfaceContainerLow}
        gap={8}
      >
        <View style={{ flexDirection: "row", alignItems: "center", columnGap: 14 }}>
          <View
            style={{
              width: 66,
              height: 66,
              borderRadius: 14,
              backgroundImage: "linear-gradient(135deg, #3D2B56 0%, #E76F51 62%, #F4A261 100%)",
            }}
          />
          <View style={{ flex: 1, rowGap: 3 }}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <Text style={{ fontSize: 20, fontWeight: "800", color: c().onSurface }}>Harbor Lights</Text>
              <VenireExplicitBadge size={14} />
              <VenireReleaseLabel labels={["EP", "Deluxe"]} />
            </View>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              Kiri Ono · 专辑 · 2021 · 6 tracks · 23 min
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>2/6 rated</Text>
            <VenireScoreCookie score={8.5} size={40} average />
            <View style={{ height: 38, borderRadius: 999, backgroundColor: c().primary, paddingHorizontal: 18, justifyContent: "center" }}>
              <Text style={{ fontSize: 13, fontWeight: "700", color: c().onPrimary }}>▶ Play</Text>
            </View>
            <View style={{ width: 38, height: 38, borderRadius: 999, backgroundColor: c().secondaryContainer, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 15, color: c().onSecondaryContainer }}>⇄</Text>
            </View>
            <View style={{ width: 34, height: 34, borderRadius: 999, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 16, color: c().onSurfaceVariant }}>…</Text>
            </View>
          </View>
        </View>

        <View style={{ rowGap: 4 }}>
          {[
            { num: "1", title: "Morning Static", explicit: false, score: "", dur: "4:05", playing: false, liked: false },
            { num: "▍▏▎", title: "Night Ferry", explicit: true, score: "8.0", dur: "3:31", playing: true, liked: true },
            { num: "3", title: "Slow Tide", explicit: false, score: "9.0", dur: "3:59", playing: false, liked: true },
          ].map((row) => (
            <View
              style={{
                height: 36,
                borderRadius: 10,
                backgroundColor: row.playing ? rgbaHex(c().secondaryContainer, 0.55) : "transparent",
                paddingHorizontal: 12,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 12,
              }}
            >
              <Text
                style={{
                  width: 24,
                  fontSize: row.playing ? 11 : 12.5,
                  fontWeight: row.playing ? "800" : "500",
                  color: row.playing ? c().primary : c().onSurfaceVariant,
                  textAlign: "center",
                }}
              >
                {row.num}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6, flex: 1 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: row.playing ? "700" : "500",
                    color: row.playing ? c().primary : c().onSurface,
                  }}
                >
                  {row.title}
                </Text>
                {row.explicit ? <VenireExplicitBadge size={12} /> : null}
              </View>
              <Text style={{ width: 32, fontSize: 12.5, fontWeight: "700", color: c().primary, textAlign: "right" }}>
                {row.score}
              </Text>
              <Text style={{ width: 38, fontSize: 12, color: c().onSurfaceVariant, textAlign: "right" }}>
                {row.dur}
              </Text>
              <Text style={{ width: 20, fontSize: 13, color: row.liked ? c().primary : c().onSurfaceVariant, textAlign: "center" }}>
                {row.liked ? "♥" : "♡"}
              </Text>
            </View>
          ))}
        </View>
      </GallerySectionBox>
    </View>
  );
}
