import { expect, open, test } from "nsh/test";

test("NSH-117 Desktop Wide Dark: read-first default (28%)", async () => {
  const app = await open("./App.tsx", { platform: "macos", width: 1280, height: 800 });
  expect(app.texts().some((t) => t.includes("ORDER:read-first|FS:false|PCT:28|IND:false"))).toBe(true);
  await app.screenshot("nsh/desktop_wide_dark_1280x800.png");
});

test("NSH-117 Desktop Wide Dark: tags-first reordered (40%)", async () => {
  const app = await open("./StateTagsFirstDark.tsx", { platform: "macos", width: 1280, height: 800 });
  expect(app.texts().some((t) => t.includes("ORDER:tags-first|FS:false|PCT:40|IND:false"))).toBe(true);
  await app.screenshot("nsh/desktop_wide_dark_tags_first_1280x800.png");
});

test("NSH-117 Desktop Wide Light: detached hides fullscreen switch & single chapter download", async () => {
  const app = await open("./StateLightSingleDetached.tsx", { platform: "macos", width: 1280, height: 800 });
  expect(app.texts().some((t) => t.includes("单话"))).toBe(true);
  expect(app.texts().some((t) => t.includes("当前页全屏"))).toBe(false);
  await app.screenshot("nsh/desktop_wide_light_single_detached_1280x800.png");
});

test("NSH-117 Mobile Narrow Dark & Light", async () => {
  const dark = await open("./StateMobileDark.tsx", { platform: "macos", width: 390, height: 844 });
  expect(dark.texts().length).toBeGreaterThan(0);
  await dark.screenshot("nsh/mobile_narrow_dark_390x844.png");

  const light = await open("./StateMobileLight.tsx", { platform: "macos", width: 390, height: 844 });
  expect(light.texts().length).toBeGreaterThan(0);
  await light.screenshot("nsh/mobile_narrow_light_390x844.png");
});
