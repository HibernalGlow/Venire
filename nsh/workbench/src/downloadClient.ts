import { PtiloDownloadFacade } from "venire-ptilo-native";
import { SharedDownloadSiteRegistry } from "../../packages/venire-ui/src/components/downloads/shared_download_parity";
import { decodeReply, type LivePtiloArtwork } from "./ptiloBackendCodec";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type {
  CenterAction,
  CenterPage,
  CenterQuery,
  CenterRow,
} from "../../packages/venire-ui/src/components/downloads/centerContract";
import { ensureRossiStorageInitialized } from "./rossiBackend";

type Request = Record<string, unknown> & { op: string };
export async function downloadRequest<T>(request: Request): Promise<T> {
  const facade = PtiloDownloadFacade;
  if (!facade?.centerRequest) throw Error(tr("downloads.unavailable"));
  const notify = () => SharedDownloadSiteRegistry.instance.notifyQueueUpdated();
  const mutates = ["submit", "submitNovel", "chapters", "exportNovels", "retry"].includes(
    request.op,
  );
  const wake = mutates ? setTimeout(notify, 180) : undefined;
  try {
    const raw = await facade.centerRequest(JSON.stringify(request));
    return decodeReply<T>("download." + request.op, raw);
  } finally {
    if (mutates) {
      clearTimeout(wake);
      notify();
    }
  }
}

export function artworkRequest(art: LivePtiloArtwork): Request | null {
  if (art.sourceLabel === "Pixiv" && art.illustId > 0) {
    return {
      op: "submit",
      sourceId: "pixiv",
      nativeId: String(art.illustId),
      title: art.title,
      artist: art.artistName,
    };
  }
  const first = art.mediaItems?.[0];
  if (!first?.siteKey || !first.postId || !art.originalFileUrls?.length) return null;
  return {
    op: "submit",
    sourceId: first.siteKey,
    nativeId: first.postId,
    display: art.sourceLabel,
    title: art.title,
    files: art.mediaItems!.map((item) => ({
      url: item.src,
      video: item.kind === "video",
      referer: item.headers?.Referer ?? item.headers?.referer,
    })),
  };
}

function endpoints(query: CenterQuery, ptilo: boolean) {
  const breeze = (!query.source || query.source === "rossi") && ensureRossiStorageInitialized();
  if ((!ptilo && !breeze) || (query.source === "rossi" && !breeze))
    throw Error(tr("downloads.unavailable"));
  return { query, ptilo, breeze };
}
export async function centerPage(query: CenterQuery, connected: boolean) {
  const result = await downloadRequest<CenterPage>({ op: "page", ...endpoints(query, connected) });
  if (
    !Array.isArray(result?.items) ||
    !Number.isInteger(result.pages) ||
    !Number.isInteger(result.matched)
  ) {
    throw Error(tr("downloads.unavailable"));
  }
  return result;
}
export async function centerAction(
  op: CenterAction,
  query: CenterQuery,
  connected: boolean,
  row?: CenterRow,
) {
  if (row && "isFromRossi" in row && row.isFromRossi) {
    return downloadRequest({ op: "control", action: op, id: row.taskId });
  }
  const response = await downloadRequest<{ errors?: string[] }>({
    op,
    id: row?.taskId,
    ...endpoints(query, connected),
  });
  if (response?.errors?.length) throw Error(response.errors[0]);
}
