import { appInfo, keymap, signal } from "nsh";
import { AlertDialog } from "nsh/base";
import { Application, isAvailable } from "nsh/desktop";
import { Button } from "nsh-m3";
import { DevLauncher } from "venire-state-nshm";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";

// Plain Mod+R belongs to NSH and can apply a pending incremental update.
const shortcut = "mod+shift+r";
let pending = false;

export type DesktopReloadAvailability =
  | "ready"
  | "non_desktop"
  | "release"
  | "unsupervised";

export type DesktopReloadStatus =
  | "idle"
  | "confirming"
  | "reloading"
  | "failed";

type StatusAccessor = (() => DesktopReloadStatus) & {
  set(next: DesktopReloadStatus): void;
};

function createStatusSignal(): StatusAccessor {
  if (typeof signal === "function") {
    return signal<DesktopReloadStatus>("idle");
  }
  let current: DesktopReloadStatus = "idle";
  const getter = (() => current) as StatusAccessor;
  getter.set = (next: DesktopReloadStatus) => {
    current = next;
  };
  return getter;
}

const statusSignal = createStatusSignal();

export function getDesktopReloadAvailability(overrides?: {
  isAvailable?: boolean;
  development?: boolean;
  supervised?: boolean;
}): DesktopReloadAvailability {
  const desktop = overrides?.isAvailable ?? isAvailable;
  if (!desktop) return "non_desktop";
  const dev = overrides?.development ?? appInfo().development;
  if (!dev) return "release";
  const sup = overrides?.supervised ?? DevLauncher.available();
  if (!sup) return "unsupervised";
  return "ready";
}

export function canReloadDesktop(): boolean {
  return getDesktopReloadAvailability() === "ready";
}

export function desktopReloadStatus(): DesktopReloadStatus {
  return statusSignal();
}

function reloadButtonLabel(status: DesktopReloadStatus): string {
  const base = tr("settings.reload_tsx");
  switch (status) {
    case "confirming":
      return `${base}…`;
    case "reloading":
      return `${base} · …`;
    case "failed":
      return `${tr("settings.reload_tsx_failed")} · ${keymap.label(shortcut)}`;
    default:
      return `${base}  ${keymap.label(shortcut)}`;
  }
}

async function confirmReload() {
  if (pending || !canReloadDesktop()) return;
  pending = true;
  statusSignal.set("confirming");
  try {
    const choice = await AlertDialog.show({
      title: tr("settings.reload_tsx_title"),
      description: tr("settings.reload_tsx_description"),
      closeOnEscape: true,
      actions: [
        { id: "cancel", label: tr("common.cancel"), role: "cancel" },
        { id: "reload", label: tr("settings.reload_tsx") },
      ],
    });
    if (choice.action !== "reload") {
      statusSignal.set("idle");
      return;
    }
    const armed = await DevLauncher.requestReload().catch(() => false);
    if (armed) {
      statusSignal.set("reloading");
      Application.quit();
      return;
    }
    statusSignal.set("failed");
    await AlertDialog.show({
      title: tr("settings.reload_tsx_failed"),
      description: tr("settings.reload_tsx_retry"),
      actions: [{ id: "close", label: tr("common.close") }],
    });
  } finally {
    pending = false;
  }
}

export function bindDesktopReload() {
  // NSH removes component-owned bindings when the shell is disposed.
  if (canReloadDesktop()) keymap.bind(shortcut, () => void confirmReload());
}

export function DevReloadButton() {
  if (!canReloadDesktop()) return null;
  const status = statusSignal();
  const busy = status === "confirming" || status === "reloading";
  const accessibilityLabel =
    status === "failed"
      ? `${tr("settings.reload_tsx_failed")}，${tr("settings.reload_tsx")}`
      : tr("settings.reload_tsx");
  return (
    <Button
      testID="diag-reload-tsx"
      variant="outlined"
      ripple={false}
      disabled={busy}
      accessibilityState={{ busy, disabled: busy }}
      label={reloadButtonLabel(status)}
      accessibilityLabel={accessibilityLabel}
      onPress={() => void confirmReload()}
    />
  );
}
