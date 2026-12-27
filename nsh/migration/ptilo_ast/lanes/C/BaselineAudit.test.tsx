import { expect, open, test } from "nsh/test";

const options = { platform: "macos", width: 760, height: 640 } as const;

test("baseline read-only PtiloShaftTrendingArtistCard exposes Dart parity gaps", async () => {
  const app = await open("./BaselineAuditApp.tsx", options);
  // 1. Existing shared card renders '@' even when account is empty.
  expect(app.texts("id:shared-empty-account")).not.toContain("@");
  // 2. Existing shared card renders empty title instead of 'ID 42' when name is empty.
  expect(app.texts("id:shared-empty-name")).toContain("ID 42");
  // 3. Existing shared card metric pill misses icon (only a Text child inside pill).
  expect(app.accessibility("id:shared-normal")?.name ?? "").toContain("misaka");
});
