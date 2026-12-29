import { expect, test } from "bun:test"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { resolve } from "node:path"
import ledger from "./reader-feature-ledger.json"

const root = resolve(import.meta.dir, "../../..")
const features = ledger.features

test("reader features retain unique IDs and reference actual Rossi symbols", () => {
  expect(new Set(features.map(f => f.id)).size).toBe(features.length)
  for (const f of features) {
    expect(f.id).toMatch(/^rossi-[1-9]\d*$/)
    expect(f.source.startsWith("vendor/rossi/lib/")).toBe(true)
    expect(readFileSync(resolve(root, f.source), "utf8")).toContain(f.symbol)
  }
})

test("reader source files have ledger entries", () => {
  const sources = new Set(features.map(f => f.source))
  const required = ["reader", "page/comic_read/view"].flatMap(dir => {
    const prefix = `vendor/rossi/lib/${dir}`
    const files = readdirSync(resolve(root, prefix), { recursive: true })
      .filter(file => file.endsWith(".dart"))
    expect(files.length).toBeGreaterThan(0)
    return files.map(file => `${prefix}/${file}`)
  })
  for (const file of [
    "bottom_controls_layout_part", "bottom_thumbnail_strip", "reader_bottom_toolbar",
    "reader_toolbar_rows_part",
  ]) required.push(`vendor/rossi/lib/page/comic_read/widgets/chrome/${file}.dart`)
  expect(required.filter(path => !sources.has(path))).toEqual([])
})

test("every partial or verified reader feature cites nonempty evidence", () => {
  for (const f of features) {
    expect(["NOT_STARTED", "SKELETON", "PARTIAL", "VERIFIED"]).toContain(f.status)
    if (["PARTIAL", "VERIFIED"].includes(f.status)) expect(f.evidence.length).toBeGreaterThan(0)
    for (const evidence of f.evidence) {
      const info = statSync(resolve(root, evidence))
      expect(info.isFile() && info.size > 0).toBe(true)
    }
  }
})
