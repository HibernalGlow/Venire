import { expect, open, test } from "nsh/test";

test("Group D mobile FeedCards parity capture (585x1209 dark)", async () => {
  const app = await open("./FeedCardsMobileParity.tsx", {
    platform: "macos",
    width: 585,
    height: 1209,
  });

  const texts = app.texts();
  console.log("MOBILE_TEXTS:", JSON.stringify(texts));
  expect(texts).toContain("热度标签");
  expect(texts).toContain("最新投稿");
  expect(texts).toContain("暮色海平线");
  expect(texts).toContain("晨曦云海");
  expect(texts).toContain("雪国列车");
  expect(texts).toContain("午后茶会");

  await app.screenshot("nsh/ptilo_feed_cards_mobile_dark.png");
});
