import { expect, test } from "nsh/test";
import { originalPoints } from "../packages/reader-kit/src/rossi/rossi_pixel_layout";
import {
  ROSSI_ZOOM_DEFAULT,
  ROSSI_ZOOM_MAX,
  ROSSI_ZOOM_MIN,
  clampRossiZoom,
  type RossiReaderFitMode,
} from "../packages/reader-kit/src/rossi/rossi_reader_contract";

test("NSH-70A originalPoints converts positive decoded pixels by positive pixel ratio", () => {
  expect(originalPoints(1200, 1)).toBe(1200);
  expect(originalPoints(2400, 2)).toBe(1200);
  expect(originalPoints(1080, 3)).toBe(360);
  expect(originalPoints(900, 1.5)).toBe(600);
  expect(originalPoints(1, 2)).toBe(0.5);
});

test("NSH-70A originalPoints returns undefined for missing or non-positive inputs", () => {
  expect(originalPoints(undefined, 2)).toBeUndefined();
  expect(originalPoints(0, 2)).toBeUndefined();
  expect(originalPoints(-100, 2)).toBeUndefined();
  expect(originalPoints(1200, 0)).toBeUndefined();
  expect(originalPoints(1200, -1)).toBeUndefined();
  expect(originalPoints(Number.NaN, 2)).toBeUndefined();
  expect(originalPoints(1200, Number.NaN)).toBeUndefined();
});

test("NSH-70A ROSSI_ZOOM_DEFAULT is 1.0 and bounds non-finite fallback", () => {
  expect(ROSSI_ZOOM_DEFAULT).toBe(1.0);
  expect(ROSSI_ZOOM_MIN).toBeLessThanOrEqual(ROSSI_ZOOM_DEFAULT);
  expect(ROSSI_ZOOM_DEFAULT).toBeLessThanOrEqual(ROSSI_ZOOM_MAX);
  expect(clampRossiZoom(ROSSI_ZOOM_DEFAULT)).toBe(1.0);
  expect(clampRossiZoom(Number.NaN)).toBe(ROSSI_ZOOM_DEFAULT);
  expect(clampRossiZoom(Number.POSITIVE_INFINITY)).toBe(ROSSI_ZOOM_DEFAULT);
  expect(clampRossiZoom(Number.NEGATIVE_INFINITY)).toBe(ROSSI_ZOOM_DEFAULT);
});

test("NSH-70A RossiReaderFitMode includes original alongside contain/fit_width/fit_height", () => {
  const originalMode: RossiReaderFitMode = "original";
  const allModes: readonly RossiReaderFitMode[] = [
    "contain",
    "fit_width",
    "fit_height",
    originalMode,
  ];

  expect(originalMode).toBe("original");
  expect(allModes.includes("original")).toBe(true);
  expect(new Set(allModes).size).toBe(4);
});
