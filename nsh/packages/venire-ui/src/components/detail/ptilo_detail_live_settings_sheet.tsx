// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_live_settings_sheet.dart

import { Show, signal, Text, View } from "nsh";
import { Button, Card, Chip, Switch } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { PtiloDetailModuleOrderEditor } from "./ptilo_detail_module_order_editor";
import { PtiloImageLoadFrameSettingsCard } from "./ptilo_image_load_frame_settings_card";
import { PtiloUgoiraSettings } from "./ptilo_ugoira_settings";
import { VenireSideDetailCustomizeSheet } from "./venire_side_detail_customize_sheet";

const LAYOUT_CHOICES = [
  { id: "sideLeft", labelKey: "detail.layout_side_left" },
  { id: "sideRight", labelKey: "detail.layout_side_right" },
  { id: "floatingCenter", labelKey: "detail.layout_floating_center" },
  { id: "domeSheet", labelKey: "detail.layout_dome_sheet" },
] as const;

const CONTEXT_SCOPES = [
  { id: "global", labelKey: "detail.scope_global" },
  { id: "recommend", labelKey: "ptilo.tab_recommend" },
  { id: "timeline", labelKey: "ptilo.tab_following" },
  { id: "artist", labelKey: "detail.scope_artist" },
  { id: "search", labelKey: "ptilo.tab_search" },
  { id: "bookmarks", labelKey: "ptilo.tab_library" },
] as const;

const PLAYER_BACKENDS = [
  { id: "rossi", label: "Rossi（MPV）" },
  { id: "fushi", label: "Fushi 引擎" },
  { id: "webview", label: "WebView 网页" },
] as const;

export interface PtiloDetailLiveSettingsSheetProps {
  readonly initialContextId?: string;
  readonly initialLayout?: "sideLeft" | "sideRight" | "floatingCenter" | "domeSheet";
  readonly onClose?: () => void;
}

export function PtiloDetailLiveSettingsBody(
  props: PtiloDetailLiveSettingsSheetProps,
) {
  const theme = useVenireExpressiveTheme();
  const scopeId = signal(props.initialContextId ?? "global");
  const layoutChoice = signal<string>(props.initialLayout ?? "sideRight");
  const autoNarrow = signal(true);
  const pinSidebar = signal(true);
  const horizontalWheel = signal(true);
  const swipeSwitch = signal(false);
  const groupTags = signal(true);
  const compactToolbar = signal(false);
  const showDragHandle = signal(true);
  const danmakuEnabled = signal(false);
  const showMediaAppearance = signal(false);
  const playerBackend = signal("rossi");
  const moduleOrder = signal<string[]>([
    "identity",
    "tags",
    "comments",
    "artistMore",
    "related",
    "stats",
  ]);

  return (
    <View
      style={() => ({
        padding: 16,
        flexDirection: "column",
        gap: 12,
        minWidth: 0,
        backgroundColor: theme().scheme.surface,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 }}>
        <View
          style={() => ({
            width: 34,
            height: 34,
            flexShrink: 0,
            borderRadius: 12,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.primaryContainer,
          })}
        >
          <DetailGlyph name="layers" size={17} color={() => theme().scheme.onPrimaryContainer} />
        </View>
        <View style={{ flex: 1, minWidth: 0, flexShrink: 1, gap: 2 }}>
          <Text
            style={() => ({
              fontSize: 16,
              fontWeight: "800",
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {tr("detail.live_settings_title")}
          </Text>
          <Text
            style={() => ({
              fontSize: 11,
              flexShrink: 1,
              color: theme().scheme.onSurfaceVariant,
            })}
          >
            {tr("detail.live_settings_subtitle")}
          </Text>
        </View>
        <Show when={() => Boolean(props.onClose)}>
          <View
            accessibilityLabel="关闭实时详情设置"
            accessibilityState={{ disabled: false }}
            onClick={() => props.onClose?.()}
            style={() => ({
              cursor: "pointer",
              width: 34,
              height: 34,
              flexShrink: 0,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <DetailGlyph name="close" size={18} color={() => theme().scheme.onSurface} />
          </View>
        </Show>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
        {CONTEXT_SCOPES.map((sc) => (
          <Chip
            variant="filter"
            selected={scopeId() === sc.id}
            label={tr(sc.labelKey)}
            onPress={() => scopeId.set(sc.id)}
          />
        ))}
      </View>

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10, minWidth: 0 }}>
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {tr("detail.expand_and_pin")}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
            {LAYOUT_CHOICES.map((opt) => (
              <Chip
                variant="filter"
                selected={layoutChoice() === opt.id}
                label={tr(opt.labelKey)}
                onPress={() => layoutChoice.set(opt.id)}
              />
            ))}
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              minWidth: 0,
            }}
          >
            <Text
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 13,
                color: theme().scheme.onSurface,
              })}
            >
              {tr("detail.auto_switch_narrow_layout")}
            </Text>
            <Switch
              checked={autoNarrow()}
              onChange={(event) => autoNarrow.set(event.checked)}
            />
          </View>
          <Show when={() => layoutChoice() === "sideLeft" || layoutChoice() === "sideRight"}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                minWidth: 0,
              }}
            >
              <Text
                style={() => ({
                  flex: 1,
                  minWidth: 0,
                  flexShrink: 1,
                  fontSize: 13,
                  color: theme().scheme.onSurface,
                })}
              >
                {tr("detail.pin_sidebar_label")}
              </Text>
              <Switch
                checked={pinSidebar()}
                onChange={(event) => pinSidebar.set(event.checked)}
              />
            </View>
          </Show>
        </View>
      </Card>

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10, minWidth: 0 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text
                style={() => ({
                  fontSize: 13,
                  fontWeight: "700",
                  color: theme().scheme.onSurface,
                })}
              >
                多图切换区外观
              </Text>
              <Text
                style={() => ({
                  fontSize: 11,
                  color: theme().scheme.onSurfaceVariant,
                })}
              >
                切换模式、缩略条风格/形状/尺寸、页码角标与滑动切页阈值
              </Text>
            </View>
            <Button
              size="extraSmall"
              variant={showMediaAppearance() ? "filled" : "tonal"}
              label={showMediaAppearance() ? "收起" : "自定义"}
              onPress={() => showMediaAppearance.update((v) => !v)}
            />
          </View>
          <Show when={() => showMediaAppearance()}>
            <VenireSideDetailCustomizeSheet
              onDone={() => showMediaAppearance.set(false)}
            />
          </Show>
        </View>
      </Card>

      <PtiloImageLoadFrameSettingsCard showPreview={false} />

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10, minWidth: 0 }}>
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {tr("detail.image_interaction_and_tags")}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              minWidth: 0,
            }}
          >
            <Text
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 13,
                color: theme().scheme.onSurface,
              })}
            >
              {tr("detail.horizontal_wheel_on_image")}
            </Text>
            <Switch
              checked={horizontalWheel()}
              onChange={(event) => horizontalWheel.set(event.checked)}
            />
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              minWidth: 0,
            }}
          >
            <Text
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 13,
                color: theme().scheme.onSurface,
              })}
            >
              {tr("detail.swipe_switch_work")}
            </Text>
            <Switch
              checked={swipeSwitch()}
              onChange={(event) => swipeSwitch.set(event.checked)}
            />
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              minWidth: 0,
            }}
          >
            <Text
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 13,
                color: theme().scheme.onSurface,
              })}
            >
              {tr("detail.group_tags_by_default")}
            </Text>
            <Switch
              checked={groupTags()}
              onChange={(event) => groupTags.set(event.checked)}
            />
          </View>
        </View>
      </Card>

      <PtiloUgoiraSettings />

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10, minWidth: 0 }}>
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {tr("detail.video_player_backend")}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
            {PLAYER_BACKENDS.map((b) => (
              <Chip
                variant="filter"
                selected={playerBackend() === b.id}
                label={b.label}
                onPress={() => playerBackend.set(b.id)}
              />
            ))}
          </View>
        </View>
      </Card>

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10, minWidth: 0 }}>
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {tr("detail.toolbar_and_danmaku")}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              minWidth: 0,
            }}
          >
            <Text
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 13,
                color: theme().scheme.onSurface,
              })}
            >
              {tr("detail.compact_toolbar_icons")}
            </Text>
            <Switch
              checked={compactToolbar()}
              onChange={(event) => compactToolbar.set(event.checked)}
            />
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              minWidth: 0,
            }}
          >
            <Text
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 13,
                color: theme().scheme.onSurface,
              })}
            >
              {tr("detail.show_toolbar_drag_handle")}
            </Text>
            <Switch
              checked={showDragHandle()}
              onChange={(event) => showDragHandle.set(event.checked)}
            />
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              minWidth: 0,
            }}
          >
            <Text
              style={() => ({
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 13,
                color: theme().scheme.onSurface,
              })}
            >
              {tr("detail.canvas_danmaku")}
            </Text>
            <Switch
              checked={danmakuEnabled()}
              onChange={(event) => danmakuEnabled.set(event.checked)}
            />
          </View>
        </View>
      </Card>

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10, minWidth: 0 }}>
          <Text
            style={() => ({
              fontSize: 13,
              fontWeight: "700",
              flexShrink: 1,
              color: theme().scheme.onSurface,
            })}
          >
            {tr("detail.module_order_section")}
          </Text>
          <PtiloDetailModuleOrderEditor
            order={moduleOrder()}
            onChanged={(next) => moduleOrder.set(next)}
          />
        </View>
      </Card>

      <Show when={() => Boolean(props.onClose)}>
        <Button variant="filled" onPress={() => props.onClose?.()}>
          {tr("common.done")}
        </Button>
      </Show>
    </View>
  );
}

export function Tree_showPtiloDetailLiveSettingsSheet(
  props: PtiloDetailLiveSettingsSheetProps,
) {
  return <PtiloDetailLiveSettingsBody {...props} />;
}

export function Tree__PtiloDetailLiveSettingsBodyState_build(
  props: PtiloDetailLiveSettingsSheetProps,
) {
  return <PtiloDetailLiveSettingsBody {...props} />;
}
