import { Storage } from "nsh";
import { expect, test } from "nsh/test";
import { restoreReaderProgress } from "./src/ptilo/readerLaunch";

test("NSH Storage restores the last Crux projection on an immediate reopen", async () => {
  const launch = {title: "test", source: {kind: "local" as const, path: "/nsh86-contract.cbz"}};
  const key = "rossi.reader.v1:" + launch.source.path;
  const view = {key: launch.source.path, page: 0, bookmarks: [] as number[]};
  let read: string | undefined;
  const bridge = {
    dispatch(json: string) {
      const {payload} = JSON.parse(json);
      if (payload.action === "open") read = payload.restored;
      return '{"ok":true}';
    },
    getViewModel: () => JSON.stringify({data:{reader_progress:view}}),
  };
  await Storage.removeItem(key);
  try {
    let firstOpen = true;
    const first = await restoreReaderProgress(bridge, launch, Storage, () => firstOpen);
    expect(read).toBe(undefined);
    view.page = 3;
    first!.setPage(3);
    view.bookmarks = [3];
    first!.toggle(3);
    const saved = JSON.stringify(view);
    firstOpen = false;
    view.page = 1;
    first!.setPage(1);
    await restoreReaderProgress(bridge, launch, Storage, () => true);
    expect(read).toBe(saved);
    expect(await Storage.getItem(key)).toBe(saved);
  } finally {
    await Storage.removeItem(key);
  }
});
