import { describe, expect, test } from "bun:test";
import {
  createFeedDensityCruxController,
  DEFAULT_FEED_DENSITY_VIEW,
  DEFAULT_TIMELINE_CONFIG,
  type FeedDensityStateFacadePort,
  type FeedDensityStorePort,
  type FeedDensityViewModel,
  type TimelineConfig,
} from "./feedDensityCruxBridge";

function createMemoryStore(initial: Record<string, unknown> = {}): FeedDensityStorePort & {
  writes: Record<string, unknown>;
} {
  const data: Record<string, unknown> = { ...initial };
  const writes: Record<string, unknown> = {};
  return {
    writes,
    stringValue(key, fallback) {
      const v = data[key];
      return v === undefined || v === null ? fallback : String(v);
    },
    boolValue(key, fallback) {
      const v = data[key];
      if (typeof v === "boolean") return v;
      if (typeof v === "string") return v.toLowerCase() === "true";
      return fallback;
    },
    numberValue(key, fallback) {
      const v = Number(data[key]);
      return Number.isFinite(v) ? v : fallback;
    },
    async setSettingValue(key, value) {
      data[key] = value;
      writes[key] = value;
    },
  };
}

describe("feedDensityCruxBridge", () => {
  test("dispatches mutations through Crux StateFacade and persists returned KV + timeline effects", () => {
    let rev = 0;
    let model: FeedDensityViewModel = { ...DEFAULT_FEED_DENSITY_VIEW };
    const dispatched: Record<string, unknown>[] = [];

    const mockFacade: FeedDensityStateFacadePort = {
      dispatch(eventJson) {
        const parsed = JSON.parse(eventJson) as { domain: string; payload: Record<string, unknown> };
        dispatched.push(parsed);
        const p = parsed.payload;
        if (p.type === "set_masonry_min_width_dp") {
          const w = Math.max(140, Math.min(320, Number(p.width_dp)));
          rev += 1;
          model = { ...model, masonry_min_width_dp: w, masonry_tier: w <= 170 ? "compact" : "medium" };
          return JSON.stringify({
            ok: true,
            changed: true,
            revision: rev,
            effects: [{ op: "persist_feed_density_settings", entries: { "cards.cardMinWidthDp": w } }],
          });
        }
        if (p.type === "apply_timeline_preset") {
          rev += 1;
          const cfg: TimelineConfig = {
            ...DEFAULT_TIMELINE_CONFIG,
            enabled: true,
            subGroup: "artist",
            collapseAfter: 6,
            intraSort: "timeDesc",
          };
          model = { ...model, timelines: { ...model.timelines, [String(p.destination)]: cfg } };
          return JSON.stringify({
            ok: true,
            changed: true,
            revision: rev,
            effects: [
              {
                op: "persist_feed_timeline_config",
                destination: p.destination,
                config_json: JSON.stringify(cfg),
              },
            ],
          });
        }
        return JSON.stringify({ ok: true, changed: false, revision: rev, effects: [] });
      },
      getViewModel() {
        return JSON.stringify({ revision: rev, data: { feed_density: model } });
      },
    };

    const store = createMemoryStore();
    const persistedTimelines: Array<{ dest: string; config: TimelineConfig }> = [];
    const ctrl = createFeedDensityCruxController(store, {
      destination: "following",
      facade: mockFacade,
      onPersistTimeline: (dest, config) => {
        persistedTimelines.push({ dest, config });
      },
    });

    expect(ctrl.cruxActive()).toBe(true);
    ctrl.setMasonryMinWidthDp(160);
    expect(ctrl.view().masonry_min_width_dp).toBe(160);
    expect(ctrl.view().masonry_tier).toBe("compact");
    expect(store.writes["cards.cardMinWidthDp"]).toBe(160);

    ctrl.applyTimelinePreset("dailyFollow");
    expect(ctrl.timelineConfig().enabled).toBe(true);
    expect(persistedTimelines.length).toBe(1);
    expect(persistedTimelines[0].dest).toBe("following");
    expect(dispatched.some((e) => e.domain === "feed_density")).toBe(true);
  });

  test("fallback mode clamps bounds, toggles social arrangements, and resets all 15+ Flutter defaults", () => {
    const store = createMemoryStore({
      "cards.cardMinWidthDp": 260,
      "cards.cardGridSpacingDp": 18,
      "cards.socialFeedMinWidthDp": 580,
      "cards.mergeSingleImagePosts": true,
      "cards.cardTagDisplayMode": "ALL",
    });

    const persistedTimelines: Array<{ dest: string; config: TimelineConfig }> = [];
    const ctrl = createFeedDensityCruxController(store, {
      destination: "recommend",
      facade: null,
      onPersistTimeline: (dest, config) => {
        persistedTimelines.push({ dest, config });
      },
    });

    expect(ctrl.view().masonry_min_width_dp).toBe(260);
    expect(ctrl.view().masonry_tier).toBe("loose");
    expect(ctrl.view().social_tier).toBe("loose");
    expect(ctrl.view().social_arrangement).toBe("merged");
    expect(ctrl.view().card_tag_display_mode).toBe("all");

    ctrl.setMasonryMinWidthDp(999);
    expect(ctrl.view().masonry_min_width_dp).toBe(320);

    ctrl.setSocialArrangement("double");
    expect(ctrl.view().social_arrangement).toBe("double");
    expect(store.writes["cards.socialPostColumnMode"]).toBe("DOUBLE");
    expect(store.writes["cards.mergeSingleImagePosts"]).toBe(false);

    ctrl.setCardTagDisplayMode("favorites_only");
    expect(store.writes["cards.cardTagDisplayMode"]).toBe("FAVORITES_ONLY");
    expect(store.writes["cards.cardShowTags"]).toBe(true);

    ctrl.reset(true);
    expect(ctrl.view().masonry_min_width_dp).toBe(210);
    expect(ctrl.view().grid_spacing_dp).toBe(12);
    expect(ctrl.view().social_feed_min_width_dp).toBe(460);
    expect(ctrl.view().social_multi_column_threshold_dp).toBe(600);
    expect(ctrl.view().social_arrangement).toBe("single");
    expect(ctrl.view().card_tag_display_mode).toBe("off");
    expect(store.writes["cards.cardMinWidthDp"]).toBe(210);
    expect(store.writes["cards.masonryHoverMagnifier"]).toBe(false);
    expect(persistedTimelines.at(-1)?.config.enabled).toBe(false);
  });
});
