/**
 * Typed client bridging NSH TSX screens to Venire's embedded `wulfperl` + `skwir`
 * native Rust module (`venire-wulfperl-native`).
 */

import { WulfperlBridge } from "venire-wulfperl-native";

export interface WulfperlStatusInfo {
  readonly ok: boolean;
  readonly available: boolean;
  readonly engine: string;
  readonly demoArchivePath?: string | null;
  readonly cacheDir?: string;
  readonly skwirEnabled: boolean;
  readonly error?: string;
}

export interface WulfperlRootLocation {
  readonly label: string;
  readonly path: string;
  readonly kind: "archive" | "folder";
}

export interface SkwirDisplayTag {
  readonly raw: string;
  readonly text: string;
  readonly short: string;
  readonly inSidecar: boolean;
}

export interface WulfperlFileEntry {
  readonly path: string;
  readonly name: string;
  readonly isDir: boolean;
  readonly isArchive: boolean;
  readonly isImage: boolean;
  readonly isVideo: boolean;
  readonly isAudio: boolean;
  readonly size: number;
  readonly modifiedSecs: number;
  readonly hasChildren: boolean;
  readonly previewUri?: string | null;
  readonly tags: readonly SkwirDisplayTag[];
}

export interface WulfperlDirectoryResult {
  readonly path: string;
  readonly parentPath?: string | null;
  readonly entries: readonly WulfperlFileEntry[];
}

export interface SkwirTagFacet {
  readonly raw: string;
  readonly text: string;
  readonly short: string;
  readonly count: number;
}

export interface SkwirTagIndexResult {
  readonly root: string;
  readonly indexedEntries: number;
  readonly totalFiles: number;
  readonly uniqueTags: number;
  readonly source: string;
  readonly hasFulltext: boolean;
  readonly facets: readonly SkwirTagFacet[];
}

export interface WulfperlPageItem {
  readonly index: number;
  readonly name: string;
  readonly size: number;
}

export interface WulfperlSourceInfo {
  readonly path: string;
  readonly name: string;
  readonly kind: string;
  readonly pageCount: number;
  readonly totalBytes: number;
  readonly pages: readonly WulfperlPageItem[];
  readonly tags: readonly SkwirDisplayTag[];
}

export interface WulfperlRenderedPage {
  readonly uri: string;
  readonly width: number;
  readonly height: number;
  readonly pageName: string;
  readonly pageIndex: number;
  readonly pageCount: number;
}

function formatWulfperlError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message.trim();
  }
  if (typeof err === "string" && err.trim().length > 0) {
    return err.trim();
  }
  return fallback;
}

function parseJson<T extends { ok?: boolean; message?: string }>(
  opLabel: string,
  raw: string,
): T {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    throw new Error(`Wulfperl ${opLabel} 返回内容为空`);
  }
  let parsed: T;
  try {
    parsed = JSON.parse(raw) as T;
  } catch {
    throw new Error(`Wulfperl ${opLabel} 返回数据格式无效（JSON 解析失败）`);
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error(`Wulfperl ${opLabel} 返回数据结构无效`);
  }
  if (parsed.ok === false) {
    const msg = typeof parsed.message === "string" ? parsed.message.trim() : "";
    throw new Error(msg || `Wulfperl ${opLabel} 失败`);
  }
  return parsed;
}

export function getWulfperlStatus(): WulfperlStatusInfo {
  if (typeof WulfperlBridge?.backendStatus !== "function") {
    return {
      ok: false,
      available: false,
      engine: "unavailable",
      skwirEnabled: false,
      error: "当前原生绑定不支持 Wulfperl 后端状态查询",
    };
  }
  try {
    const raw = WulfperlBridge.backendStatus();
    if (typeof raw !== "string" || raw.trim().length === 0) {
      return {
        ok: false,
        available: false,
        engine: "unavailable",
        skwirEnabled: false,
        error: "Wulfperl 后端状态返回内容为空",
      };
    }
    const parsed = JSON.parse(raw) as Partial<WulfperlStatusInfo>;
    return {
      ok: Boolean(parsed?.ok),
      available: Boolean(parsed?.available),
      engine: parsed?.engine ?? "wulfperl+skwir",
      demoArchivePath: parsed?.demoArchivePath ?? null,
      cacheDir: parsed?.cacheDir,
      skwirEnabled: Boolean(parsed?.skwirEnabled),
    };
  } catch (err) {
    return {
      ok: false,
      available: false,
      engine: "unavailable",
      skwirEnabled: false,
      error: formatWulfperlError(err, "获取 Wulfperl 后端状态失败"),
    };
  }
}

export async function fetchAvailableRoots(): Promise<readonly WulfperlRootLocation[]> {
  const raw = await WulfperlBridge.availableRoots();
  const parsed = parseJson<{ ok: boolean; roots?: WulfperlRootLocation[] }>(
    "获取可用目录",
    raw,
  );
  return Array.isArray(parsed.roots) ? parsed.roots : [];
}

export async function listLocalDirectory(
  path: string,
  showHidden = false,
): Promise<WulfperlDirectoryResult> {
  const cleanPath = typeof path === "string" ? path.trim() : "";
  if (!cleanPath) {
    throw new Error("目录路径不能为空");
  }
  const raw = await WulfperlBridge.listDirectory(cleanPath, Boolean(showHidden));
  const parsed = parseJson<{ ok: boolean } & WulfperlDirectoryResult>(
    "读取目录内容",
    raw,
  );
  return {
    path: parsed.path ?? cleanPath,
    parentPath: parsed.parentPath ?? null,
    entries: Array.isArray(parsed.entries) ? parsed.entries : [],
  };
}

export async function fetchSkwirTagIndex(
  root: string,
  query = "",
  limit = 24,
): Promise<SkwirTagIndexResult> {
  const cleanRoot = typeof root === "string" ? root.trim() : "";
  if (!cleanRoot) {
    throw new Error("标签索引根目录不能为空");
  }
  const safeQuery = typeof query === "string" ? query : "";
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 24;
  const raw = await WulfperlBridge.tagIndex(cleanRoot, safeQuery, safeLimit);
  const parsed = parseJson<{ ok: boolean } & SkwirTagIndexResult>("读取标签索引", raw);
  return {
    root: parsed.root ?? cleanRoot,
    indexedEntries: Number(parsed.indexedEntries ?? 0),
    totalFiles: Number(parsed.totalFiles ?? 0),
    uniqueTags: Number(parsed.uniqueTags ?? 0),
    source: parsed.source || "scan",
    hasFulltext: Boolean(parsed.hasFulltext),
    facets: Array.isArray(parsed.facets) ? parsed.facets : [],
  };
}

export async function editLocalTag(
  path: string,
  tag: string,
  add: boolean,
): Promise<readonly SkwirDisplayTag[]> {
  const cleanPath = typeof path === "string" ? path.trim() : "";
  const cleanTag = typeof tag === "string" ? tag.trim() : "";
  if (!cleanPath) {
    throw new Error("文件路径不能为空");
  }
  if (!cleanTag) {
    throw new Error("标签内容不能为空");
  }
  const raw = await WulfperlBridge.editTag(cleanPath, cleanTag, Boolean(add));
  const parsed = parseJson<{ ok: boolean; tags?: SkwirDisplayTag[] }>("编辑文件标签", raw);
  return Array.isArray(parsed.tags) ? parsed.tags : [];
}

export async function openWulfperlSource(path: string): Promise<WulfperlSourceInfo> {
  const cleanPath = typeof path === "string" ? path.trim() : "";
  if (!cleanPath) {
    throw new Error("媒体源路径不能为空");
  }
  const raw = await WulfperlBridge.openSource(cleanPath);
  const parsed = parseJson<{ ok: boolean } & WulfperlSourceInfo>("打开媒体源", raw);
  return {
    path: parsed.path ?? cleanPath,
    name: parsed.name ?? "",
    kind: parsed.kind ?? "",
    pageCount: Number(parsed.pageCount ?? 0),
    totalBytes: Number(parsed.totalBytes ?? 0),
    pages: Array.isArray(parsed.pages) ? parsed.pages : [],
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
  };
}

export async function renderWulfperlPage(
  path: string,
  pageIndex: number,
  maxWidth = 1600,
): Promise<WulfperlRenderedPage> {
  const cleanPath = typeof path === "string" ? path.trim() : "";
  if (!cleanPath) {
    throw new Error("媒体源路径不能为空");
  }
  const safePageIndex = Number.isFinite(pageIndex) ? Math.max(0, Math.floor(pageIndex)) : 0;
  const safeMaxWidth = Number.isFinite(maxWidth) ? Math.max(64, Math.floor(maxWidth)) : 1600;
  const raw = await WulfperlBridge.renderPage(cleanPath, safePageIndex, safeMaxWidth);
  return parseJson<{ ok: boolean } & WulfperlRenderedPage>("渲染页面", raw);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
