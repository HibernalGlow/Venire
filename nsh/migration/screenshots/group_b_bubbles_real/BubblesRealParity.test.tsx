import { open, test } from "nsh/test";

test("Group B real Ptilo left rail + bottom bubble (70x604 inside 80x614 frame)", async () => {
  const app = await open("./BubblesRealParity.tsx", {
    platform: "macos",
    width: 80,
    height: 614,
  });
  await app.screenshot("nsh/ptilo_real_left_rail_framed.png");
});
