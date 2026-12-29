import { expect, test } from "nsh/test";
import { decodeReply } from "./src/ptiloBackend";

function captureErrorMessage(fn: () => unknown): string {
  try {
    fn();
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
  throw new Error("Expected decodeReply to throw");
}

test("NSH-60 R85: decodeReply unwraps ok=true data envelopes including falsy and nested values", () => {
  expect(
    decodeReply<{ id: string; count: number }>(
      "artwork.meta",
      JSON.stringify({ ok: true, data: { id: "a-1", count: 3 } }),
    ),
  ).toEqual({ id: "a-1", count: 3 });

  expect(decodeReply<null>("session.clear", JSON.stringify({ ok: true, data: null }))).toBe(null);
  expect(decodeReply<boolean>("keep.toggle", JSON.stringify({ ok: true, data: false }))).toBe(false);
  expect(decodeReply<number>("download.count", JSON.stringify({ ok: true, data: 0 }))).toBe(0);
  expect(decodeReply<string>("settings.get", JSON.stringify({ ok: true, data: "" }))).toBe("");
  expect(decodeReply<unknown[]>("gesture.templates", JSON.stringify({ ok: true, data: [] }))).toEqual([]);

  // Outer ok=true envelope must unwrap inner data even if inner object contains ok=false.
  const nested = decodeReply<{ ok: boolean; error: { message: string } }>(
    "diagnostics.sample",
    JSON.stringify({
      ok: true,
      data: { ok: false, error: { message: "inner-not-an-envelope" } },
    }),
  );
  expect(nested).toEqual({ ok: false, error: { message: "inner-not-an-envelope" } });
});

test("NSH-60 R85: decodeReply keeps ok=true without data and non-boolean ok intact", () => {
  expect(
    decodeReply<{ ok: boolean; status: string }>(
      "mute.tag.add",
      JSON.stringify({ ok: true, status: "applied" }),
    ),
  ).toEqual({ ok: true, status: "applied" });

  expect(
    decodeReply<{ ok: boolean }>("bookmark.remove", JSON.stringify({ ok: true })),
  ).toEqual({ ok: true });

  expect(
    decodeReply<{ ok: string; data: { v: number } }>(
      "compat.string_ok",
      JSON.stringify({ ok: "true", data: { v: 7 } }),
    ),
  ).toEqual({ ok: "true", data: { v: 7 } });

  expect(
    decodeReply<{ ok: number; message: string }>(
      "compat.numeric_ok",
      JSON.stringify({ ok: 0, message: "not-a-boolean-false" }),
    ),
  ).toEqual({ ok: 0, message: "not-a-boolean-false" });

  expect(
    decodeReply<{ ok: string; error: { message: string } }>(
      "compat.string_false",
      JSON.stringify({ ok: "false", error: { message: "should-not-throw" } }),
    ),
  ).toEqual({ ok: "false", error: { message: "should-not-throw" } });
});

test("NSH-60 R85: decodeReply enforces ok=false error message precedence and fallback", () => {
  // error.message takes precedence over top-level message and method fallback.
  expect(() =>
    decodeReply(
      "system.capabilities",
      JSON.stringify({
        ok: false,
        error: { code: "BACKEND_UNAVAILABLE", message: "primary error" },
        message: "secondary error",
      }),
    ),
  ).toThrow("primary error");

  // Empty error.message falls back to top-level message.
  expect(() =>
    decodeReply(
      "illustration.detail",
      JSON.stringify({
        ok: false,
        error: { code: "NOT_FOUND", message: "" },
        message: "top-level fallback",
      }),
    ),
  ).toThrow("top-level fallback");

  // Non-object error values fall back to top-level message when present.
  expect(() =>
    decodeReply(
      "media.fetch_image",
      JSON.stringify({ ok: false, error: null, message: "null error fallback" }),
    ),
  ).toThrow("null error fallback");

  expect(() =>
    decodeReply(
      "media.fetch_image",
      JSON.stringify({ ok: false, error: "raw string error", message: "string error fallback" }),
    ),
  ).toThrow("string error fallback");

  // Missing/empty messages fall back to `ptilo-engine error on <method>`.
  expect(() =>
    decodeReply(
      "booru_download.resume",
      JSON.stringify({ ok: false, error: { code: "INVALID_ARGUMENT" } }),
    ),
  ).toThrow("ptilo-engine error on booru_download.resume");

  expect(() =>
    decodeReply(
      "user.follow",
      JSON.stringify({ ok: false, error: { message: "" }, message: "" }),
    ),
  ).toThrow("ptilo-engine error on user.follow");

  expect(() =>
    decodeReply("bookmark.add", JSON.stringify({ ok: false })),
  ).toThrow("ptilo-engine error on bookmark.add");

  // ok=false takes precedence even if a data field is also present.
  expect(() =>
    decodeReply(
      "auth.status",
      JSON.stringify({
        ok: false,
        error: { message: "denied" },
        data: { authenticated: true },
      }),
    ),
  ).toThrow("denied");
});

test("NSH-60 R85: decodeReply passes through bare JSON primitives, arrays, and non-envelope objects", () => {
  expect(decodeReply<null>("raw.null", "null")).toBe(null);
  expect(decodeReply<boolean>("raw.true", "true")).toBe(true);
  expect(decodeReply<boolean>("raw.false", "false")).toBe(false);
  expect(decodeReply<number>("raw.zero", "0")).toBe(0);
  expect(decodeReply<number>("raw.num", "42")).toBe(42);
  expect(decodeReply<string>("raw.str", JSON.stringify("hello"))).toBe("hello");
  expect(decodeReply<number[]>("raw.arr", "[1,2,3]")).toEqual([1, 2, 3]);
  expect(decodeReply<unknown[]>("raw.empty_arr", "[]")).toEqual([]);

  // Object containing `error` without `ok: false` is treated as bare data.
  expect(
    decodeReply<{ error: { message: string } }>(
      "raw.error_field",
      JSON.stringify({ error: { message: "informational" } }),
    ),
  ).toEqual({ error: { message: "informational" } });
});

test("NSH-60 R85: decodeReply rejects invalid JSON with method name and 160-char snippet cap", () => {
  expect(captureErrorMessage(() => decodeReply("system.ping", ""))).toBe(
    "Invalid JSON from ptilo-engine (system.ping): ",
  );

  expect(captureErrorMessage(() => decodeReply("system.ping", "   "))).toBe(
    "Invalid JSON from ptilo-engine (system.ping):    ",
  );

  expect(captureErrorMessage(() => decodeReply("feed.walkthrough", "{ok:true"))).toBe(
    "Invalid JSON from ptilo-engine (feed.walkthrough): {ok:true",
  );

  const rawLong = `${"x".repeat(160)}TAIL_SHOULD_BE_TRUNCATED`;
  const msg = captureErrorMessage(() => decodeReply("search.illustrations", rawLong));
  expect(msg).toBe(`Invalid JSON from ptilo-engine (search.illustrations): ${"x".repeat(160)}`);
  expect(msg.includes("TAIL_SHOULD_BE_TRUNCATED")).toBe(false);
});
