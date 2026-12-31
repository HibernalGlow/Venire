import { cleanup, signal, untracked, View } from "nsh";
import { Button, Icon } from "nsh-m3";
import { DOWNLOAD } from "nsh-m3/icons/rounded";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import {
  Tree_showPtiloNovelMergeStudioSheet as NovelStudio,
  type PtiloNovelMergeEntry,
  type PtiloNovelDownloadStudioProps,
} from "../../packages/reader-kit/src/reader/ptilo_novel_download_studio";
import { downloadRequest } from "./downloadClient";

interface NovelPage {
  items: PtiloNovelMergeEntry[];
  total: number;
  count: number;
  page: number;
  pages: number;
}

export function NovelDownloadButton(props: { novelId: number; title: string }) {
  const state = signal<"idle" | "saving" | "done" | "failed">("idle");
  let live = true;
  cleanup(() => {
    live = false;
  });
  async function submit() {
    if (state() === "saving") return;
    state.set("saving");
    try {
      await downloadRequest({ op: "submitNovel", novelId: props.novelId, title: props.title });
      if (live) state.set("done");
    } catch {
      if (live) state.set("failed");
    }
  }
  return (
    <Button
      testID="download-novel"
      variant="tonal"
      loading={state() === "saving"}
      leadingIcon={<Icon source={DOWNLOAD} size={18} />}
      label={tr(
        state() === "done"
          ? "downloads.done"
          : state() === "failed"
            ? "downloads.retry"
            : "detail.download",
      )}
      onPress={() => void submit()}
    />
  );
}

export function DownloadNovelExport(props: {
  close: () => void;
  refresh?: () => void;
  seriesId?: number;
  title?: string;
}) {
  const result = signal<NovelPage>({ items: [], total: 0, count: 0, page: 0, pages: 1 });
  const busy = signal(false);
  const message = signal("");
  const selection = signal({
    page: 0,
    ascending: false,
    excludedByDefault: false,
    toggles: [] as string[],
  });
  let live = true;
  cleanup(() => {
    live = false;
  });
  async function load(patch: Partial<ReturnType<typeof selection>> = {}) {
    if (busy()) return;
    const request = { ...selection(), ...patch };
    busy.set(true);
    message.set("");
    try {
      const data = await downloadRequest<NovelPage>({
        op: "novelPage",
        seriesId: props.seriesId,
        selection: request,
      });
      if (live) {
        selection.set({ ...request, page: data.page });
        result.set(data);
      }
    } catch (e) {
      if (live) message.set(String(e));
    } finally {
      if (live) busy.set(false);
    }
  }
  const start: NonNullable<PtiloNovelDownloadStudioProps["onStartMerge"]> = async (options) => {
    if (busy() || !result().count) return;
    busy.set(true);
    message.set("");
    try {
      const data = await downloadRequest<{ count: number; failed: number; path?: string }>({
        op: "exportNovels",
        seriesId: props.seriesId,
        selection: selection(),
        mode: options.mode === "separate" ? "individual" : "merge",
        format: options.format,
        skipFailed: options.skipFailed,
        outputTitle: options.outputTitle || props.title,
        outputFolder: options.outputFolder,
      });
      if (live)
        message.set(
          tr("downloads.exported", { count: data.count, failed: data.failed }) +
            (data.path ? " · " + data.path : ""),
        );
    } catch (e) {
      if (live) message.set(String(e));
    } finally {
      if (live) {
        busy.set(false);
        props.refresh?.();
      }
    }
  };
  untracked(() => void load());
  return (
    <View style={{ height: props.seriesId ? "100%" : 540, width: "100%" }}>
      <NovelStudio
        title={props.title}
        onClose={props.close}
        onRefresh={() => void load()}
        onStartMerge={start}
        statusMessage={message()}
        busy={busy()}
        entries={result().items}
        initialSkipFailed={false}
        viewport={{
          count: result().count,
          total: result().total,
          page: result().page,
          pages: result().pages,
          ascending: selection().ascending,
          onPage: (page) => void load({ page }),
          onSort: () => void load({ ascending: !selection().ascending, page: 0 }),
          onSelectAll: (all) => void load({ excludedByDefault: !all, toggles: [] }),
          onToggle: (id) => {
            const toggles = new Set(selection().toggles);
            if (!toggles.delete(id)) toggles.add(id);
            void load({ toggles: [...toggles] });
          },
        }}
      />
    </View>
  );
}
