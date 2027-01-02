import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_NSH_DIR = fileURLToPath(new URL("../..", import.meta.url));
const SCAN_ROOTS = [
  join(REPO_NSH_DIR, "packages"),
  join(REPO_NSH_DIR, "workbench/src"),
];

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === ".nsh" || entry === "target") continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      collectSourceFiles(full, out);
    } else if (
      (entry.endsWith(".ts") || entry.endsWith(".tsx")) &&
      !entry.includes(".test.") &&
      !entry.endsWith(".d.ts")
    ) {
      out.push(full);
    }
  }
  return out;
}

test("no <ButtonGroupItem> passes an empty label (avoids nsh-m3 phantom icon gap)", () => {
  const offenders: string[] = [];
  for (const root of SCAN_ROOTS) {
    for (const file of collectSourceFiles(root)) {
      const text = readFileSync(file, "utf8");
      const re = /<ButtonGroupItem\b[^>]*>/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        if (/label\s*=\s*(?:""|''|\{\s*""\s*\}|\{\s*''\s*\})/.test(m[0])) {
          const line = text.slice(0, m.index).split("\n").length;
          offenders.push(`${file}:${line}`);
        }
      }
    }
  }
  expect(offenders).toEqual([]);
});

test("every <VenireSuperellipseConnectedGroup> enables perItemContours (avoids circular clip & index drift)", () => {
  const offenders: string[] = [];
  let total = 0;
  for (const root of SCAN_ROOTS) {
    for (const file of collectSourceFiles(root)) {
      const text = readFileSync(file, "utf8");
      const re = /<VenireSuperellipseConnectedGroup\b[^>]*>/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        total += 1;
        if (!/\bperItemContours\b/.test(m[0])) {
          const line = text.slice(0, m.index).split("\n").length;
          offenders.push(`${file}:${line}`);
        }
      }
    }
  }
  expect(total).toBeGreaterThan(0);
  expect(offenders).toEqual([]);
});

test("VenireSuperellipseButtons keeps outer corners on first/last items and hides empty labels", () => {
  const src = readFileSync(
    join(
      REPO_NSH_DIR,
      "packages/venire-ui/src/components/expressive/VenireSuperellipseButtons.tsx",
    ),
    "utf8",
  );
  // Outer corners strictly map left->isFirst, right->isLast for horizontal groups
  expect(src).toContain("topLeft: isFirst ? outer : inner,");
  expect(src).toContain("bottomLeft: isFirst ? outer : inner,");
  expect(src).toContain("topRight: isLast ? outer : inner,");
  expect(src).toContain("bottomRight: isLast ? outer : inner,");
  // Zero phantom gap on icon-only connected items
  expect(src).toContain("columnGap: hasLabel() && props.leadingIcon ? 5 : 0");
  expect(src).toContain("{hasLabel() ? (");
});

test("VenireSuperellipse and VenireSuperellipseButtons use native borderCurve without <Canvas>", () => {
  for (const rel of [
    "packages/venire-ui/src/components/expressive/VenireSuperellipse.tsx",
    "packages/venire-ui/src/components/expressive/VenireSuperellipseButtons.tsx",
  ]) {
    const src = readFileSync(join(REPO_NSH_DIR, rel), "utf8");
    const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    expect(code, `${rel} must not mount <Canvas>`).not.toMatch(/<Canvas\b/);
    expect(code, `${rel} must use native borderCurve`).toContain("borderCurve");
  }
});
