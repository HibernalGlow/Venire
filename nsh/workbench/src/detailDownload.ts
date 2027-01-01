import {cleanup, computed, effect, signal, untracked} from "nsh";
import {revealPath} from "nsh/desktop";
import {artworkRequest, downloadRequest} from "./downloadClient";
import {SharedDownloadSiteRegistry} from "../../packages/venire-ui/src/components/downloads/shared_download_parity";
import type {PtiloDetailViewHostProps} from "./detailViewHostProps";
import type {DownloadFeedback, DownloadSnapshot} from "../../packages/venire-ui/src/components/detail/ptilo_detail_download_feedback";
import {tr} from "../../packages/venire-ui/src/i18n/nsh_i18n";

// Transport lifetime belongs to the mounted panel. The native side projects
// one task. Never send the full download queue through NSH.
export function observeDetailDownload(props:PtiloDetailViewHostProps): DownloadFeedback {
  const task = signal<DownloadSnapshot|null>(null);
  const inspector = props.inspector;
  const receipt = () => inspector?.download() ?? "idle";
  const identity = computed(() => {
    const art = props.artwork();
    if (!art || !inspector?.canDownload() || props.backendReady?.() === false) return "";
    const req = artworkRequest(art);
    return req ? JSON.stringify({op:"artworkStatus",sourceId:req.sourceId,nativeId:req.nativeId}) : "";
  });
  effect(() => {
    const key = identity();
    task.set(null);
    if (!key) return;
    const request = JSON.parse(key);
    let disposed = false, busy = false, again = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = async () => {
      if (disposed) return;
      clearTimeout(timer);
      if (busy) { again = true; return; }
      busy = true;
      try {
        const next = await downloadRequest<DownloadSnapshot|null>(request);
        if (!disposed && !again) task.set(next);
      } catch {
        // A missing task service must not invalidate a real submit receipt.
      } finally {
        busy = false;
        if (!disposed) {
          if (again) { again = false; void refresh(); }
          else if (untracked(receipt) === "pending" || untracked(task)?.state === "pending")
            timer = setTimeout(refresh, 850);
        }
      }
    };
    const stop = SharedDownloadSiteRegistry.instance.onChanged(refresh);
    cleanup(() => {disposed = true; clearTimeout(timer); stop();});
    effect(() => {receipt(); void refresh();});
  });
  const state = computed(() => receipt() === "pending" ? "pending" : task()?.state ?? receipt());
  return {
    state, task,
    reveal: async path => {
      try { await revealPath(path); }
      catch { if (task()?.outputPath === path) inspector?.actionError.set(tr("detail.action_failed")); }
    },
  };
}
