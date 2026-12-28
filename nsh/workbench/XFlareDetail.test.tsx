import { expect, open, test } from "nsh/test";

test("NSH-29 R62 openPostDetail renders nsh-m3 detail layout & fires interactive callbacks", async () => {
  const app = await open("./XFlareDetailHarness.tsx", {
    platform: "macos",
    width: 960,
    height: 760,
  });

  const initialTexts = app.texts();
  expect(initialTexts).toContain("帖子详情");
  expect(initialTexts).toContain("#900123");
  expect(initialTexts).toContain("Venire Design Lab");
  expect(initialTexts).toContain("X Flare 架构笔记");
  expect(initialTexts).toContain("设计系统同步语音空间");
  expect(initialTexts).toContain("选项 A");
  expect(initialTexts).toContain("语义主题和回调已就绪。");

  await app.press("id:x_post_detail_reply_btn");
  expect(app.texts().join(" ")).toContain("event:reply:900123");

  await app.press("id:x_post_detail_quote_btn");
  expect(app.texts().join(" ")).toContain("event:quote:900123");

  await app.press("id:x_post_detail_close_btn");
  expect(app.texts().join(" ")).toContain("event:closePost");

  await app.press("id:x_post_detail_open_author_btn");
  const afterOpenAuthor = app.texts().join(" ");
  expect(afterOpenAuthor).toContain("event:openUser:u_venire:venire_lab");
  expect(afterOpenAuthor).toContain("用户主页");

  // Theme toggles
  await app.press("id:xflare-toggle-theme");
  expect(app.texts()).toContain("亮");
  await app.press("id:xflare-toggle-energy");
  expect(app.texts()).toContain("Energy");
});

test("NSH-29 R62 openPostDetail empty state and openUserProfile interactive callbacks", async () => {
  const app = await open("./XFlareDetailHarness.tsx", {
    platform: "macos",
    width: 960,
    height: 760,
  });

  // Empty state
  await app.press("id:xflare-mode-empty");
  expect(app.texts()).toContain("未选择帖子");

  // User profile state & callbacks
  await app.press("id:xflare-mode-profile");
  const profileTexts = app.texts();
  expect(profileTexts).toContain("Venire Design Lab");
  expect(profileTexts).toContain("@venire_lab");
  expect(profileTexts).toContain("Cross-platform Flutter-to-NSH UI migration.");
  expect(profileTexts).toContain("正在关注 42");
  expect(profileTexts).toContain("关注者 1280");
  expect(profileTexts).toContain("帖子 2");

  await app.press("id:x_user_profile_handoff_btn");
  expect(app.texts().join(" ")).toContain("event:handoff:u_venire:Venire Design Lab:2");

  await app.press("id:x_user_profile_open_post_900124");
  expect(app.texts().join(" ")).toContain("event:openPost:900124");
  expect(app.texts()).toContain("帖子详情");

  await app.press("id:xflare-mode-profile");
  await app.press("id:x_user_profile_close_btn");
  expect(app.texts().join(" ")).toContain("event:closeProfile");
});
