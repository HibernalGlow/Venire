import {batch, cleanup, computed, effect, signal, untracked} from "nsh";
import type {PtiloArtworkDetailData} from "../../packages/venire-ui/src/components/detail/detail_tokens";
import type {DetailEngineChoice, DetailTranslation, DetailTranslationPreferences} from "../../packages/venire-ui/src/components/detail/detail_translation";
import type {FreyaSharedStore} from "./freyaSharedStore";
import {readNested, writeNested} from "./freyaSharedStoreHelpers";
import {dispatchRpc} from "./ptiloBackend";
import {panel} from "./detailPanel";
import {detailTextInput, projectText, sendDetailTranslation, type Intent, type Projection} from "./detailTranslationTransport";

const preference = "ptiloExtensions.detailTranslation";
let nextSession = 0;
const writes = new WeakMap<FreyaSharedStore, Promise<void>>();

function read(raw: string): DetailTranslationPreferences {
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {}
  return {};
}

// Freya updates both mirrors optimistically before awaiting settings.set.
// Serialize edits from mounted panels and roll back just this key on failure.
function save(store: FreyaSharedStore, patch: DetailTranslationPreferences, fail: () => void) {
  const pending = writes.get(store) ?? Promise.resolve();
  const write = pending.then(async () => {
    const raw = store.stringValue(preference,"{}");
    const previous = readNested(store.snapshot(),preference);
    const previousKv = store.kvCache()[preference];
    const next = JSON.stringify({...read(raw), ...patch});
    if (raw === next) return;
    try {
      await store.setSettingValue(preference,next);
    } catch {
      if (store.stringValue(preference,"{}") === next) {
        batch(() => {
          store.snapshot.update(value => writeNested(value,preference,previous));
          store.kvCache.update(value => {
            const restored = {...value};
            if (previousKv === undefined) delete restored[preference];
            else restored[preference] = previousKv;
            return restored;
          });
        });
      }
      fail();
    }
  });
  writes.set(store,write);
}

export function createDetailTranslation(store:FreyaSharedStore, data:()=>PtiloArtworkDetailData|null,
    loading:()=>boolean, fail:()=>void):DetailTranslation {
  const key = "detail:" + ++nextSession;
  const encoded = computed(() => store.stringValue(preference,"{}"));
  const preferences = computed(() => read(encoded()));
  const target = computed(() => store.stringValue("novelReader.translateTargetLang","zh-CN").trim() || "zh-CN");
  const bilingual = computed(() => store.stringValue("novelReader.translateDisplayStyle","REPLACE") === "BILINGUAL");
  const mode = () => preferences().display ?? (bilingual() ? "translatedBelow" : "translatedOnly");
  const automatic = () => preferences().automatic === true && mode() !== "originalOnly";
  const busy = signal(false);
  const transportFailed = signal(false);
  const result = signal<{source:string; value: Projection} | null>(null);
  const source = computed(() => {
    const work = data();
    if (!work || !work.id || work.breezePluginId) return "";
    return JSON.stringify(detailTextInput(work));
  });
  // Do not retranslate when a thumbnail, bookmark, count or tag tone changes.
  // Never render a previous work during the gap before its effect is flushed.
  const projected = computed(() => {
    const latest = result();
    return latest?.source === source() ? latest.value : undefined;
  });
  const displayed = computed(() => {
    const work = data(), value = projected();
    return work && value ? projectText(work,value) : undefined;
  });

  let generation = 0;
  let disposed = false;
  let continuation: unknown;
  function cancel() {
    generation++;
    panel({op:"cancel",key});
    busy.set(false);
  }
  async function run(intent: Intent, choice?: DetailEngineChoice) {
    const text = source();
    if (disposed || !text) return;
    const session = ++generation;
    const current = () => !disposed && generation === session && source() === text;
    busy.set(true);
    transportFailed.set(false);
    try {
      const value = await sendDetailTranslation({
        key, intent, choice, previous:continuation, source:JSON.parse(text),
        settings:preferences(), target:target(), bilingual:bilingual(),
      },panel,dispatchRpc,current);
      if (!current() || !value) return;
      continuation = value.session;
      result.set({source:text,value});
    } catch {
      if (current()) {
        panel({op:"cancel",key});
        transportFailed.set(true);
      }
    } finally {
      if (current()) busy.set(false);
    }
  }

  effect(() => {
    const text = source(), pending = loading();
    encoded(); target(); bilingual();
    untracked(() => {
      if (!text) {
        cancel();
        result.set(null);
        continuation = undefined;
        transportFailed.set(false);
      } else if (!pending) {
        void run("sync");
      } else if (result()?.source !== text) {
        cancel();
        result.set(null);
        transportFailed.set(false);
      }
    });
  });
  cleanup(() => { disposed=true; cancel(); });
  return {
    displayed, busy, preferences, mode, automatic,
    failed:() => transportFailed() || projected()?.failed === true,
    active:() => projected()?.active === true,
    engine:() => projected()?.choice?.engine ?? preferences().engine ?? "google",
    choice:() => projected()?.choice,
    choose:choice => { if (!busy()) void run("manual", choice); },
    dictionaryStatus:() => dispatchRpc("dictionary.status",{}),
    tagOrigin:index => projected()?.origins[index+3] ?? undefined,
    retry:() => { if (!busy()) void run("retry"); },
    original:() => void run("original"),
    toggle:() => { if (!busy()) void run("toggle"); },
    update:patch => save(store,
      patch.automatic && mode() === "originalOnly" ? {display:"translatedOnly",...patch} : patch,
      () => { if (!disposed) fail(); }),
  };
}
