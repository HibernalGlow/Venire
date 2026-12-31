/**
 * Atomic 1:1 port of `PtiloSearchSourceScopeStrip`
 * (`vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart`).
 *
 * Includes:
 * - Leading `图源` expand button (`height = 36`, `tune` icon) + scope tools panel
 *   wiring `onOpenLocalPools`, `onOpenVisibilitySettings`, `onOpenTagWorkspace`, `onOpenSubscriptions`
 * - Active source dropdown pill (`Pixiv` / `跨源统一` / enabled external sources, `height = 36`)
 *   with interactive source selector menu (`ptilo_source_selector_dropdown`)
 * - Conditional `MD5 去重` pill ONLY when `hasExternal && activeSourceId === "all_prisma"`
 * - Conditional 5 media lens selectable pills (`全部 / 插画 / 漫画 / 动图 / 小说`, `height = 32`)
 */

import { Canvas, Overlay, Scroll, signal, Text, View, type ViewRef } from "nsh";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";
import {
  drawSearchGlyph,
  PTILO_MEDIA_LENSES,
  PTILO_SEARCH_SOURCES,
  resolveSearchPalette,
  type PtiloMediaLensId,
  type PtiloSearchSourceId,
  type PtiloSearchSourceSpec,
  type VenireThemeMode,
} from "./search_tokens";

export type PtiloExternalSourceOption = Omit<PtiloSearchSourceSpec, "id"> & {
  readonly id: string;
};

export interface PtiloSearchSourceScopeStripProps {
  readonly testID?: string;
  readonly activeSourceId: () => PtiloSearchSourceId | string;
  readonly onSelectSource: (id: PtiloSearchSourceId | string) => void;
  readonly activeMediaLens: () => PtiloMediaLensId;
  readonly onSelectMediaLens: (id: PtiloMediaLensId) => void;
  readonly externalSources?: () => readonly PtiloExternalSourceOption[];
  readonly hasExternal?: () => boolean;
  readonly showPixiv?: () => boolean;
  readonly showAllSource?: () => boolean;
  readonly allSourceLabel?: () => string;
  readonly allSourceOptionLabel?: () => string;
  readonly scopeButtonLabel?: () => string;
  readonly customSelectedLabel?: () => string | undefined;
  readonly showMediaFilter?: () => boolean;
  readonly showMd5Dedupe?: () => boolean;
  readonly md5Dedupe?: () => boolean;
  readonly onToggleMd5Dedupe?: () => void;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly onOpenScopeSheet?: () => void;
  readonly onOpenLocalPools?: () => void;
  readonly onOpenVisibilitySettings?: () => void;
  readonly onOpenTagWorkspace?: () => void;
  readonly onOpenSubscriptions?: () => void;
  readonly onDismiss?: () => void;
  readonly onCancel?: () => void;
  readonly onBackPress?: () => boolean;
}

const DEFAULT_EXTERNAL_SOURCES: readonly PtiloSearchSourceSpec[] =
  PTILO_SEARCH_SOURCES.filter(
    (s) => s.id !== "pixiv" && s.id !== "all_prisma",
  );

export function PtiloSearchSourceScopeStrip(
  props: PtiloSearchSourceScopeStripProps,
) {
  const sourceMenuOpen = signal(false);
  const toolsSheetOpen = signal(false);
  const sourceTriggerRef = signal<ViewRef | null>(null);
  const toolsTriggerRef = signal<ViewRef | null>(null);

  const mode = () =>
    props.themeMode
      ? props.themeMode()
      : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const palette = () => resolveSearchPalette(props.isDark(), mode());

  const externalList = () =>
    props.externalSources ? props.externalSources() : DEFAULT_EXTERNAL_SOURCES;
  const hasExternal = () =>
    props.hasExternal ? props.hasExternal() : externalList().length > 0;
  const showPixiv = () => (props.showPixiv ? props.showPixiv() : true);
  const showAllSource = () =>
    props.showAllSource ? props.showAllSource() : true;
  const showMediaFilter = () =>
    props.showMediaFilter ? props.showMediaFilter() : true;
  const showMd5Dedupe = () =>
    props.showMd5Dedupe ? props.showMd5Dedupe() : true;

  const hasToolCallbacks = () =>
    Boolean(
      props.onOpenLocalPools ||
        props.onOpenVisibilitySettings ||
        props.onOpenTagWorkspace ||
        props.onOpenSubscriptions,
    );

  const activeSourceLabel = () => {
    const custom = props.customSelectedLabel?.();
    if (custom) return custom;
    const id = props.activeSourceId();
    if (id === "pixiv") return "Pixiv";
    if (id === "all_prisma") {
      return props.allSourceLabel ? props.allSourceLabel() : "跨源统一";
    }
    const ext = externalList().find((s) => s.id === id);
    if (ext) return ext.label;
    const known = PTILO_SEARCH_SOURCES.find((s) => s.id === id);
    return known ? known.label : id;
  };

  const isFilterActive = () =>
    props.activeSourceId() !== "pixiv" || props.activeMediaLens() !== "all";

  const handleToggleTools = () => {
    sourceMenuOpen.set(false);
    props.onOpenScopeSheet?.();
    if (hasToolCallbacks()) {
      toolsSheetOpen.set(!toolsSheetOpen());
    }
  };

  const handleToggleSourceMenu = () => {
    toolsSheetOpen.set(false);
    sourceMenuOpen.set(!sourceMenuOpen());
  };

  const closeSourceMenu = () => {
    sourceMenuOpen.set(false);
    props.onDismiss?.();
  };

  const closeToolsSheet = () => {
    toolsSheetOpen.set(false);
    props.onDismiss?.();
  };

  const handleOverlayCancel = (kind: "source" | "tools") => {
    if (kind === "source" && sourceMenuOpen()) {
      closeSourceMenu();
      return;
    }
    if (kind === "tools" && toolsSheetOpen()) {
      closeToolsSheet();
      return;
    }
    if (props.onBackPress?.()) return;
    props.onCancel?.();
    props.onDismiss?.();
  };

  return (
    <View testID={props.testID ?? "ptilo_search_source_scope_strip"} style={{ position: "relative" }}>
      <Scroll horizontal={true} style={{ flexGrow: 0 }}>
      <View class="flex-row items-center">
        {/* Expand Scope Sheet Pill (`图源`) */}
        <View
          ref={(el) => toolsTriggerRef.set(el)}
          role="button"
          testID="ptilo_source_scope_expand_btn"
          accessibilityLabel="展开图源、媒体类型与搜索工具"
          accessibilityState={{ expanded: toolsSheetOpen() }}
          onPress={handleToggleTools}
          class="flex-row items-center rounded-full"
          style={{
            height: 36,
            paddingLeft: 12,
            paddingRight: 12,
            gap: 6,
            cursor: "pointer",
            backgroundColor: isFilterActive()
              ? palette().secondaryContainer
              : palette().surfaceContainerHigh,
          }}
          hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
          activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}
        >
          <Canvas
            style={{ width: 16, height: 16 }}
            draw={(cx, sz) => {
              drawSearchGlyph(
                cx,
                "tune",
                sz.width * 0.5,
                sz.height * 0.5,
                16,
                isFilterActive()
                  ? palette().onSecondaryContainer
                  : palette().onSurfaceVariant,
              );
            }}
          />
          <Text
            class="text-[13px] font-semibold"
            style={{
              color: isFilterActive()
                ? palette().onSecondaryContainer
                : palette().onSurface,
            }}
          >
            {props.scopeButtonLabel ? props.scopeButtonLabel() : "图源"}
          </Text>
        </View>

        {/* Active Source Dropdown Pill (`Pixiv v` / `跨源统一 v` / external) */}
        <View
          ref={(el) => sourceTriggerRef.set(el)}
          role="button"
          testID="ptilo_source_selector_dropdown"
          accessibilityLabel="切换搜索图源"
          accessibilityState={{ expanded: sourceMenuOpen() }}
          onPress={handleToggleSourceMenu}
          class="flex-row items-center rounded-full ml-[8px]"
          style={{
            height: 36,
            paddingLeft: 14,
            paddingRight: 12,
            gap: 2,
            cursor: "pointer",
            backgroundColor: palette().secondaryContainer,
          }}
          hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
          activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}
        >
          <Text
            testID="ptilo_active_source_label"
            class="text-[13px] font-semibold"
            style={{ color: palette().onSecondaryContainer }}
          >
            {activeSourceLabel()}
          </Text>
          <Canvas
            style={{ width: 16, height: 16 }}
            draw={(cx, sz) => {
              drawSearchGlyph(
                cx,
                "chevronDown",
                sz.width * 0.5,
                sz.height * 0.5,
                16,
                palette().onSecondaryContainer,
              );
            }}
          />
        </View>

        {/* Conditional MD5 Dedupe Pill (Dart L166: only when hasExternal && all_prisma) */}
        {showMd5Dedupe() && hasExternal() && props.activeSourceId() === "all_prisma" ? (
          <View
            role="button"
            testID="ptilo_search_md5_dedupe_chip"
            accessibilityState={{ selected: Boolean(props.md5Dedupe?.()) }}
            onPress={() => props.onToggleMd5Dedupe?.()}
            class="flex-row items-center rounded-full ml-[8px]"
            style={{
              height: 32,
              paddingLeft: 10,
              paddingRight: 12,
              gap: 4,
              cursor: "pointer",
              backgroundColor: props.md5Dedupe?.()
                ? palette().primary
                : palette().surfaceContainerHigh,
            }}
          >
            <Canvas
              style={{ width: 14, height: 14 }}
              draw={(cx, sz) => {
                drawSearchGlyph(
                  cx,
                  "dedupe",
                  sz.width * 0.5,
                  sz.height * 0.5,
                  14,
                  props.md5Dedupe?.()
                    ? palette().onPrimary
                    : palette().onSurfaceVariant,
                );
              }}
            />
            <Text
              class="text-[12px] font-semibold"
              style={{
                color: props.md5Dedupe?.()
                  ? palette().onPrimary
                  : palette().onSurfaceVariant,
              }}
            >
              {"MD5 去重"}
            </Text>
          </View>
        ) : null}

        {/* Media Lens Filter Pills (Dart L176: gated by showMediaFilter) */}
        {showMediaFilter() ? (
          <View
            testID="ptilo_search_media_filter_row"
            class="flex-row items-center ml-[12px]"
            style={{ gap: 6 }}
          >
            {PTILO_MEDIA_LENSES.map((lens) => {
              const isSel = () => props.activeMediaLens() === lens.id;
              return (
                <View
                  role="button"
                  testID={`ptilo_search_media_${lens.id}`}
                  accessibilityLabel={lens.label}
                  accessibilityState={{ selected: isSel() }}
                  onPress={() => props.onSelectMediaLens(lens.id)}
                  class="items-center justify-center rounded-full"
                  style={{
                    height: 32,
                    paddingLeft: 14,
                    paddingRight: 14,
                    cursor: "pointer",
                    backgroundColor: isSel()
                      ? palette().primary
                      : palette().surfaceContainerHigh,
                  }}
                >
                  <Text
                    class={`text-[12px] ${
                      isSel() ? "font-bold" : "font-semibold"
                    }`}
                    style={{
                      color: isSel()
                        ? palette().onPrimary
                        : palette().onSurfaceVariant,
                    }}
                  >
                    {lens.label}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
      </Scroll>

      {/* Source dropdown menu (Dart L96-143) */}
      {sourceMenuOpen() ? (
        <Overlay
          anchor={sourceTriggerRef()}
          placement="bottom"
          align="start"
          offset={6}
          onPressOutside={closeSourceMenu}
          onCancel={() => handleOverlayCancel("source")}
        >
          <View
            testID="ptilo_source_selector_menu"
            style={{
              width: 224,
              borderRadius: 16,
              paddingVertical: 4,
              backgroundColor: palette().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: palette().barBorder,
            }}
          >
          {showPixiv() ? (
          <View
            role="button"
            testID="ptilo_src_pixiv"
            accessibilityState={{ selected: props.activeSourceId() === "pixiv" }}
            onPress={() => {
              sourceMenuOpen.set(false);
              props.onSelectSource("pixiv");
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 12,
              paddingVertical: 8,
              columnGap: 8,
              cursor: "pointer",
              backgroundColor:
                props.activeSourceId() === "pixiv"
                  ? palette().secondaryContainer
                  : "transparent",
            }}
          >
            <Canvas
              style={{ width: 15, height: 15 }}
              draw={(cx, sz) => {
                drawSearchGlyph(
                  cx,
                  "palette",
                  sz.width * 0.5,
                  sz.height * 0.5,
                  15,
                  props.activeSourceId() === "pixiv"
                    ? palette().onSecondaryContainer
                    : palette().onSurfaceVariant,
                );
              }}
            />
            <Text
              style={{
                flex: 1,
                fontFamily: "PingFang SC",
                fontSize: 13,
                fontWeight: props.activeSourceId() === "pixiv" ? "700" : "500",
                color:
                  props.activeSourceId() === "pixiv"
                    ? palette().onSecondaryContainer
                    : palette().onSurface,
              }}
            >
              {"Pixiv"}
            </Text>
          </View>
          ) : null}

          {hasExternal() ? (
            <View>
              {showAllSource() ? (
              <View
                role="button"
                testID="ptilo_src_all_prisma"
                accessibilityState={{
                  selected: props.activeSourceId() === "all_prisma",
                }}
                onPress={() => {
                  sourceMenuOpen.set(false);
                  props.onSelectSource("all_prisma");
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  columnGap: 8,
                  cursor: "pointer",
                  backgroundColor:
                    props.activeSourceId() === "all_prisma"
                      ? palette().secondaryContainer
                      : "transparent",
                }}
              >
                <Canvas
                  style={{ width: 15, height: 15 }}
                  draw={(cx, sz) => {
                    drawSearchGlyph(
                      cx,
                      "hub",
                      sz.width * 0.5,
                      sz.height * 0.5,
                      15,
                      props.activeSourceId() === "all_prisma"
                        ? palette().onSecondaryContainer
                        : palette().onSurfaceVariant,
                    );
                  }}
                />
                <Text
                  style={{
                    flex: 1,
                    fontFamily: "PingFang SC",
                    fontSize: 13,
                    fontWeight:
                      props.activeSourceId() === "all_prisma" ? "700" : "500",
                    color:
                      props.activeSourceId() === "all_prisma"
                        ? palette().onSecondaryContainer
                        : palette().onSurface,
                  }}
                >
                  {props.allSourceOptionLabel ? props.allSourceOptionLabel() : "跨源统一（全部启用）"}
                </Text>
              </View>
              ) : null}

              {externalList().length > 0 ? (
                <View
                  style={{
                    height: 1,
                    marginVertical: 2,
                    backgroundColor: palette().barBorder,
                  }}
                />
              ) : null}

              {externalList().map((src) => {
                const sel = () => props.activeSourceId() === src.id;
                return (
                  <View
                    role="button"
                    testID={`ptilo_src_${src.id}`}
                    accessibilityState={{ selected: sel() }}
                    onPress={() => {
                      sourceMenuOpen.set(false);
                      props.onSelectSource(src.id);
                    }}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      columnGap: 8,
                      cursor: "pointer",
                      backgroundColor: sel()
                        ? palette().secondaryContainer
                        : "transparent",
                    }}
                  >
                    <Canvas
                      style={{ width: 15, height: 15 }}
                      draw={(cx, sz) => {
                        drawSearchGlyph(
                          cx,
                          "globe",
                          sz.width * 0.5,
                          sz.height * 0.5,
                          15,
                          sel()
                            ? palette().onSecondaryContainer
                            : palette().onSurfaceVariant,
                        );
                      }}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontFamily: "PingFang SC",
                        fontSize: 13,
                        fontWeight: sel() ? "700" : "500",
                        color: sel()
                          ? palette().onSecondaryContainer
                          : palette().onSurface,
                      }}
                    >
                      {src.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
        </Overlay>
      ) : null}

      {/* Scope tools sheet popover (Dart L69-81: 4 reviewCallbacks wired) */}
      {toolsSheetOpen() && hasToolCallbacks() ? (
        <Overlay
          anchor={toolsTriggerRef()}
          placement="bottom"
          align="start"
          offset={6}
          onPressOutside={closeToolsSheet}
          onCancel={() => handleOverlayCancel("tools")}
        >
          <View
            testID="ptilo_source_scope_tools_sheet"
            style={{
              width: 216,
              borderRadius: 16,
              paddingVertical: 6,
              paddingHorizontal: 6,
              rowGap: 4,
              backgroundColor: palette().surfaceContainerHigh,
              borderWidth: 1,
              borderColor: palette().barBorder,
            }}
          >
          <Text
            style={{
              fontFamily: "PingFang SC",
              fontSize: 11,
              fontWeight: "700",
              paddingHorizontal: 8,
              paddingVertical: 4,
              color: palette().onSurfaceVariant,
            }}
          >
            {"图源与搜索工具"}
          </Text>
          {props.onOpenLocalPools ? (
            <View
              role="button"
              testID="ptilo_scope_tool_local_pools"
              onPress={() => {
                toolsSheetOpen.set(false);
                props.onOpenLocalPools?.();
              }}
              style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 13, color: palette().onSurface }}>
                {"本地采集池"}
              </Text>
            </View>
          ) : null}
          {props.onOpenVisibilitySettings ? (
            <View
              role="button"
              testID="ptilo_scope_tool_visibility"
              onPress={() => {
                toolsSheetOpen.set(false);
                props.onOpenVisibilitySettings?.();
              }}
              style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 13, color: palette().onSurface }}>
                {"图源显隐设置"}
              </Text>
            </View>
          ) : null}
          {props.onOpenTagWorkspace ? (
            <View
              role="button"
              testID="ptilo_scope_tool_tag_workspace"
              onPress={() => {
                toolsSheetOpen.set(false);
                props.onOpenTagWorkspace?.();
              }}
              style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 13, color: palette().onSurface }}>
                {"标签工作台"}
              </Text>
            </View>
          ) : null}
          {props.onOpenSubscriptions ? (
            <View
              role="button"
              testID="ptilo_scope_tool_subscriptions"
              onPress={() => {
                toolsSheetOpen.set(false);
                props.onOpenSubscriptions?.();
              }}
              style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, cursor: "pointer" }}
            >
              <Text style={{ fontFamily: "PingFang SC", fontSize: 13, color: palette().onSurface }}>
                {"关注与订阅"}
              </Text>
            </View>
          ) : null}
        </View>
        </Overlay>
      ) : null}
    </View>
  );
}
