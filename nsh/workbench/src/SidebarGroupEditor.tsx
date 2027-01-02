import { signal, Text, View } from "nsh";
import { Button, Chip, Divider, TextField } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { SidebarGroupEdit } from "./stateContracts/inputs";
import type { SidebarGroupsView } from "./stateContracts/outputs";
import { resolveSidebarGroups, sidebarDefaults } from "./sidebarGroups";

type Page = { readonly id: string; readonly label: string; readonly group: string };

export function createSidebarGroupEditor(pages: readonly Page[], saved: string) {
  const defaults = sidebarDefaults(pages);
  const labels = new Map(pages.map(page => [page.id, page.label]));
  const open = signal(false);
  const editing = signal<"create" | "rename" | null>(null);
  const name = signal("");
  const error = signal("");
  const selected = signal("");
  const draft = signal<SidebarGroupsView | null>(null);
  let edited = false;
  const active = () => draft()?.groups.find(group => group.id === selected());
  const cancelName = () => {
    editing.set(null);
    error.set("");
  };
  const apply = (edit?: SidebarGroupEdit) => {
    try {
      const view = resolveSidebarGroups({ defaults, saved: draft()?.saved ?? saved, edit });
      if (edit) edited = true;
      draft.set(view);
      if (view.created) selected.set(view.created);
      else if (!active() || edit?.op === "reset") selected.set(view.groups[0]?.id ?? "");
      cancelName();
      return true;
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      error.set(code === "duplicateName" || code === "invalidName" ? code : "unavailable");
      open.set(true);
      return false;
    }
  };
  const begin = (mode: "create" | "rename") => {
    name.set(mode === "create" ? "" : active()?.name ?? "");
    error.set("");
    editing.set(mode);
  };
  const confirm = () => {
    if (!editing()) return true;
    return editing() === "create"
      ? apply({ op: "create", name: name() })
      : apply({ op: "rename", group: selected(), name: name() });
  };
  const reset = () => apply({ op: "reset" });
  const toggleMember = (id: string) => apply({
    op: "assign", entry: id, group: draft()?.members[id] === selected() ? "" : selected(),
  });
  const toggle = () => {
    if (!confirm()) return;
    if (!open() && !draft()) {
      if (!apply()) return;
      const first = pages.find(page => draft()?.members[page.id]);
      if (first) selected.set(draft()!.members[first.id]);
    }
    open.set(!open());
  };
  const value = () => edited ? draft()?.saved ?? saved : saved;
  return {
    value, confirm, reset, toggle, open, begin, name, cancelName, editing, error, draft,
    active, selected, toggleMember, labels,
    remove: () => apply({ op: "remove", group: selected() }),
  };
}

export function SidebarGroupEditor(props: {
  editor: ReturnType<typeof createSidebarGroupEditor>;
  main: () => readonly string[];
  saving: () => boolean;
}) {
  const e = props.editor;
  const theme = useVenireExpressiveTheme();
  const t = (key: string) => tr("nav.groups." + key);
  const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6, rowGap: 6 } as const;
  const muted = () => ({ fontSize: 12, color: theme().colors.onSurfaceVariant });
  return (
    <View testID="nav-groups" style={{ rowGap: 8 }}>
      <View style={{ ...row, justifyContent: "space-between" }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.primary }}>{t("title")}</Text>
        <Button testID="nav-groups-toggle" variant="text" size="small"
          label={t(e.open() ? "close" : "edit")} onPress={e.toggle} disabled={props.saving()} />
      </View>
      {e.open() ? (
        <View style={{ rowGap: 8 }}>
          {e.error() ? <Text style={{ color: theme().colors.error, fontSize: 12 }}>{t(e.error())}</Text> : null}
          {e.draft() ? (
            <View style={{ rowGap: 8 }}>
              <View style={row}>
                {e.draft()?.groups.map(group => (
                  <Chip testID={"nav-group-" + group.id} variant="filter" label={group.name}
                    selected={group.id === e.selected()} disabled={props.saving() || !!e.editing()}
                    onPress={() => e.selected.set(group.id)} />
                ))}
              </View>
              {e.editing() ? (
                <View style={{ rowGap: 6 }}>
                  <TextField testID="nav-group-name" variant="outlined" size="compact"
                    label={t("name")} value={e.name()} disabled={props.saving()}
                    onChange={event => { e.name.set(event.value); e.error.set(""); }}
                    onSubmit={event => { e.name.set(event.value); e.confirm(); }} />
                  <View style={{ ...row, justifyContent: "flex-end" }}>
                    <Button testID="nav-group-cancel" size="small" variant="text"
                      label={t("cancel")} onPress={e.cancelName} />
                    <Button testID="nav-group-apply" size="small" variant="filled"
                      label={t("apply")} onPress={e.confirm} />
                  </View>
                </View>
              ) : (
                <View style={{ rowGap: 6 }}>
                  <View style={row}>
                    <Button testID="nav-group-new" size="small" variant="tonal" label={t("create")}
                      disabled={props.saving()} onPress={() => e.begin("create")} />
                    {e.active() ? <Button testID="nav-group-rename" size="small" variant="text"
                      label={t("rename")} disabled={props.saving()} onPress={() => e.begin("rename")} /> : null}
                    {e.active()?.custom ? <Button testID="nav-group-delete" size="small" variant="text"
                      label={t("remove")} disabled={props.saving()} onPress={e.remove} /> : null}
                  </View>
                  {e.active()?.custom ? <Text style={muted()}>{t("removal")}</Text> : null}
                  {e.active() ? (
                    <View style={{ rowGap: 6 }}>
                      <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
                        {e.active()?.name + " · " + t("members")}
                      </Text>
                      <Text style={muted()}>{t("hint")}</Text>
                      <View style={row}>
                        {props.main().filter(id => e.labels.has(id)).map(id => (
                          <Chip testID={"nav-member-" + id} variant="filter" label={e.labels.get(id)!}
                            selected={e.draft()?.members[id] === e.selected()} disabled={props.saving()}
                            onPress={() => e.toggleMember(id)} />
                        ))}
                      </View>
                    </View>
                  ) : null}
                  <Button testID="nav-groups-reset" variant="text" size="small"
                    label={t("restore")} disabled={props.saving()} onPress={e.reset} />
                </View>
              )}
            </View>
          ) : null}
          <Divider />
        </View>
      ) : null}
    </View>
  );
}
