import { open, test } from "nsh/test";

test("NSH-79 topbar desktop dark (960x180 @2x = 1920x360)", async () => {
  const app = await open("./ProbeDD.tsx", { platform: "macos", width: 960, height: 180 });
  await new Promise((r) => setTimeout(r, 300));
  console.log("DD=", JSON.stringify(app.texts().slice(0, 20)));
  await app.screenshot("nsh/topbar_desktop_dark.png");
});

test("NSH-79 topbar desktop light (960x180 @2x = 1920x360)", async () => {
  const app = await open("./ProbeDL.tsx", { platform: "macos", width: 960, height: 180 });
  await new Promise((r) => setTimeout(r, 300));
  console.log("DL=", JSON.stringify(app.texts().slice(0, 20)));
  await app.screenshot("nsh/topbar_desktop_light.png");
});

test("NSH-79 topbar mobile dark (390x210 @2x = 780x420)", async () => {
  const app = await open("./ProbeMD.tsx", { platform: "macos", width: 390, height: 210 });
  await new Promise((r) => setTimeout(r, 300));
  console.log("MD=", JSON.stringify(app.texts().slice(0, 20)));
  await app.screenshot("nsh/topbar_mobile_dark.png");
});
