import { expect, test } from "nsh/test";
import {
  RossiReaderBottomBar,
  RossiReaderSurface,
  RossiReaderTopBar,
  RossiReaderView,
  RossiReaderWithDetail,
} from "./index";

test("Rossi NSH reader components export functions without numberOfLines or inline svg", () => {
  for (const fn of [
    RossiReaderTopBar,
    RossiReaderBottomBar,
    RossiReaderSurface,
    RossiReaderView,
    RossiReaderWithDetail,
  ]) {
    expect(typeof fn).toBe("function");
    const src = fn.toString();
    expect(src).not.toContain("numberOfLines");
    expect(src).not.toContain("<svg");
  }
});
