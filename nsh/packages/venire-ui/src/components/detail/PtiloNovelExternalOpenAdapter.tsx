import { signal, Text, View } from "nsh";
import { Button, Menu, MenuItem, MenuSeparator, Tooltip } from "nsh/base";
import {
  type VenireDetailScheme,
  detailHexAlpha,
} from "./detail_tokens";
import { LaneBGlyph, type LaneBGlyphName } from "./DetailLaneBPrimitives";

/** Matches CMP & Dart `kPtiloExternalNovelProgramSettingKey`. */
export const K_PTILO_EXTERNAL_NOVEL_PROGRAM_SETTING_KEY =
  "ptiloExtensions.externalNovelProgram";

export interface PtiloNovelExternalItem {
  readonly id: string;
  readonly title: string;
  readonly artistName: string;
  readonly seriesTitle?: string | null;
}

export interface PtiloExternalOpenOutcome {
  readonly ok: boolean;
  readonly reason?: string | null;
}

export interface PtiloExternalOpenNotice {
  readonly title: string;
  readonly message?: string | null;
  readonly tone: "info" | "error";
}

export interface PtiloNovelBodyRead {
  readonly title: string;
  readonly authorName: string;
  readonly seriesTitle?: string | null;
  readonly text: string;
}

export interface PtiloExternalFileLaunchArgs {
  readonly fileName: string;
  readonly content: string;
  readonly mimeType: "text/plain";
  readonly programPath: string | null;
  readonly useChooser: boolean;
}

export type PtiloNovelExternalActionId =
  | "openDefault"
  | "openSavedProgram"
  | "pickProgram"
  | "clearProgram"
  | "openChooser"
  | "openWebDefault"
  | "openWebSavedProgram";

export interface PtiloNovelExternalMenuEntry {
  readonly id: PtiloNovelExternalActionId | "divider";
  readonly testID?: string;
  readonly label?: string;
  readonly icon?: LaneBGlyphName;
  readonly destructive?: boolean;
}

/** Exact port of `normalizePtiloNovelId` (`ptilo_novel_body_loader.dart:12-14`). */
export function normalizePtiloNovelId(novelId: string): string {
  const trimmed = novelId.trim();
  return trimmed.startsWith("novel:") ? trimmed.slice("novel:".length) : trimmed;
}

/** Exact port of `sanitizePtiloExternalFileName` (`ptilo_novel_external_open.dart:38-45`). */
export function sanitizePtiloExternalFileName(raw: string, fallback: string): string {
  const cleaned = raw
    .replace(/[\\/:*?"<>|\x00-\x1F]+/g, "_")
    .trim()
    .replace(/^\.+|\.+$/g, "");
  const effective = cleaned.length === 0 ? fallback : cleaned;
  return effective.length > 80 ? effective.slice(0, 80) : effective;
}

/** Exact port of `formatPtiloNovelExternalText` (`ptilo_novel_external_open.dart:48-66`). */
export function formatPtiloNovelExternalText(args: {
  readonly title: string;
  readonly authorName: string;
  readonly seriesTitle?: string | null;
  readonly body: string;
}): string {
  const lines: string[] = [args.title];
  const cleanAuthor = args.authorName.trim();
  if (cleanAuthor.length > 0) {
    lines.push(`作者：${cleanAuthor}`);
  }
  const cleanSeries = (args.seriesTitle ?? "").trim();
  if (cleanSeries.length > 0) {
    lines.push(`系列：${cleanSeries}`);
  }
  return `${lines.join("\n")}\n\n${args.body}`;
}

/** Exact port of `PtiloDownloadOpener.programDisplayName` (`ptilo_download_opener.dart:33-44`). */
export function programDisplayName(programPath: string): string {
  const trimmed = programPath.trim().replace(/[/\\]+$/g, "");
  if (trimmed.length === 0) return "";
  const segments = trimmed.split(/[/\\]/);
  const fileName = segments.length > 0 ? segments[segments.length - 1] : trimmed;
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".app") || lower.endsWith(".exe")) {
    const stripped = fileName.slice(0, fileName.length - 4);
    if (stripped.length > 0) return stripped;
  }
  return fileName;
}

/** Exact menu order & guards from `_PtiloNovelExternalOpenButtonState.build` (L340-L433). */
export function resolveNovelExternalMenuItems(args: {
  readonly supportsCustomProgram: boolean;
  readonly savedProgramPath: string;
}): readonly PtiloNovelExternalMenuEntry[] {
  const saved = args.savedProgramPath.trim();
  const savedName = saved.length > 0 ? programDisplayName(saved) : "";
  const entries: PtiloNovelExternalMenuEntry[] = [
    {
      id: "openDefault",
      testID: "ptilo_novel_external_open_default",
      label: "用系统默认程序打开小说",
      icon: "openExternal",
    },
  ];
  if (args.supportsCustomProgram) {
    if (saved.length > 0) {
      entries.push({
        id: "openSavedProgram",
        testID: "ptilo_novel_external_open_saved",
        label: `用指定程序打开 (${savedName})`,
        icon: "settings",
      });
    }
    entries.push({
      id: "pickProgram",
      testID: "ptilo_novel_external_pick_program",
      label: saved.length > 0 ? "更换指定程序并打开…" : "选择指定程序打开…",
      icon: "folder",
    });
    if (saved.length > 0) {
      entries.push({
        id: "clearProgram",
        testID: "ptilo_novel_external_clear_program",
        label: "清除已记住的指定程序",
        icon: "close",
        destructive: true,
      });
    }
  } else {
    entries.push({
      id: "openChooser",
      testID: "ptilo_novel_external_open_chooser",
      label: "选择其他程序打开小说…",
      icon: "folder",
    });
  }
  entries.push({ id: "divider" });
  entries.push({
    id: "openWebDefault",
    testID: "ptilo_novel_external_open_web",
    label: "在系统默认浏览器中打开原网页",
    icon: "globe",
  });
  if (args.supportsCustomProgram && saved.length > 0) {
    entries.push({
      id: "openWebSavedProgram",
      testID: "ptilo_novel_external_open_web_saved",
      label: `用指定程序打开原网页 (${savedName})`,
      icon: "globe",
    });
  }
  return entries;
}

/** Exact port of `openPtiloNovelWithSystem` (`ptilo_novel_external_open.dart:69-144`). */
export async function openPtiloNovelWithSystem(args: {
  readonly novelId: string;
  readonly title: string;
  readonly authorName: string;
  readonly seriesTitle?: string | null;
  readonly preloadedText?: string | null;
  readonly programPath?: string | null;
  readonly useChooser?: boolean;
  readonly ensureBody?: (novelId: string) => Promise<{
    readonly read: PtiloNovelBodyRead | null;
    readonly error?: string | null;
  }>;
  readonly fileLauncher: (
    args: PtiloExternalFileLaunchArgs,
  ) => Promise<PtiloExternalOpenOutcome>;
  readonly onNotify?: (notice: PtiloExternalOpenNotice) => void;
}): Promise<PtiloExternalOpenOutcome> {
  const rawId = normalizePtiloNovelId(args.novelId);
  let resolvedTitle = args.title.trim();
  let resolvedAuthor = args.authorName.trim();
  let resolvedSeries = (args.seriesTitle ?? "").trim() || null;
  let body = (args.preloadedText ?? "").trim();

  if (body.length === 0) {
    const res = args.ensureBody
      ? await args.ensureBody(rawId)
      : {
          read: null,
          error: "未接入正文读取接口，请先加载小说正文",
        };
    const read = res.read;
    if (read == null || read.text.trim().length === 0) {
      const reason = res.error ? `未能获取小说正文：${res.error}` : "未能获取小说正文";
      args.onNotify?.({
        title: "无法调用系统打开",
        message: reason,
        tone: "error",
      });
      return { ok: false, reason };
    }
    body = read.text;
    if (read.title.trim().length > 0) resolvedTitle = read.title.trim();
    if (read.authorName.trim().length > 0) resolvedAuthor = read.authorName.trim();
    if ((read.seriesTitle ?? "").trim().length > 0) {
      resolvedSeries = read.seriesTitle!.trim();
    }
  }

  const displayTitle = resolvedTitle.length > 0 ? resolvedTitle : `小说 #${rawId}`;
  const fullText = formatPtiloNovelExternalText({
    title: displayTitle,
    authorName: resolvedAuthor,
    seriesTitle: resolvedSeries,
    body,
  });
  const safeBase = sanitizePtiloExternalFileName(
    `${rawId}_${displayTitle}`,
    `novel_${rawId}`,
  );
  const outcome = await args.fileLauncher({
    fileName: `${safeBase}.txt`,
    content: fullText,
    mimeType: "text/plain",
    programPath: args.programPath?.trim() || null,
    useChooser: Boolean(args.useChooser),
  });
  if (!outcome.ok) {
    args.onNotify?.({
      title: "外部程序打开失败",
      message: outcome.reason ?? "未能打开小说文件",
      tone: "error",
    });
  }
  return outcome;
}

/**
 * Independent NSH adapter for `PtiloNovelExternalOpenButton`
 * (`vendor/ptilo/flutter/lib/features/detail/ptilo_novel_external_open.dart:197-455`).
 */
export function PtiloNovelExternalOpenButton(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly novel: () => PtiloNovelExternalItem;
  readonly supportsCustomProgram?: () => boolean;
  readonly savedProgramPath?: () => string | null | undefined;
  readonly preloadedText?: () => string | null | undefined;
  readonly disabled?: () => boolean;
  readonly ensureBody?: (novelId: string) => Promise<{
    readonly read: PtiloNovelBodyRead | null;
    readonly error?: string | null;
  }>;
  readonly fileLauncher: (
    args: PtiloExternalFileLaunchArgs,
  ) => Promise<PtiloExternalOpenOutcome>;
  readonly webLauncher?: (args: {
    readonly novel: PtiloNovelExternalItem;
    readonly programPath: string | null;
  }) => Promise<boolean>;
  readonly programPicker?: () => Promise<string | null>;
  readonly onSaveProgramPath?: (nextPath: string) => Promise<void> | void;
  readonly onNotify?: (notice: PtiloExternalOpenNotice) => void;
}) {
  const busy = signal(false);
  const localSavedProgram = signal<string | null>(null);
  const menuOpen = signal(false);

  const supportsCustom = () => props.supportsCustomProgram?.() ?? true;
  const savedPath = () => (localSavedProgram() ?? props.savedProgramPath?.() ?? "").trim();
  const isDisabled = () => busy() || Boolean(props.disabled?.());

  const saveProgramPath = async (nextPath: string) => {
    const trimmed = nextPath.trim();
    localSavedProgram.set(trimmed);
    await props.onSaveProgramPath?.(trimmed);
  };

  const runBusy = async (task: () => Promise<void>) => {
    if (busy() || Boolean(props.disabled?.())) return;
    busy.set(true);
    try {
      await task();
    } finally {
      busy.set(false);
    }
  };

  const openNovelFile = (opts?: { programPath?: string; useChooser?: boolean }) =>
    runBusy(async () => {
      const novel = props.novel();
      await openPtiloNovelWithSystem({
        novelId: novel.id,
        title: novel.title,
        authorName: novel.artistName,
        seriesTitle: novel.seriesTitle,
        preloadedText: props.preloadedText?.(),
        programPath: opts?.programPath ?? null,
        useChooser: Boolean(opts?.useChooser),
        ensureBody: props.ensureBody,
        fileLauncher: props.fileLauncher,
        onNotify: props.onNotify,
      });
    });

  const openNovelUrl = (programPath?: string) =>
    runBusy(async () => {
      if (!props.webLauncher) {
        props.onNotify?.({
          title: "无法在浏览器打开",
          message: "未接入网页打开能力，请在宿主中提供网页打开支持",
          tone: "error",
        });
        return;
      }
      const ok = await props.webLauncher({
        novel: props.novel(),
        programPath: programPath?.trim() || null,
      });
      if (!ok) {
        props.onNotify?.({
          title: "浏览器打开失败",
          message: "未能唤起外部浏览器打开原网页",
          tone: "error",
        });
      }
    });

  const handleAction = async (action: PtiloNovelExternalActionId) => {
    menuOpen.set(false);
    if (isDisabled()) return;
    switch (action) {
      case "openDefault":
        await openNovelFile();
        break;
      case "openSavedProgram": {
        const path = savedPath();
        if (path.length > 0) await openNovelFile({ programPath: path });
        break;
      }
      case "pickProgram": {
        if (!props.programPicker) {
          props.onNotify?.({
            title: "无法选择外部程序",
            message: "未接入程序选择能力，请在宿主中提供程序选择支持",
            tone: "error",
          });
          break;
        }
        const picked = await props.programPicker();
        if (picked != null && picked.trim().length > 0) {
          const clean = picked.trim();
          await saveProgramPath(clean);
          await openNovelFile({ programPath: clean });
        }
        break;
      }
      case "clearProgram":
        await saveProgramPath("");
        props.onNotify?.({ title: "已清除指定的外部程序", tone: "info" });
        break;
      case "openChooser":
        await openNovelFile({ useChooser: true });
        break;
      case "openWebDefault":
        await openNovelUrl();
        break;
      case "openWebSavedProgram": {
        const path = savedPath();
        if (path.length > 0) await openNovelUrl(path);
        break;
      }
    }
  };

  const menuEntries = () =>
    resolveNovelExternalMenuItems({
      supportsCustomProgram: supportsCustom(),
      savedProgramPath: savedPath(),
    });

  return (
    <Menu
      open={menuOpen()}
      presentation="popover"
      placement="bottom"
      align="end"
      offset={6}
      onOpenChange={(e) => {
        if (isDisabled() && e.open) return;
        menuOpen.set(e.open);
      }}
      popupStyle={{
        backgroundColor: props.scheme().surfaceContainerHigh,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.35),
        paddingVertical: 6,
        minWidth: 236,
        maxWidth: 320,
      }}
      trigger={
        <Button
          testID="ptilo_novel_external_open_btn"
          disabled={isDisabled()}
          busy={busy()}
          hasPopup={true}
          expanded={menuOpen()}
          accessibilityLabel="使用系统默认或指定程序打开"
          accessibilityState={{ disabled: isDisabled(), busy: busy(), expanded: menuOpen() }}
          tooltip={
            <Tooltip
              style={{
                backgroundColor: props.scheme().surfaceContainerHighest,
                borderRadius: 8,
                paddingHorizontal: 8,
                paddingVertical: 4,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  color: props.scheme().onSurface,
                }}
              >
                {"使用系统默认或指定程序打开"}
              </Text>
            </Tooltip>
          }
          style={{
            width: 40,
            height: 40,
            borderRadius: 16,
            backgroundColor: props.scheme().surfaceContainerHigh,
            alignItems: "center",
            justifyContent: "center",
            opacity: isDisabled() ? 0.56 : 1,
          }}
        >
          <If
            when={busy()}
            else={
              <LaneBGlyph
                name={() => "openExternal"}
                size={18}
                color={() => props.scheme().onSurfaceVariant}
              />
            }
          >
            <View testID="ptilo_novel_external_open_busy">
              <LaneBGlyph
                name={() => "spinner"}
                size={18}
                color={() => props.scheme().onSurfaceVariant}
              />
            </View>
          </If>
        </Button>
      }
    >
      <Each of={menuEntries()} key={(item) => item.id}>
        {(entry) => (
          <If
            when={entry().id === "divider"}
            else={
              <MenuItem
                testID={entry().testID}
                destructive={Boolean(entry().destructive)}
                accessibilityLabel={entry().label ?? ""}
                onSelect={() => {
                  const id = entry().id;
                  if (id !== "divider") {
                    void handleAction(id);
                  }
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  columnGap: 10,
                }}
                hoverStyle={{
                  backgroundColor: detailHexAlpha(props.scheme().onSurface, 0.08),
                }}
              >
                <LaneBGlyph
                  name={() => entry().icon ?? "openExternal"}
                  size={18}
                  color={() =>
                    entry().destructive ? props.scheme().error : props.scheme().onSurfaceVariant
                  }
                />
                <Text
                  style={{
                    textOverflow: "ellipsis",
                    fontSize: 13,
                    lineHeight: 18,
                    color: entry().destructive ? props.scheme().error : props.scheme().onSurface,
                    flexShrink: 1,
                    minWidth: 0,
                  }}
                >
                  {entry().label ?? ""}
                </Text>
              </MenuItem>
            }
          >
            <MenuSeparator
              style={{
                height: 1,
                backgroundColor: detailHexAlpha(props.scheme().outlineVariant, 0.35),
                marginVertical: 4,
              }}
            />
          </If>
        )}
      </Each>
    </Menu>
  );
}
