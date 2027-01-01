import type {DictionaryReply} from "../../packages/venire-ui/src/components/detail/detail_dictionary";
import {batch, cleanup, computed, effect, signal, untracked, type Signal} from "nsh";
import type {PtiloArtworkDetailData} from "../../packages/venire-ui/src/components/detail/detail_tokens";
import type {DetailEngineChoice, DetailTranslation, DetailTranslationCapabilities, DetailTranslationPreferences} from "../../packages/venire-ui/src/components/detail/detail_translation";
import type {FreyaSharedStore} from "./freyaSharedStore";
import {readNested, writeNested} from "./freyaSharedStoreHelpers";
import {dispatchRpc} from "./ptiloBackend";
import {panel} from "./detailPanel";
import {detailTextInput, projectText, readCapabilities, saveTranslationCredential, sendDetailTranslation, translationPreferences, type Intent, type Projection} from "./detailTranslationTransport";

const preference = "ptiloExtensions.detailTranslation";
let nextSession = 0;
// Invalidate every mounted projection, including detached detail bubbles.
export const dictionaryRevision = signal(0);
interface PreferenceWriter {
  pending: Promise<void>;
  // Keep all mounted detail panels on the last confirmed preference while
  // Freya's optimistic mirror is changing, especially before enabling auto.
  previous: Signal<string | undefined>;
}
const writes = new WeakMap<FreyaSharedStore, PreferenceWriter>();

function writerFor(store: FreyaSharedStore): PreferenceWriter {
  let writer = writes.get(store);
  if (!writer) {
    writer = {pending:Promise.resolve(), previous:signal<string | undefined>(undefined)};
    writes.set(store,writer);
  }
  return writer;
}

function read(raw: string): DetailTranslationPreferences {
  try {
    return translationPreferences(JSON.parse(raw));
  } catch {}
  return {};
}

// Freya updates both mirrors optimistically before awaiting settings.set.
// Serialize edits from mounted panels and roll back just this key on failure.
function save(store: FreyaSharedStore, patch: DetailTranslationPreferences, fail: () => void) {
  const writer = writerFor(store);
  writer.pending = writer.pending.then(async () => {
    const raw = store.stringValue(preference,"{}");
    const previous = readNested(store.snapshot(),preference);
    const previousKv = store.kvCache()[preference];
    const next = JSON.stringify(translationPreferences({...read(raw), ...patch}));
    if (raw === next) return;
    writer.previous.set(raw);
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
    } finally {
      writer.previous.set(undefined);
    }
  });
}

export function createDetailTranslation(store:FreyaSharedStore, data:()=>PtiloArtworkDetailData|null,
    loading:()=>boolean, fail:()=>void):DetailTranslation {
  const key = "detail:" + ++nextSession;
  const writer = writerFor(store);
  const encoded = computed(() => writer.previous() ?? store.stringValue(preference,"{}"));
  const preferences = computed(() => read(encoded()));
  const target = computed(() => store.stringValue("novelReader.translateTargetLang","zh-CN").trim() || "zh-CN");
  const bilingual = computed(() => store.stringValue("novelReader.translateDisplayStyle","REPLACE") === "BILINGUAL");
  const mode = () => preferences().display ?? (bilingual() ? "translatedBelow" : "translatedOnly");
  const automatic = () => preferences().automatic === true && mode() !== "originalOnly";
  const capabilities = signal<DetailTranslationCapabilities | undefined>(undefined);
  const ready = signal(false);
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
  let probing = false;
  function probe() {
    if (probing) return;
    probing = true;
    void readCapabilities(dispatchRpc).then(value => {
      if (!disposed) batch(()=>{ capabilities.set(value); ready.set(true); });
    });
  }
  function cancel() {
    generation++;
    panel({op:"cancel",key});
    busy.set(false);
  }
  async function run(intent: Intent, choice?: DetailEngineChoice) {
    const text = source();
    if (disposed || !text || !ready()) return;
    const session = ++generation;
    const current = () => !disposed && generation === session && source() === text;
    busy.set(true);
    transportFailed.set(false);
    try {
      const value = await sendDetailTranslation({
        key, intent, choice, previous:continuation, source:JSON.parse(text),
        capabilities:capabilities(), settings:preferences(), target:target(), bilingual:bilingual(),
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
    const initialized = ready();
    encoded(); target(); bilingual(); dictionaryRevision();
    untracked(() => {
      if (!text) {
        cancel();
        result.set(null);
        continuation = undefined;
        transportFailed.set(false);
      } else if (!initialized) {
        probe();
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
    displayed, busy:() => busy() || (!!source() && !ready()), preferences, mode, automatic, capabilities,
    configure:async (provider,account,secret,activate) => {
      const text = source();
      if (disposed || !text) return false;
      const next = await saveTranslationCredential(dispatchRpc,capabilities(),provider,account,secret);
      if (!next || disposed) return false;
      capabilities.set(next);
      if (!next[provider] || source()!==text) return false;
      // Replacing an existing key also invalidates prior failures even when
      // all capability bits remain unchanged.
      continuation = undefined;
      if (activate) void run("manual",{engine:provider});
      else if (!loading()) void run("sync");
      return true;
    },
    failed:() => transportFailed() || projected()?.failed === true,
    active:() => projected()?.active === true,
    engine:() => projected()?.choice?.engine ?? preferences().engine ?? "google",
    choice:() => projected()?.choice,
    choose:choice => { if (!busy()) void run("manual", choice); },
    dictionary:async input => {
      const plan = panel<{method:string;params:Record<string,unknown>;refresh:boolean}>({
        op:"dictionary", input:{...input,locale:target()},
      });
      if (!plan || disposed) throw Error("invalid_dictionary_request");
      const reply = await dispatchRpc<DictionaryReply<typeof input.kind>>(plan.method,plan.params);
      if (plan.refresh) dictionaryRevision.update(value=>value+1);
      return reply;
    },
    dictionaryStatus:() => dispatchRpc("dictionary.status",{}),
    tagsTranslated:()=>projected()?.tagsTranslated === true,
    toggleTags:()=>{ if (!busy() && mode() !== "originalOnly") void run("tags"); },
    tagOrigin:index => projected()?.origins[index+3] ?? undefined,
    retry:() => { if (!busy()) void run("retry"); },
    original:() => void run("original"),
    toggle:() => { if (!busy()) void run("toggle"); },
    update:patch => save(store,
      patch.automatic && mode() === "originalOnly" ? {display:"translatedOnly",...patch} : patch,
      () => { if (!disposed) fail(); }),
  };
}
