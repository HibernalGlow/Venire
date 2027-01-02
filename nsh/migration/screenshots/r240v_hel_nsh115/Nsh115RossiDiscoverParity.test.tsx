import { expect, open, test } from "nsh/test";

test("NSH-115 Desktop 1280x800: collapsed circles, expanded covers, detach bubble, Dark & Light", async () => {
  const app = await open("./Nsh115RossiDiscoverParity.tsx", {
    platform: "macos",
    width: 1280,
    height: 800,
  });

  const initialTexts = app.texts();
  console.log("DESKTOP_TEXTS:", initialTexts);
  expect(initialTexts.some(t => t.includes("EDGE:left|EXPANDED:false|TABS:5|BUBBLES:1"))).toBe(true);
  await app.screenshot("nsh/desktop_left_collapsed_dark_1280x800.png");

  // Expand to vertical book cover rail
  await app.press("id:rossi-rail-toggle");
  expect(app.texts().some(t => t.includes("EDGE:left|EXPANDED:true|TABS:5|BUBBLES:1"))).toBe(true);
  await app.screenshot("nsh/desktop_left_expanded_dark_1280x800.png");

  // Switch to light mode
  await app.press("id:nsh115-toggle-theme");
  await app.screenshot("nsh/desktop_left_expanded_light_1280x800.png");

  // Detach active tab into bubble
  await app.press("id:rossi-detach");
  expect(app.texts().some(t => t.includes("TABS:4|BUBBLES:2"))).toBe(true);
  await app.screenshot("nsh/desktop_left_expanded_detached_light_1280x800.png");
});

test("NSH-115 Mobile 390x844: top row collapsed & expanded shelf, Dark & Light", async () => {
  const app = await open("./Nsh115RossiDiscoverParity.tsx", {
    platform: "macos",
    width: 390,
    height: 844,
  });

  await app.press("id:nsh115-toggle-edge");
  expect(app.texts().some(t => t.includes("EDGE:top|EXPANDED:false"))).toBe(true);
  await app.screenshot("nsh/mobile_top_collapsed_dark_390x844.png");

  await app.press("id:rossi-rail-toggle");
  expect(app.texts().some(t => t.includes("EDGE:top|EXPANDED:true"))).toBe(true);
  await app.screenshot("nsh/mobile_top_expanded_dark_390x844.png");

  await app.press("id:nsh115-toggle-theme");
  await app.screenshot("nsh/mobile_top_expanded_light_390x844.png");
});
