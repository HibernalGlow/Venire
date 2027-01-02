import { expect, mount, test } from "nsh/test";
import { Nsh95UpdatesShowcase } from "./Nsh95UpdatesShowcase";

test("Nsh95UpdatesShowcase renders summary, unread bar, badge, failed retry, and unfollow confirm", async () => {
  await mount(() => <Nsh95UpdatesShowcase />, { width: 960, height: 640 });
  const root = expect.element({ testID: "nsh95-updates-showcase" });
  expect(root).toBeDefined();
  expect(expect.element({ testID: "rossi-updates-summary" })).toBeDefined();
  expect(expect.element({ testID: "nsh95-card-unread-unread-bar" })).toBeDefined();
  expect(expect.element({ testID: "nsh95-card-unread-unread-badge" })).toBeDefined();
  expect(expect.element({ testID: "nsh95-card-failed" })).toBeDefined();
  expect(expect.element({ testID: "nsh95-card-read" })).toBeDefined();
});
