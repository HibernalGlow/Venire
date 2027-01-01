import { batch, untracked } from "nsh";
import type { FreyaSharedStore } from "./freyaSharedStore";
import { readNested, writeNested } from "./freyaSharedStoreHelpers";

export const wheelKey = "reactions.wheelConfig";
export const autoBookmarkKey = "reactions.autoBookmarkOnReact";

// Freya publishes both mirrors before the write completes. Remember the last
// acknowledged pair per key, including its encoded KV form. A failed older
// write must not roll back a newer slider value, even when both values match.
export function reactionPreferenceWriter(store: FreyaSharedStore, failure:(e:unknown)=>void) {
  const capture = (key:string) => ({
    value:readNested(untracked(store.snapshot), key),
    encoded:untracked(store.kvCache)[key],
  });
  type Flight = {confirmed:ReturnType<typeof capture>; sequence:number};
  const writing = new Map<string,Flight>();
  return async (key:typeof wheelKey | typeof autoBookmarkKey, value:string | boolean) => {
    const flight = writing.get(key) ?? {confirmed:capture(key),sequence:0};
    writing.set(key,flight);
    const sequence = ++flight.sequence;
    try {
      // setSettingValue serializes requests for the same preference.
      const request = store.setSettingValue(key,value);
      const published = capture(key);
      await request;
      flight.confirmed = published;
    } catch (error) {
      if (sequence !== flight.sequence || capture(key).value !== value) return;
      const previous = flight.confirmed;
      batch(() => {
        store.snapshot.update(s => writeNested(s,key,previous.value));
        store.kvCache.update(s => {
          const next = {...s};
          if (previous.encoded === undefined) delete next[key];
          else next[key] = previous.encoded;
          return next;
        });
      });
      failure(error);
    } finally {
      if (flight.sequence === sequence) writing.delete(key);
    }
  };
}
