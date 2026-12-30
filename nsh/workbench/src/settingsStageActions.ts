import { FileDialog } from "nsh/desktop";
import { readFile, writeFile } from "fs/promises";
import { StateFacade } from "venire-state-nshm";
import { BoardProfile, type BoardTransport } from "./widgetBoardBridge";
import { dispatchRpc, type RpcDispatcher } from "./ptiloBackend";

export function inspectBoardFile(document: unknown) {
  const result = JSON.parse(StateFacade.widgetBoard(JSON.stringify({ op: "inspect_snapshot", document })));
  if (!Number.isInteger(result.boards)) throw new Error(result.error ?? "Invalid board snapshot");
  return result.boards as number;
}

export async function checkOrSaveBoards(save: boolean, transport: BoardTransport) {
  const filters = [{ name: "JSON", extensions: ["json"] }];
  const path = save ? await FileDialog.saveFile({fileName: "Venire-Widgets.json", filters})
    : await FileDialog.openFile({filters});
  if (!path) return null;
  const document = save ? await transport.read() : JSON.parse(await readFile(path, "utf8"));
  const count = inspectBoardFile(document);
  if (save) await writeFile(path, JSON.stringify(document, null, 2));
  return count;
}

// Only the fixed example is sent, on explicit request. No artwork or profile data.
export async function translateStageExample(model: string, rpc: RpcDispatcher = dispatchRpc) {
  const {texts} = await rpc<{ texts: string[] }>("translation.translate", {
    provider: "index_translate", model, source: "ja", target: "zh-CN",
    texts: ["夏の夜の星空と海風を感じて。", "星空", "海風"],
  });
  if (!texts?.[0]) throw new Error("Empty translation");
  return texts;
}

export function stageActions() {
  const transport = BoardProfile();
  return {
    boardSnapshot: (save: boolean) => checkOrSaveBoards(save, transport),
    translateExample: (model: string) => translateStageExample(model),
  };
}

// A successful read only establishes access to this profile. It cannot prove
// access to the user's download folder or any Android special permission.
export async function probeBoardRead(transport: BoardTransport) {
  const raw = await transport.read();
  return inspectBoardFile(raw);
}
