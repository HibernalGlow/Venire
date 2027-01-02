import { describe, expect, open, test } from "nsh/test";

describe("NSH-68 R242A Filmstrip & Stage Screenshots", () => {
  test("1. Capture 6-frame keyframe filmstrip (t=0..300ms) + reducedMotion", async () => {
    const stage = await open("./Nsh68MotionFilmstripStage.tsx", {
      platform: "macos",
      width: 420,
      height: 290,
    });
    const keyframes = [0, 40, 80, 120, 200, 300] as const;
    for (let i = 0; i < keyframes.length; i += 1) {
      const tMs = keyframes[i];
      expect(stage.texts()).toContain(`NSH-68 Keyframe t=${tMs}ms`);
      await stage.screenshot(`nsh/filmstrip_t${String(tMs).padStart(3, "0")}.png`);
      if (i < keyframes.length - 1) {
        await stage.press("id:next-frame");
      }
    }
    await stage.press("id:toggle-reduced");
    expect(stage.texts()).toContain("reduced=ON");
    await stage.screenshot("nsh/filmstrip_reduced_off.png");
  });

  test("2. Capture desktop motion stage (960x605)", async () => {
    const desktop = await open("./DesktopStage.tsx", {
      platform: "macos",
      width: 960,
      height: 605,
    });
    await desktop.screenshot("nsh/desktop_motion_stage.png");
  });

  test("3. Capture mobile motion stage (293x605)", async () => {
    const mobile = await open("./MobileStage.tsx", {
      platform: "macos",
      width: 293,
      height: 605,
    });
    await mobile.screenshot("nsh/mobile_motion_stage.png");
  });
});
