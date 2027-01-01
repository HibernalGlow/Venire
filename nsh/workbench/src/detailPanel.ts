import { StateFacade } from "venire-state-nshm";
import { batch, computed, signal } from "nsh";
import { readNested, writeNested } from "./freyaSharedStoreHelpers";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { encodePtiloDetailCustomizerConfig, PTILO_DETAIL_FREYA_KEYS, type PtiloDetailContextId, type PtiloDetailCustomizerConfig } from "../../packages/venire-ui/src/components/detail/detail_customizer_contract";
import { detailImagePreferences, flutterDetailPreferences, type EditZone, type DetailPosition } from "../../packages/venire-ui/src/components/detail/detail_zone";
import type { PtiloDetailSidebarMode } from "../../packages/venire-ui/src/components/detail/detail_sidebar_modes_contract";

type Output = { ticket: number; selected: boolean; context: PtiloDetailContextId;
  config: PtiloDetailCustomizerConfig; plans: (Record<string, unknown>|null)[]; texts:string[]; missing:number; complete:number };

export function panel<T = Output>(event: Record<string, unknown>): T | null {
  const reply = JSON.parse(StateFacade.detailPanel(JSON.stringify(event)));
  if (reply.error) throw Error(reply.error);
  return reply.output;
}
export function detailContext(nav: string) {
  return panel({op:"context",nav})?.context ?? "other";
}

const customizationKey = PTILO_DETAIL_FREYA_KEYS.toolbarCustomization;

function document(raw: string): Record<string, unknown> | undefined {
  if (!raw) return;
  try {
    const value = JSON.parse(raw);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* Invalid legacy JSON falls back to the individual keys. */ }
}

function legacyPreferences(store: FreyaSharedStore) {
  const {stringValue: str, boolValue: bool, numberValue: num} = store;
  return {
    style: str("cards.detailPresentationStyle", str("appearance.detailPresentation", str("detail.sidebarMode", ""))),
    side: str("cards.detailSidebarSide", str("appearance.detailSidebarSide", "right")),
    pinned: bool("cards.detailSidebarPinned", bool("appearance.detailSidebarPinned", true)),
    width: num("cards.detailSidebarWidthDp", num("detail.sidebarWidth",
      num("ptiloExtensions.detailSidebarWidthDp", num("detail.sidebarWidthDp", 420)))),
    auto: bool("cards.detailAutoAdaptNarrowWidth", bool("detail.autoAdaptForNarrowWidth", true)),
    fallback: str("cards.detailNarrowWidthFallbackStyle", str("detail.narrowWidthFallbackStyle", "floating_center")),
    compact: bool("cards.detailOverlayCompactButtons", false),
    bubble: bool("cards.detailShowBubbleButton", true),
    layout: bool("cards.detailShowStyleButton", true),
    order: store.hasKey("detail.moduleOrder") ? store.detailModuleOrder() : undefined,
    modules: document(store.detailModuleOrderJson() ?? "")?.modules,
  };
}

export function createDetailPresentation(store: FreyaSharedStore, nav: () => string, report: (e:unknown)=>void) {
  const context = computed(() => detailContext(nav()));
  const raw = computed(() => store.stringValue(customizationKey, ""));
  const zones = computed(() => {
    const config = document(raw());
    const legacy = config?.default || config?.globalZone ? undefined : legacyPreferences(store);
    return panel({op:"edit", config: config ?? {}, scope:"global", change:{kind:"hydrate", legacy}})?.config;
  });
  // Freya publishes optimistic writes synchronously. Keep just the most recent
  // unsent Crux projection while a write is pending (including cross-scene edits).
  type Write = {next: PtiloDetailCustomizerConfig; global: boolean; full: boolean};
  const queued = signal<Write | null>(null);
  const config = computed(() => queued()?.next ?? {...store.detailCustomizerConfig(), ...zones()});
  const zone = computed(() => config().contextOverrides[context()] ?? config().globalZone);
  let writing = false;
  // Publish the complete document first. A failed save must not leave an
  // optimistic value in either Freya mirror or overwrite a concurrent edit.
  async function writeKey(key: string, value: unknown) {
    const wire = typeof value === "object" ? JSON.stringify(value) : String(value);
    if (store.stringValue(key, "") === wire) return;
    const previous = readNested(store.snapshot(),key);
    const previousKv = store.kvCache()[key];
    try {
      await store.setSettingValue(key,value);
    } catch (error) {
      if (store.stringValue(key, "") === wire) {
        batch(() => {
          store.snapshot.update(current => writeNested(current,key,previous));
          store.kvCache.update(current => {
            const restored = {...current};
            if (previousKv === undefined) delete restored[key];
            else restored[key] = previousKv;
            return restored;
          });
        });
      }
      throw error;
    }
  }
  async function flush(write: Write) {
    writing = true;
    try {
      const {next, global, full} = write;
      await writeKey(customizationKey, encodePtiloDetailCustomizerConfig(next));
      const mirrors = {
        ...(global ? flutterDetailPreferences(next.globalZone) : {}),
        ...(full ? detailImagePreferences(next) : {}),
      };
      const writes = Object.entries(mirrors).filter(([,value]) => value !== undefined)
        .map(([key,value]) => writeKey(key,value));
      const results = await Promise.allSettled(writes);
      for (const result of results) if (result.status === "rejected") report(result.reason);
    } catch (error) {
      report(error);
    } finally {
      writing = false;
      const pending = queued();
      if (pending) batch(() => {
        queued.set(null);
        void flush(pending);
      });
    }
  }
  function persist(next: PtiloDetailCustomizerConfig, global: boolean, full: boolean) {
    if (!writing) return void flush({next, global, full});
    const previous = queued();
    queued.set({next, global: global || !!previous?.global, full: full || !!previous?.full});
  }
  const save = (next: PtiloDetailCustomizerConfig) => persist(next, false, true);
  const edit: EditZone = (scope,change) => {
    const next = panel({op:"edit",config:config(),scope,change})?.config;
    if (next) persist(next, scope === "global", scope === "global" && change.kind === "reset");
  };
  // Match the per-scene menu and module editor. Only the explicit global
  // editor writes the defaults shared with other navigation contexts.
  const scope = () => context();
  const position = computed<DetailPosition>(() => zone().position ?? store.detailSidebarMode());
  const mode = computed<PtiloDetailSidebarMode>(() => {
    const value = position();
    if (value === "domeSheet") return "floatingCenter";
    if (value === "floatingLeft" || value === "floatingRight") return "fullFloating";
    return value;
  });
  return {
    context, config, edit, save, mode,
    width: () => zone().sidebarWidth ?? store.detailSidebarWidthDp(),
    changeMode: (mode:DetailPosition) => edit(scope(),{kind:"position",mode}),
    resize: (sidebarWidth:number) => edit(scope(),{kind:"patch",fields:{sidebarWidth}}),
  };
}
