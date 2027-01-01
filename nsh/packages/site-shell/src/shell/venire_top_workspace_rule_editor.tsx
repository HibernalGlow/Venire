/**
 * Non-generated NSH 1:1 port of Flutter's multi-view top workspace rule editor:
 * - `venire_top_workspace_rule_editor.dart`
 * - `venire_top_workspace_rule_editor_views.dart`
 * - `venire_top_workspace_rule_editor_stage_views.dart`
 *
 * Supports all 5 interactive views (`chips`, `kanban`, `stage`, `divider`, `list`)
 * and 3 one-click presets (`minimal`, `balanced`, `full`), sharing the same
 * `venire_top_workspace_rule_kernel` state transitions.
 */

import { Scroll, signal, Text, View } from "nsh";
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Icon,
  Menu,
  MenuItem,
} from "nsh-m3";
import { AUTO_AWESOME } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";
import {
  normalizeTopBarRules,
  PTILO_HEADER_ITEM_PLACEMENT_LABELS,
  PTILO_TOP_BAR_ACTION_IDS,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
} from "./ptilo_top_bar_config";
import {
  applyActionRulePreset,
  itemsInZone,
  moveRuleToZone,
  moveRuleWithinZone,
  toggleRuleShaped,
  VENIRE_ACTION_RULE_EDITOR_MODES,
  VENIRE_ACTION_RULE_PRESETS,
  VENIRE_RULE_ZONE_META,
  type VenireActionRuleEditorMode,
  type VenireActionRulePreset,
} from "./venire_top_workspace_rule_kernel";
import {
  ChipsZoneBox,
  CountPill,
  MiniActionButton,
  RuleEditorDividerView,
  RuleEditorListView,
  RuleEditorStageView,
  ShapeSparkleButton,
  toAvailableDescriptors,
  type VenireRuleEditorActionMeta,
} from "./venire_top_workspace_rule_editor_stage_views";

export type { VenireRuleEditorActionMeta };

export interface VenireTopWorkspaceActionRuleEditorProps {
  readonly metas: readonly VenireRuleEditorActionMeta[];
  readonly rules: () => readonly PtiloHeaderItemRule[];
  readonly onChangeRules: (next: PtiloHeaderItemRule[]) => void;
  readonly mode?: () => VenireActionRuleEditorMode;
  readonly onModeChange?: (next: VenireActionRuleEditorMode) => void;
  readonly showPresets?: boolean;
  readonly customizeActionId?: string;
}

// =============================================================================
// 1. 标签池模式（三区胶囊管理，一屏纵览）
// =============================================================================

function RuleEditorChipsView(props: {
  readonly metas: readonly VenireRuleEditorActionMeta[];
  readonly rules: readonly PtiloHeaderItemRule[];
  readonly onChangeRules: (next: PtiloHeaderItemRule[]) => void;
}) {
  const byId = new Map(props.metas.map((m) => [m.id, m]));
  const available = toAvailableDescriptors(props.metas);
  return (
    <View class="w-full" style={{ gap: 8 }}>
      {(["visible", "overflow", "hidden"] as const).map((placement) => (
        <ChipsZoneBox
          placement={placement}
          items={itemsInZone(props.rules, placement)}
          byId={byId}
          onMoveToZone={(id, target) =>
            props.onChangeRules(moveRuleToZone(props.rules, available, id, target))
          }
          onMoveWithinZone={(id, delta) =>
            props.onChangeRules(moveRuleWithinZone(props.rules, id, delta))
          }
          onToggleShaped={(id) =>
            props.onChangeRules(toggleRuleShaped(props.rules, id))
          }
        />
      ))}
    </View>
  );
}

// =============================================================================
// 2. 三列看板模式（显示 / 更多 / 隐藏）
// =============================================================================

function RuleEditorKanbanView(props: {
  readonly metas: readonly VenireRuleEditorActionMeta[];
  readonly rules: readonly PtiloHeaderItemRule[];
  readonly onChangeRules: (next: PtiloHeaderItemRule[]) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const byId = new Map(props.metas.map((m) => [m.id, m]));
  const available = toAvailableDescriptors(props.metas);
  const columns: readonly PtiloHeaderItemPlacement[] = ["visible", "overflow", "hidden"];

  return (
    <View class="w-full flex-row" style={{ gap: 6, alignItems: "stretch" }}>
      {columns.map((placement) => {
        const items = itemsInZone(props.rules, placement);
        const meta = VENIRE_RULE_ZONE_META[placement];
        const isMuted = placement === "hidden";
        return (
          <View
            testID={`rule-kanban-col-${placement}`}
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 150,
              padding: 8,
              borderRadius: 15,
              backgroundColor: isMuted ? c().surfaceContainerLow : c().surfaceContainer,
              borderWidth: 1,
              borderColor: c().outlineVariant,
              gap: 6,
            }}
          >
            <View class="flex-row items-center justify-between" style={{ gap: 4 }}>
              <View class="flex-row items-center" style={{ gap: 4, flexShrink: 1, minWidth: 0 }}>
                <VenireGlyph
                  name={meta.glyph}
                  size={12}
                  color={() => (isMuted ? c().onSurfaceVariant : c().primary)}
                />
                <Text
                  class="truncate"
                  style={{
                    fontSize: 11,
                    fontWeight: "800",
                    color: isMuted ? c().onSurfaceVariant : c().onSurface,
                    flexShrink: 1,
                  }}
                >
                  {PTILO_HEADER_ITEM_PLACEMENT_LABELS[placement]}
                </Text>
              </View>
              <CountPill count={items.length} muted={isMuted} />
            </View>

            {items.length === 0 ? (
              <View class="flex-1 items-center justify-center py-[16px]">
                <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>空</Text>
              </View>
            ) : (
              items.map((rule) => {
                const actionMeta = byId.get(rule.id);
                if (!actionMeta) return null;
                const isSlot = Boolean(actionMeta.isSlotPlaceholder);
                const leftTarget: PtiloHeaderItemPlacement | null =
                  placement === "overflow"
                    ? "visible"
                    : placement === "hidden"
                      ? isSlot
                        ? "visible"
                        : "overflow"
                      : null;
                const rightTarget: PtiloHeaderItemPlacement | null =
                  placement === "visible"
                    ? isSlot
                      ? "hidden"
                      : "overflow"
                    : placement === "overflow"
                      ? "hidden"
                      : null;

                return (
                  <View
                    testID={`rule-kanban-card-${rule.id}`}
                    style={{
                      paddingHorizontal: 7,
                      paddingVertical: 6,
                      borderRadius: 10,
                      backgroundColor: isMuted
                        ? c().surfaceContainerHigh
                        : c().surfaceContainerHighest,
                      borderWidth: 1,
                      borderColor: c().outlineVariant,
                      gap: 4,
                    }}
                  >
                    <View class="flex-row items-center" style={{ gap: 4 }}>
                      <VenireGlyph
                        name={actionMeta.glyph}
                        size={13}
                        color={() => (isMuted ? c().onSurfaceVariant : c().onSurface)}
                      />
                      <Text
                        class="truncate"
                        style={{
                          flex: 1,
                          minWidth: 0,
                          fontSize: 11,
                          fontWeight: "600",
                          color: isMuted ? c().onSurfaceVariant : c().onSurface,
                        }}
                      >
                        {actionMeta.label}
                      </Text>
                      {!isMuted && !isSlot ? (
                        <ShapeSparkleButton
                          shaped={Boolean(rule.shaped)}
                          onPress={() =>
                            props.onChangeRules(toggleRuleShaped(props.rules, rule.id))
                          }
                        />
                      ) : null}
                    </View>
                    <View class="flex-row items-center justify-between">
                      {leftTarget ? (
                        <MiniActionButton
                          accessibilityLabel={`左移 ${actionMeta.label}`}
                          label="←"
                          tone="primary"
                          onPress={() =>
                            props.onChangeRules(
                              moveRuleToZone(props.rules, available, rule.id, leftTarget),
                            )
                          }
                        />
                      ) : (
                        <View style={{ width: 22 }} />
                      )}
                      {rightTarget ? (
                        <MiniActionButton
                          accessibilityLabel={`右移 ${actionMeta.label}`}
                          label="→"
                          onPress={() =>
                            props.onChangeRules(
                              moveRuleToZone(props.rules, available, rule.id, rightTarget),
                            )
                          }
                        />
                      ) : (
                        <View style={{ width: 22 }} />
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        );
      })}
    </View>
  );
}

// =============================================================================
// Unified Multi-View Rule Editor Entrypoint
// =============================================================================

export function VenireTopWorkspaceActionRuleEditor(
  props: VenireTopWorkspaceActionRuleEditorProps,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const localMode = signal<VenireActionRuleEditorMode>("chips");
  const presetMenuOpen = signal<boolean>(false);

  const activeMode = (): VenireActionRuleEditorMode =>
    props.mode ? props.mode() : localMode();

  const selectMode = (next: VenireActionRuleEditorMode) => {
    localMode.set(next);
    props.onModeChange?.(next);
  };

  const available = () => toAvailableDescriptors(props.metas);
  const normalized = () => normalizeTopBarRules(props.rules(), available());

  const handleApplyPreset = (preset: VenireActionRulePreset) => {
    presetMenuOpen.set(false);
    props.onChangeRules(
      applyActionRulePreset(
        normalized(),
        available(),
        preset,
        props.customizeActionId ?? PTILO_TOP_BAR_ACTION_IDS.customize,
      ),
    );
  };

  return (
    <View class="w-full" style={{ gap: 8 }}>
      <View class="w-full flex-row items-center justify-between" style={{ gap: 8 }}>
        <Scroll horizontal={true} style={{ flex: 1, minWidth: 0 }}>
          <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
            {VENIRE_ACTION_RULE_EDITOR_MODES.map((m) => {
              const selected = activeMode() === m.id;
              return (
                <ButtonGroupItem
                  testID={`topcustom-editor-mode-${m.id}`}
                  accessibilityLabel={`${m.label}：${m.description}`}
                  label={selected ? m.shortLabel : ""}
                  selected={selected}
                  leadingIcon={
                    <VenireGlyph
                      name={m.glyph}
                      size={13}
                      color={() =>
                        selected ? c().onSecondaryContainer : c().onSurfaceVariant
                      }
                    />
                  }
                  onPress={() => selectMode(m.id)}
                />
              );
            })}
          </ButtonGroup>
        </Scroll>

        {props.showPresets !== false ? (
          <Menu
            open={presetMenuOpen()}
            presentation="popover"
            placement="bottom"
            align="end"
            onOpenChange={(e) => presetMenuOpen.set(e.open)}
            trigger={
              <Button
                testID="topcustom-presets-btn"
                variant="tonal"
                size="extraSmall"
                label="预设"
                leadingIcon={<Icon source={AUTO_AWESOME} size={13} color={c().primary} />}
              />
            }
          >
            {VENIRE_ACTION_RULE_PRESETS.map((preset) => (
              <MenuItem
                testID={`topcustom-preset-${preset.id}`}
                label={`${preset.label} · ${preset.description}`}
                leadingIcon={
                  <VenireGlyph name={preset.glyph} size={14} color={() => c().primary} />
                }
                onSelect={() => handleApplyPreset(preset.id)}
              />
            ))}
          </Menu>
        ) : null}
      </View>

      {activeMode() === "chips" ? (
        <RuleEditorChipsView
          metas={props.metas}
          rules={normalized()}
          onChangeRules={props.onChangeRules}
        />
      ) : activeMode() === "kanban" ? (
        <RuleEditorKanbanView
          metas={props.metas}
          rules={normalized()}
          onChangeRules={props.onChangeRules}
        />
      ) : activeMode() === "stage" ? (
        <RuleEditorStageView
          metas={props.metas}
          rules={normalized()}
          onChangeRules={props.onChangeRules}
        />
      ) : activeMode() === "divider" ? (
        <RuleEditorDividerView
          metas={props.metas}
          rules={normalized()}
          onChangeRules={props.onChangeRules}
        />
      ) : (
        <RuleEditorListView
          metas={props.metas}
          rules={normalized()}
          onChangeRules={props.onChangeRules}
        />
      )}
    </View>
  );
}
