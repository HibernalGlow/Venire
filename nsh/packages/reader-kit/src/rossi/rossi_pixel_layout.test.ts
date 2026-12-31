import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readerImageBox, type ReaderImageRequest } from "./rossi_pixel_layout";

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

test("native request, dimensions, fallback image and enhancement share one fitted box", () => {
  const tsx = readFileSync(join(import.meta.dir, "RossiNativeReader.tsx"), "utf8");
  const host = readFileSync(join(import.meta.dir, "../../../../workbench/hosts/archive_component.rs"), "utf8");
  expect(tsx).toContain('fit: layoutLabel() === "vertical" ? "fit_width" : fitLabel()');
  expect(tsx).toContain("request={request()} onDimensions={size => pixels.set(size)}");
  expect(tsx.match(/\.\.\.box\(\)/g)).toHaveLength(3);
  expect(host).toContain('ReaderFit::parse(value["fit"].as_str()?)');
  expect(host).toContain("frame.source_size");
  expect(host).toContain("mask.intersects(&dest)");
});
