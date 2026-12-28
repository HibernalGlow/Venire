/**
 * Atomic 1:1 port of `PtiloSearchTypeSwitcher`
 * (`vendor/ptilo/flutter/lib/features/search/ptilo_search_type_controls.dart`).
 *
 * Leading 6-mode capsule dropdown inside `PtiloSearchBar` (`height = 32` / `28` compact).
 * Supports `iconOnlyWhenDefault` (hides text label for `smart` and `keyword` in compact mode)
 * and interactive 6-mode selection menu matching Dart `VenireMoreMenuButton`.
 */

import { Canvas, Overlay, signal, Text, View, type ViewRef } from "nsh";
import { Icon } from "nsh-m3";
import { CHECK } from "nsh-m3/icons/rounded";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";
import {
  drawSearchGlyph,
  PTILO_SEARCH_TYPES,
  resolveSearchPalette,
  type PtiloSearchTypeId,
  type VenireThemeMode,
} from "./search_tokens";

export interface PtiloSearchTypeSwitcherProps {
  readonly testID?: string;
  readonly selectedType: () => PtiloSearchTypeId;
  readonly onSelectType: (id: PtiloSearchTypeId) => void;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly iconOnlyWhenDefault?: boolean;
  readonly compact?: boolean;
  readonly onDismiss?: () => void;
  readonly onCancel?: () => void;
  readonly onBackPress?: () => boolean;
}

export function PtiloSearchTypeSwitcher(props: PtiloSearchTypeSwitcherProps) {
  const menuOpen = signal(false);
  const triggerRef = signal<ViewRef | null>(null);
  const height = props.compact ? 28 : 32;
  const spec = () =>
    PTILO_SEARCH_TYPES.find((t) => t.id === props.selectedType()) ??
    PTILO_SEARCH_TYPES[0];

  const hideLabel = () =>
    Boolean(props.iconOnlyWhenDefault) &&
    (props.selectedType() === "smart" || props.selectedType() === "keyword");

  const mode = () => (props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode);
  const palette = () => resolveSearchPalette(props.isDark(), mode());

  const closeMenu = () => {
    menuOpen.set(false);
    props.onDismiss?.();
  };

  const handleOverlayCancel = () => {
    if (menuOpen()) {
      menuOpen.set(false);
      props.onDismiss?.();
      return;
    }
    if (props.onBackPress?.()) return;
    props.onCancel?.();
    props.onDismiss?.();
  };

  return (
    <View style={{ position: "relative" }}>
      <View
        ref={(el) => triggerRef.set(el)}
        role="button"
        testID={props.testID ?? "ptilo_search_type_switcher"}
        accessibilityLabel={`当前搜索模式: ${spec().title}，点击切换模式`}
        accessibilityState={{ expanded: menuOpen() }}
        onPress={() => menuOpen.set(!menuOpen())}
        class="flex-row items-center rounded-full"
        style={{
          height,
          paddingLeft: hideLabel() ? 7 : 8,
          paddingRight: hideLabel() ? 5 : 6,
          backgroundColor: palette().surfaceBright,
          cursor: "pointer",
        }}
        hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
        activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}
      >
        <Canvas
          style={{
            width: props.compact ? 14 : 16,
            height: props.compact ? 14 : 16,
          }}
          draw={(cx, sz) => {
            drawSearchGlyph(
              cx,
              spec().glyph,
              sz.width * 0.5,
              sz.height * 0.5,
              sz.width,
              palette().primary,
            );
          }}
        />
        <If
          when={!hideLabel()}
          else={<View style={{ width: 1 }} />}
        >
          <View class="flex-row items-center">
            <Text
              testID="ptilo_search_type_switcher_label"
              class="pl-[4px] text-[12px] font-semibold"
              style={{ color: palette().onSurface }}
            >
              {spec().shortLabel}
            </Text>
            <View style={{ width: 2 }} />
          </View>
        </If>
        <Canvas
          style={{
            width: hideLabel() ? 13 : 14,
            height: hideLabel() ? 13 : 14,
          }}
          draw={(cx, sz) => {
            drawSearchGlyph(
              cx,
              "chevronDown",
              sz.width * 0.5,
              sz.height * 0.5,
              sz.width,
              palette().onSurfaceVariant,
            );
          }}
        />
      </View>

      <If when={menuOpen()}>
        <Overlay
          anchor={triggerRef()}
          placement="bottom"
          align="start"
          offset={6}
          onPressOutside={closeMenu}
          onCancel={handleOverlayCancel}
        >
          <View
            testID="ptilo_search_type_menu"
            style={{
              width: 232,
              borderRadius: 16,
              paddingVertical: 4,
              backgroundColor: palette().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: palette().barBorder,
            }}
          >
            {PTILO_SEARCH_TYPES.map((item) => {
              const checked = () => props.selectedType() === item.id;
              return (
                <View
                  role="button"
                  testID={`ptilo_search_type_option_${item.id}`}
                  accessibilityLabel={item.title}
                  accessibilityState={{ selected: checked() }}
                  onPress={() => {
                    menuOpen.set(false);
                    props.onSelectType(item.id);
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    columnGap: 10,
                    backgroundColor: checked()
                      ? palette().secondaryContainer
                      : "transparent",
                    cursor: "pointer",
                  }}
                  hoverStyle={{ opacity: 0.9 }}
                >
                  <Canvas
                    style={{ width: 16, height: 16 }}
                    draw={(cx, sz) => {
                      drawSearchGlyph(
                        cx,
                        item.glyph,
                        sz.width * 0.5,
                        sz.height * 0.5,
                        16,
                        checked()
                          ? palette().onSecondaryContainer
                          : palette().primary,
                      );
                    }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontFamily: "PingFang SC",
                        fontSize: 13,
                        lineHeight: 18,
                        fontWeight: checked() ? "700" : "500",
                        color: checked()
                          ? palette().onSecondaryContainer
                          : palette().onSurface,
                      }}
                    >
                      {item.title}
                    </Text>
                  </View>
                  <If when={checked()}>
                    <Icon
                      source={CHECK}
                      size={14}
                      color={palette().onSecondaryContainer}
                    />
                  </If>
                </View>
              );
            })}
          </View>
        </Overlay>
      </If>
    </View>
  );
}
