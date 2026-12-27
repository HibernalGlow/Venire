// Compile-only assertions. No requests run at import time.
import type { dispatch } from "../../../workbench/src/ptilo/catalog.gen";

export function checkRpcTypes(send: typeof dispatch) {
  void send("search.parse_smart_route", {input: "sunset"});
  void send("dictionary.presets", {});
  void send("illustration.detail", {illustId: 42});
  void send("x.like", {targetId: "42"});
  // @ts-expect-error Illust ids are integers on the Rust side.
  void send("illustration.comments", {illustId: "42"});
  // @ts-expect-error The spread carries a mandatory target even without a session.
  void send("x.like", {requestId: "a"});
  // @ts-expect-error The history helper always includes the account.
  void send("recommendation_history.delete", {batchId: "b"});
  // @ts-expect-error Dart input is required.
  void send("search.parse_smart_route", {});
  // @ts-expect-error Dart input is a string.
  void send("search.parse_smart_route", {input: 42});
  // @ts-expect-error Unknown methods must not silently enter the generated contract.
  void send("ptilo.unknown_method", {});
}
