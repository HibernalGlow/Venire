/**
 * 1:1 ports of the 5 content widgets in `ptilo_me_content_widgets.dart` &
 * `ptilo_me_downloads_widget.dart`, visually aligned with
 * `flutter_latest/ptilo/desktop/tab-me.png` & `mobile/tab-me.png`.
 *
 * Secondary widget cards (`MeDownloadsWidget`, `MeQuickReviewWidget`,
 * `MeStatisticsWidget`, `MeFollowingArtistsWidget`) live in
 * `./PtiloMeContentWidgetsParts` and are re-exported here.
 */

import { signal, Text, View } from "nsh";
import { Button } from "nsh-m3";
import { getMeScheme, meHexAlpha, type MeThemePalette } from "./me_tokens";
import {
  MeSelectablePill,
  MeTinyBadge,
  PtiloMeWidgetCardShell,
} from "./PtiloMeWidgetShell";
import type { MeWidgetBaseProps } from "./PtiloMeContentWidgetsParts";

export {
  MeDownloadsWidget,
  MeFollowingArtistsWidget,
  MeQuickReviewWidget,
  MeStatisticsWidget,
  type MeQuickReviewLayout,
  type MeWidgetBaseProps,
} from "./PtiloMeContentWidgetsParts";

export interface MeLibraryPreviewItem {
  readonly id: string;
  readonly title: string;
  readonly top: string;
  readonly bottom: string;
  readonly coverUrl?: string;
}

function resolveDefaultPreviewCovers(
  isDark: boolean,
  palette: MeThemePalette,
): readonly MeLibraryPreviewItem[] {
  const s = getMeScheme(isDark, palette);
  return [
    { id: "preview-1", title: "晨雾花房与白面鸮", top: s.primaryContainer, bottom: s.surfaceContainerLow },
    { id: "preview-2", title: "雨夜霓虹站台", top: s.secondaryContainer, bottom: s.surfaceContainerLow },
    { id: "preview-3", title: "海岸物语特辑", top: s.tertiaryContainer, bottom: s.surfaceContainerLow },
    { id: "preview-4", title: "玻璃回廊", top: s.surfaceContainerHighest, bottom: s.surfaceContainerLow },
  ];
}

function librarySectionForTab(tab: 0 | 1 | 2): number {
  if (tab === 0) return 0;
  if (tab === 1) return 2;
  return 3;
}

function labelForLibraryTab(tab: 0 | 1 | 2): string {
  if (tab === 0) return "收藏";
  if (tab === 1) return "稍后再看";
  return "历史";
}

/** 1. 收藏与足迹小组件 (`me_library`, 2×2 default, `borderless`). */
export function MeLibraryWidget(
  props: MeWidgetBaseProps & {
    readonly bookmarkCount: number;
    readonly watchLaterCount: number;
    readonly historyCount: number;
    readonly isPhone?: boolean;
    readonly initialTab?: 0 | 1 | 2;
    readonly bookmarks?: readonly MeLibraryPreviewItem[];
    readonly watchLater?: readonly MeLibraryPreviewItem[];
    readonly history?: readonly MeLibraryPreviewItem[];
    readonly onOpenLibrary?: () => void;
    readonly onOpenLibrarySection?: (section: number) => void;
    readonly onOpenDetail?: (item: MeLibraryPreviewItem) => void;
  },
) {
  const pal = () => (props.palette ? props.palette() : "ptilo_sage");
  const s = () => getMeScheme(props.isDark(), pal());
  const activeTab = signal<0 | 1 | 2>(props.initialTab ?? 0);
  const isCompact = () => props.placement.cols === 1 && props.placement.rows === 1;

  const openTabSection = (tab?: 0 | 1 | 2) => {
    const section = librarySectionForTab(tab ?? activeTab());
    if (props.onOpenLibrarySection) {
      props.onOpenLibrarySection(section);
    } else {
      props.onOpenLibrary?.();
    }
  };

  const handleTabPress = (tab: 0 | 1 | 2) => {
    if (activeTab() === tab) {
      openTabSection(tab);
    } else {
      activeTab.set(tab);
    }
  };

  const itemsForTab = (): readonly MeLibraryPreviewItem[] => {
    const tab = activeTab();
    if (tab === 0) {
      return props.bookmarks !== undefined
        ? props.bookmarks
        : resolveDefaultPreviewCovers(props.isDark(), pal());
    }
    if (tab === 1) {
      return props.watchLater !== undefined ? props.watchLater : [];
    }
    return props.history !== undefined ? props.history : [];
  };

  const visibleItems = () => {
    const list = itemsForTab();
    return props.isPhone ? list.slice(0, 2) : list.slice(0, 4);
  };

  const emptyLabel = () => {
    const tab = activeTab();
    if (tab === 0) return "暂无收藏本地缓存预览";
    if (tab === 1) return `稍后再看（${props.watchLaterCount}）`;
    return `浏览历史（${props.historyCount}）`;
  };

  return (
    <PtiloMeWidgetCardShell
      id={props.placement.id}
      title="收藏与足迹"
      subtitle={isCompact() ? undefined : "收藏、稍后再看、浏览历史"}
      accentRole="primary"
      surfaceStyle={props.placement.surfaceStyle}
      chromeMode={props.placement.chromeMode}
      shapeToken={props.placement.shapeToken}
      isDark={props.isDark}
      palette={props.palette}
      height={props.placement.customHeightDp}
      onCardTap={isCompact() ? props.onOpenLibrary : undefined}
      onOpenFullView={isCompact() ? undefined : props.onOpenLibrary}
    >
      {isCompact() ? (
        <View class="flex-1 flex-col justify-end gap-[6px]">
          <View class="flex-row items-end gap-[4px]">
            <Text class="text-[22px] leading-[24px] font-extrabold" style={{ color: s().primary }}>
              {String(props.bookmarkCount)}
            </Text>
            <Text class="text-[11px] leading-[14px]" style={{ color: s().onSurfaceVariant }}>
              收藏
            </Text>
          </View>
          <View class="flex-row items-center gap-[4px]">
            <View class="flex-1">
              <MeTinyBadge
                testID="me_library_compact_later_badge"
                text={`稍后 ${props.watchLaterCount}`}
                bg={s().secondaryContainer}
                fg={s().onSecondaryContainer}
              />
            </View>
            <View class="flex-1">
              <MeTinyBadge
                testID="me_library_compact_history_badge"
                text={`历史 ${props.historyCount}`}
                bg={s().tertiaryContainer}
                fg={s().onTertiaryContainer}
              />
            </View>
          </View>
        </View>
      ) : (
        <>
          {/* Top tab pills + circular open-section chevron */}
          <View class="flex-row items-center gap-[6px]">
            <MeSelectablePill
              testID="me_library_tab_0"
              text={`收藏 ${props.bookmarkCount}`}
              selected={activeTab() === 0}
              isDark={props.isDark}
              onTap={() => handleTabPress(0)}
            />
            <MeSelectablePill
              testID="me_library_tab_1"
              text={`稍后 ${props.watchLaterCount}`}
              selected={activeTab() === 1}
              isDark={props.isDark}
              onTap={() => handleTabPress(1)}
            />
            <MeSelectablePill
              testID="me_library_tab_2"
              text={`历史 ${props.historyCount}`}
              selected={activeTab() === 2}
              isDark={props.isDark}
              onTap={() => handleTabPress(2)}
            />
            <View
              testID="me_library_open_section_btn"
              role="button"
              accessibilityLabel={`打开${labelForLibraryTab(activeTab())}`}
              accessibilityState={{
                disabled: !(props.onOpenLibrarySection || props.onOpenLibrary),
              }}
              onPress={() => openTabSection()}
              class="w-[32px] h-[32px] rounded-full items-center justify-center"
              style={{ backgroundColor: s().surfaceContainerHigh, flexShrink: 0 }}
            >
              <Text class="text-[15px] leading-[15px]" style={{ color: s().onSurface }}>
                ›
              </Text>
            </View>
          </View>

          {/* Horizontal artwork preview strip or Dart-parity empty state */}
          {visibleItems().length > 0 ? (
            <View class="flex-1 flex-row gap-[8px] mt-[8px]">
              {visibleItems().map((item) => (
                <View
                  testID={`me_library_preview_${item.id}`}
                  role="button"
                  accessibilityLabel={item.title}
                  accessibilityState={{ disabled: !props.onOpenDetail }}
                  onPress={() => props.onOpenDetail?.(item)}
                  class="flex-1 relative overflow-hidden"
                  style={{
                    minWidth: 0,
                    borderRadius: 14,
                    backgroundColor: item.top,
                  }}
                >
                  <View
                    class="absolute left-0 right-0 bottom-0 px-[6px] py-[4px]"
                    style={{
                      backgroundColor: meHexAlpha(
                        props.isDark() ? s().surface : s().onSurface,
                        0.72,
                      ),
                    }}
                  >
                    <Text
                      class="text-[10px] leading-[12px] font-semibold truncate"
                      style={{ color: props.isDark() ? s().onSurface : s().surface }}
                    >
                      {item.title}
                    </Text>
                  </View>
                </View>
              ))}
              {props.onOpenLibrarySection || props.onOpenLibrary ? (
                <View
                  testID="me_library_view_all_card"
                  role="button"
                  accessibilityLabel={`查看全部${labelForLibraryTab(activeTab())}`}
                  onPress={() => openTabSection()}
                  class="w-[64px] items-center justify-center px-[6px]"
                  style={{
                    flexShrink: 0,
                    borderRadius: 14,
                    backgroundColor: meHexAlpha(s().surfaceContainerHigh, 0.85),
                    borderWidth: 1,
                    borderColor: meHexAlpha(s().outlineVariant, 0.35),
                  }}
                >
                  <Text class="text-[14px] leading-[16px] font-bold" style={{ color: s().primary }}>
                    ›
                  </Text>
                  <Text
                    class="text-[10px] leading-[13px] font-bold text-center mt-[4px]"
                    style={{ color: s().onSurfaceVariant }}
                  >
                    {`全部\n${labelForLibraryTab(activeTab())}`}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View
              testID="me_library_empty_box"
              class="flex-1 flex-col justify-between mt-[8px] p-[12px]"
              style={{
                borderRadius: 16,
                backgroundColor: meHexAlpha(s().surfaceContainerHigh, 0.72),
              }}
            >
              <Text class="text-[13px] leading-[18px] font-semibold" style={{ color: s().onSurface }}>
                {emptyLabel()}
              </Text>
              <View class="flex-row">
                <Button
                  testID="me_library_empty_open_btn"
                  variant="tonal"
                  size="extraSmall"
                  label={`打开收藏库（${labelForLibraryTab(activeTab())}）`}
                  accessibilityLabel={`打开收藏库（${labelForLibraryTab(activeTab())}）`}
                  onPress={() => openTabSection()}
                />
              </View>
            </View>
          )}
        </>
      )}
    </PtiloMeWidgetCardShell>
  );
}
