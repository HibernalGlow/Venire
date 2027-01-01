// Effect adapter for DetailPanel. Do not interpret provider order or select
// translations here. The same ticket namespace covers all RPC phases.
import type { DetailCommentItem, PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import type { DetailEngineChoice, DetailTranslationCapabilities, TranslationCloudProvider, DetailTranslationOrigin, DetailTranslationPreferences } from "../../packages/venire-ui/src/components/detail/detail_translation";
import type { RpcDispatcher } from "./ptiloBackendCodec";

type Input = PtiloArtworkDetailData;
type RecordValue = Record<string, unknown>;
type Plan = RecordValue & { dictionary?: RecordValue; apple?: RecordValue };
type Job = { ticket: number; plans: (Plan | null)[] };
export type Intent = "sync" | "toggle" | "retry" | "original" | "manual" | "tags";

export interface Projection {
  session: unknown;
  choice?: DetailEngineChoice;
  texts: string[];
  origins: (DetailTranslationOrigin | null)[];
  complete: number;
  active: boolean;
  tagsTranslated?: boolean;
  failed: boolean;
}

export function detailTextInput(work: Input) {
  const fields = [
    {kind:"title", text:work.title.trim(), official:work.translatedTitle},
    {kind:"author", text:work.artistName.trim(), official:work.translatedArtistName},
    {kind:"body", text:work.description ?? ""},
    ...work.tags.map(tag => ({kind:"tag", text:tag.label, official:tag.translatedLabel, inline:true})),
  ];
  const append = (rows?: readonly DetailCommentItem[]) => {
    for (const row of rows ?? []) {
      fields.push({kind:"author", text:row.author}, {kind:"body", text:row.text});
      if (row.replies?.length) append(row.replies);
    }
  };
  append(work.comments);
  return {work:work.id, source:work.sourceId || work.sourceLabel || "pixiv", fields};
}

// Only map the display projection. IDs, tag names, timestamps, and action
// payloads always come from the latest original DTO.
export function projectText(work: Input, result: Projection): PtiloArtworkDetailData | undefined {
  if (!result.complete) return undefined;
  const {texts, origins} = result;
  let offset = 3 + work.tags.length;
  const comments = (rows?: readonly DetailCommentItem[]): DetailCommentItem[] | undefined =>
    rows?.map(row => ({
      ...row, author:texts[offset++] ?? row.author, text:texts[offset++] ?? row.text,
      replies:comments(row.replies),
    }));
  return {
    ...work, title:texts[0] ?? work.title, artistName:texts[1] ?? work.artistName,
    description:texts[2] || work.description,
    tags:work.tags.map((tag,i) => ({
      ...tag, translatedLabel:origins[3+i] ? texts[3+i] : undefined,
    })),
    comments:comments(work.comments),
  };
}

// Treat older or partially implemented hosts as unavailable. No opaque RPC
// result, error object or credential may reach the durable settings or Crux.
export async function readCapabilities(rpc: RpcDispatcher): Promise<DetailTranslationCapabilities> {
  let value: Partial<DetailTranslationCapabilities> | undefined;
  try { value = await rpc("translation.capabilities",{}); } catch {}
  const cloud = value?.cloud === true;
  return {apple:value?.apple === true, cloud,
    baidu:cloud && value?.baidu === true, microsoft:cloud && value?.microsoft === true};
}

export async function saveTranslationCredential(
  rpc: RpcDispatcher, capabilities: DetailTranslationCapabilities | undefined,
  provider: TranslationCloudProvider, account: string, key: string,
): Promise<DetailTranslationCapabilities | null> {
  if (capabilities?.cloud!==true || (provider!=="baidu" && provider!=="microsoft")
    || !key.trim() || (provider==="baidu" && !account.trim())) return null;
  try {
    const reply = await rpc<{ok?:boolean;configured?:boolean}|boolean|undefined>("translation.credentials.set",
      {provider,account:account.trim(),key:key.trim()});
    if (reply===false || (reply && typeof reply==="object" && (reply.ok===false || reply.configured===false))) return null;
    return await readCapabilities(rpc);
  } catch {
    return null;
  }
}

// Preserve Flutter preference keys. Ephemeral native capabilities, continuations
// and credential fields are never valid keys in ptiloExtensions.detailTranslation.
export function translationPreferences(value: unknown): DetailTranslationPreferences {
  if (!value || typeof value!=="object" || Array.isArray(value)) return {};
  const v = value as Record<string,unknown>;
  const result:Record<string,unknown> = {};
  for(const key of ["automatic","enableThinking"]) if(typeof v[key]==="boolean") result[key]=v[key];
  for(const key of ["engine","display","model","localUrl","localModel"]) if(typeof v[key]==="string") result[key]=v[key];
  for(const key of ["concurrency","segmentChars"]) if(Number.isInteger(v[key])) result[key]=v[key];
  for(const key of ["parallel","fallbacks"]) if(Array.isArray(v[key])) {
    result[key]=v[key].filter(id=>typeof id==="string");
  }
  for(const key of ["routes","preferredEngines"]) {
    const record=v[key] as Record<string,unknown>;
    if(!record || typeof record!=="object") continue;
    const fields:Record<string,unknown> = {};
    for(const kind of ["title","tag","body","author"]) {
      const item=record[kind];
      if(key==="routes" && Array.isArray(item)) fields[kind]=item.filter(id=>typeof id==="string");
      if(key==="preferredEngines" && typeof item==="string") fields[kind]=item;
    }
    result[key]=fields;
  }
  return result;
}

export interface TranslationInput {
  capabilities?: DetailTranslationCapabilities;
  key: string;
  settings: DetailTranslationPreferences;
  source: ReturnType<typeof detailTextInput>;
  target: string;
  bilingual: boolean;
  previous: unknown;
  intent: Intent;
  choice?: DetailEngineChoice;
}

export async function sendDetailTranslation(
  input: TranslationInput,
  dispatch: (event: RecordValue) => unknown,
  rpc: RpcDispatcher,
  current: () => boolean,
): Promise<Projection | null> {
  const {key, settings, source:{work,source,fields}, target, bilingual, intent, previous, choice} = input;
  const request = {
    op:"translate", key, target, fields,
    settings:{...translationPreferences(settings), detailSession:{work, source, bilingual, intent, previous, choice,
      capabilities:input.capabilities, phase:undefined as unknown}},
    dictionary:undefined as unknown,
    // The session sync event also resolves offline-only fields when auto is
    // off. Rust authorizes engine work separately for each intent.
    automatic:intent === "sync" && settings.automatic === true && settings.display !== "originalOnly",
  };
  let job = dispatch(request) as Job | null;
  if (job?.plans[0]?.dictionary) {
    type Item = {tag:string; displayName?:string; card?:{preferredDisplay?:{source?:string}}};
    const dictionary = [];
    for (const plan of job.plans) {
      if (!current() || !plan?.dictionary) return null;
      const result = await rpc<{items?:Item[]}>("tags.translate_batch",plan.dictionary).catch(() => null);
      if (!current()) return null;
      if (Array.isArray(result?.items)) for (const item of result.items) {
        dictionary.push({tag:item.tag, displayName:item.displayName, source:item.card?.preferredDisplay?.source});
      }
    }
    request.dictionary = dictionary;
    job = dispatch(request) as Job | null;
  }
  // Each phase consumes its own ticket. Rust keeps successful slots in the
  // opaque continuation, and emits at most Rust → Apple → Rust.
  for (let round=0; round<3; round++) {
    if (!job) throw Error("detail_translation_rejected");
    const replies: unknown[] = [];
    for (const plan of job.plans) {
      if (!current()) return null;
      if (!plan) { replies.push(null); continue; }
      try {
        replies.push(plan.apple ? await rpc("translation.apple",plan.apple)
          : await rpc("translation.translate",plan));
      } catch {
        replies.push(null);
      }
    }
    if (!current()) return null;
    const output = dispatch({op:"translated",ticket:job.ticket,replies,display:""}) as
      Projection | {next:unknown} | null;
    if (!output || !("next" in output)) return output;
    if (round===2) break;
    request.settings.detailSession.phase = output.next;
    job = dispatch(request) as Job | null;
  }
  throw Error("detail_translation_invalid_continuation");
}
