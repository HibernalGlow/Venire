import { open, test } from "nsh/test";

test("the Ptilo Rust bridge responds", async () => {
  const app = await open("./App.tsx");
  await app.waitFor("Ptilo AST migration preview");
  await app.waitFor("ptilo-core:m4:ready");
});
