import { open, test } from "nsh/test";

test("PtiloDiscoverPage R244O desktop 1920x1209 (Normal Dark & Light)", async () => {
  const app = await open("./DiscoverShellR215Desktop.tsx", {
    platform: "macos",
    width: 1920,
    height: 1209,
  });
  console.log("DESKTOP_TEXTS:", JSON.stringify(app.texts().slice(0, 30)));
  await app.screenshot("nsh/r244o_discover_desktop_dark_1920x1209.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/r244o_discover_desktop_light_1920x1209.png");
});

test("PtiloDiscoverPage R244O mobile 585x1209 (Normal Dark & Light)", async () => {
  const app = await open("./DiscoverShellR215Mobile.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });
  console.log("MOBILE_TEXTS:", JSON.stringify(app.texts().slice(0, 30)));
  await app.screenshot("nsh/r244o_discover_mobile_dark_585x1209.png");

  await app.press("id:toggle-theme");
  await app.screenshot("nsh/r244o_discover_mobile_light_585x1209.png");
});
