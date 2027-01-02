/**
 * Pages 3 & 4 of the reusable multi-theme `VenireThemeGallery` (`1280×800` each).
 *
 * - Page 3: Desktop Player `BottomBar` (`WaveProgressBar`), Now-Playing Focus
 *   Stage (`FocusBackdrop`, vertical `RatingBar`, codec pill, synced bilingual
 *   lyrics, 5-key connected action dock), Mobile Floating Pill Bar w/ Halftone
 *   edge dissolve.
 * - Page 4: Album Scrapbook (`DotPaper`, folded `Sticky`, `DashedSticky`,
 *   perforated `Ticket`, `NotesClipping`, darkened `AlbumAboutCard`), Floating
 *   Popovers (`PlaylistPopover` + `AlbumRatePopover` + `AboutReceipt`), and
 *   Settings Accounts (shaped avatars w/ corner badge, `In use`, tonal pills)
 *   + `20/4/2` `SettingsGroup`.
 */

import { Text, View, type JSX } from "nsh";
import { VenireSettingsToggleList } from "../expressive/VenireSettingsToggleList";
import { VenireScoreCookie, VenireServiceAvatar } from "./VenireMediaArtwork";
import {
  VenireFocusBackdrop,
  VenireHalftoneEdgeDissolve,
  VenireKbdCap,
  VenirePlayerBottomBar,
  VenireRatingBar,
  VenireWaveProgressBar,
} from "./VenirePlayerWidgets";
import {
  VenireAboutReceipt,
  VenireAlbumAboutCard,
  VenireDashedSticky,
  VenireDotPaper,
  VenireNotesClipping,
  VenireStickyNote,
  VenireTrackTicket,
} from "./VenireScrapbookWidgets";
import { GallerySectionBox, rgbaHex } from "./VenireThemeGalleryPages12";
import type { VenireResolvedColors, VenireThemeState } from "./venire_theme_provider";

export function GalleryPage3(props: { readonly theme: () => VenireThemeState }): JSX.Element {
  const c = (): VenireResolvedColors => props.theme().colors;

  const lyricLines = () => [
    { en: "Let them drift where the harbor meets the sky", zh: "让它们漂向海港与天空相接的地方", op: 0.4, active: false },
    { en: "Every word a place where you and I", zh: "每个字都是你我", op: 0.58, active: false },
    { en: "Every light a word I never said", zh: "每一盏灯都是我没说出口的话", op: 1.0, active: true },
    { en: "Could stand a little longer in the glow", zh: "能在光里多站一会儿的地方", op: 0.58, active: false },
    { en: "Before the tide decides what we can keep", zh: "在潮水决定我们能留下什么之前", op: 0.36, active: false },
  ];

  return (
    <View style={{ rowGap: 10 }}>
      <GallerySectionBox
        title="7. Desktop Player BottomBar · WaveProgressBar · Play/Pause Morph Pill · Mode Keys"
        primary={c().primary}
        bg={c().surfaceContainerLow}
        padding={12}
      >
        <VenirePlayerBottomBar
          title="Goodnight, Tokyo"
          artist="The Meridians"
          score={9.2}
          liked
          playing
          progress={0.38}
          elapsed="0:40"
          total="4:07"
          coverSeed="#9C4146"
        />
      </GallerySectionBox>

      <GallerySectionBox
        title="8. Now-Playing Focus Stage (FocusBackdrop · Vertical RatingBar · Codec Pill · Synced Lyrics · Action Dock)"
        primary={c().primary}
        bg={c().surfaceContainerLow}
        padding={10}
      >
        <View
          style={{
            width: "100%",
            height: 334,
            borderRadius: 22,
            overflow: "hidden",
            position: "relative",
            flexDirection: "row",
            columnGap: 24,
            paddingHorizontal: 20,
            paddingVertical: 16,
          }}
        >
          <VenireFocusBackdrop
            class="absolute inset-0"
            style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
            seedColors={props.theme().isDark ? ["#7A2E3A", "#3D2B56", "#1D4D5E"] : undefined}
          />

          {/* Left Pane: Artwork + Vertical RatingBar + Transport */}
          <View style={{ width: 320, justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", columnGap: 12, alignItems: "flex-start" }}>
              {/* Mosaic Album Cover */}
              <View
                style={{
                  width: 172,
                  height: 172,
                  borderRadius: 18,
                  overflow: "hidden",
                  backgroundImage: "linear-gradient(135deg, #4A1C2B 0%, #B83A4B 48%, #E9B872 100%)",
                  borderWidth: 1,
                  borderColor: rgbaHex(c().outlineVariant, 0.3),
                  padding: 12,
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 6,
                }}
              >
                {["#E63946", "#F4A261", "#FAF3DD", "#E63946", "#800E13", "#E9C46A", "#4A1C2B", "#D62828", "#F4A261"].map(
                  (col) => (
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: col === "#FAF3DD" ? 10 : 999,
                        backgroundColor: col,
                      }}
                    />
                  ),
                )}
              </View>

              {/* Vertical RatingBar + Heart/Repeat round keys */}
              <View style={{ alignItems: "center", rowGap: 8 }}>
                <VenireRatingBar rating={8.6} orientation="vertical" thickness={36} length={106} />
                <View style={{ width: 30, height: 30, borderRadius: 999, backgroundColor: c().tertiaryContainer, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 13, color: c().onTertiaryContainer }}>♡</Text>
                </View>
                <View style={{ width: 30, height: 30, borderRadius: 999, backgroundColor: c().tertiaryContainer, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 13, color: c().onTertiaryContainer }}>↻</Text>
                </View>
              </View>
            </View>

            {/* Transport Cluster */}
            <View style={{ rowGap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                <View style={{ height: 36, borderRadius: 999, backgroundColor: c().primaryContainer, paddingHorizontal: 20, justifyContent: "center" }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "800", color: c().onPrimaryContainer }}>PAUSE</Text>
                </View>
                <View style={{ width: 36, height: 36, borderRadius: 999, backgroundColor: c().primaryContainer, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 13, color: c().onPrimaryContainer }}>⏭</Text>
                </View>
                <View style={{ width: 36, height: 36, borderRadius: 999, backgroundColor: c().secondaryContainer, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 13, color: c().onSecondaryContainer }}>⏮</Text>
                </View>
              </View>
              <VenireWaveProgressBar progress={0.68} elapsed="2:33" total="-1:11" isPlaying width={170} />
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>The Meridians</Text>
                <View style={{ borderRadius: 999, backgroundColor: c().tertiaryContainer, paddingHorizontal: 8, paddingVertical: 2 }}>
                  <Text style={{ fontSize: 9.5, fontWeight: "700", color: c().onTertiaryContainer }}>WAV 16/44.1</Text>
                </View>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "800", color: c().onSurface }}>Goodnight, Tokyo</Text>
            </View>
          </View>

          {/* Right Pane: Tabs + Synced Lyrics + Connected 5-Key Action Dock */}
          <View style={{ flex: 1, justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", columnGap: 16 }}>
              {["歌词", "关于", "笔记"].map((tab, idx) => (
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: idx === 0 ? "700" : "500",
                    color: idx === 0 ? c().onSurface : c().onSurfaceVariant,
                  }}
                >
                  {tab}
                </Text>
              ))}
            </View>

            <View style={{ rowGap: 9 }}>
              {lyricLines().map((l) => (
                <View style={{ rowGap: 1 }}>
                  <Text
                    style={{
                      fontSize: l.active ? 18 : 15,
                      fontWeight: l.active ? "800" : "600",
                      color: rgbaHex(l.active ? c().primary : c().onSurface, l.op),
                    }}
                  >
                    {l.en}
                  </Text>
                  <Text
                    style={{
                      fontSize: l.active ? 12 : 10.5,
                      fontWeight: l.active ? "600" : "400",
                      color: rgbaHex(l.active ? c().primary : c().onSurfaceVariant, Math.min(1, l.op * 0.85)),
                    }}
                  >
                    {l.zh}
                  </Text>
                </View>
              ))}
            </View>

            {/* Floating Connected 5-Key Action Dock */}
            <View style={{ flexDirection: "row", columnGap: 6 }}>
              {[
                { glyph: "⌕", active: true },
                { glyph: "文", active: true },
                { glyph: "✓", active: true },
                { glyph: "↕", active: false },
                { glyph: "♪", active: true },
              ].map((k) => (
                <View
                  style={{
                    width: 40,
                    height: 36,
                    borderRadius: 12,
                    backgroundColor: k.active ? c().primaryContainer : c().surfaceContainerHigh,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "700",
                      color: k.active ? c().onPrimaryContainer : c().onSurfaceVariant,
                    }}
                  >
                    {k.glyph}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </GallerySectionBox>

      <GallerySectionBox
        title="9. Mobile Floating Pill Bottom Bar · Split Play Button · Halftone Edge Dissolve"
        primary={c().primary}
        bg={c().surfaceContainerLow}
        padding={10}
      >
        <View
          style={{
            width: "100%",
            height: 102,
            borderRadius: 18,
            backgroundColor: c().surfaceContainerLowest,
            overflow: "hidden",
            position: "relative",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <VenireHalftoneEdgeDissolve
            style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
            color={c().primaryContainer}
          />
          <View
            style={{
              height: 54,
              borderRadius: 999,
              backgroundColor: rgbaHex(c().surfaceContainerHigh, 0.94),
              borderWidth: 1,
              borderColor: rgbaHex(c().outlineVariant, 0.35),
              paddingHorizontal: 8,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 8,
            }}
          >
            <View style={{ height: 40, borderRadius: 999, paddingHorizontal: 14, justifyContent: "center" }}>
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: c().onSurfaceVariant }}>⌂ Home</Text>
            </View>
            <View style={{ height: 40, borderRadius: 999, backgroundColor: c().primaryContainer, paddingHorizontal: 14, justifyContent: "center" }}>
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onPrimaryContainer }}>◉ Library</Text>
            </View>
            <View
              style={{
                width: 196,
                height: 40,
                borderRadius: 999,
                backgroundColor: c().surfaceContainerHighest,
                paddingLeft: 5,
                paddingRight: 12,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 8,
              }}
            >
              <View style={{ width: 30, height: 30, borderRadius: 8, backgroundImage: "linear-gradient(135deg, #2B5956 0%, #84A98C 100%)" }} />
              <View>
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onSurface }}>灯塔</Text>
                <Text style={{ fontSize: 9.5, color: c().onSurfaceVariant }}>林间</Text>
              </View>
            </View>
            {/* Split Play Button */}
            <View style={{ flexDirection: "row", columnGap: 2 }}>
              <View
                style={{
                  height: 40,
                  borderTopLeftRadius: 999,
                  borderBottomLeftRadius: 999,
                  borderTopRightRadius: 8,
                  borderBottomRightRadius: 8,
                  backgroundColor: c().primaryContainer,
                  paddingHorizontal: 14,
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: c().onPrimaryContainer }}>▶ 播放</Text>
              </View>
              <View
                style={{
                  width: 30,
                  height: 40,
                  borderTopLeftRadius: 8,
                  borderBottomLeftRadius: 8,
                  borderTopRightRadius: 999,
                  borderBottomRightRadius: 999,
                  backgroundColor: c().primaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 11, color: c().onPrimaryContainer }}>∨</Text>
              </View>
            </View>
            <View style={{ width: 40, height: 40, borderRadius: 999, backgroundColor: c().surfaceContainerHighest, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontSize: 13, color: c().onSurfaceVariant }}>⇄</Text>
            </View>
          </View>
        </View>
      </GallerySectionBox>
    </View>
  );
}

export function GalleryPage4(props: { readonly theme: () => VenireThemeState }): JSX.Element {
  const c = (): VenireResolvedColors => props.theme().colors;

  return (
    <View style={{ rowGap: 10 }}>
      <GallerySectionBox
        title="10. Album Scrapbook (DotPaper · Folded Sticky · DashedSticky · Ticket · NotesClipping · AlbumAboutCard)"
        primary={c().primary}
        bg={c().surfaceContainerLow}
        padding={10}
      >
        <VenireDotPaper padding={10} radius={16}>
          <View style={{ flexDirection: "row", columnGap: 12 }}>
            {/* Left column */}
            <View style={{ flex: 1, rowGap: 8 }}>
              <View style={{ flexDirection: "row", columnGap: 8, alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <VenireStickyNote
                    text="Warm harbor mornings; the brass sits just behind the voice."
                    meta="Yesterday · Harbor Lights"
                  />
                </View>
                <VenireDashedSticky />
              </View>
              <VenireAlbumAboutCard
                title="关于"
                body="围绕立式钢琴、磁带回声与近距离录制的铜管乐构筑的夜间室内流行唱片，录制于海港仓库。"
                actionLabel="Read all"
              />
            </View>

            {/* Right column */}
            <View style={{ flex: 1.05, rowGap: 6 }}>
              <VenireTrackTicket number={2} title="Night Ferry" meta="3:31 · 22 plays" score={9.0} best liked />
              <VenireTrackTicket number={4} title="Paper Lanterns" meta="4:12 · 14 plays" score={8.6} playing />
              <VenireNotesClipping
                lines={[
                  { time: "0:34", text: "Static opening before the drums" },
                  { time: "1:12", text: "Feels like", mention: "Glass Orchard" },
                ]}
              />
            </View>
          </View>
        </VenireDotPaper>
      </GallerySectionBox>

      <GallerySectionBox
        title="11. Floating Popovers (PlaylistPopover · AlbumRatePopover) & AboutReceipt"
        primary={c().primary}
        bg={c().surfaceContainerLow}
        padding={10}
      >
        <View style={{ flexDirection: "row", columnGap: 10 }}>
          {/* PlaylistPopover */}
          <View
            style={{
              flex: 1.15,
              borderRadius: 22,
              backgroundColor: c().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: rgbaHex(c().outlineVariant, 0.35),
              padding: 12,
              rowGap: 7,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface }}>Add to playlist</Text>
              <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>×</Text>
            </View>
            <View
              style={{
                height: 30,
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: c().primary,
                paddingHorizontal: 10,
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>Find a playlist…</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: c().secondaryContainer, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: c().onSecondaryContainer }}>+</Text>
              </View>
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: c().primary }}>New playlist</Text>
            </View>
            {[
              { name: "Late Night Drive", count: "32 songs", on: true },
              { name: "Rainy Commute", count: "24 songs", on: true },
              { name: "Sunday Morning", count: "18 songs", on: false },
            ].map((pl) => (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View>
                  <Text style={{ fontSize: 11.5, fontWeight: "600", color: c().onSurface }}>{pl.name}</Text>
                  <Text style={{ fontSize: 9.5, color: c().onSurfaceVariant }}>{pl.count}</Text>
                </View>
                {pl.on ? (
                  <View style={{ width: 20, height: 20, borderRadius: 999, backgroundColor: c().primaryContainer, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontSize: 11, fontWeight: "800", color: c().onPrimaryContainer }}>✓</Text>
                  </View>
                ) : (
                  <View style={{ width: 20, height: 20, borderRadius: 999, borderWidth: 1.5, borderColor: c().outline }} />
                )}
              </View>
            ))}
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 2 }}>
              <View style={{ flexDirection: "row", columnGap: 3 }}>
                <VenireKbdCap label="⌘" />
                <VenireKbdCap label="↵" />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", color: c().onSurfaceVariant }}>Cancel</Text>
                <View style={{ borderRadius: 999, backgroundColor: c().primary, paddingHorizontal: 12, paddingVertical: 4 }}>
                  <Text style={{ fontSize: 11, fontWeight: "700", color: c().onPrimary }}>Done</Text>
                </View>
              </View>
            </View>
          </View>

          {/* AlbumRatePopover */}
          <View
            style={{
              flex: 1.05,
              borderRadius: 22,
              backgroundColor: c().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: rgbaHex(c().outlineVariant, 0.35),
              padding: 12,
              justifyContent: "space-between",
              rowGap: 8,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View>
                <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface }}>Harbor Lights</Text>
                <Text style={{ fontSize: 10.5, color: c().onSurfaceVariant }}>Rate and comment</Text>
              </View>
              <VenireScoreCookie score={8.5} size={40} />
            </View>
            <VenireRatingBar rating={8.5} orientation="horizontal" thickness={36} length={270} />
            <View
              style={{
                height: 44,
                borderRadius: 14,
                backgroundColor: c().surfaceContainerHighest,
                paddingHorizontal: 12,
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 11.5, color: c().onSurfaceVariant }}>Review…</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 10, color: c().onSurfaceVariant }}>Short comment 0 / 360</Text>
              <View style={{ borderRadius: 999, backgroundColor: c().primary, paddingHorizontal: 14, paddingVertical: 5 }}>
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: c().onPrimary }}>Done</Text>
              </View>
            </View>
          </View>

          {/* AboutReceipt */}
          <View style={{ flex: 0.95 }}>
            <VenireAboutReceipt
              rows={[
                { label: "作词", value: "Kiri Ono" },
                { label: "作曲", value: "Kiri Ono" },
                { label: "制作人", value: "Kenji Sato" },
                { label: "专辑", value: "Harbor Lights" },
                { label: "发行", value: "2021-05-03" },
              ]}
              notice="℗ Harbor Records · DashedRule"
            />
          </View>
        </View>
      </GallerySectionBox>

      <GallerySectionBox
        title={`12. Settings Accounts (Shaped Avatars · In Use · Tonal Pills) & ${props.theme().tokens.listGroupOuterRadius}/${props.theme().tokens.listGroupInnerRadius}/${props.theme().tokens.listGroupGap} SettingsGroup`}
        primary={c().primary}
        bg={c().surfaceContainerLow}
        padding={10}
      >
        <View style={{ flexDirection: "row", columnGap: 10 }}>
          {/* Account Card */}
          <View
            style={{
              flex: 1,
              borderRadius: props.theme().tokens.listGroupOuterRadius,
              backgroundColor: props.theme().capabilities.usesTintedRooms ? c().surfaceBright : c().surfaceContainerHigh,
              padding: 12,
              rowGap: 10,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
                <VenireServiceAvatar service="navidrome" initial="D" size={38} showCornerSubBadge />
                <View>
                  <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: "700", color: c().onSurface }}>demo</Text>
                    <View style={{ borderRadius: 999, backgroundColor: c().secondaryContainer, paddingHorizontal: 8, paddingVertical: 1 }}>
                      <Text style={{ fontSize: 9.5, fontWeight: "700", color: c().onSecondaryContainer }}>In use</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>127.0.0.1 · Quality and downloads</Text>
                </View>
              </View>
              <View style={{ borderRadius: 999, borderWidth: 1, borderColor: c().outline, paddingHorizontal: 11, paddingVertical: 4 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", color: c().primary }}>Sign out</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", columnGap: 6, alignItems: "center" }}>
              {["Add Navidrome", "Add Apple Music", "Add Spotify"].map((label) => (
                <View style={{ borderRadius: 999, backgroundColor: c().secondaryContainer, paddingHorizontal: 10, paddingVertical: 5 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: "600", color: c().onSecondaryContainer }}>{label}</Text>
                </View>
              ))}
              <Text style={{ fontSize: 10.5, fontWeight: "600", color: c().primary, marginLeft: 4 }}>Reload</Text>
            </View>
          </View>

          {/* Compact SettingsGroup + Choices */}
          <View style={{ flex: 1, rowGap: 6 }}>
            <VenireSettingsToggleList
              items={[
                {
                  id: "g4-rooms",
                  title: "桌面着色房间",
                  description: "window=surfaceContainer · 42% Oklab gradient",
                  value: props.theme().capabilities.usesTintedRooms,
                  onChange: () => {},
                },
                {
                  id: "g4-aurora",
                  title: "静止极光背景（Ambient Aurora）",
                  description: `3-bloom · alpha=${props.theme().isDark ? "0.26" : "0.20"}`,
                  value: props.theme().capabilities.supportsAmbientAurora,
                  onChange: () => {},
                },
              ]}
            />
            <View
              style={{
                borderRadius: props.theme().tokens.listGroupOuterRadius,
                backgroundColor: props.theme().capabilities.usesTintedRooms ? c().surfaceBright : c().surfaceContainerHigh,
                paddingHorizontal: 12,
                paddingVertical: 7,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 6,
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: "600", color: c().onSurface, marginRight: 4 }}>Streaming</Text>
              {[
                { label: "✓ Original", active: true },
                { label: "320 kbps", active: false },
                { label: "192 kbps", active: false },
                { label: "128 kbps", active: false },
              ].map((ch) => (
                <View
                  style={{
                    height: 26,
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    backgroundColor: ch.active ? c().secondaryContainer : "transparent",
                    borderWidth: ch.active ? 0 : 1,
                    borderColor: c().outlineVariant,
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: "600",
                      color: ch.active ? c().onSecondaryContainer : c().onSurfaceVariant,
                    }}
                  >
                    {ch.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </GallerySectionBox>
    </View>
  );
}
