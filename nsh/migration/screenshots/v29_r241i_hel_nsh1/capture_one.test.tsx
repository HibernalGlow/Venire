import { open, test } from "nsh/test";
import { OUTPUT_PNG, VIEW_WIDTH, VIEW_HEIGHT } from "./state_config";

test("VenireSidebar single state capture", async () => {
  const app = await open("./SidebarRealParity.tsx", {
    platform: "macos",
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
  });
  await app.screenshot(OUTPUT_PNG);
});
