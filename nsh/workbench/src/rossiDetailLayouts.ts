import {
  previewPercent, ROSSI_DETAIL_DEFAULTS,
  type RossiDetailLayout, type RossiDetailLayouts,
} from "../../packages/venire-ui/src/components/detail/rossi_detail_layout";
import type { FreyaSharedStore } from "./freyaSharedStore";

const siteKey = "detail.rossi.defaults";
// Freya uses dotted paths. A plugin identifier is a single opaque path segment.
const sourceKey = (id: string) => "detail.rossi.sources.id_" + encodeURIComponent(id).replaceAll(".", "%2E");

function decode(raw: string): (RossiDetailLayout & { independent: boolean }) | undefined {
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

/** Use the existing settings.set / settings.export adapter, one write per
 * committed edit. Never write Ptilo's toolbar, module order or bubble mode. */
export function createRossiDetailLayouts(
  store: Pick<FreyaSharedStore, "stringValue" | "setSettingValue">,
): RossiDetailLayouts {
  const site = () => decode(store.stringValue(siteKey, "")) ?? ROSSI_DETAIL_DEFAULTS;
  const source = (id: string) => decode(store.stringValue(sourceKey(id), ""));
  return {
    independent: id => !!source(id)?.independent,
    read(id) {
      const local = source(id);
      return local?.independent ? local : site();
    },
    setIndependent(id, enabled) {
      // Keep the last private choice when temporarily following the site.
      return store.setSettingValue(sourceKey(id), {...(source(id) ?? site()), independent: enabled});
    },
    update(id, patch) {
      const local = source(id);
      const current = local?.independent ? local : site();
      const next = {...current, ...patch, previewPercent: previewPercent(patch.previewPercent ?? current.previewPercent)};
      return store.setSettingValue(local?.independent ? sourceKey(id) : siteKey, next);
    },
  };
}
