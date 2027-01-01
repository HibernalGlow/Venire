// Run the actual TSX command with inert NSH ports. Never start or quit a host.
import { beforeEach, expect, mock, test } from "bun:test";
import { DICT_SETTINGS_EN, DICT_SETTINGS_ZH_CN } from "../../nsh/packages/venire-ui/src/i18n/dict_settings";

let desktopAvailable = true;
let development = true;
let supervised = true;
let action: string | null = null;
let armed = true;
let shortcut: (() => void) | undefined;
const events: string[] = [];
const jsx = (type: unknown, props: object) => ({ type, props });
for (const name of ["react/jsx-dev-runtime", "nsh/jsx-dev-runtime", "nsh/jsx-runtime"]) {
  mock.module(name, () => ({ jsx, jsxs: jsx, jsxDEV: jsx }));
}
mock.module("nsh", () => ({
  appInfo: () => ({ development }),
  keymap: {
    bind(key: string, fn: () => void) {
      expect(key).toBe("mod+shift+r");
      shortcut = fn;
    },
    label: () => "⇧⌘R",
  },
  signal<T>(initial: T) {
    let value = initial;
    const fn = () => value;
    fn.set = (next: T) => { value = next; };
    return fn;
  },
}));
mock.module("nsh-m3", () => ({ Button: "Button" }));
mock.module("nsh/base", () => ({
  AlertDialog: { async show(dialog: { title: string }) {
    events.push(dialog.title);
    return { action };
  } },
}));
mock.module("nsh/desktop", () => ({
  get isAvailable() { return desktopAvailable; },
  Application: { quit: () => events.push("quit") },
}));
mock.module("venire-state-nshm", () => ({
  DevLauncher: { available: () => supervised, async requestReload() {
    events.push("request");
    return armed;
  } },
}));
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n", () => ({
  tr: (key: string) => DICT_SETTINGS_ZH_CN[key] ?? key,
}));
const {
  bindDesktopReload,
  canReloadDesktop,
  desktopReloadStatus,
  DevReloadButton,
  getDesktopReloadAvailability,
} = await import("../../nsh/workbench/src/devReload");
const flush = () => new Promise<void>(resolve => setImmediate(resolve));

beforeEach(() => {
  desktopAvailable = development = supervised = armed = true;
  action = null;
  shortcut = undefined;
  events.length = 0;
});

test("non-desktop, release, and unsupervised sessions report availability reason and hide controls", () => {
  expect(getDesktopReloadAvailability({ isAvailable: false, development: true, supervised: true })).toBe("non_desktop");
  const cases: Array<[boolean, boolean, string]> = [
    [false, true, "release"],
    [true, false, "unsupervised"],
  ];
  for (const [isDev, isSup, expected] of cases) {
    development = isDev;
    supervised = isSup;
    expect(getDesktopReloadAvailability()).toBe(expected);
    expect(canReloadDesktop()).toBe(false);
    expect(DevReloadButton()).toBeNull();
    bindDesktopReload();
    expect(shortcut).toBeUndefined();
  }
  desktopAvailable = development = supervised = true;
  expect(getDesktopReloadAvailability()).toBe("ready");
  expect(canReloadDesktop()).toBe(true);
});

test("button and shortcut share one confirmation, cancel or Escape preserves the host and resets status", async () => {
  bindDesktopReload();
  for (action of ["cancel", null]) {
    const button = DevReloadButton();
    expect(button.props.label).toBe("重新加载 TSX  ⇧⌘R");
    expect(button.props.disabled).toBe(false);
    button.props.onPress();
    expect(desktopReloadStatus()).toBe("confirming");
    expect(DevReloadButton().props.disabled).toBe(true);
    shortcut!();
    await flush();
    expect(desktopReloadStatus()).toBe("idle");
  }
  expect(events).toEqual(["从磁盘重新加载界面？", "从磁盘重新加载界面？"]);
});

test("a failed request sets failed status and keeps the window open; confirmed retry sets reloading before quit", async () => {
  bindDesktopReload();
  action = "reload";
  armed = false;
  DevReloadButton().props.onPress();
  await flush();
  expect(desktopReloadStatus()).toBe("failed");
  expect(DevReloadButton().props.label).toBe("无法请求重载 · ⇧⌘R");
  expect(events).toEqual(["从磁盘重新加载界面？", "request", "无法请求重载"]);
  armed = true;
  shortcut!();
  await flush();
  expect(desktopReloadStatus()).toBe("reloading");
  expect(DevReloadButton().props.disabled).toBe(true);
  expect(events.slice(3)).toEqual(["从磁盘重新加载界面？", "request", "quit"]);
});

test("both locales include the warning and recovery path", () => {
  for (const dict of [DICT_SETTINGS_EN, DICT_SETTINGS_ZH_CN]) {
    for (const suffix of ["", "_title", "_description", "_failed", "_retry"]) {
      expect(dict["settings.reload_tsx" + suffix]).toBeTruthy();
    }
  }
});
