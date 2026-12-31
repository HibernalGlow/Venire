/**
 * Comic chapters & volume module for unified `PtiloImageDetailPage` (`NSH-93`).
 * Renders only when an artwork carries `chapters` (e.g., Rossi / Breeze comics).
 * Supports continue-reading CTA, ascending/descending order, read/offline badges,
 * and multi-select batch download / batch mark-read.
 */

import { tr } from "../../i18n/nsh_i18n";
import { signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface ComicChapterItem {
  readonly chapterId: string;
  readonly requestId?: string;
  readonly storageChapterId?: string;
  readonly extern?: Readonly<Record<string, unknown>>;
  readonly title: string;
  readonly order?: number;
  readonly volume?: string;
  readonly pageCount?: number;
  readonly updatedAt?: string;
}

export interface PtiloComicChaptersModuleProps {
  readonly compact?: boolean;
  readonly chapters: readonly ComicChapterItem[];
  readonly lastReadChapterId?: string;
  readonly lastReadPageIndex?: number;
  readonly readChapterIds?: readonly string[];
  readonly downloadedChapterIds?: readonly string[];
  readonly onOpenChapter: (chapter: ComicChapterItem, pageIndex?: number) => void;
  readonly selection?: import("nsh").Signal<boolean>;
  readonly onBatchDownload?: (chapterIds?: readonly string[]) => Promise<number>;
  readonly onBatchMarkRead?: (chapterIds: readonly string[]) => void;
}

export function PtiloComicChaptersModule(props: PtiloComicChaptersModuleProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const descending = signal(false);
  const expanded = signal(false);
  const single = props.chapters.length === 1;
  // Only mount a small window of a long catalog. Selection spans windows.
  const windowSize = 8;
  const lastIndex = props.lastReadChapterId ? props.chapters.findIndex(ch => ch.chapterId === props.lastReadChapterId) : -1;
  const offset = signal(Math.floor(Math.max(0, lastIndex) / windowSize) * windowSize);
  const selectMode = props.selection ?? signal(false);
  const submitting = signal(false);
  const feedback = signal("");
  const failed = signal(false);
  async function submit(ids?: readonly string[]) {
    if (!props.onBatchDownload || submitting()) return;
    submitting.set(true);
    feedback.set("");
    try {
      const count = await props.onBatchDownload(ids);
      failed.set(false);
      feedback.set(count ? tr("downloads.submitted", {count}) : tr("downloads.upToDate"));
      selectMode.set(false);
      selectedIds.set([]);
    } catch (error) {
      failed.set(true);
      feedback.set(error instanceof Error ? error.message : tr("downloads.partial"));
    } finally { submitting.set(false); }
  }
  const selectedIds = signal<readonly string[]>([]);

  const readSet = new Set(props.readChapterIds);
  const dlSet = new Set(props.downloadedChapterIds);

  const ordered = () => {
    if (!descending()) return props.chapters.slice(offset(), offset() + windowSize);
    const end = props.chapters.length - offset();
    return props.chapters.slice(Math.max(0, end - windowSize), end).reverse();
  };

  const resumeTarget = (): { chapter: ComicChapterItem; page: number; hasHistory: boolean } | null => {
    if (props.chapters.length === 0) return null;
    if (lastIndex >= 0) {
      return {
        chapter: props.chapters[lastIndex],
        page: Math.max(0, props.lastReadPageIndex ?? 0),
        hasHistory: true,
      };
    }
    return { chapter: props.chapters[0], page: 0, hasHistory: false };
  };

  const toggleSelected = (chapterId: string) => {
    selectedIds.update((prev) =>
      prev.includes(chapterId) ? prev.filter((x) => x !== chapterId) : [...prev, chapterId],
    );
  };

  const resume = resumeTarget();

  const catalog = () => !props.compact || expanded() || selectMode();
  const chapterLabel = (ch: ComicChapterItem, summary = false) => {
    const isRead = readSet.has(ch.chapterId);
    const isDl = dlSet.has(ch.chapterId);
    const isLast = props.lastReadChapterId === ch.chapterId;
    const badges = [
      isLast && !summary ? tr("rossi.chapter_resume") : "",
      isDl ? tr("rossi.chapter_offline") : "",
      isRead && !(isLast && summary) ? tr("rossi.chapter_read") : "",
    ].filter(Boolean);
    return badges.length > 0 ? `${ch.title} · ${badges.join("/")}` : ch.title;
  };
  const renderChapterChip = (ch: ComicChapterItem) => {
    const isSelected = selectedIds().includes(ch.chapterId);
    const isLast = props.lastReadChapterId === ch.chapterId;
    return (
      <Chip
        testID={`comic-chapter-${ch.chapterId}`}
        label={chapterLabel(ch)}
        selected={selectMode() ? isSelected : isLast}
        onPress={() => {
          if (selectMode()) toggleSelected(ch.chapterId);
          else props.onOpenChapter(ch, isLast ? props.lastReadPageIndex : 0);
        }}
      />
    );
  };

  const action = tr(resume?.hasHistory ? "rossi.continue_reading" : "rossi.start_reading");
  const chapter = resume?.hasHistory
    ? tr("rossi.chapter_page", {title: chapterLabel(resume.chapter, true), page: resume.page + 1})
    : resume ? chapterLabel(resume.chapter) : "";

  return (
    <View
      testID="ptilo-comic-chapters-module"
      class="flex-col"
      style={props.compact ? {rowGap: 8} : {
        rowGap: 10,
        padding: 14,
        borderRadius: 20,
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      {resume && props.compact ? (
        <View testID="comic-reading-row" class="flex-row items-center gap-2" style={{minWidth: 0}}>
          <Button testID="comic-continue-reading-btn" variant="filled" size="small"
            label={action} accessibilityLabel={action + " " + chapter}
            onPress={() => props.onOpenChapter(resume.chapter, resume.page)} />
          <Text class="flex-1 truncate text-xs" style={{minWidth: 0, color: c().onSurfaceVariant}}>
            {chapter}
          </Text>
          {single ? props.onBatchDownload ? (
            <Button testID="comic-download-single" size="small" variant="tonal" label={tr("detail.download")}
              loading={submitting()} onPress={() => void submit([resume.chapter.chapterId])} />
          ) : null : (
            <Button testID="comic-toggle-chapters" size="small" variant="tonal"
              label={catalog() ? tr("rossi.collapse_chapters") : tr("rossi.chapters_count", {count: props.chapters.length})}
              accessibilityState={{expanded: catalog()}}
              onPress={() => {
                expanded.set(!catalog());
                selectMode.set(false);
                selectedIds.set([]);
              }} />
          )}
        </View>
      ) : null}
      {feedback() ? <Text testID="comic-download-feedback" style={{fontSize:12,color:failed()?c().error:c().primary}}>
        {feedback()}
      </Text> : null}
      {catalog() ? <>
        <View class="flex-row items-center justify-between flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
          <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
              {tr("rossi.chapter_heading")}
            </Text>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              {tr("rossi.chapters_count", {count: props.chapters.length})}
            </Text>
            {props.chapters.length === 1 ? renderChapterChip(props.chapters[0]) : null}
          </View>
          <View class="flex-row items-center flex-wrap" style={{ columnGap: 6, rowGap: 6 }}>
            {props.onBatchDownload ? (
              <Button testID="comic-download-chapters" variant="tonal" size="small"
                label={tr("downloads.chapters")} disabled={submitting()}
                onPress={() => selectMode.update(open => !open)} />
            ) : null}
            {props.onBatchDownload && selectMode() ? (
              <Button testID="comic-download-missing" variant="outlined" size="small"
                label={tr("downloads.missing")} loading={submitting()} onPress={() => void submit()} />
            ) : null}
            {!single ? <Button
              testID="comic-chapters-sort-btn"
              variant="text"
              size="small"
              label={tr(descending() ? "rossi.chapter_desc" : "rossi.chapter_asc")}
              onPress={() => { offset.set(0); descending.update((v) => !v); }}
            /> : null}
            <Button
              testID="comic-chapters-select-btn"
              variant="outlined"
              size="small"
              label={tr(selectMode() ? "rossi.chapter_done" : "rossi.chapter_select")}
              onPress={() => {
                selectMode.update((v) => !v);
                selectedIds.set([]);
              }}
            />
          </View>
        </View>
        {resume && !props.compact ? (
          <Button
            testID="comic-continue-reading-btn"
            variant="filled"
            label={action + " " + chapter}
            onPress={() => props.onOpenChapter(resume.chapter, resume.page)}
          />
        ) : null}

        {props.chapters.length > windowSize ? (
          <View class="flex-row items-center justify-between">
            <Button testID="comic-chapters-prev" size="small" variant="text" label={tr("rossi.previous")}
              disabled={!offset()} onPress={() => offset.update(v => Math.max(0, v - windowSize))} />
            <Text style={{fontSize: 12, color: c().onSurfaceVariant}}>
              {offset() + 1}–{Math.min(offset() + windowSize, props.chapters.length)} / {props.chapters.length}
            </Text>
            <Button testID="comic-chapters-next" size="small" variant="text" label={tr("rossi.next")}
              disabled={offset() + windowSize >= props.chapters.length}
              onPress={() => offset.update(v => v + windowSize)} />
          </View>
        ) : null}
        {selectMode() && selectedIds().length > 0 ? (
          <View class="flex-row items-center flex-wrap" style={{ columnGap: 8, rowGap: 6 }}>
            <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
              {tr("rossi.chapter_selected", {count: selectedIds().length})}
            </Text>
            {props.onBatchDownload ? (
              <Button
                testID="comic-batch-download-btn"
                variant="tonal"
                size="small"
                label={tr("downloads.selected")}
                loading={submitting()}
                onPress={() => void submit(selectedIds())}
              />
            ) : null}
            {props.onBatchMarkRead ? (
              <Button
                testID="comic-batch-read-btn"
                variant="outlined"
                size="small"
                label={tr("rossi.chapter_mark")}
                onPress={() => {
                  props.onBatchMarkRead?.(selectedIds());
                  selectMode.set(false);
                  selectedIds.set([]);
                }}
              />
            ) : null}
          </View>
        ) : null}

        {props.chapters.length > 1 ? (
          <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
            {ordered().map(renderChapterChip)}
          </View>
        ) : null}
      </> : null}
    </View>
  );
}
