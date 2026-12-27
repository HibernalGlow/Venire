import { open, test } from "nsh/test";

test("generated dock button calls the native Ptilo search router", async () => {
  const app = await open("./App.tsx");
  await app.press("id:artwork");
  await app.waitFor("artwork 42");
  await app.press("id:text");
  await app.waitFor("无匹配");
  await app.press("id:invalid");
  await app.waitFor("收到错误回包");
});

test("native Ptilo Rust exports its RPC inventory and answers ping", async () => {
  const app = await open("./App.tsx");
  await app.press("id:rust-capabilities");
  await app.waitFor("Rust capabilities OK");
  await app.press("id:rust-ping");
  await app.waitFor("Rust ping OK");
});

test("dictionary helper resolves to the Rust preset inventory", async () => {
  const app = await open("./App.tsx");
  await app.press("id:dictionary");
  await app.waitFor("词典预设已读取");
});
