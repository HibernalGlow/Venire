import { expect, open, test } from "nsh/test";
import {
  K_PTILO_EXTERNAL_NOVEL_PROGRAM_SETTING_KEY,
  formatPtiloNovelExternalText,
  normalizePtiloNovelId,
  openPtiloNovelWithSystem,
  programDisplayName,
  resolveNovelExternalMenuItems,
  sanitizePtiloExternalFileName,
} from "../../../../packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter";

const desktop = { platform: "macos", width: 840, height: 640 } as const;

test("novel external open pure helpers match Dart rules", () => {
  expect(K_PTILO_EXTERNAL_NOVEL_PROGRAM_SETTING_KEY).toBe(
    "ptiloExtensions.externalNovelProgram",
  );
  expect(normalizePtiloNovelId("novel:8801")).toBe("8801");
  expect(normalizePtiloNovelId("  29780277 ")).toBe("29780277");
  expect(sanitizePtiloExternalFileName('  ../a:b*c?"<>|\\d.\n ', "novel_1")).toBe(
    "_a_b_c_d._",
  );
  expect(sanitizePtiloExternalFileName("......", "novel_fallback")).toBe(
    "novel_fallback",
  );
  // Matches Dart exact order: trim() before stripping leading/trailing dots.
  expect(sanitizePtiloExternalFileName("...   ...", "novel_fallback")).toBe("   ");
  expect(sanitizePtiloExternalFileName("x".repeat(120), "fb").length).toBe(80);
  expect(programDisplayName("/Applications/TextEdit.app/")).toBe("TextEdit");
  expect(programDisplayName("C:\\Apps\\Reader.EXE\\")).toBe("Reader");
  expect(programDisplayName("   ")).toBe("");
  expect(programDisplayName(".app")).toBe(".app");

  expect(
    formatPtiloNovelExternalText({
      title: "防波堤夜话",
      authorName: " 灯塔作者 ",
      seriesTitle: " 防波堤物语 ",
      body: "海风吹过旧堤岸。",
    }),
  ).toBe("防波堤夜话\n作者：灯塔作者\n系列：防波堤物语\n\n海风吹过旧堤岸。");

  expect(
    formatPtiloNovelExternalText({
      title: "无作者",
      authorName: "   ",
      seriesTitle: null,
      body: "正文",
    }),
  ).toBe("无作者\n\n正文");

  const desktopEmpty = resolveNovelExternalMenuItems({
    supportsCustomProgram: true,
    savedProgramPath: "  ",
  });
  expect(desktopEmpty.map((i) => i.id)).toEqual([
    "openDefault",
    "pickProgram",
    "divider",
    "openWebDefault",
  ]);
  const desktopSaved = resolveNovelExternalMenuItems({
    supportsCustomProgram: true,
    savedProgramPath: "/Applications/TextEdit.app",
  });
  expect(desktopSaved.map((i) => i.id)).toEqual([
    "openDefault",
    "openSavedProgram",
    "pickProgram",
    "clearProgram",
    "divider",
    "openWebDefault",
    "openWebSavedProgram",
  ]);
  expect(desktopSaved[1]?.label).toBe("用指定程序打开 (TextEdit)");
  expect(desktopSaved[3]?.destructive).toBe(true);
  const mobile = resolveNovelExternalMenuItems({
    supportsCustomProgram: false,
    savedProgramPath: "/Applications/TextEdit.app",
  });
  expect(mobile.map((i) => i.id)).toEqual([
    "openDefault",
    "openChooser",
    "divider",
    "openWebDefault",
  ]);
});

test("openPtiloNovelWithSystem handles missing body, fallback title, and error notices", async () => {
  const notices: string[] = [];
  const calls: string[] = [];
  const emptyRes = await openPtiloNovelWithSystem({
    novelId: "novel:99",
    title: "",
    authorName: "",
    ensureBody: async () => ({ read: null, error: "离线无正文" }),
    fileLauncher: async () => {
      calls.push("should_not_run");
      return { ok: true };
    },
    onNotify: (n) => notices.push(`${n.tone}:${n.title}:${n.message ?? ""}`),
  });
  expect(emptyRes.ok).toBe(false);
  expect(calls.length).toBe(0);
  expect(notices[0]).toBe("error:无法调用系统打开:未能获取小说正文：离线无正文");

  const okRes = await openPtiloNovelWithSystem({
    novelId: "novel:7",
    title: "",
    authorName: "",
    preloadedText: "正文内容",
    fileLauncher: async (args) => {
      calls.push(`${args.fileName}|${args.content}`);
      return { ok: false, reason: "权限不足" };
    },
    onNotify: (n) => notices.push(`${n.tone}:${n.title}:${n.message ?? ""}`),
  });
  expect(okRes.ok).toBe(false);
  expect(calls[0]).toBe("7_小说 #7.txt|小说 #7\n\n正文内容");
  expect(notices[1]).toBe("error:外部程序打开失败:权限不足");
});

test("novel external open menu covers desktop, pick/cancel/clear, mobile chooser, disabled, and single-shot busy guard", async () => {
  const app = await open("./App.tsx", desktop);
  await app.press("id:ptilo_novel_external_open_btn");
  await app.waitFor("用系统默认程序打开小说");
  await app.press("id:ptilo_novel_external_open_default");
  await app.waitFor("8801_防波堤夜话.txt|text/plain|DEFAULT|DIRECT");
  expect(app.texts("id:ext_launch_count")).toEqual(["1"]);

  // Cancel picker -> no save, no open
  await app.press("id:set_picker_cancel");
  await app.press("id:ptilo_novel_external_open_btn");
  await app.waitFor("选择指定程序打开…");
  await app.press("id:ptilo_novel_external_pick_program");
  await app.wait(100);
  expect(app.texts("id:ext_launch_count")).toEqual(["1"]);
  expect(app.texts("id:ext_saved")).toEqual([""]);

  // Reload fresh for pick + save + clear
  const app2 = await open("./App.tsx", desktop);
  await app2.press("id:ptilo_novel_external_open_btn");
  await app2.waitFor("选择指定程序打开…");
  await app2.press("id:ptilo_novel_external_pick_program");
  await app2.waitFor("8801_防波堤夜话.txt|text/plain|/Applications/TextEdit.app|DIRECT");
  expect(app2.texts("id:ext_saved")).toEqual(["/Applications/TextEdit.app"]);
  expect(app2.texts("id:ext_launch_count")).toEqual(["1"]);

  // Reopen menu -> saved desktop & web items appear
  await app2.press("id:ptilo_novel_external_open_btn");
  await app2.waitFor("用指定程序打开 (TextEdit)");
  await app2.press("id:ptilo_novel_external_open_web_saved");
  await app2.waitFor("text:novel:8801|/Applications/TextEdit.app");
  expect(app2.texts("id:ext_web_count")).toEqual(["1"]);

  // Clear saved program
  await app2.press("id:ptilo_novel_external_open_btn");
  await app2.waitFor("清除已记住的指定程序");
  await app2.press("id:ptilo_novel_external_clear_program");
  await app2.waitFor("text:info:已清除指定的外部程序:");
  expect(app2.texts("id:ext_saved")).toEqual([""]);

  // Mobile chooser mode
  await app2.press("id:toggle_platform");
  await app2.press("id:ptilo_novel_external_open_btn");
  await app2.waitFor("选择其他程序打开小说…");
  await app2.press("id:ptilo_novel_external_open_chooser");
  await app2.waitFor("8801_防波堤夜话.txt|text/plain|DEFAULT|CHOOSER");

  // Disabled blocks opening via native Button disabled state
  await app2.press("id:toggle_disabled");
  expect(app2.accessibility("id:ptilo_novel_external_open_btn")?.disabled).toBe(true);
  expect(app2.shows("用系统默认程序打开小说")).toBe(false);

  // Busy single-shot guard disables trigger while request is in flight
  await app2.press("id:toggle_disabled");
  await app2.press("id:toggle_hold_launch");
  await app2.press("id:ptilo_novel_external_open_btn");
  await app2.waitFor("用系统默认程序打开小说");
  await app2.press("id:ptilo_novel_external_open_default");
  await app2.waitFor("id:ptilo_novel_external_open_busy");
  expect(app2.accessibility("id:ptilo_novel_external_open_btn")?.disabled).toBe(true);
  expect(app2.texts("id:ext_launch_count")).toEqual(["3"]);
  await app2.press("id:resolve_launch");
  await app2.wait(100);
  expect(app2.shows("id:ptilo_novel_external_open_busy")).toBe(false);
  expect(app2.accessibility("id:ptilo_novel_external_open_btn")?.disabled).toBeFalsy();
});

test("novel external open tooltip shows on hover and menu text reacts to light/dark theme", async () => {
  const app = await open("./App.tsx", desktop);
  expect(app.shows("text:使用系统默认或指定程序打开")).toBe(false);
  await app.hover("id:ptilo_novel_external_open_btn");
  await app.waitFor("text:使用系统默认或指定程序打开");

  await app.press("id:ptilo_novel_external_open_btn");
  await app.waitFor("用系统默认程序打开小说");
  const lightColor = app.spanStyle("text:用系统默认程序打开小说").color;
  await app.keyboard.press("t");
  const darkColor = app.spanStyle("text:用系统默认程序打开小说").color;
  expect(darkColor).not.toBe(lightColor);
});
