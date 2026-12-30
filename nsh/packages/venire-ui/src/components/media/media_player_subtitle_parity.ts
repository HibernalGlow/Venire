/**
 * 1:1 TypeScript parity port of `flutter/packages/venire_media_player/lib/src/subtitle/video_subtitle.dart`.
 * Zero DOM / Node dependencies; pure runtime-agnostic TS.
 */

import { extensionLower } from "./media_player_kind_parity";

// ===========================================================================
// 3. subtitle/video_subtitle.dart
// ===========================================================================

export const subtitleExtensions: readonly string[] = Object.freeze(["srt", "ass", "ssa", "vtt", "sub"]);

export class SubtitleCandidate {
  readonly path: string;
  readonly label: string;
  readonly language?: string | null;
  readonly format: string;
  constructor(init: { path: string; label: string; language?: string | null; format?: string }) {
    this.path = init.path; this.label = init.label;
    this.language = init.language ?? null; this.format = init.format ?? "srt";
  }
}

function basename(p: string): string {
  const i = Math.max(p.lastIndexOf("/"), p.lastIndexOf("\\"));
  return i >= 0 ? p.slice(i + 1) : p;
}
function dirname(p: string): string {
  const i = Math.max(p.lastIndexOf("/"), p.lastIndexOf("\\"));
  return i > 0 ? p.slice(0, i) : i === 0 ? "/" : ".";
}
function basenameWithoutExt(p: string): string {
  const b = basename(p);
  const dot = b.lastIndexOf(".");
  return dot > 0 ? b.slice(0, dot) : b;
}

export function matchSubtitleNames(args: {
  videoName: string; entryNames: readonly string[]; defaultLabel?: string; fallbackLabel?: string;
}): SubtitleCandidate[] {
  const defaultLabel = args.defaultLabel ?? "默认";
  const fallbackLabel = args.fallbackLabel ?? "字幕";
  const stem = basenameWithoutExt(args.videoName);
  const out: SubtitleCandidate[] = [];
  for (const name of args.entryNames) {
    const ext = extensionLower(name);
    if (!ext || !subtitleExtensions.includes(ext)) continue;
    const subStem = basenameWithoutExt(name);
    if (subStem === stem) { out.push(new SubtitleCandidate({ path: name, label: defaultLabel, format: ext })); continue; }
    if (!subStem.startsWith(stem)) continue;
    const tail = subStem.slice(stem.length);
    if (!/^[._\- ]/.test(tail)) continue;
    const language = tail.slice(1);
    out.push(new SubtitleCandidate({
      path: name, label: language || fallbackLabel, language: language || null, format: ext,
    }));
  }
  return out.sort((a, b) => a.label.localeCompare(b.label));
}

export async function discoverSidecarSubtitles(
  videoPath: string,
  options: { defaultLabel?: string; fallbackLabel?: string; listDirectory?: (dir: string) => Promise<string[]>; } = {},
): Promise<SubtitleCandidate[]> {
  if (!options.listDirectory) return [];
  const dir = dirname(videoPath);
  const names = await options.listDirectory(dir);
  return matchSubtitleNames({
    videoName: basename(videoPath), entryNames: names,
    defaultLabel: options.defaultLabel, fallbackLabel: options.fallbackLabel,
  }).map((c) => new SubtitleCandidate({
    path: `${dir === "/" ? "" : dir}/${c.path}`, label: c.label, language: c.language, format: c.format,
  }));
}

function vttTimestamp(ms: number): string {
  const pad = (v: number, w = 2): string => String(v).padStart(w, "0");
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}.${pad(ms % 1000, 3)}`;
}

function parseSubTimeMs(raw: string): number | null {
  const parts = raw.trim().replace(/,/g, ".").split(":");
  if (parts.length === 0 || parts.length > 3) return null;
  const secs: number[] = [];
  const fracs: number[] = [];
  for (const part of parts) {
    const split = part.split(".");
    if (split.length > 2) return null;
    const head = Number.parseInt(split[0].trim(), 10);
    if (!Number.isFinite(head) || !/^\d+$/.test(split[0].trim())) return null;
    secs.push(head);
    fracs.push(split.length === 1 || !split[1] ? 0 : Number.parseInt(split[1].padEnd(3, "0").slice(0, 3), 10) || 0);
  }
  const h = parts.length === 3 ? secs[0] : 0;
  const m = parts.length === 3 ? secs[1] : parts.length === 2 ? secs[0] : 0;
  return h * 3600000 + m * 60000 + secs[secs.length - 1] * 1000 + fracs[fracs.length - 1];
}

export function convertSubtitlesToWebVtt(
  source: string,
  options: { format: string; fps?: number },
): string {
  const format = options.format;
  if (format === "vtt") return source.trimStart().startsWith("WEBVTT") ? source : `WEBVTT\n\n${source}`;
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  let out = "WEBVTT\n\n";
  if (format === "sub") {
    const rate = !options.fps || options.fps <= 0 ? 23.976 : options.fps;
    const cue = /^\{(\d+)\}\{(\d+)\}(.*)$/;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const m = cue.exec(line);
      if (!m) continue;
      const startF = Number.parseInt(m[1], 10);
      const endF = Number.parseInt(m[2], 10);
      if (endF <= startF) continue;
      const text = m[3].replace(/^\{[^}]*\}/, "").split("|").map((s) => s.trim()).join("\n").trim();
      if (!text) continue;
      out += `${vttTimestamp(Math.round((startF * 1000) / rate))} --> ${vttTimestamp(Math.round((endF * 1000) / rate))}\n${text}\n\n`;
    }
    return out;
  }
  if (format === "ass" || format === "ssa") {
    for (const raw of lines) {
      if (!raw.startsWith("Dialogue:")) continue;
      const parts = raw.slice("Dialogue:".length).split(",");
      if (parts.length < 10) continue;
      const s = parseSubTimeMs(parts[1]);
      const e = parseSubTimeMs(parts[2]);
      if (s === null || e === null) continue;
      const cleaned = parts.slice(9).join(",").replace(/\\N/g, "\n").replace(/\\n/g, "\n").replace(/\{[^}]*\}/g, "").trim();
      if (cleaned) out += `${vttTimestamp(s)} --> ${vttTimestamp(e)}\n${cleaned}\n\n`;
    }
    return out;
  }
  const cueRe = /(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})/;
  for (let i = 0; i < lines.length; ) {
    const m = cueRe.exec(lines[i].trim());
    if (!m) { i++; continue; }
    const s = parseSubTimeMs(m[1]);
    const e = parseSubTimeMs(m[2]);
    if (s !== null && e !== null) out += `${vttTimestamp(s)} --> ${vttTimestamp(e)}\n`;
    i++;
    const text: string[] = [];
    while (i < lines.length && lines[i].trim()) { text.push(lines[i].trim()); i++; }
    if (text.length > 0) out += `${text.join("\n")}\n\n`;
  }
  return out;
}

export async function convertSubtitleFileForEngine(
  path: string,
  options: {
    format: string; fps?: number;
    readFile?: (p: string) => Promise<string>;
    writeTempFile?: (filename: string, content: string) => Promise<string>;
  },
): Promise<string | null> {
  if (options.format !== "sub") return path;
  if (!options.readFile || !options.writeTempFile) return null;
  try {
    const vtt = convertSubtitlesToWebVtt(await options.readFile(path), { format: options.format, fps: options.fps });
    if (!vtt.includes("-->")) return null;
    return await options.writeTempFile(`${basenameWithoutExt(path)}.vtt`, vtt);
  } catch { return null; }
}
