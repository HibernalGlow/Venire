// Effect adapter for DetailPanel. Do not interpret provider order or select
// translations here. The same ticket namespace covers both RPC phases.
import type { DetailCommentItem, PtiloArtworkDetailData } from "../../packages/venire-ui/src/components/detail/detail_tokens";
import type { DetailEngineChoice, DetailTranslationOrigin, DetailTranslationPreferences } from "../../packages/venire-ui/src/components/detail/detail_translation";
import type { RpcDispatcher } from "./ptiloBackendCodec";

type Input = PtiloArtworkDetailData & {
  sourceId?: string;
  translatedTitle?: string;
  translatedArtistName?: string;
};
type RecordValue = Record<string, unknown>;
type Plan = RecordValue & { dictionary?: RecordValue };
type Job = { ticket: number; plans: (Plan | null)[] };
export type Intent = "sync" | "toggle" | "retry" | "original" | "manual";

export interface Projection {
  session: unknown;
  choice?: DetailEngineChoice;
  texts: string[];
  origins: (DetailTranslationOrigin | null)[];
  complete: number;
  active: boolean;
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

export interface TranslationInput {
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
    settings:{...settings, detailSession:{work, source, bilingual, intent, previous, choice}},
    // The session sync event also resolves offline-only fields when auto is
    // off. Rust authorizes engine work separately for each intent.
    automatic:intent === "sync" && settings.automatic === true && settings.display !== "originalOnly",
  };
  let job = dispatch(request) as Job | null;
  const query = job?.plans[0]?.dictionary;
  if (query) {
    type Item = {tag:string; displayName?:string; card?:{preferredDisplay?:{source?:string}}};
    const result = await rpc<{items?:Item[]}>("tags.translate_batch",query).catch(() => null);
    if (!current()) return null;
    const dictionary = Array.isArray(result?.items) ? result.items.map(item => ({
      tag:item.tag, displayName:item.displayName, source:item.card?.preferredDisplay?.source,
    })) : [];
    job = dispatch({...request,dictionary}) as Job | null;
  }
  if (!job) throw Error("detail_translation_rejected");
  const replies: unknown[] = [];
  for (const plan of job.plans) {
    if (!current()) return null;
    replies.push(plan ? await rpc("translation.translate",plan).catch(() => null) : null);
  }
  if (!current()) return null;
  return dispatch({op:"translated", ticket:job.ticket, replies, display:""}) as Projection | null;
}
