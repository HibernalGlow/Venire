import { expect, test } from "bun:test";
import { createImageBuffer, type ImageSpread } from "./rossi_image_buffer";

const resolve = async (i: number) => "/" + i + ".png";
function fixture() {
  let layers: readonly ImageSpread[] = [];
  let commits = 0, failures = 0;
  const buffer = createImageBuffer(next => { layers = next; }, () => ++commits, () => ++failures);
  const request = (indices: number[], resolver = resolve) => buffer.request(indices, resolver, () => true);
  const settle = (slot: number, ok = true) => buffer.settled(layers.at(-1)!.items[slot], ok);
  return {buffer, request, settle, get layers() { return layers; }, get commits() { return commits; },
    get failures() { return failures; }};
}

test("old image survives resolution and decoding, then the same loaded node takes over", async () => {
  const f = fixture();
  await f.request([0]);
  f.settle(0);
  const old = f.layers[0];
  const next = f.request([1]);
  expect(f.layers[0]).toBe(old);
  await next;
  const incoming = f.layers[1];
  expect(incoming.items[0].src).toBe("file:///1.png");
  expect(f.layers[0]).toBe(old);
  f.settle(0);
  expect(f.layers).toHaveLength(1);
  expect(f.layers[0]).toBe(incoming);
  expect(f.commits).toBe(2);
});

test("RTL spread swaps only after both loads, including reverse and duplicate acknowledgements", async () => {
  const f = fixture();
  await f.request([0]);
  f.settle(0);
  const old = f.layers[0];
  await f.request([2, 1]);
  const next = f.layers[1];
  f.settle(1);
  f.settle(1);
  expect(f.commits).toBe(1);
  expect(f.layers[0]).toBe(old);
  f.settle(0);
  expect(f.layers[0]).toBe(next);
  expect(f.commits).toBe(2);
});

test("late URI, error and load from superseded requests cannot replace the visible page", async () => {
  const f = fixture();
  await f.request([0]);
  f.settle(0);
  const old = f.layers[0];
  let finish!: (path: string) => void;
  const slow = f.request([1], () => new Promise<string>(resolve => { finish = resolve; }));
  await f.request([2]);
  const stale = f.layers[1].items[0];
  await f.request([0], async () => { throw Error("must reuse the mounted page"); });
  expect(f.layers[0]).toBe(old);
  await f.request([2]);
  finish("/1.png");
  await slow;
  f.buffer.settled(stale, false);
  f.buffer.settled(stale, true);
  expect(f.failures).toBe(0);
  expect(f.layers[0]).toBe(old);
  f.settle(0);
  expect(f.layers[0].items[0].index).toBe(2);
});

test("decode failure and URI failure retain the old spread through retry and invalidate on close", async () => {
  const f = fixture();
  await f.request([0]);
  f.settle(0);
  const old = f.layers[0];
  await f.request([1, 2]);
  f.settle(1);
  f.settle(0, false);
  expect(f.layers[0]).toBe(old);
  await f.request([1, 2], async () => "");
  expect(f.failures).toBe(2);
  expect(f.layers[0]).toBe(old);
  await f.request([1, 2]);
  f.settle(0);
  f.settle(1);
  expect(f.layers[0].items[0].index).toBe(1);
  const late = f.request([3]);
  f.buffer.reset();
  await late;
  expect(f.layers).toHaveLength(0);
  await f.buffer.request([4], resolve, () => false);
  expect(f.layers).toHaveLength(0);
});

test("1000 rapid turns keep at most two spreads, never removing the front between commits", async () => {
  const f = fixture();
  await f.request([0]);
  f.settle(0);
  for (let i = 1; i <= 1000; i++) {
    const old = f.layers[0];
    await f.request([2*i-1, 2*i]);
    f.settle(1);
    expect(f.layers).toHaveLength(2);
    expect(f.layers[0]).toBe(old);
    if (i % 5 === 0) f.settle(0);
  }
  expect(f.commits).toBe(201);
  expect(f.layers).toHaveLength(1);
});
