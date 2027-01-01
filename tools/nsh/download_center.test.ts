// Pure Bun checks. No NSH or GPUI host and no access to user storage.
import { expect, mock, test } from "bun:test";
import { mapBooruPost, mapIllustSummary } from "../../nsh/workbench/src/ptiloBackendCodec";
import {
  breezeComicReaderLaunch,
  downloadReaderLaunch,
} from "../../nsh/workbench/src/ptilo/readerLaunch";
import type {
  CenterQuery,
  CenterTask,
} from "../../nsh/packages/venire-ui/src/components/downloads/centerContract";
let palette = { primary: "red", error: "error1", onError: "fg1" };
const calls: Record<string, unknown>[] = [];
let response: unknown = { items: [], pages: 1, matched: 0 };
let timelineInput: {id: string; ingestedAtMs: number | null}[] = [];
let timelineConfig: Record<string, unknown> = {};
let bucketIds = ["chapter","task"];
mock.module("venire-ptilo-native", () => ({
  PtiloTimelineFacade: {
    buildSections(raw: string, config: string) {
      timelineInput = JSON.parse(raw);
      timelineConfig = JSON.parse(config);
      return JSON.stringify({ok:true, data:[{bucketKey:"day:2027-01-01", itemIds:bucketIds}]});
    },
  },
  PtiloDownloadFacade: {
    async centerRequest(raw: string) {
      calls.push(JSON.parse(raw));
      return JSON.stringify({ ok: true, data: response });
    },
  },
}));
mock.module("../../nsh/workbench/src/rossiBackend", () => ({
  ensureRossiStorageInitialized: () => true,
}));
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n", () => ({ tr: (key: string) => key }));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_theme", () => ({
  useVenireExpressiveTheme: () => () => ({ colors: palette }),
}));
const { artworkRequest, centerPage, centerAction } =
  await import("../../nsh/workbench/src/downloadClient");
const { useDownloadScheme } =
  await import("../../nsh/packages/venire-ui/src/components/downloads/downloadTheme");
const query: CenterQuery = {
  source: "rossi",
  tab: "all",
  page: 0,
  grouping: "none",
  fileStatus: "all",
  status: "all",
  search: "",
};

test("download palette follows live custom seed and appearance", () => {
  const scheme = useDownloadScheme();
  expect(scheme().primary).toBe("red");
  palette = { primary: "blue", error: "error2", onError: "fg2" };
  expect(scheme().primary).toBe("blue");
  expect(scheme().onErrorContainer).toBe("fg2");
});
test("detail downloads the Pixiv work or original attachments, never a sample or cookies", () => {
  const pixiv = mapIllustSummary({ id: 43, title: "Book" }, "");
  expect(artworkRequest(pixiv)).toMatchObject({ sourceId: "pixiv", nativeId: "43" });
  const post = mapBooruPost(
    { id: "abc:07", previewUrl: "https://example.test/sample.jpg" },
    "site",
    "",
  );
  expect(artworkRequest(post)).toBeNull();
  const withFiles = mapBooruPost(
    {
      id: "abc:07",
      originalUrl: "https://example.test/a.png",
      attachments: [
        { url: "https://example.test/a.png" },
        { url: "https://example.test/b.mp4", kind: "video" },
      ],
      mediaHeaders: { Referer: "https://example.test/", Cookie: "private" },
    },
    "site",
    "",
  );
  const req = artworkRequest(withFiles);
  expect(req?.nativeId).toBe("abc:07");
  expect(req?.files).toHaveLength(2);
  expect(JSON.stringify(req)).not.toContain("private");
});
test("Rossi queue works without Pixiv and actions preserve opaque IDs", async () => {
  await centerPage(query, false);
  expect(calls.at(-1)).toMatchObject({ op: "page", ptilo: false, breeze: true });
  await centerAction("pause", query, false, {
    taskId: "rossi:abcd",
    isFromRossi: true,
  } as CenterTask);
  expect(calls.at(-1)).toEqual({ op: "control", action: "pause", id: "rossi:abcd" });
  await centerAction("clearCompleted", { ...query, source: "pixiv" }, true);
  expect(calls.at(-1)).toMatchObject({
    op: "clearCompleted",
    query: { source: "pixiv" },
    breeze: false,
  });
});
test("invalid snapshots and partial action failures reach the error surface", async () => {
  response = { items: [] };
  await expect(centerPage(query, true)).rejects.toThrow("downloads.unavailable");
  response = { errors: ["one failed"] };
  await expect(centerAction("resumeAll", query, true)).rejects.toThrow("one failed");
});
test("local reader accepts hashed Rossi files and rejects unfinished tasks", () => {
  const launch = breezeComicReaderLaunch({
    title: "B",
    pluginId: "site",
    comicId: "C",
    chapterId: "3",
    chapterTitle: "third",
    chapterOrder: 3,
    chapters: [],
    pages: ["/root/f_1/f_2/f_3/f_4"],
  });
  expect(launch?.source).toMatchObject({ kind: "breezeComic", chapterId: "3" });
  expect(
    downloadReaderLaunch({ title: "A", status: "paused", targetPath: "/tmp/1.jpg" }),
  ).toBeNull();
});

test("Freya native registry and Android root types survive the bridge", async () => {
  const { normalizeDownloadRootsSnapshot } =
    await import("../../nsh/workbench/src/downloadStorageAdapter");
  const data = normalizeDownloadRootsSnapshot({
    ok: true,
    data: {
      registry: {
        deliveryMode: "private_with_one_way_publish",
        androidUnifiedDownloads: true,
        roots: [
          { rootId: "a", location: "content://test", kind: "android_saf_tree", permissionOk: true },
        ],
      },
      androidMediaStoreTargets: { image: "Pictures/Freya" },
    },
  });
  expect(data?.roots[0].kind).toBe("androidSafTree");
  expect(data?.deliveryMode).toBe("private_with_one_way_publish");
  expect(data?.androidUnifiedDownloads).toBe(true);
  expect(data?.androidMediaStoreTargets.image).toBe("Pictures/Freya");
});

test("queue mutations wake idle views, reads and released observers stay quiet", async () => {
  const { SharedDownloadSiteRegistry } =
    await import("../../nsh/packages/venire-ui/src/components/downloads/shared_download_parity");
  const { downloadRequest } = await import("../../nsh/workbench/src/downloadClient");
  let changes = 0;
  const remove = SharedDownloadSiteRegistry.instance.onChanged(() => changes++);
  try {
    response = { items: [], pages: 1, matched: 0 };
    await centerPage(query, false);
    expect(changes).toBe(0);
    for (const op of ["submit", "submitNovel", "chapters", "exportNovels"])
      await downloadRequest({ op });
    expect(changes).toBe(4);
  } finally {
    remove();
  }
  await downloadRequest({ op: "submit" });
  expect(changes).toBe(4);
});

test("download timeline keeps task identities, local dates and native ordering", async () => {
  const {downloadTimeline} = await import("../../nsh/workbench/src/downloadTimeline");
  const date = new Date(2027,0,1,2,25,26,843);
  const task = {taskId:"task",updatedAt: date.getTime(),title:"private"} as CenterTask;
  const chapter = {...task, taskId:"chapter",isFromRossi:true};
  const groups = downloadTimeline([task,chapter],true);
  expect(timelineConfig).toMatchObject({axis:"ingestedAt", order:"ascending",granularity:"day"});
  expect(timelineInput[0]).toEqual({id:"task",ingestedAtMs:Date.UTC(2027,0,1,2,25,26,843)});
  expect(groups[0].label).toBe("2027-01-01");
  expect(groups[0].items[0]).toBe(chapter);
  bucketIds=["chapter"];
  expect(downloadTimeline([task,chapter],false)).toEqual([]);
  expect(timelineConfig.order).toBe("descending");
});
