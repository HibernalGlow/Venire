import { cleanup, Overlay, Scroll, signal, Text, View } from "nsh";
import { Button, LinearProgressIndicator } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { fetchArtworkDetail, fetchReaderSeries, type LivePtiloArtwork } from "./ptiloBackend";
import { artworkReaderLaunch, type ReaderLaunch } from "./ptilo/readerLaunch";
import { PtiloReaderHost } from "./PtiloReaderHost";

/** Chapters already arrive in reading order from Ptilo's Rust series service. */
export function ReaderSeriesOverlay(props: {id: number; onClose: () => void}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const works = signal<LivePtiloArtwork[]>([]);
  const launch = signal<ReaderLaunch | null>(null);
  const pending = signal(false);
  const failed = signal(false);
  const loaded = signal(false);
  const emptySeries = signal(false);
  const loadingChapterId = signal<string | null>(null);
  const activeChapterId = signal<string | null>(null);
  let generation = 0;
  let retryWork: LivePtiloArtwork | undefined;
  cleanup(() => { generation++; });

  const load = async (work?: LivePtiloArtwork) => {
    const attempt = ++generation;
    retryWork = work;
    pending.set(true);
    failed.set(false);
    emptySeries.set(false);
    loadingChapterId.set(work ? work.id : null);
    try {
      if (work) {
        const next = artworkReaderLaunch(work) ??
          artworkReaderLaunch(work, (await fetchArtworkDetail(work)).data);
        if (generation !== attempt) return;
        if (next) {
          activeChapterId.set(work.id);
          launch.set(next);
        } else {
          failed.set(true);
        }
      } else {
        const items = await fetchReaderSeries(props.id);
        if (generation !== attempt) return;
        works.set(items);
        loaded.set(true);
        emptySeries.set(items.length === 0);
        failed.set(items.length === 0);
      }
    } catch {
      if (generation === attempt) {
        if (!work) loaded.set(true);
        failed.set(true);
      }
    } finally {
      if (generation === attempt) {
        pending.set(false);
        loadingChapterId.set(null);
      }
    }
  };

  void load();

  const totalChapters = () => works().length;
  const activeIndex = () => {
    const id = activeChapterId();
    if (!id) return -1;
    return works().findIndex(item => item.id === id);
  };
  const progressLabel = () => {
    const total = totalChapters();
    if (pending() && total === 0) return "正在加载系列章节…";
    if (total === 0) return loaded() ? "暂无章节" : "准备加载";
    const idx = activeIndex();
    if (idx >= 0) {
      const pct = Math.round(((idx + 1) / total) * 100);
      return `阅读进度 ${idx + 1} / ${total} 章（${pct}%）`;
    }
    return `共 ${total} 章 · 请选择章节开始阅读`;
  };
  const loadingStatusLabel = () =>
    loadingChapterId() ? "正在准备所选章节原图…" : "正在加载系列章节列表…";
  const retryA11yLabel = () =>
    retryWork ? `重试打开章节：${retryWork.title}` : "重试加载系列章节";
  const showEmptyState = () =>
    loaded() && !pending() && emptySeries() && totalChapters() === 0;
  const showErrorState = () => failed() && !showEmptyState();

  return (
    <Overlay onCancel={props.onClose} style={{top: 0, bottom: 0, right: 0, left: 0}}>
      <View class="flex-1 flex-col" style={{backgroundColor: c().surface}}>
        <View
          class="flex-row items-center justify-between"
          style={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            columnGap: 12,
            backgroundColor: c().surfaceContainerLow,
            borderBottomWidth: 1,
            borderColor: c().outlineVariant,
          }}
        >
          <View class="flex-col" style={{flex: 1, minWidth: 0, rowGap: 2}}>
            <View class="flex-row items-center" style={{columnGap: 8}}>
              <Text style={{fontSize: 16, fontWeight: "700", color: c().onSurface}}>
                系列阅读
              </Text>
              <View
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 6,
                  backgroundColor: c().surfaceContainerHigh,
                }}
              >
                <Text style={{fontSize: 11, fontWeight: "600", color: c().onSurfaceVariant}}>
                  {`#${props.id}`}
                </Text>
              </View>
            </View>
            <Text style={{fontSize: 12, color: c().onSurfaceVariant}}>
              {progressLabel()}
            </Text>
          </View>
          <View
            accessibilityLabel={`${tr("common.close")}系列阅读浮层`}
            accessibilityState={{disabled: false}}
          >
            <Button variant="text" label={tr("common.close")} onPress={props.onClose} />
          </View>
        </View>

        {pending() ? (
          <View
            accessibilityLabel={loadingStatusLabel()}
            style={{
              paddingHorizontal: 16,
              paddingTop: 10,
              paddingBottom: 10,
              rowGap: 6,
              backgroundColor: c().surfaceContainerLow,
              borderBottomWidth: 1,
              borderColor: c().outlineVariant,
            }}
          >
            <LinearProgressIndicator />
            <Text style={{fontSize: 12, color: c().onSurfaceVariant}}>
              {loadingStatusLabel()}
            </Text>
          </View>
        ) : null}

        {showErrorState() ? (
          <View
            style={{
              margin: 16,
              padding: 14,
              borderRadius: 14,
              rowGap: 10,
              backgroundColor: c().surfaceContainer,
              borderWidth: 1,
              borderColor: c().error,
            }}
          >
            <Text style={{fontSize: 14, fontWeight: "600", color: c().error}}>
              {retryWork ? `章节打开失败：${retryWork.title}` : "系列加载失败"}
            </Text>
            <Text style={{fontSize: 12, color: c().onSurfaceVariant}}>
              {tr("detail.original_unavailable")}
            </Text>
            <View
              accessibilityLabel={retryA11yLabel()}
              accessibilityState={{busy: pending(), disabled: pending()}}
              style={{alignSelf: "flex-start"}}
            >
              <Button variant="tonal" label={tr("common.retry")} onPress={() => void load(retryWork)} />
            </View>
          </View>
        ) : null}

        {showEmptyState() ? (
          <View
            style={{
              margin: 16,
              padding: 20,
              borderRadius: 16,
              rowGap: 8,
              alignItems: "center",
              backgroundColor: c().surfaceContainerLow,
              borderWidth: 1,
              borderColor: c().outlineVariant,
            }}
          >
            <Text style={{fontSize: 15, fontWeight: "700", color: c().onSurface}}>
              暂无可阅读章节
            </Text>
            <Text style={{fontSize: 12, color: c().onSurfaceVariant, textAlign: "center"}}>
              该系列暂未返回章节内容，请稍后重试或关闭浮层返回作品列表。
            </Text>
            <View
              accessibilityLabel={retryA11yLabel()}
              accessibilityState={{busy: pending(), disabled: pending()}}
              style={{marginTop: 6}}
            >
              <Button variant="tonal" label={tr("common.retry")} onPress={() => void load()} />
            </View>
          </View>
        ) : null}

        <Scroll class="flex-1">
          <View class="flex-col" style={{padding: 12, rowGap: 8}}>
            {works().map((work, index) => {
              const isActive = activeChapterId() === work.id;
              const isChapterLoading = loadingChapterId() === work.id;
              const chapterPages = Math.max(1, Number(work.pageCount || work.pageUrls.length || 1));
              const statusText = isChapterLoading
                ? "正在打开…"
                : isActive
                  ? `上次打开 · ${chapterPages} 页`
                  : `${chapterPages} 页`;
              const statusA11y = isChapterLoading
                ? "，正在加载"
                : isActive
                  ? "，当前阅读进度"
                  : "";
              return (
                <View
                  role="button"
                  accessibilityLabel={`第 ${index + 1} / ${totalChapters()} 章：${work.title}${statusA11y}`}
                  accessibilityState={{
                    selected: isActive,
                    busy: isChapterLoading,
                    disabled: false,
                  }}
                  onPress={() => void load(work)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    columnGap: 12,
                    borderRadius: 12,
                    backgroundColor: isActive
                      ? c().secondaryContainer
                      : isChapterLoading
                        ? c().surfaceContainerHigh
                        : c().surfaceContainerLow,
                    borderWidth: 1,
                    borderColor: isActive || isChapterLoading ? c().primary : c().outlineVariant,
                    cursor: "pointer",
                  }}
                >
                  <View
                    style={{
                      minWidth: 32,
                      height: 28,
                      paddingHorizontal: 8,
                      borderRadius: 8,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: isActive ? c().primary : c().surfaceContainerHigh,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: isActive ? c().onPrimary : c().onSurfaceVariant,
                      }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </Text>
                  </View>
                  <View class="flex-col" style={{flex: 1, minWidth: 0, rowGap: 2}}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: isActive ? "700" : "500",
                        color: isActive ? c().onSecondaryContainer : c().onSurface,
                      }}
                    >
                      {work.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        color: isActive ? c().onSecondaryContainer : c().onSurfaceVariant,
                      }}
                    >
                      {statusText}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </Scroll>

        {launch() ? <PtiloReaderHost launch={launch()!} onClose={() => launch.set(null)} /> : null}
      </View>
    </Overlay>
  );
}
