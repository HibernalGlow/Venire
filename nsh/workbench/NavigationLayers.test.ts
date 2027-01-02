import { signal } from "nsh";
import { materialShapePath } from "../packages/venire-ui/src/components/icons/M3EShapes";
import { expect, test } from "nsh/test";
import { VENIRE_EXPRESSIVE_SHAPES } from "../packages/venire-ui/src/components/expressive/expressive_shapes";
import { traceMaterialShapeUnitPath, useNavigationLayers, VenireNavigationLayers } from "../packages/venire-ui/src/components/chrome/navigation_dock_parity_part2";
import { buildRossiSidebarDestinations, buildRossiMobileDockTabs } from "./src/rossiContract";
import { buildQuillSidebarDestinations } from "./src/quillContract";

test("each destination gets one draw on entry, retains it on exit and redraws on return", () => {
  const rows = ["recommend", "discover", "following", "search", "me", "settings", "downloads"]
    .map(id => ({ id }));
  const active = signal("following");
  const destinations = signal(rows);
  const layers = useNavigationLayers({ get destinations() { return destinations(); } }, active);
  const following = layers(rows[2]);
  expect(following.randomOnSelect).toBe(true);
  for (const row of rows) {
    const before = layers(row);
    active.set(row.id);
    const next = layers(row);
    expect(next.back).not.toBe(before.back);
    expect(layers(row)).toBe(next);
    destinations.set([...rows].reverse());
    expect(layers(row)).toBe(next);
    if (row.id === "recommend") expect(layers(rows[2])).toBe(following);
  }
});

test("manual overrides replace stale draws and common IDs reset across workspaces", () => {
  const ws = signal("pixiv");
  const active = signal("search");
  const random = new VenireNavigationLayers("circle", "square", { randomOnSelect: true, overlap: true });
  const search = { id: "search", layers: random };
  const config = signal(random);
  const layers = useNavigationLayers({
    activeWorkspaceId: ws,
    get destinations() { return [{ id: "search", layers: config() }, { id: "settings" }]; },
  }, active);
  const first = layers(search);
  expect(first.back).not.toBe(random.back);
  expect(first.front).not.toBe(random.front);
  expect(first.front).not.toBe(first.back);
  ws.set("booru");
  expect(layers(search)).not.toBe(first);
  const fixed = random.copyWith({ randomOnSelect: false });
  config.set(fixed);
  expect(layers(search).equals(fixed)).toBe(true);
  active.set("settings");
  expect(layers(search).equals(fixed)).toBe(true);
  active.set("search");
  expect(layers(search).equals(fixed)).toBe(true);
});

test("Rossi and Telegram destinations opt into automatic selection shapes", () => {
  for (const item of [...buildRossiSidebarDestinations(), ...buildRossiMobileDockTabs(), ...buildQuillSidebarDestinations()]) {
    expect(item.layers?.randomOnSelect).toBe(true);
  }
});

test("all 35 Flutter shapes trace distinct closed paths in the unit square", () => {
  const paths = new Set<string>();
  for (const { shape } of VENIRE_EXPRESSIVE_SHAPES) {
    const coords: number[] = [];
    traceMaterialShapeUnitPath({
      beginPath() { coords.length = 0; },
      moveTo(x, y) { coords.push(Number(x), Number(y)); },
      bezierCurveTo(...points) { coords.push(...points.map(Number)); },
      closePath() { expect(coords.slice(-2)).toEqual(coords.slice(0, 2)); },
    }, shape);
    expect(coords.length).toBeGreaterThan(2);
    expect(coords.every(n => n >= 0 && n <= 1)).toBe(true);
    paths.add(coords.join(","));
  }
  expect(paths.size).toBe(35);
});

test("animation frames reuse at most one path per shape", () => {
  const paths = VENIRE_EXPRESSIVE_SHAPES.map(({ shape }) => materialShapePath(shape));
  expect(new Set(paths).size).toBe(35);
  let misses = 0;
  for (let frame = 0; frame < 120; frame++) {
    for (let i = 0; i < paths.length; i++) {
      if (materialShapePath(VENIRE_EXPRESSIVE_SHAPES[i].shape) !== paths[i]) misses++;
    }
  }
  expect(misses).toBe(0);
});
