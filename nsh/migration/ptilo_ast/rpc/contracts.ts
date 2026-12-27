// Compile-only assertions. No requests run at import time.
import type { dispatch } from "../../../workbench/src/ptilo/catalog.gen";

export function checkRpcTypes(send: typeof dispatch) {
  void send("search.parse_smart_route", {input: "sunset"});
  void send("dictionary.presets", {});
  // @ts-expect-error Dart input is required.
  void send("search.parse_smart_route", {});
  // @ts-expect-error Dart input is a string.
  void send("search.parse_smart_route", {input: 42});
  // @ts-expect-error Unknown methods must not silently enter the generated contract.
  void send("ptilo.unknown_method", {});
}
