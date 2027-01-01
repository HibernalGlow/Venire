import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { enhancedImageBox, readerImageBox, type ReaderImageRequest } from "./rossi_pixel_layout";

const page: ReaderImageRequest = {
  src: "venire-page://7/3", width: 906, height: 794,
  density: 2, fit: "contain", rotation: 0, zoom: 1, pinch: 1,
};
const portrait = { width: 1600, height: 2400 };

test("same portrait page switches from 1:1 and width to a fully visible page", () => {
  expect(readerImageBox({...page, fit: "original"}, portrait)).toMatchObject({
    left: 53, top: -203, width: 800, height: 1200,
  });
  expect(readerImageBox({...page, fit: "fit_width"}, portrait)).toMatchObject({
    left: 0, width: 906, height: 1359,
  });
  const fitted = readerImageBox(page, portrait);
  expect(fitted.top).toBeCloseTo(0);
  expect(fitted.left).toBeCloseTo(188.33333);
  expect(fitted.height).toBeCloseTo(794);
  expect(fitted.width).toBeCloseTo(529.33333);
  expect(readerImageBox({...page, fit: "fit_height"}, portrait)).toEqual(fitted);
});

test("rotated pages fit in screen axes for single and double slots even after resizing", () => {
  for (const rotation of [0, 90, 180, 270]) {
    for (const width of [453, 906, 1279.5]) {
      for (const fit of ["contain", "fit_width", "fit_height"] as const) {
        const input = {...page, width, fit, rotation};
        const box = readerImageBox(input, portrait);
        const [w,h] = rotation % 180 ? [box.height, box.width] : [box.width, box.height];
        expect(box.left + box.width / 2).toBeCloseTo(width / 2);
        expect(box.top + box.height / 2).toBeCloseTo(page.height / 2);
        if (fit === "contain") {
          expect(Math.max(w / width, h / page.height)).toBeCloseTo(1);
        } else if (fit === "fit_width") expect(w).toBeCloseTo(width);
        else expect(h).toBeCloseTo(page.height);
        expect(readerImageBox({...input, zoom: 2, pinch: 3}, portrait)).toEqual(box);
      }
    }
  }
});

const original = { width: 2560, height: 3581 };

test("2x original zoom requests the full 5120 × 7162 enhancement at Retina density", () => {
  const input = {...page, fit: "original" as const, zoom: 2};
  const frame = enhancedImageBox(input, original);
  expect(frame.width * input.density).toBe(5120);
  expect(frame.height * input.density).toBe(7162);
  expect(frame.scale).toBe(0.5);
  expect(enhancedImageBox({...input, zoom: 1, pinch: 2}, original)).toEqual(frame);
});

test("contain requests more pixels after pinch without changing the page footprint", () => {
  const input = {...page, zoom: 1.5, pinch: 2};
  const frame = enhancedImageBox(input, original);
  expect(frame.height * input.density).toBeCloseTo(4764);
  expect(frame.height * frame.scale).toBeCloseTo(page.height);
  expect(enhancedImageBox({...input, pinch: 0.5}, original)).toEqual({
    ...readerImageBox(page, original), scale: 1,
  });
});

test("enhancement retains the pixel-aligned center and bounds across turns and decode limits", () => {
  for (const rotation of [0, 90, 180, 270]) {
    for (const fit of ["contain", "fit_width", "fit_height", "original"] as const) {
      for (const density of [1, 1.5, 2]) {
        const input = {...page, width: 453, rotation, fit, density, zoom: 8, pinch: 2};
        const box = readerImageBox(input, original);
        const frame = enhancedImageBox(input, original);
        expect(Math.max(frame.width, frame.height) * density).toBeCloseTo(
          Math.min(8192, Math.max(box.width, box.height) * density * 16),
        );
        expect(frame.width * frame.scale).toBeCloseTo(box.width);
        expect(frame.height * frame.scale).toBeCloseTo(box.height);
        expect(frame.left + frame.width / 2).toBeCloseTo(box.left + box.width / 2);
        expect(frame.top + frame.height / 2).toBeCloseTo(box.top + box.height / 2);
      }
    }
  }
});

test("double-page slots align toward the center spine with zero gap", () => {
  const half = { ...page, width: 640, height: 800, fit: "contain" as const };
  const left = readerImageBox(half, portrait, "end");
  const right = readerImageBox(half, portrait, "start");
  expect(left.left + left.width).toBeCloseTo(half.width);
  expect(right.left).toBeCloseTo(0);
  // Enhanced layer preserves the same spine-aligned center.
  const leftEnh = enhancedImageBox({ ...half, zoom: 2 }, portrait, "end");
  const rightEnh = enhancedImageBox({ ...half, zoom: 2 }, portrait, "start");
  expect(leftEnh.left + leftEnh.width / 2).toBeCloseTo(left.left + left.width / 2);
  expect(rightEnh.left + rightEnh.width / 2).toBeCloseTo(right.left + right.width / 2);
});

test("only the enhancement requests a zoom-aware frame and keeps the same URI", () => {
  const tsx = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  const host = readFileSync(join(import.meta.dir, "../../../../workbench/hosts/archive_component.rs"), "utf8");
  expect(tsx).toContain('fit: layoutLabel() === "vertical" ? "fit_width" : fitLabel()');
  expect(tsx).toContain("request={request()} onDimensions={size => pixels.set(size)}");
  expect(tsx.match(/\.\.\.box\(\)/g)).toHaveLength(2);
  expect(tsx).toContain("...enhancedImageBox(request(), pixels(), align())");
  expect(tsx).toContain("<Image src={src} testID={`rossi-enhanced-page-");
  expect(host).toContain('ReaderFit::parse(value["fit"].as_str()?)');
  expect(host).toContain("frame.source_size");
  expect(host).toContain("mask.intersects(&dest)");
});
