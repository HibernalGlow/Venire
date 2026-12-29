import type { RossiReaderFitMode, RossiReaderLayoutMode } from "./rossi_reader_contract";

export type RossiSourceDescriptor = {
  readonly page?: number;
  readonly sourceId?: string;
} & (
  | { readonly kind: "local"; readonly path: string; readonly initialPageName?: string }
  | {
      readonly kind: "ptilo";
      readonly artworkId: string;
      readonly pages: readonly { readonly src: string; readonly thumbnailUrl?: string }[];
    }
);

export interface RossiReaderFacade {
  open(descriptor: RossiSourceDescriptor): number;
  close(): void;
  next(): void;
  prev(): void;
  goTo(page: number): void;
  setMode(mode: RossiReaderLayoutMode | "double"): void;
  setDirection(direction: "ltr" | "rtl"): void;
  setFit(fit: RossiReaderFitMode): void;
  rotate(degrees: number): void;
  zoomTo(zoom: number): void;
}

export type ReaderPageEvent = { session: number; page: number; pageCount: number };
export type ReaderEvents = {
  pageChanged: ReaderPageEvent;
  loadState: ReaderPageEvent & { state: string };
  zoomChanged: { session: number; zoom: number };
  error: { session: number; message: string };
};

// The native commands target a singleton. Never let an outgoing route close
// its replacement, even if its cleanup runs after the next route's open.
let active: number | undefined;

// Rust receives a physical-pixel fit plus a relative zoom. Never pass the
// desktop backing scale as a zoom factor, even when a window changes screens.
export function applyReaderScale(
  reader: RossiReaderFacade,
  fit: RossiReaderFitMode = "original",
  zoom = 1,
) {
  reader.setFit(fit);
  reader.zoomTo(zoom);
}

export function openReaderSession(facade: RossiReaderFacade, source: RossiSourceDescriptor) {
  const session = facade.open(source);
  if (!Number.isSafeInteger(session) || session <= 0) return null;
  active = session;
  try {
    applyReaderScale(facade);
  } catch (error) {
    active = undefined;
    facade.close();
    throw error;
  }
  let disposed = false;
  let lastPage: number | undefined;
  const owns = (id: number) => !disposed && id === session && active === session;
  return {
    session,
    owns,
    receive(event: ReaderPageEvent, update: (page: number, count: number, changed: boolean) => void) {
      const { page, pageCount } = event;
      if (!owns(event.session) || !Number.isSafeInteger(page) || !Number.isSafeInteger(pageCount)
          || page < 0 || page >= pageCount) return;
      const changed = page !== lastPage;
      lastPage = page;
      update(page, pageCount, changed);
    },
    run(command: (reader: RossiReaderFacade) => void) {
      if (owns(session)) command(facade);
    },
    dispose() {
      if (!owns(session)) return;
      disposed = true;
      active = undefined;
      facade.close();
    },
  };
}
