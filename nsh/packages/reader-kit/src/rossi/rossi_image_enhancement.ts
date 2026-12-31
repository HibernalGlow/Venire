import { cleanup, effect, pixelRatio, signal, untracked } from "nsh";
import type { ReaderUpscaleState } from "./rossi_native_session";

type Track = { index: number; src: string; loaded?: boolean };
type Projection = { tracks?: Track[]; pending?: boolean; upscale?: ReaderUpscaleState };
type Bridge = {
  imageEnhancement(session: number, width: number, height: number): string;
  imagePresented(session: number, index: number, src: string, ok: boolean): void;
};

// The native queue owns scheduling, retries, source identities and file lifetime.
// TSX keeps just the visible URIs and their Image load acknowledgements.
export function imageEnhancement(
  reader: Bridge,
  viewport: () => { session: number; width: number; height: number } | undefined,
  receive: (state: ReaderUpscaleState) => void,
) {
  const tracks = signal<readonly Track[]>([]);
  let refresh: (() => void) | undefined;
  effect(() => {
    const view = viewport();
    const ratio = pixelRatio();
    if (!view || typeof reader.imageEnhancement !== "function") {
      tracks.set([]);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = () => {
      if (timer != null) clearTimeout(timer);
      const result: Projection = JSON.parse(reader.imageEnhancement(
        view.session, Math.round(view.width * ratio), Math.round(view.height * ratio),
      ));
      const next = result.tracks ?? [];
      const old = tracks();
      if (old.length !== next.length || next.some((v, i) => v.src !== old[i].src || v.loaded !== old[i].loaded || v.index !== old[i].index)) {
        tracks.set(next);
      }
      if (result.upscale) receive(result.upscale);
      if (result.pending) timer = setTimeout(poll, 60);
    };
    refresh = poll;
    untracked(poll);
    cleanup(() => {
      if (timer != null) clearTimeout(timer);
      refresh = undefined;
    });
  });
  return {
    src: (index: number) => tracks().find(v => v.index === index)?.src,
    presented: (index: number) => tracks().some(v => v.index === index && v.loaded),
    loaded(index: number, src: string, ok: boolean) {
      const current = viewport();
      if (!current || !tracks().some(t => t.index === index && t.src === src)) return;
      reader.imagePresented(current.session, index, src, ok);
      refresh?.();
    },
  };
}
