// vendor/ptilo/flutter/lib/features/reader/ptilo_manga_reader_view.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { Each, Image, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, Icon, IconButton } from "nsh-m3";
import {
  ARROW_BACK,
  CHEVRON_LEFT,
  CHEVRON_RIGHT,
  MORE_VERT,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export type MangaReadingMode = "paged" | "vertical";

export interface PtiloMangaPageItem {
  readonly id: string;
  readonly url?: string;
  readonly caption?: string;
}

export interface PtiloMangaReaderViewProps {
  /** Work title shown in the reader top bar. */
  title?: string;
  /** Ordered manga/illustration pages to display. */
  pages?: readonly PtiloMangaPageItem[];
  /** Zero-based initial page index. */
  initialPageIndex?: number;
  /** Initial reading layout mode (`paged` or `vertical`). */
  initialMode?: MangaReadingMode;
  /** Whether an external Rossi image reader host slot is provided. */
  renderRossiHost?: () => unknown;
  /** Callback when page index changes. */
  onPageChange?: (index: number) => void;
  /** Callback when user taps back. */
  onBack?: () => void;
  /** Optional hint callback when user requests image translation. */
  onRequestTranslate?: () => void;
  /** Optional bottom safe-area inset in dp. */
  safeAreaBottom?: number;
}

/**
 * Fallback manga reader (`_PtiloMangaReaderViewState._buildFallbackReader`).
 */
export function Tree__PtiloMangaReaderViewState__buildFallbackReader(
  props: PtiloMangaReaderViewProps = {},
) {
  const theme = useVenireExpressiveTheme();
  const pages = () => props.pages ?? [];
  const total = () => pages().length;
  const pageIndex = signal(
    Math.max(0, Math.min(props.initialPageIndex ?? 0, Math.max(0, (props.pages?.length ?? 1) - 1))),
  );
  const mode = signal<MangaReadingMode>(props.initialMode ?? "paged");
  const chromeVisible = signal(true);
  const notice = signal<string>("");

  const currentPage = () => pages()[pageIndex()];

  const goTo = (next: number) => {
    if (total() <= 0) return;
    const clamped = Math.max(0, Math.min(next, total() - 1));
    pageIndex.set(clamped);
    props.onPageChange?.(clamped);
  };

  return (
    <View
      testID="ptilo-manga-fallback-reader"
      accessibilityLabel={`漫画回退阅读器 ${props.title ?? ""}`}
      class="w-full h-full flex-col"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {/* Top chrome bar */}
      {chromeVisible() ? (
        <View
          class="flex-row items-center gap-[8px]"
          style={{
            paddingHorizontal: 12,
            paddingVertical: 8,
            backgroundColor: theme().colors.surfaceContainerHigh,
          }}
        >
          {props.onBack ? (
            <IconButton
              testID="manga-reader-back-btn"
              size="small"
              tooltip="返回"
              icon={<Icon source={ARROW_BACK} size={20} color="onSurface" />}
              onPress={props.onBack}
            />
          ) : null}
          <Text
            class="text-[14px] font-bold truncate"
            style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}
          >
            {props.title ?? "漫画阅读"}
          </Text>
          <Chip
            variant="assist"
            label={mode() === "paged" ? "翻页" : "条漫"}
            onPress={() => mode.set(mode() === "paged" ? "vertical" : "paged")}
          />
          <IconButton
            testID="manga-reader-translate-btn"
            size="small"
            tooltip="图片翻译提示"
            icon={<Icon source={MORE_VERT} size={20} color="onSurfaceVariant" />}
            onPress={() => {
              if (props.onRequestTranslate) {
                props.onRequestTranslate();
              } else {
                notice.set("当前为回退阅读器，请切换至 Rossi 阅读器使用图片翻译");
              }
            }}
          />
        </View>
      ) : null}

      {/* Inline snackbar hint */}
      {notice().length > 0 ? (
        <Card
          variant="filled"
          radius={12}
          containerColor="secondaryContainer"
          style={{ marginHorizontal: 12, marginTop: 8 }}
        >
          <View class="flex-row items-center justify-between gap-[8px] px-[12px] py-[8px]">
            <Text class="text-[12px]" style={{ color: theme().colors.onSecondaryContainer, flex: 1 }}>
              {notice()}
            </Text>
            <Button variant="text" size="small" label="知道了" onPress={() => notice.set("")} />
          </View>
        </Card>
      ) : null}

      {/* Main viewport */}
      <View
        class="w-full"
        style={{ flex: 1, minHeight: 0 }}
        role="button"
        onPress={() => chromeVisible.update((v) => !v)}
      >
        {total() === 0 ? (
          <View class="w-full h-full items-center justify-center p-[24px]">
            <Card variant="outlined" radius={18} containerColor="surfaceContainerLow">
              <View class="p-[18px] items-center gap-[6px]">
                <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                  暂无可阅读页面
                </Text>
                <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                  请先加载章节或检查图片来源配置。
                </Text>
              </View>
            </Card>
          </View>
        ) : mode() === "paged" ? (
          <View class="w-full h-full items-center justify-center p-[12px]">
            {currentPage()?.url ? (
              <Image
                src={currentPage()!.url!}
                style={{ width: "100%", height: "100%" }}
              />
            ) : (
              <Card variant="outlined" radius={16} containerColor="surfaceContainerLow">
                <View class="p-[24px] items-center gap-[6px]">
                  <Text class="text-[14px] font-semibold" style={{ color: theme().colors.onSurface }}>
                    {`第 ${pageIndex() + 1} / ${total()} 页`}
                  </Text>
                  <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                    {currentPage()?.caption ?? "当前页面无本地缓存图像"}
                  </Text>
                </View>
              </Card>
            )}
          </View>
        ) : (
          <Scroll style={{ flex: 1 }}>
            <View class="flex-col gap-[8px] p-[8px]">
              <Each items={pages()} key={(item, idx) => `${item.id}_${idx}`}>
                {(item, idx) => (
                  <Card variant="outlined" radius={12} containerColor="surfaceContainerLow">
                    <View class="p-[8px] items-center gap-[4px]">
                      {item().url ? (
                        <Image
                          src={item().url!}
                          style={{ width: "100%", height: 320 }}
                        />
                      ) : (
                        <Text class="text-[12px]" style={{ color: theme().colors.onSurfaceVariant }}>
                          {`第 ${idx() + 1} 页 · ${item().caption ?? "等待图像加载"}`}
                        </Text>
                      )}
                    </View>
                  </Card>
                )}
              </Each>
            </View>
          </Scroll>
        )}
      </View>

      {/* Bottom pagination bar */}
      {chromeVisible() && total() > 0 && mode() === "paged" ? (
        <View
          class="flex-row items-center justify-between gap-[12px]"
          style={{
            paddingHorizontal: 14,
            paddingTop: 8,
            paddingBottom: Math.max(10, props.safeAreaBottom ?? 0),
            backgroundColor: theme().colors.surfaceContainerHigh,
          }}
        >
          <IconButton
            testID="manga-prev-page-btn"
            size="small"
            tooltip="上一页"
            disabled={pageIndex() <= 0}
            icon={<Icon source={CHEVRON_LEFT} size={20} color="onSurface" />}
            onPress={() => goTo(pageIndex() - 1)}
          />
          <Text class="text-[12px] font-semibold" style={{ color: theme().colors.onSurface }}>
            {`${pageIndex() + 1} / ${total()}`}
          </Text>
          <IconButton
            testID="manga-next-page-btn"
            size="small"
            tooltip="下一页"
            disabled={pageIndex() >= total() - 1}
            icon={<Icon source={CHEVRON_RIGHT} size={20} color="onSurface" />}
            onPress={() => goTo(pageIndex() + 1)}
          />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Primary manga reader entry delegating to Rossi host when provided (`_PtiloMangaReaderViewState.build`).
 */
export function Tree__PtiloMangaReaderViewState_build(
  props: PtiloMangaReaderViewProps = {},
) {
  if (props.renderRossiHost) {
    return <View class="w-full h-full">{props.renderRossiHost() as any}</View>;
  }
  return <Tree__PtiloMangaReaderViewState__buildFallbackReader {...props} />;
}

export const PtiloMangaReaderView = Tree__PtiloMangaReaderViewState_build;
