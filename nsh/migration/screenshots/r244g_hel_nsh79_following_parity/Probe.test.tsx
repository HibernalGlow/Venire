import { open, test } from "nsh/test";

test("NSH-79 topbar probe desktop dark (960x200 @2x = 1920x400)", async () => {
  const app = await open("./Probe.tsx", {
    platform: "macos",
    width: 960,
    height: 200,
  });
  await new Promise((r) => setTimeout(r, 300));
  console.log("PROBE_TEXTS=", JSON.stringify(app.texts().slice(0, 30)));
  await app.screenshot("nsh/probe_desktop_dark.png");
});
