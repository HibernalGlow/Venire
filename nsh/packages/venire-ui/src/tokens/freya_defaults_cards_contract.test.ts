/**
 * Standalone contract test verifying `FREYA_PTILO_DEFAULTS.cards` (23 keys) and
 * `FREYA_PTILO_DEFAULTS.detail` (13 `cards.detail*` keys) against the real local
 * `~/.freya/projects/ptilo/database/ptilo_rust.db` (`ptilo_settings_kv`, read-only).
 *
 * Run with: `/opt/homebrew/bin/bun test nsh/packages/venire-ui/src/tokens/freya_defaults_cards_contract.test.ts`
 *
 * Reference: NSH-66 (`V28-R60-NSH66-WATERFALL-DEFAULTS`)
 */
import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { FREYA_PTILO_DEFAULTS } from "./freya_defaults";

const PTILO_DB_PATH = "/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db";

const EXPECTED_CARDS_SNAPSHOT: Record<string, string | number | boolean> = {
  cardAspectMode: "MASONRY",
  cardCompactBookmarkCount: true,
  cardCornerRadiusDp: 8,
  cardDragFollow: false,
  cardGridSpacingDp: 12,
  cardInfoStyle: "overlay",
  cardMinWidthDp: 210,
  cardShowAiBadge: true,
  cardShowTags: true,
  cardTagDisplayMode: "FAVORITES_ONLY",
  feedLayoutMode: "masonry",
  masonryHorizontalMode: false,
  masonryHoverMagnifier: false,
  masonryMultiImageCarousel: true,
  masonrySwipeStepScroll: false,
  mergeSingleImagePosts: true,
  recommendationHistoryFeedLayout: "MASONRY",
  recommendedArtistPreviewCount: 6,
  socialFeedMinWidthDp: 460,
  socialHorizontalMode: false,
  socialMultiColumnThresholdDp: 600,
  socialPostColumnMode: "DOUBLE",
  socialSwipeStepScroll: false,
};

const DETAIL_KEY_MAP: Record<string, keyof typeof FREYA_PTILO_DEFAULTS.detail> = {
  "cards.detailAutoAdaptNarrowWidth": "autoAdaptNarrowWidth",
  "cards.detailHideTopCloseButton": "hideTopCloseButton",
  "cards.detailMediaSpotlightDefault": "mediaSpotlightDefault",
  "cards.detailNarrowWidthFallbackStyle": "narrowWidthFallbackStyle",
  "cards.detailOverlayActionsPlacement": "overlayActionsPlacement",
  "cards.detailOverlayButtonOpacity": "overlayButtonOpacity",
  "cards.detailOverlayCompactButtons": "overlayCompactButtons",
  "cards.detailPresentationStyle": "presentationStyle",
  "cards.detailShowBubbleButton": "showBubbleButton",
  "cards.detailShowStyleButton": "showStyleButton",
  "cards.detailSidebarPinned": "sidebarPinned",
  "cards.detailSidebarSide": "sidebarSide",
  "cards.detailSidebarWidthDp": "sidebarWidthDp",
};

function matchesDbValue(raw: string, expected: string | number | boolean): boolean {
  if (typeof expected === "boolean") {
    return raw.toLowerCase() === (expected ? "true" : "false");
  }
  if (typeof expected === "number") {
    return Number(raw) === expected;
  }
  return raw === expected;
}

function readDbCardsSettings(dbPath: string): Record<string, string> {
  const py = [
    "import sqlite3, json, sys",
    "con = sqlite3.connect(f'file:{sys.argv[1]}?mode=ro', uri=True)",
    "rows = con.execute(\"SELECT key, value FROM ptilo_settings_kv WHERE key LIKE 'cards.%' ORDER BY key\").fetchall()",
    "con.close()",
    "print(json.dumps(dict(rows)))",
  ].join("; ");

  const proc = Bun.spawnSync(["python3", "-c", py, dbPath], {
    stdout: "pipe",
    stderr: "pipe",
  });
  if (proc.exitCode !== 0) {
    throw new Error(`Read-only SQLite query failed: ${proc.stderr.toString()}`);
  }
  return JSON.parse(proc.stdout.toString()) as Record<string, string>;
}

describe("FREYA_PTILO_DEFAULTS.cards contract (NSH-66)", () => {
  test("all 23 canonical cards keys match snapshot values, types, and casing", () => {
    const cards = FREYA_PTILO_DEFAULTS.cards as Record<string, unknown>;
    expect(Object.keys(cards).sort()).toEqual(Object.keys(EXPECTED_CARDS_SNAPSHOT).sort());

    for (const [key, expected] of Object.entries(EXPECTED_CARDS_SNAPSHOT)) {
      expect(cards[key]).toBe(expected);
      expect(typeof cards[key]).toBe(typeof expected);
    }
  });

  test("cross-namespace guard keeps canonical cards.* distinct from ptiloExtensions.*", () => {
    expect(FREYA_PTILO_DEFAULTS.cards.cardCornerRadiusDp).toBe(8);
    expect(FREYA_PTILO_DEFAULTS.cards.cardCornerRadiusDp).not.toBe(18);
    expect(FREYA_PTILO_DEFAULTS.cards.socialPostColumnMode).toBe("DOUBLE");
    expect(FREYA_PTILO_DEFAULTS.cards.cardInfoStyle).toBe("overlay");
  });

  test("live read-only reconciliation against ~/.freya/projects/ptilo/database/ptilo_rust.db", () => {
    if (!existsSync(PTILO_DB_PATH)) {
      return;
    }
    const allCards = readDbCardsSettings(PTILO_DB_PATH);

    const nonDetailDb: Record<string, string> = {};
    const detailDb: Record<string, string> = {};

    for (const [key, value] of Object.entries(allCards)) {
      if (key.startsWith("cards.detail")) {
        detailDb[key] = value;
      } else {
        nonDetailDb[key.slice("cards.".length)] = value;
      }
    }

    const cards = FREYA_PTILO_DEFAULTS.cards as Record<string, string | number | boolean>;
    expect(Object.keys(nonDetailDb).sort()).toEqual(Object.keys(cards).sort());

    for (const [key, raw] of Object.entries(nonDetailDb)) {
      expect(matchesDbValue(raw, cards[key])).toBe(true);
    }

    expect(Object.keys(detailDb).sort()).toEqual(Object.keys(DETAIL_KEY_MAP).sort());
    for (const [dbKey, tsKey] of Object.entries(DETAIL_KEY_MAP)) {
      const expected = FREYA_PTILO_DEFAULTS.detail[tsKey] as string | number | boolean;
      expect(matchesDbValue(detailDb[dbKey], expected)).toBe(true);
    }
  });
});
