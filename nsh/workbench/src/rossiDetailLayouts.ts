import {
  previewPercent, ROSSI_DETAIL_DEFAULTS,
  type RossiDetailLayout, type RossiDetailLayouts,
} from "../../packages/venire-ui/src/components/detail/rossi_detail_layout";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { runRossiQuery } from "./rossiCruxBridge";

const siteKey = "detail.rossi.defaults";
// Freya uses dotted paths. A plugin identifier is a single opaque path segment.
const fallbackSourceKey = (id: string) =>
  "detail.rossi.sources.id_" + encodeURIComponent(id).replaceAll(".", "%2E");

interface CruxDetailSnapshot {
  readonly pluginId: string;
  readonly storageKey: string;
  readonly independent: boolean;
  readonly layout: RossiDetailLayout;
  readonly revision: number;
}

interface CruxDetailWritePlan {
  readonly key: string;
  readonly value: Record<string, unknown>;
  readonly snapshot: CruxDetailSnapshot;
}

function decodeFallback(raw: string): (RossiDetailLayout & { independent: boolean }) | undefined {
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return;
    return {
      fullscreen: data.fullscreen === true,
      tagsFirst: data.tagsFirst === true,
      previewPercent: previewPercent(data.previewPercent),
      independent: data.independent === true,
    };
  } catch { return; }
}

/** Thin persistence adapter delegating Rossi detail layout state, clamping,
 * source-key encoding, copy-on-independent, and reset rules to Rust Crux
 * (`core/venire_state_core::domain::rossi_detail_layout` via `rossi_query`).
 * Falls back cleanly only when native `StateFacade` is absent in pure-JS tests. */
export function createRossiDetailLayouts(
  store: Pick<FreyaSharedStore, "stringValue" | "setSettingValue">,
): RossiDetailLayouts {
  let revision = 0;

  const resolveKey = (id: string) => {
    const res = runRossiQuery<{ key?: string }>({
      op: "detail_layout_source_key",
      plugin_id: id,
    });
    return typeof res?.key === "string" ? res.key : fallbackSourceKey(id);
  };

  const resolveSnapshot = (id: string): CruxDetailSnapshot | null =>
    runRossiQuery<CruxDetailSnapshot>({
      op: "detail_layout_resolve",
      plugin_id: id,
      site_raw: store.stringValue(siteKey, ""),
      source_raw: store.stringValue(resolveKey(id), ""),
      revision,
    });

  const site = () => decodeFallback(store.stringValue(siteKey, "")) ?? ROSSI_DETAIL_DEFAULTS;
  const source = (id: string) => decodeFallback(store.stringValue(fallbackSourceKey(id), ""));

  return {
    independent(id) {
      const snap = resolveSnapshot(id);
      return snap ? snap.independent : !!source(id)?.independent;
    },
    read(id) {
      const snap = resolveSnapshot(id);
      if (snap?.layout) return snap.layout;
      const local = source(id);
      return local?.independent ? local : site();
    },
    setIndependent(id, enabled) {
      const plan = runRossiQuery<CruxDetailWritePlan>({
        op: "detail_layout_set_independent",
        plugin_id: id,
        site_raw: store.stringValue(siteKey, ""),
        source_raw: store.stringValue(resolveKey(id), ""),
        enabled,
        revision,
      });
      if (plan?.key && plan.value) {
        revision = plan.snapshot.revision;
        return store.setSettingValue(plan.key, plan.value);
      }
      // Pure-JS fallback when native bridge is unavailable.
      return store.setSettingValue(
        fallbackSourceKey(id),
        { ...(source(id) ?? site()), independent: enabled },
      );
    },
    update(id, patch) {
      const plan = runRossiQuery<CruxDetailWritePlan>({
        op: "detail_layout_update",
        plugin_id: id,
        site_raw: store.stringValue(siteKey, ""),
        source_raw: store.stringValue(resolveKey(id), ""),
        patch,
        revision,
      });
      if (plan?.key && plan.value) {
        revision = plan.snapshot.revision;
        return store.setSettingValue(plan.key, plan.value);
      }
      // Pure-JS fallback when native bridge is unavailable.
      const local = source(id);
      const current = local?.independent ? local : site();
      const next = {
        ...current,
        ...patch,
        previewPercent: previewPercent(patch.previewPercent ?? current.previewPercent),
      };
      return store.setSettingValue(local?.independent ? fallbackSourceKey(id) : siteKey, next);
    },
  };
}
