import { computed, host, keymap, mount, Scroll, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Action, Chip, PanelBar } from "venire-design";
import {
  compatibleUiPanel,
  protocolVersion,
  uiCapability,
  type Event,
  type Panel,
  type Theme,
} from "venire-contracts";

type NavEntrySpec = {
  id: string;
  label: string;
  isAction: boolean;
};

type NavLayoutDraft = {
  main: string[];
  actions: string[];
  layeredIcons: boolean;
};

type NavCustomizationLabels = {
  title: string;
  hint: string;
  desktopTab: string;
  mobileTab: string;
  mainSection: string;
  actionsSection: string;
  actionsHint: string;
  available: string;
  actionTag: string;
  moveToActions: string;
  moveToMain: string;
  hide: string;
  reset: string;
  cancel: string;
  save: string;
  done: string;
  layeredIcons: string;
};

type NavCustomizationPayload = {
  entries: NavEntrySpec[];
  desktop: NavLayoutDraft;
  mobile?: NavLayoutDraft;
  defaultDesktop: NavLayoutDraft;
  defaultMobile?: NavLayoutDraft;
  minMainPages: number;
  showActionsSection: boolean;
  hasLayers: boolean;
  hasSave: boolean;
  labels: NavCustomizationLabels;
};

type NavSection = "main" | "actions";

function cloneDraft(draft: NavLayoutDraft): NavLayoutDraft {
  return {
    main: [...draft.main],
    actions: [...draft.actions],
    layeredIcons: !!draft.layeredIcons,
  };
}

function canRemoveMainEntry(
  current: string[],
  id: string,
  entriesById: Map<string, NavEntrySpec>,
  minMainPages: number,
): boolean {
  if (!current.includes(id)) return false;
  const spec = entriesById.get(id);
  if (spec && !spec.isAction) {
    const pageCount = current.filter((item) => {
      const entry = entriesById.get(item);
      return entry ? !entry.isAction : true;
    }).length;
    if (pageCount <= minMainPages) return false;
  }
  return true;
}

function reorderList(items: string[], from: number, to: number): string[] {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function mountNavCustomizer() {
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
      capabilities: [uiCapability],
    });
  }

  const raw = input.payload as NavCustomizationPayload | undefined;
  if (
    !compatibleUiPanel(input, "nav.customize") ||
    !raw ||
    !Array.isArray(raw.entries) ||
    raw.entries.length === 0 ||
    !Array.isArray(raw.desktop?.main) ||
    !Array.isArray(raw.desktop?.actions)
  ) {
    deliver("failed");
    return;
  }

  const cfg = raw;
  const labels = cfg.labels;
  const entriesById = new Map<string, NavEntrySpec>(
    cfg.entries.map((entry) => [entry.id, entry]),
  );
  const hasActions =
    cfg.showActionsSection && cfg.entries.some((entry) => entry.isAction);

  const theme = signal<Theme>(input.theme);
  const desktop = signal<NavLayoutDraft>(cloneDraft(cfg.desktop));
  const mobile = signal<NavLayoutDraft | null>(
    cfg.mobile ? cloneDraft(cfg.mobile) : null,
  );
  const activeTab = signal<"desktop" | "mobile">("desktop");

  host.on("theme", (value) => {
    const next = value as Theme;
    if (next && typeof next.revision === "number" && next.revision > theme().revision) {
      theme.set(next);
    }
  });

  const activeDraft = computed<NavLayoutDraft>(() => {
    if (activeTab() === "mobile" && mobile()) {
      return mobile()!;
    }
    return desktop();
  });

  const availablePool = computed<NavEntrySpec[]>(() => {
    const draft = activeDraft();
    const placed = new Set<string>([...draft.main, ...draft.actions]);
    return cfg.entries.filter((entry) => !placed.has(entry.id));
  });

  function updateActive(updater: (draft: NavLayoutDraft) => NavLayoutDraft) {
    if (delivered) return;
    if (activeTab() === "mobile" && mobile()) {
      mobile.set(updater(mobile()!));
    } else {
      desktop.set(updater(desktop()));
    }
  }

  function addEntry(spec: NavEntrySpec) {
    const target: NavSection = spec.isAction && hasActions ? "actions" : "main";
    updateActive((draft) =>
      target === "main"
        ? { ...draft, main: [...draft.main, spec.id] }
        : { ...draft, actions: [...draft.actions, spec.id] },
    );
  }

  function removeEntry(section: NavSection, id: string) {
    updateActive((draft) => {
      if (section === "main") {
        if (!canRemoveMainEntry(draft.main, id, entriesById, cfg.minMainPages)) {
          return draft;
        }
        return { ...draft, main: draft.main.filter((item) => item !== id) };
      }
      return { ...draft, actions: draft.actions.filter((item) => item !== id) };
    });
  }

  function moveInSection(section: NavSection, index: number, delta: number) {
    updateActive((draft) => {
      const list = section === "main" ? draft.main : draft.actions;
      const next = reorderList(list, index, index + delta);
      return section === "main"
        ? { ...draft, main: next }
        : { ...draft, actions: next };
    });
  }

  function moveBetweenSections(from: NavSection, id: string) {
    updateActive((draft) => {
      if (from === "main") {
        return {
          ...draft,
          main: draft.main.filter((item) => item !== id),
          actions: draft.actions.includes(id) ? draft.actions : [...draft.actions, id],
        };
      }
      return {
        ...draft,
        main: draft.main.includes(id) ? draft.main : [...draft.main, id],
        actions: draft.actions.filter((item) => item !== id),
      };
    });
  }

  function toggleLayeredIcons() {
    if (delivered) return;
    const nextValue = !desktop().layeredIcons;
    desktop.set({ ...desktop(), layeredIcons: nextValue });
    const currentMobile = mobile();
    if (currentMobile) {
      mobile.set({ ...currentMobile, layeredIcons: nextValue });
    }
  }

  function resetDefaults() {
    if (delivered) return;
    desktop.set(cloneDraft(cfg.defaultDesktop));
    if (cfg.mobile) {
      mobile.set(cloneDraft(cfg.defaultMobile ?? cfg.defaultDesktop));
    }
  }

  function commitSave() {
    const result = {
      desktop: desktop(),
      ...(mobile() ? { mobile: mobile() } : {}),
    };
    deliver("select", JSON.stringify(result));
  }

  let laidOut = false;
  mount(() => {
    keymap.bind("escape", () => deliver("back"), { when: "always" });
    const t = theme;

    const renderSection = (section: NavSection, ids: string[], title: string, note?: string) => {
      const scope = activeTab();
      const inMain = section === "main";
      return (
        <View style={{ gap: 6 }}>
          <Text
            style={{
              color: t().accent,
              fontSize: 13 * t().scale,
              textAlign: t().rtl ? "right" : "left",
            }}>
            {title}
          </Text>
          {note ? (
            <Text
              style={{
                color: t().ink,
                fontSize: 12 * t().scale,
                textAlign: t().rtl ? "right" : "left",
              }}>
              {note}
            </Text>
          ) : null}
          {ids.map((id, index) => {
            const spec = entriesById.get(id);
            const isAction = spec?.isAction ?? false;
            const canRemove = inMain
              ? canRemoveMainEntry(ids, id, entriesById, cfg.minMainPages)
              : true;
            const canUp = index > 0;
            const canDown = index < ids.length - 1;
            return (
              <View
                testID={`nav-row-${scope}-${section}-${id}`}
                style={{
                  flexDirection: t().rtl ? "row-reverse" : "row",
                  alignItems: "center",
                  gap: 6,
                  backgroundColor: t().container,
                  borderRadius: t().radius,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  minHeight: 48,
                }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text
                    style={{
                      color: t().ink,
                      fontSize: 14 * t().scale,
                      numberOfLines: 1,
                      textAlign: t().rtl ? "right" : "left",
                    }}>
                    {spec?.label ?? id}
                  </Text>
                  {isAction ? (
                    <Text
                      style={{
                        color: t().accent,
                        fontSize: 11 * t().scale,
                        textAlign: t().rtl ? "right" : "left",
                      }}>
                      {labels.actionTag}
                    </Text>
                  ) : null}
                </View>
                <Button
                  testID={`nav-up-${scope}-${section}-${id}`}
                  accessibilityLabel={`Move ${spec?.label ?? id} up`}
                  disabled={!canUp}
                  onPress={() => moveInSection(section, index, -1)}
                  style={{
                    minWidth: 36,
                    minHeight: 36,
                    justifyContent: "center",
                    alignItems: "center",
                    borderRadius: t().radius,
                    backgroundColor: t().surface,
                    opacity: canUp ? 1 : 0.35,
                  }}>
                  <Text style={{ color: t().ink, fontSize: 13 * t().scale }}>↑</Text>
                </Button>
                <Button
                  testID={`nav-down-${scope}-${section}-${id}`}
                  accessibilityLabel={`Move ${spec?.label ?? id} down`}
                  disabled={!canDown}
                  onPress={() => moveInSection(section, index, 1)}
                  style={{
                    minWidth: 36,
                    minHeight: 36,
                    justifyContent: "center",
                    alignItems: "center",
                    borderRadius: t().radius,
                    backgroundColor: t().surface,
                    opacity: canDown ? 1 : 0.35,
                  }}>
                  <Text style={{ color: t().ink, fontSize: 13 * t().scale }}>↓</Text>
                </Button>
                {isAction && hasActions ? (
                  <Button
                    testID={`nav-move-${scope}-${section}-${id}`}
                    accessibilityLabel={inMain ? labels.moveToActions : labels.moveToMain}
                    onPress={() => moveBetweenSections(section, id)}
                    style={{
                      minWidth: 36,
                      minHeight: 36,
                      paddingHorizontal: 8,
                      justifyContent: "center",
                      alignItems: "center",
                      borderRadius: t().radius,
                      backgroundColor: t().surface,
                    }}>
                    <Text style={{ color: t().accent, fontSize: 12 * t().scale }}>
                      {inMain ? "↘" : "↗"}
                    </Text>
                  </Button>
                ) : null}
                <Button
                  testID={`nav-hide-${scope}-${section}-${id}`}
                  accessibilityLabel={`${labels.hide} ${spec?.label ?? id}`}
                  disabled={!canRemove}
                  onPress={() => removeEntry(section, id)}
                  style={{
                    minWidth: 36,
                    minHeight: 36,
                    justifyContent: "center",
                    alignItems: "center",
                    borderRadius: t().radius,
                    backgroundColor: t().surface,
                    opacity: canRemove ? 1 : 0.35,
                  }}>
                  <Text style={{ color: t().ink, fontSize: 13 * t().scale }}>×</Text>
                </Button>
              </View>
            );
          })}
        </View>
      );
    };

    return (
      <View
        testID="nav-customizer-root"
        style={{ flex: 1, backgroundColor: t().surface, padding: 14, gap: 10 }}
        onLayout={({ bounds }) => {
          if (!laidOut && bounds.size.width > 0 && bounds.size.height > 0) {
            laidOut = true;
            deliver("frame");
          }
        }}>
        <PanelBar theme={t} close={() => deliver("back")} />

        <Text
          style={{
            color: t().ink,
            fontSize: 13 * t().scale,
            textAlign: t().rtl ? "right" : "left",
          }}>
          {labels.hint}
        </Text>

        {() =>
          cfg.hasLayers ? (
            <Chip
              theme={t}
              testID="nav-layered-icons"
              label={() =>
                `${labels.layeredIcons}: ${desktop().layeredIcons ? "ON" : "OFF"}`
              }
              selected={() => desktop().layeredIcons}
              press={toggleLayeredIcons}
            />
          ) : null
        }

        {() =>
          mobile() ? (
            <View
              style={{
                flexDirection: t().rtl ? "row-reverse" : "row",
                gap: 8,
              }}>
              <Chip
                theme={t}
                testID="nav-tab-desktop"
                label={() => labels.desktopTab}
                selected={() => activeTab() === "desktop"}
                press={() => activeTab.set("desktop")}
              />
              <Chip
                theme={t}
                testID="nav-tab-mobile"
                label={() => labels.mobileTab}
                selected={() => activeTab() === "mobile"}
                press={() => activeTab.set("mobile")}
              />
            </View>
          ) : null
        }

        <Scroll style={{ flex: 1 }} contentStyle={{ gap: 12, paddingBottom: 8 }}>
          {() => {
            const draft = activeDraft();
            const pool = availablePool();
            return (
              <View style={{ gap: 12 }}>
                {renderSection("main", draft.main, labels.mainSection)}
                {hasActions
                  ? renderSection(
                      "actions",
                      draft.actions,
                      labels.actionsSection,
                      labels.actionsHint,
                    )
                  : null}
                {pool.length > 0 ? (
                  <View style={{ gap: 6 }}>
                    <Text
                      style={{
                        color: t().accent,
                        fontSize: 13 * t().scale,
                        textAlign: t().rtl ? "right" : "left",
                      }}>
                      {labels.available}
                    </Text>
                    <View
                      style={{
                        flexDirection: t().rtl ? "row-reverse" : "row",
                        flexWrap: "wrap",
                        gap: 6,
                      }}>
                      {pool.map((spec) => (
                        <Chip
                          theme={t}
                          testID={`nav-add-${activeTab()}-${spec.id}`}
                          label={() => `+ ${spec.label}`}
                          selected={() => false}
                          press={() => addEntry(spec)}
                        />
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            );
          }}
        </Scroll>

        <View
          style={{
            flexDirection: t().rtl ? "row-reverse" : "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}>
          <Action
            theme={t}
            compact
            testID="nav-reset"
            label={() => labels.reset}
            press={resetDefaults}
          />
          <View
            style={{
              flexDirection: t().rtl ? "row-reverse" : "row",
              gap: 8,
            }}>
            {cfg.hasSave ? (
              <Action
                theme={t}
                compact
                testID="nav-cancel"
                label={() => labels.cancel}
                press={() => deliver("back")}
              />
            ) : null}
            <Action
              theme={t}
              compact
              testID="nav-save"
              selected={() => true}
              label={() => (cfg.hasSave ? labels.save : labels.done)}
              press={commitSave}
            />
          </View>
        </View>
      </View>
    );
  });
}
