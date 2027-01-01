import { appInfo, keymap } from "nsh";
import { AlertDialog } from "nsh/base";
import { Application, isAvailable } from "nsh/desktop";
import { Button } from "nsh-m3";
import { DevLauncher } from "venire-state-nshm";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";

// Plain Mod+R belongs to NSH and can apply a pending incremental update.
const shortcut = "mod+shift+r";
let pending = false;

export function canReloadDesktop(): boolean {
  return isAvailable && appInfo().development && DevLauncher.available();
}

async function confirmReload() {
  if (pending || !canReloadDesktop()) return;
  pending = true;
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
    if (choice.action !== "reload") return;
    if (await DevLauncher.requestReload().catch(() => false)) {
      Application.quit();
      return;
    }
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
  return <Button testID="diag-reload-tsx" variant="outlined" ripple={false}
    label={tr("settings.reload_tsx") + "  " + keymap.label(shortcut)}
    accessibilityLabel={tr("settings.reload_tsx")} onPress={() => void confirmReload()} />;
}
