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
  readonly chapters: readonly ComicChapterItem[];
  readonly lastReadChapterId?: string;
  readonly lastReadPageIndex?: number;
  readonly readChapterIds?: readonly string[];
  readonly downloadedChapterIds?: readonly string[];
  readonly onOpenChapter: (chapter: ComicChapterItem, pageIndex?: number) => void;
  readonly onBatchDownload?: (chapterIds: readonly string[]) => void;
  readonly onBatchMarkRead?: (chapterIds: readonly string[]) => void;
}

export function PtiloComicChaptersModule(props: PtiloComicChaptersModuleProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const descending = signal(false);
  // Only mount a small window of a long catalog. Selection spans windows.
  const windowSize = 8;
  const lastIndex = () => props.chapters.findIndex(ch => ch.chapterId === props.lastReadChapterId);
  const offset = signal(Math.floor(Math.max(0, lastIndex()) / windowSize) * windowSize);
  const selectMode = signal(false);
  const selectedIds = signal<readonly string[]>([]);

  const readSet = () => new Set(props.readChapterIds ?? []);
  const dlSet = () => new Set(props.downloadedChapterIds ?? []);

  const ordered = () => {
    const base = [...props.chapters];
    if (descending()) base.reverse();
    return base.slice(offset(), offset() + windowSize);
  };

  const resumeTarget = (): { chapter: ComicChapterItem; page: number; hasHistory: boolean } | null => {
    if (props.chapters.length === 0) return null;
    if (props.lastReadChapterId) {
      const found = props.chapters.find((ch) => ch.chapterId === props.lastReadChapterId);
      if (found) {
        return {
          chapter: found,
          page: Math.max(0, props.lastReadPageIndex ?? 0),
          hasHistory: true,
        };
      }
    }
    return { chapter: props.chapters[0], page: 0, hasHistory: false };
  };

  const toggleSelected = (chapterId: string) => {
    selectedIds.update((prev) =>
      prev.includes(chapterId) ? prev.filter((x) => x !== chapterId) : [...prev, chapterId],
    );
  };

  const resume = resumeTarget();

  return (
    <View
      testID="ptilo-comic-chapters-module"
      class="flex-col"
      style={{
        rowGap: 12,
        padding: 16,
        borderRadius: 20,
        backgroundColor: c().surfaceContainerLow,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between flex-wrap" style={{ rowGap: 8 }}>
        <View class="flex-row items-center" style={{ columnGap: 8 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: c().onSurface }}>
            章节与分卷
          </Text>
          <Text style={{ fontSize: 12, color: c().onSurfaceVariant }}>
            共 {props.chapters.length} 话
          </Text>
        </View>
        <View class="flex-row items-center" style={{ columnGap: 8 }}>
          <Button
            testID="comic-chapters-sort-btn"
            variant="text"
            size="small"
            label={descending() ? "倒序" : "正序"}
            onPress={() => { offset.set(0); descending.update((v) => !v); }}
          />
          <Button
            testID="comic-chapters-select-btn"
            variant="outlined"
            size="small"
            label={selectMode() ? "完成" : "多选"}
            onPress={() => {
              selectMode.update((v) => !v);
              selectedIds.set([]);
            }}
          />
        </View>
      </View>

      {resume ? (
        <Button
          testID="comic-continue-reading-btn"
          variant="filled"
          label={
            resume.hasHistory
              ? `继续阅读：${resume.chapter.title} · P.${resume.page + 1}`
              : `开始阅读：${resume.chapter.title}`
          }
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
            已选 {selectedIds().length} 话
          </Text>
          {props.onBatchDownload ? (
            <Button
              testID="comic-batch-download-btn"
              variant="tonal"
              size="small"
              label="批量下载"
              onPress={() => {
                props.onBatchDownload?.(selectedIds());
                selectMode.set(false);
                selectedIds.set([]);
              }}
            />
          ) : null}
          {props.onBatchMarkRead ? (
            <Button
              testID="comic-batch-read-btn"
              variant="outlined"
              size="small"
              label="标为已读"
              onPress={() => {
                props.onBatchMarkRead?.(selectedIds());
                selectMode.set(false);
                selectedIds.set([]);
              }}
            />
          ) : null}
        </View>
      ) : null}

      <View class="flex-row flex-wrap" style={{ columnGap: 8, rowGap: 8 }}>
        {ordered().map((ch) => {
          const isRead = readSet().has(ch.chapterId);
          const isDl = dlSet().has(ch.chapterId);
          const isLast = props.lastReadChapterId === ch.chapterId;
          const isSelected = selectedIds().includes(ch.chapterId);
          const badges = [
            isLast ? "续读" : "",
            isDl ? "离线" : "",
            isRead ? "已读" : "",
          ].filter(Boolean);
          const label = badges.length > 0 ? `${ch.title} · ${badges.join("/")}` : ch.title;
          return (
            <Chip
              testID={`comic-chapter-${ch.chapterId}`}
              label={label}
              selected={selectMode() ? isSelected : isLast}
              onPress={() => {
                if (selectMode()) toggleSelected(ch.chapterId);
                else props.onOpenChapter(ch, isLast ? props.lastReadPageIndex : 0);
              }}
            />
          );
        })}
      </View>
    </View>
  );
}
