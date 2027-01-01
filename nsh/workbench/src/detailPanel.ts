import { StateFacade } from "venire-state-nshm";
import { computed } from "nsh";
import type { FreyaSharedStore } from "./freyaSharedStore";
import type { PtiloDetailContextId, PtiloDetailCustomizerConfig } from "../../packages/venire-ui/src/components/detail/detail_customizer_contract";
import type { EditZone, DetailPosition } from "../../packages/venire-ui/src/components/detail/detail_zone";
import type { PtiloDetailSidebarMode } from "../../packages/venire-ui/src/components/detail/detail_sidebar_modes_contract";

type Output = { ticket: number; selected: boolean; context: PtiloDetailContextId;
  config: PtiloDetailCustomizerConfig; plans: (Record<string, unknown>|null)[]; texts:string[]; missing:number; complete:number };

export function panel(event: Record<string, unknown>): Output | null {
  const reply = JSON.parse(StateFacade.detailPanel(JSON.stringify(event)));
  if (reply.error) throw Error(reply.error);
  return reply.output;
}
export function detailContext(nav: string) {
  return panel({op:"context",nav})?.context ?? "other";
}

export function createDetailPresentation(store: FreyaSharedStore, nav: () => string, report: (e:unknown)=>void) {
  const context = computed(() => detailContext(nav()));
  const config = computed(store.detailCustomizerConfig);
  const zone = computed(() => config().contextOverrides[context()] ?? config().globalZone);
  const save = (next:PtiloDetailCustomizerConfig) => { void store.setDetailCustomizerConfig(next).catch(report); };
  const edit:EditZone = (scope,change) => {
    const next = panel({op:"edit",config:config(),scope,change})?.config;
    if (next) save(next);
  };
  // Flutter mutates the effective scene. An inherited scene becomes an
  // independent override on the first edit, while the effective zone still
  // reads from global defaults until that write completes.
  const scope = () => context();
  const position = computed<DetailPosition>(() => zone().position ?? store.detailSidebarMode());
  const mode = computed<PtiloDetailSidebarMode>(() => {
    const value = position();
    if (value === "domeSheet") return "floatingCenter";
    if (value === "floatingLeft" || value === "floatingRight") return "fullFloating";
    return value;
  });
  return {
    context, config, edit, save, mode,
    width: () => zone().sidebarWidth ?? store.detailSidebarWidthDp(),
    changeMode: (mode:DetailPosition) => edit(scope(),{kind:"position",mode}),
    resize: (sidebarWidth:number) => edit(scope(),{kind:"patch",fields:{sidebarWidth}}),
  };
}
