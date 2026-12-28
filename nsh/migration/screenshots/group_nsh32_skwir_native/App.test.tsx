import { expect, open, test } from "nsh/test";

test("mounts original Skwir native NSView", async () => {
  const app = await open("./App.tsx", {
    platform: "macos",
    width: 960,
    height: 720,
  });
  await app.waitUntil(
    () => app.texts().some((t) => t.includes("SKWIR_NATIVE_STATUS=ready")),
    { timeout: 30000 },
  );
  expect(app.texts().some((t) => t.includes("SKWIR_NATIVE_STATUS=ready"))).toBe(true);
  await app.wait(1500);
  await app.screenshot("nsh/skwir_native.png");
});
