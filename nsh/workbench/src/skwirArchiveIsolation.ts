/**
 * Thin TypeScript contract mirror for `core/venire_state_core/src/domain/skwir_archive_isolation.rs`
 * (`NSH-106`). Keeps NSH UI purely presentational with zero parallel business state.
 */

export interface ArchiveRawEntry {
  readonly entryPath: string;
  readonly sizeBytes?: number;
  readonly isDir?: boolean;
}

export interface ArchiveParsedPage {
  readonly index: number;
  readonly entryPath: string;
  readonly fileName: string;
  readonly ext: string;
  readonly sizeBytes: number;
}

export type SkwirBlockedInputKind =
  | "contextMenu"
  | "longPress"
  | "fileDrag"
  | "browserPress"
  | "searchEdit"
  | "scrollWheel"
  | "keyNav";

export interface SkwirInputIsolationView {
  readonly suspended: boolean;
  readonly allowBrowserPress: boolean;
  readonly allowContextMenu: boolean;
  readonly allowLongPress: boolean;
  readonly allowFileDrag: boolean;
  readonly allowScroll: boolean;
  readonly allowSearchEdit: boolean;
  readonly allowKeyNav: boolean;
  /** AC #3 invariant: floating expand FAB is permanently disabled. */
  readonly showSidebarExpandFab: false;
  /** AC #3 invariant: top-bar expand action only outside Reader when collapsed. */
  readonly showTopbarExpandAction: boolean;
}

const SUPPORTED_IMAGE_EXTS = new Set([
  "avif",
  "webp",
  "jpg",
  "jpeg",
  "png",
  "gif",
  "jxl",
  "bmp",
  "heic",
  "heif",
  "tif",
  "tiff",
]);

function normalizeSlashes(path: string): string {
  return path.replace(/\\/g, "/");
}

function basename(normalized: string): string {
  const idx = normalized.lastIndexOf("/");
  return idx >= 0 ? normalized.slice(idx + 1) : normalized;
}

function extLower(name: string): string | null {
  const idx = name.lastIndexOf(".");
  if (idx < 0 || idx === name.length - 1) return null;
  return name.slice(idx + 1).toLowerCase();
}

export function isIgnoredArchiveEntry(entry: ArchiveRawEntry): boolean {
  if (entry.isDir || !entry.entryPath || entry.entryPath.includes("\0")) {
    return true;
  }
  const norm = normalizeSlashes(entry.entryPath);
  const segs = norm.split("/");
  if (segs.some((seg) => seg === ".." || seg === "__MACOSX")) {
    return true;
  }
  const name = basename(norm);
  if (!name || name.startsWith("._")) return true;
  const lower = name.toLowerCase();
  return lower === ".ds_store" || lower === "thumbs.db" || lower === "desktop.ini";
}

export function naturalCompareArchivePath(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const ca = a.charCodeAt(i);
    const cb = b.charCodeAt(j);
    const aDigit = ca >= 48 && ca <= 57;
    const bDigit = cb >= 48 && cb <= 57;
    if (aDigit && bDigit) {
      const i0 = i;
      while (i < a.length && a.charCodeAt(i) >= 48 && a.charCodeAt(i) <= 57) i++;
      const j0 = j;
      while (j < b.length && b.charCodeAt(j) >= 48 && b.charCodeAt(j) <= 57) j++;
      const ad = a.slice(i0, i);
      const bd = b.slice(j0, j);
      const at = ad.replace(/^0+/, "");
      const bt = bd.replace(/^0+/, "");
      if (at.length !== bt.length) return at.length - bt.length;
      if (at !== bt) return at < bt ? -1 : 1;
      if (ad.length !== bd.length) return ad.length - bd.length;
    } else {
      const al = a[i]!.toLowerCase();
      const bl = b[j]!.toLowerCase();
      if (al !== bl) return al < bl ? -1 : 1;
      i++;
      j++;
    }
  }
  if (a.length !== b.length) return a.length - b.length;
  return a === b ? 0 : a < b ? -1 : 1;
}

export function parseArchivePages(rawEntries: readonly ArchiveRawEntry[]): readonly ArchiveParsedPage[] {
  const filtered: { entryPath: string; fileName: string; ext: string; sizeBytes: number }[] = [];
  for (const entry of rawEntries) {
    if (isIgnoredArchiveEntry(entry)) continue;
    const norm = normalizeSlashes(entry.entryPath);
    const fileName = basename(norm);
    const ext = extLower(fileName);
    if (!ext || !SUPPORTED_IMAGE_EXTS.has(ext)) continue;
    filtered.push({
      entryPath: norm,
      fileName,
      ext,
      sizeBytes: entry.sizeBytes ?? 0,
    });
  }
  filtered.sort((a, b) => naturalCompareArchivePath(a.entryPath, b.entryPath));
  return filtered.map((item, index) => ({
    index,
    ...item,
  }));
}

export function deriveSkwirInputIsolationView(params: {
  readonly readerActive: boolean;
  readonly sidebarSuspended: boolean;
  readonly sidebarCollapsed: boolean;
}): SkwirInputIsolationView {
  const suspended = params.readerActive || params.sidebarSuspended;
  const allow = !suspended;
  return {
    suspended,
    allowBrowserPress: allow,
    allowContextMenu: allow,
    allowLongPress: allow,
    allowFileDrag: allow,
    allowScroll: allow,
    allowSearchEdit: allow,
    allowKeyNav: allow,
    showSidebarExpandFab: false,
    showTopbarExpandAction: !params.readerActive && params.sidebarCollapsed,
  };
}
