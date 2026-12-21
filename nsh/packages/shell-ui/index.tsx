import { host, keymap, mount, signal, View, type JSX } from "nsh";
import { PanelBar } from "venire-design";
import {
  compatible,
  pickerCapability,
  protocolVersion,
  type Event,
  type ImageRef,
  type Panel,
  type PermissionState,
  type Theme,
} from "venire-contracts";
import { mountNavCustomizer } from "./nav_customizer";

const uiPanels = new Map<string, () => void>([
  ["nav.customize", mountNavCustomizer],
]);

export function registerUiPanel(component: string, mounter: () => void) {
  uiPanels.set(component, mounter);
}

export function mountRegisteredUiPanel(component: string): boolean {
  const mounter = uiPanels.get(component);
  if (!mounter) return false;
  mounter();
  return true;
}

export { mountNavCustomizer };

export type PanelLiveState = {
  images: () => ImageRef[];
  permission: () => PermissionState | null;
  retryPermission: () => void;
  invalidateChoice: () => void;
  onReset: (handler: () => void) => void;
  onEscape: (handler: () => boolean) => void;
  probe: boolean;
};

export function mountPanel(
  render: (
    images: Panel["images"],
    theme: () => Theme,
    send: (kind: Event, id?: string) => void,
    live: PanelLiveState,
  ) => JSX.Element,
) {
  const input = host.params as unknown as Panel;
  let delivered = false;
  function deliver(kind: Event, id?: string) {
    if (delivered) return;
    if (kind !== "frame") delivered = true;
    host.post("panel.event", {
      kind,
      id,
      ticket: input.ticket,
      protocolVersion,
      capabilities: [pickerCapability],
    });
  }
  if (!compatible(input)) {
    deliver("failed");
    return;
  }
  const theme = signal(input.theme);
  const images = signal<ImageRef[]>(input.images);
  const permission = signal<PermissionState | null>(null);

  host.on("theme", (value) => {
    const next = value as Theme;
    if (next.revision > theme().revision) theme.set(next);
  });
  let reset: () => void = () => {};
  let escape: () => boolean = () => false;
  let serial = 0;
  let cancelledThrough = 0;
  let pending: { request: number; id: string; retry: boolean } | null = null;
  let deniedId: string | null = null;

  function check(id: string, retry: boolean) {
    if (delivered || pending || !input.checkAccess) return;
    pending = { request: ++serial, id, retry };
    host.post("panel.event", {
      ticket: input.ticket, protocolVersion, control: "access", ...pending,
    });
  }

  function send(kind: Event, id?: string) {
    if (kind === "select") {
      if (!id || permission() || pending || !images().some(item => item.id === id)) return;
      if (input.checkAccess) return check(id, false);
    }
    deliver(kind, id);
  }

  host.on("images", (value) => {
    if (delivered || !Array.isArray(value)) return;
    const ids = new Set<string>();
    for (const item of value) {
      if (!item || typeof item !== "object" || Array.isArray(item) || typeof item.id !== "string" || !item.id || ids.has(item.id) ||
          typeof item.name !== "string" ||
          (item.location !== undefined && typeof item.location !== "string") ||
          (item.sizeLabel !== undefined && typeof item.sizeLabel !== "string")) return;
      ids.add(item.id);
    }
    pending = null;
    reset();
    images.set(value as ImageRef[]);
  });
  host.on("permission", (value) => {
    if (delivered) return;
    const next = value as (PermissionState & { request?: number }) | null;
    if (!next || typeof next.denied !== "boolean") return;
    const attempt = pending;
    if (next.request !== undefined && next.request !== attempt?.request) return;
    if (input.checkAccess && !next.denied && !attempt) return;
    if (input.checkAccess && !next.denied && next.request === undefined) return;
    pending = null;
    if (next.denied) {
      deniedId = attempt?.id ?? deniedId;
      reset();
      permission.set({ denied: true, reason: typeof next.reason === "string" ? next.reason : undefined });
      return;
    }
    permission.set(null);
    deniedId = null;
    // Recovery restores the list. Only a new user choice may open a page.
    if (attempt && !attempt.retry && attempt.request > cancelledThrough) deliver("select", attempt.id);
  });

  const live: PanelLiveState = {
    images,
    permission,
    // Keep the single read in flight until its reply, but never open a
    // dismissed preview or a choice superseded by a filter change.
    invalidateChoice: () => { cancelledThrough = serial; },
    retryPermission: () => {
      if (permission() && deniedId) check(deniedId, true);
    },
    onReset: (handler) => { reset = handler; },
    onEscape: (handler) => { escape = handler; },
    probe: input.probe === true,
  };

  let laidOut = false;
  mount(() => {
    keymap.bind("escape", () => { if (!escape()) send("back"); }, { when: "always" });
    return (
      <View
        style={{ flex: 1, backgroundColor: theme().surface, padding: 12, gap: 8 }}
        onLayout={({ bounds }) => {
          if (!laidOut && bounds.size.width > 0 && bounds.size.height > 0) {
            laidOut = true;
            send("frame");
          }
        }}>
        <PanelBar theme={theme} close={() => send("back")} />
        {render(input.images, theme, send, live)}
      </View>
    );
  });
}
