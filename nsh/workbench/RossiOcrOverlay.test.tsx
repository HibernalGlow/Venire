import { expect, test } from "nsh/test";
import {
  RossiOcrOverlay,
  ocrLabel,
  registerOcrLabels,
} from "../packages/reader-kit/src/rossi/RossiOcrOverlay";

test("RossiOcrOverlay exports function and uses nsh/i18n without hardcoded hex or raw svg", () => {
  expect(typeof RossiOcrOverlay).toBe("function");
  const src = RossiOcrOverlay.toString();
  expect(src).not.toContain("numberOfLines");
  expect(src).not.toContain("<svg");
  expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);

  registerOcrLabels();
  const label = ocrLabel("bilingualTitle");
  expect(typeof label).toBe("string");
  expect(label.length).toBeGreaterThan(0);
});
