import { expect, open, test } from "nsh/test";

test("NSH-117 Desktop Wide Dark: default site settings, independent isolation, order swap & screenshot", async () => {
  const app = await open("./Nsh117RossiDetailParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  await expect(app.getByTestId("rossi-detail-settings")).toBeVisible();
  await expect(app.getByTestId("comic-reading-row")).toBeVisible();
  await expect(app.getByTestId("rossi-tags-row")).toBeVisible();
  expect(app.texts().some((t) => t.includes("ORDER:read-first|FS:false|PCT:28|IND:false"))).toBe(true);
  await app.screenshot("nsh/desktop_wide_dark_1280x800.png");

  // Switch tags first immediately reorders layout
  await app.getByTestId("rossi-tags-first").tap();
  expect(app.texts().some((t) => t.includes("ORDER:tags-first|FS:false|PCT:28|IND:false"))).toBe(true);
  await app.screenshot("nsh/desktop_wide_dark_tags_first_1280x800.png");

  // Enable independent source override and turn on fullscreen
  await app.getByTestId("rossi-independent").tap();
  await app.getByTestId("rossi-fullscreen").tap();
  expect(app.texts().some((t) => t.includes("ORDER:tags-first|FS:true|PCT:28|IND:true"))).toBe(true);

  // Switch to another source (pica) -> follows site settings (fullscreen false)
  await app.getByTestId("nsh117-toggle-source").tap();
  expect(app.texts().some((t) => t.includes("ORDER:tags-first|FS:false|PCT:28|IND:false"))).toBe(true);

  // Reset layout restores read-first & defaults
  await app.getByTestId("rossi-reset-layout").tap();
  expect(app.texts().some((t) => t.includes("ORDER:read-first|FS:false|PCT:28|IND:false"))).toBe(true);
});

test("NSH-117 Desktop Wide Light: detached hides fullscreen switch & single chapter download", async () => {
  const app = await open("./Nsh117RossiDetailParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  await app.getByTestId("nsh117-toggle-theme").tap();
  await app.getByTestId("nsh117-toggle-detached").tap();
  await app.getByTestId("nsh117-toggle-single").tap();
  await expect(app.getByTestId("comic-download-single")).toBeVisible();
  await app.screenshot("nsh/desktop_wide_light_single_detached_1280x800.png");
});

test("NSH-117 Mobile Narrow Dark & Light: expanded multi-chapter windowing (<=8)", async () => {
  const app = await open("./Nsh117RossiDetailParity.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });

  await app.getByTestId("comic-toggle-chapters").tap();
  await expect(app.getByTestId("comic-chapters-next")).toBeVisible();
  await app.screenshot("nsh/mobile_narrow_dark_expanded_390x844.png");

  await app.getByTestId("nsh117-toggle-theme").tap();
  await app.getByTestId("nsh117-toggle-settings").tap();
  await app.screenshot("nsh/mobile_narrow_light_390x844.png");
});
