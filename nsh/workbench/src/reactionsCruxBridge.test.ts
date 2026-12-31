import { expect, test } from "nsh/test";
import {
  EMPTY_REACTIONS_VIEW,
  type ReactionEmoji,
  type ReactionsView,
  type SubjectReactionState,
} from "../../packages/venire-ui/src/components/reactions/types";
import {
  createReactionsCruxBridge,
  type ReactionsFacadePort,
} from "./reactionsCruxBridge";

function createContractFacade() {
  const requests: Record<string, unknown>[] = [];
  let rev = 1;
  const view: ReactionsView = {
    ...EMPTY_REACTIONS_VIEW,
    wheelConfig: {
      ...EMPTY_REACTIONS_VIEW.wheelConfig,
      innerSlotIds: [...EMPTY_REACTIONS_VIEW.wheelConfig.innerSlotIds],
      outerSlotIds: [...EMPTY_REACTIONS_VIEW.wheelConfig.outerSlotIds],
    },
    catalog: [...EMPTY_REACTIONS_VIEW.catalog],
    recentArtworkIds: [],
    recentArtistIds: [],
  };
  const subjects = new Map<string, SubjectReactionState>();

  const facade: ReactionsFacadePort = {
    reactions(requestJson: string) {
      const req = JSON.parse(requestJson) as Record<string, unknown>;
      requests.push(req);
      const op = String(req.op ?? "");
      if (op === "view") {
        return JSON.stringify({ ok: true, revision: rev, view });
      }
      if (op === "subject") {
        const key = `${req.subject}:${req.subjectKey}`;
        const state = subjects.get(key) ?? {
          subject: req.subject,
          subjectKey: req.subjectKey,
          emojiIds: [],
          rating: null,
          isKept: false,
          explicitKeep: false,
        };
        return JSON.stringify({ ok: true, revision: rev, state });
      }
      if (op === "layout") {
        const input = req.input as { anchorX: number; anchorY: number; innerCount: number; outerCount: number };
        const innerSlots = Array.from({ length: input.innerCount }, (_, i) => ({
          ring: 0,
          index: i,
          center: { x: input.anchorX + 60 + i, y: input.anchorY },
          angleRad: 0,
          size: 46,
        }));
        const outerSlots = Array.from({ length: input.outerCount }, (_, i) => ({
          ring: 1,
          index: i,
          center: { x: input.anchorX + 110 + i, y: input.anchorY },
          angleRad: 0,
          size: 46,
        }));
        return JSON.stringify({
          ok: true,
          revision: rev,
          layout: {
            origin: { x: input.anchorX, y: input.anchorY },
            isInwardFan: false,
            hubRadius: 26,
            innerSlots,
            outerSlots,
            shortcutSlots: [],
            ratingBarRect: { x: input.anchorX + 150, y: input.anchorY - 70, width: 32, height: 140 },
            ratingClearRect: { x: input.anchorX + 150, y: input.anchorY + 78, width: 32, height: 30 },
            ratingOnLeft: false,
          },
        });
      }
      if (op === "hit_test") {
        return JSON.stringify({ ok: true, revision: rev, hit: { kind: "slot", ring: 0, index: 0 } });
      }
      if (op === "dispatch") {
        const ev = req.event as Record<string, unknown>;
        const type = String(ev.type ?? "");
        rev += 1;
        const effects: Record<string, unknown>[] = [];
        if (type === "toggle_reaction") {
          const key = `${ev.subject}:${ev.subject_key}`;
          const prev = subjects.get(key) ?? {
            subject: ev.subject as "artwork" | "artist",
            subjectKey: String(ev.subject_key),
            emojiIds: [],
            rating: null,
            isKept: false,
            explicitKeep: false,
          };
          const eid = String(ev.emoji_id);
          const nextIds = prev.emojiIds.includes(eid)
            ? prev.emojiIds.filter((x) => x !== eid)
            : [...prev.emojiIds, eid];
          subjects.set(key, { ...prev, emojiIds: nextIds, isKept: nextIds.length > 0 || prev.rating !== null });
          (view.recentArtworkIds as string[]) = [eid];
          effects.push({ op: "persist_reaction_toggle", subject: ev.subject, subject_key: ev.subject_key, emoji_id: eid });
        } else if (type === "set_rating") {
          const key = `${ev.subject}:${ev.subject_key}`;
          const prev = subjects.get(key)!;
          const rounded = typeof ev.rating === "number" ? Math.round(ev.rating * 10) / 10 : null;
          subjects.set(key, { ...prev, rating: rounded, isKept: prev.emojiIds.length > 0 || rounded !== null });
          effects.push({ op: "persist_reaction_rating", subject: ev.subject, subject_key: ev.subject_key, rating_tenths: rounded === null ? null : Math.round(rounded * 10) });
        } else if (type === "set_wheel_option" && ev.option === "secondRingEnabled") {
          (view.wheelConfig as { secondRingEnabled: boolean }).secondRingEnabled = Boolean(ev.enabled);
          effects.push({ op: "persist_reaction_wheel_config", encoded_json: JSON.stringify(view.wheelConfig) });
        } else if (type === "upsert_custom_emoji") {
          const created: ReactionEmoji = {
            emojiId: "custom:1",
            glyph: String(ev.glyph),
            imageRef: String(ev.image_ref ?? ""),
            label: String(ev.label),
            groupKey: String(ev.group_key),
            builtin: false,
            sortOrder: view.catalog.length,
            equivalentTag: (ev.equivalent_tag as string | null) ?? null,
          };
          (view.catalog as ReactionEmoji[]) = [...view.catalog, created];
          effects.push({ op: "persist_custom_reaction_emoji", emoji_id: created.emojiId });
        } else if (type === "delete_custom_emoji") {
          (view.catalog as ReactionEmoji[]) = view.catalog.filter((e) => e.emojiId !== ev.emoji_id);
          effects.push({ op: "delete_custom_reaction_emoji", emoji_id: ev.emoji_id });
        }
        return JSON.stringify({ ok: true, changed: true, revision: rev, view, effects });
      }
      return JSON.stringify({ ok: false, error: `unknown op ${op}` });
    },
  };
  return { facade, requests };
}

test("reactionsCruxBridge dispatches Crux reaction events, emits persistence effects, and projects layout/hit-test", () => {
  const { facade, requests } = createContractFacade();
  const effects: Record<string, unknown>[] = [];
  const bridge = createReactionsCruxBridge({
    facade,
    enableBackendRpc: false,
    onHostEffect: (eff) => effects.push(eff),
  });

  expect(bridge.view().catalog.length).toBe(12);
  expect(bridge.view().wheelConfig.innerSlotIds.length).toBe(6);

  bridge.toggleReaction("artwork", "pixiv:42", "heart");
  const state1 = bridge.subjectState("artwork", "pixiv:42");
  expect(state1.emojiIds).toEqual(["heart"]);
  expect(state1.isKept).toBe(true);

  bridge.setRating("artwork", "pixiv:42", 8.74);
  expect(bridge.subjectState("artwork", "pixiv:42").rating).toBe(8.7);

  bridge.setWheelOption("secondRingEnabled", true);
  expect(bridge.view().wheelConfig.secondRingEnabled).toBe(true);

  bridge.upsertCustomEmoji({ glyph: "💎", label: "珍藏", groupKey: "favorite", equivalentTag: "gem" });
  expect(bridge.view().catalog.some((e) => e.emojiId === "custom:1")).toBe(true);
  bridge.deleteCustomEmoji("custom:1");
  expect(bridge.view().catalog.some((e) => e.emojiId === "custom:1")).toBe(false);

  const layout = bridge.computeLayout({
    anchorX: 180,
    anchorY: 160,
    viewportWidth: 380,
    viewportHeight: 340,
    innerCount: 6,
    outerCount: 6,
    shortcutCount: 0,
    hasRatingBar: true,
  });
  expect(layout.innerSlots.length).toBe(6);
  expect(layout.outerSlots.length).toBe(6);

  const hit = bridge.hitTest(layout.innerSlots[0].center, layout, true);
  expect(hit.kind).toBe("slot");
  expect(effects.map((e) => e.op)).toEqual([
    "persist_reaction_toggle",
    "persist_reaction_rating",
    "persist_reaction_wheel_config",
    "persist_custom_reaction_emoji",
    "delete_custom_reaction_emoji",
  ]);
  expect(requests.length).toBeGreaterThan(5);
});
