import { open, test } from "nsh/test";

test("native chrome emits sort, slideshow, pause, resume and stop", async () => {
  const app = await open("./App.tsx");
  await app.press("id:rossi-tool-sort-btn");
  await app.press("Reverse order");
  await app.waitFor("reverse 0 false");
  await app.press("id:rossi-tool-slideshow-btn");
  await app.press("5 s");
  await app.waitFor("reverse 5000 false");
  await app.press("Pause");
  await app.waitFor("reverse 5000 true");
  await app.press("Resume");
  await app.waitFor("reverse 5000 false");
  await app.press("Stop");
  await app.waitFor("reverse 0 false");
});

test("local thumbnail uses the displayed position for goTo", async () => {
  const app = await open("./App.tsx");
  await app.press("id:rossi-thumb-2");
  await app.waitFor("display 2");
});
