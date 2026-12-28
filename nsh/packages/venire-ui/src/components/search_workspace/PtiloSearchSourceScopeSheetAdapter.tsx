/**
 * Independent Lane D Wave 2 adapter for `PtiloSearchSourceScopeSheet`
 * (`vendor/ptilo/flutter/lib/features/search/ptilo_search_source_scope_sheet.dart`).
 *
 * Implements the 3 Material 3 Expressive sections:
 * 1. 搜索图源 (`Pixiv` + conditional `跨源统一` + enabled external sources)
 * 2. 媒体类型 (conditional `showMediaFilter`: 全部 / 插画 / 漫画 / 动图 / 小说)
 * 3. 搜索工具 (M3E grouped list `outerRadius: 20, innerRadius: 4` with pop-then-invoke)
 */

import { Canvas, Text, View } from "nsh";
import type { VenireDetailScheme } from "../detail/detail_tokens";
import { VENIRE_DESKTOP_FEEL } from "../../tokens/venire_theme";
import {
  drawSearchGlyph,
  PTILO_MEDIA_LENSES,
  type PtiloMediaLensId,
  type PtiloSearchSourceId,
  type PtiloSearchSourceSpec,
  type SearchGlyphName,
} from "./search_tokens";

export interface PtiloSearchSourceScopeSheetAdapterProps {
  readonly testID?: string;
  readonly activeSourceId: () => PtiloSearchSourceId | string;
  readonly onSelectSource: (id: PtiloSearchSourceId) => void;
  readonly activeMediaLens: () => PtiloMediaLensId;
  readonly onSelectMediaLens: (id: PtiloMediaLensId) => void;
  readonly externalSources: () => readonly PtiloSearchSourceSpec[];
  readonly hasExternal: () => boolean;
  readonly showMediaFilter: () => boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly onDismiss?: () => void;
  readonly onCancel?: () => void;
  readonly onBackPress?: () => boolean;
  readonly onOpenLocalPools?: () => void;
  readonly onOpenVisibilitySettings?: () => void;
  readonly onOpenTagWorkspace: () => void;
  readonly onOpenSubscriptions: () => void;
}

interface ScopeToolEntry {
  readonly id: string;
  readonly glyph: SearchGlyphName;
  readonly title: string;
  readonly subtitle: string;
  readonly action: () => void;
}

function SheetSectionHeader(props: {
  readonly title: string;
  readonly scheme: () => VenireDetailScheme;
}) {
  return (
    <Text
      style={{
        fontFamily: "PingFang SC",
        fontSize: 12,
        lineHeight: 16,
        fontWeight: "700",
        color: props.scheme().primary,
      }}
    >
      {props.title}
    </Text>
  );
}

function SheetAnimatedPill(props: {
  readonly testID: string;
  readonly label: string;
  readonly selected: () => boolean;
  readonly scheme: () => VenireDetailScheme;
  readonly onTap: () => void;
}) {
  return (
    <View
      role="button"
      testID={props.testID}
      accessibilityLabel={props.label}
      accessibilityState={{ selected: props.selected() }}
      onPress={props.onTap}
      style={{
        height: 34,
        paddingHorizontal: 14,
        borderRadius: props.selected() ? 999 : 12,
        backgroundColor: props.selected()
          ? props.scheme().secondaryContainer
          : props.scheme().surfaceContainerHigh,
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
      }}
      hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
      activeStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.pressAlpha }}
    >
      <Text
        style={{
          fontFamily: "PingFang SC",
          fontSize: 13,
          lineHeight: 18,
          fontWeight: props.selected() ? "700" : "500",
          color: props.selected()
            ? props.scheme().onSecondaryContainer
            : props.scheme().onSurfaceVariant,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function PtiloSearchSourceScopeSheetAdapter(
  props: PtiloSearchSourceScopeSheetAdapterProps,
) {
  const popThen = (action: () => void) => {
    props.onDismiss?.();
    action();
  };

  const toolEntries = (): readonly ScopeToolEntry[] => {
    const list: ScopeToolEntry[] = [];
    if (props.onOpenLocalPools) {
      const fn = props.onOpenLocalPools;
      list.push({
        id: "local_pools",
        glyph: "hub",
        title: "本地采集池",
        subtitle: "管理与浏览本地缓存的采集批次",
        action: () => popThen(fn),
      });
    }
    if (props.onOpenVisibilitySettings) {
      const fn = props.onOpenVisibilitySettings;
      list.push({
        id: "visibility",
        glyph: "tune",
        title: "图源显隐",
        subtitle: "配置当前启用的外部图源与展示范围",
        action: () => popThen(fn),
      });
    }
    list.push({
      id: "tag_workspace",
      glyph: "tag",
      title: "标签工作台",
      subtitle: "整理常用检索词、黑名单与标签预设",
      action: () => popThen(props.onOpenTagWorkspace),
    });
    list.push({
      id: "subscriptions",
      glyph: "sparkle",
      title: "关注与订阅",
      subtitle: "查看跨源订阅与画师更新动态",
      action: () => popThen(props.onOpenSubscriptions),
    });
    return list;
  };

  return (
    <View
      testID={props.testID ?? "ptilo_search_source_scope_sheet"}
      style={{
        paddingLeft: 16,
        paddingRight: 16,
        paddingTop: 12,
        paddingBottom: 20,
        borderRadius: 24,
        backgroundColor: props.scheme().surfaceContainerLow,
        rowGap: 16,
      }}
    >
      {/* Section 1: 搜索图源 */}
      <View style={{ rowGap: 8 }}>
        <SheetSectionHeader title="搜索图源" scheme={props.scheme} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
          <SheetAnimatedPill
            testID="scope_sheet_src_pixiv"
            label="Pixiv"
            selected={() => props.activeSourceId() === "pixiv"}
            scheme={props.scheme}
            onTap={() => props.onSelectSource("pixiv")}
          />
          <If when={props.hasExternal()}>
            <SheetAnimatedPill
              testID="scope_sheet_src_all_prisma"
              label="跨源统一"
              selected={() => props.activeSourceId() === "all_prisma"}
              scheme={props.scheme}
              onTap={() => props.onSelectSource("all_prisma")}
            />
          </If>
          <If when={props.hasExternal()}>
            <Each of={props.externalSources()} key={(s) => s.id}>
              {(src) => (
                <SheetAnimatedPill
                  testID={`scope_sheet_src_${src().id}`}
                  label={src().label}
                  selected={() => props.activeSourceId() === src().id}
                  scheme={props.scheme}
                  onTap={() => props.onSelectSource(src().id)}
                />
              )}
            </Each>
          </If>
        </View>
      </View>

      {/* Section 2: 媒体类型 */}
      <If when={props.showMediaFilter()}>
        <View testID="scope_sheet_media_section" style={{ rowGap: 8 }}>
          <SheetSectionHeader title="媒体类型" scheme={props.scheme} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
            {PTILO_MEDIA_LENSES.map((lens) => (
              <SheetAnimatedPill
                testID={`scope_sheet_media_${lens.id}`}
                label={lens.label}
                selected={() => props.activeMediaLens() === lens.id}
                scheme={props.scheme}
                onTap={() => props.onSelectMediaLens(lens.id)}
              />
            ))}
          </View>
        </View>
      </If>

      {/* Section 3: 搜索工具 (M3E segmented list: outerRadius 20, innerRadius 4) */}
      <View style={{ rowGap: 8 }}>
        <SheetSectionHeader title="搜索工具" scheme={props.scheme} />
        <View style={{ rowGap: 2 }}>
          <Each
            of={toolEntries().map((entry, idx, arr) => ({
              entry,
              isFirst: idx === 0,
              isLast: idx === arr.length - 1,
            }))}
            key={(row) => row.entry.id}
          >
            {(row) => (
              <View
                role="button"
                testID={`scope_sheet_tool_${row().entry.id}`}
                accessibilityLabel={row().entry.title}
                onPress={row().entry.action}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderTopLeftRadius: row().isFirst ? 20 : 4,
                  borderTopRightRadius: row().isFirst ? 20 : 4,
                  borderBottomLeftRadius: row().isLast ? 20 : 4,
                  borderBottomRightRadius: row().isLast ? 20 : 4,
                  backgroundColor: props.scheme().surfaceContainerHigh,
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 12,
                  cursor: "pointer",
                }}
                hoverStyle={{ opacity: 1 - VENIRE_DESKTOP_FEEL.hoverAlpha }}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 12,
                    backgroundColor: props.scheme().surfaceContainerHighest,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Canvas
                    style={{ width: 18, height: 18 }}
                    draw={(cx, sz) => {
                      drawSearchGlyph(
                        cx,
                        row().entry.glyph,
                        sz.width * 0.5,
                        sz.height * 0.5,
                        18,
                        props.scheme().onSurfaceVariant,
                      );
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: "PingFang SC",
                      fontSize: 14,
                      lineHeight: 20,
                      fontWeight: "600",
                      color: props.scheme().onSurface,
                    }}
                  >
                    {row().entry.title}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "PingFang SC",
                      fontSize: 12,
                      lineHeight: 16,
                      color: props.scheme().onSurfaceVariant,
                    }}
                  >
                    {row().entry.subtitle}
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: props.scheme().onSurfaceVariant,
                  }}
                >
                  {"›"}
                </Text>
              </View>
            )}
          </Each>
        </View>
      </View>
    </View>
  );
}
