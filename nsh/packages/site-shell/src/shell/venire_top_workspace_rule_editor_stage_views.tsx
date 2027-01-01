/**
 * Stage, Divider (single-track overflow gate), and Classic List views
 * for `VenireTopWorkspaceActionRuleEditor` (1:1 split from Flutter's
 * `venire_top_workspace_rule_editor_stage_views.dart`).
 */

import { Scroll, Text, View } from "nsh";
import {
  ButtonGroup,
  ButtonGroupItem,
  Card,
  Divider,
  Icon,
  IconButton,
} from "nsh-m3";
import {
  ADD,
  ARROW_DOWNWARD,
  ARROW_UPWARD,
  CLOSE,
  MORE_VERT,
  REMOVE,
  AUTO_AWESOME,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph } from "../../../venire-ui/src/components/icons/VenireGlyph";
import type { ChromeGlyphName } from "../../../venire-ui/src/components/chrome/chrome_tokens";
import {
  PTILO_HEADER_ITEM_PLACEMENT_LABELS,
  setTopBarRulePlacement,
  type PtiloAvailableActionDescriptor,
  type PtiloHeaderItemPlacement,
  type PtiloHeaderItemRule,
} from "./ptilo_top_bar_config";
import {
  applyVisibleThreshold,
  itemsInZone,
  moveActiveTrackItem,
  moveRuleDelta,
  moveRuleToZone,
  moveRuleWithinZone,
  toggleRuleShaped,
  VENIRE_RULE_ZONE_META,
} from "./venire_top_workspace_rule_kernel";

export interface VenireRuleEditorActionMeta {
  readonly id: string;
  readonly label: string;
  readonly glyph: ChromeGlyphName;
  readonly defaultPlacement: PtiloHeaderItemPlacement;
  readonly isSlotPlaceholder?: boolean;
}

export function toAvailableDescriptors(
  metas: readonly VenireRuleEditorActionMeta[],
): PtiloAvailableActionDescriptor[] {
  return metas.map((m) => ({
    id: m.id,
    defaultPlacement: m.defaultPlacement,
    isSlotPlaceholder: m.isSlotPlaceholder,
  }));
}

export function CountPill(props: { readonly count: number; readonly muted?: boolean }) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      style={{
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 999,
        backgroundColor: props.muted
          ? c().surfaceContainerHighest
          : c().primaryContainer,
      }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: "800",
          color: props.muted ? c().onSurfaceVariant : c().onPrimaryContainer,
        }}
      >
        {String(props.count)}
      </Text>
    </View>
  );
}

export function ShapeSparkleButton(props: {
  readonly testID?: string;
  readonly shaped: boolean;
  readonly onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.shaped ? "带形状按钮：已开启" : "带形状按钮：已关闭"}
      accessibilityState={{ selected: props.shaped }}
      onPress={props.onPress}
      style={{
        width: 22,
        height: 22,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.shaped
          ? c().primaryContainer
          : c().surfaceContainerHighest,
      }}
    >
      <Icon
        source={AUTO_AWESOME}
        size={12}
        color={props.shaped ? c().onPrimaryContainer : c().onSurfaceVariant}
      />
    </View>
  );
}

export function MiniActionButton(props: {
  readonly testID?: string;
  readonly accessibilityLabel: string;
  readonly label?: string;
  readonly icon?: string;
  readonly disabled?: boolean;
  readonly tone?: "primary" | "neutral";
  readonly onPress: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const fg = () =>
    props.disabled
      ? c().outlineVariant
      : props.tone === "primary"
        ? c().primary
        : c().onSurfaceVariant;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={() => {
        if (!props.disabled) props.onPress();
      }}
      style={{
        minWidth: 22,
        height: 22,
        paddingHorizontal: props.label ? 4 : 0,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        opacity: props.disabled ? 0.35 : 1,
      }}
    >
      {props.icon ? (
        <Icon source={props.icon} size={13} color={fg()} />
      ) : (
        <Text style={{ fontSize: 11, fontWeight: "700", color: fg() }}>
          {props.label ?? ""}
        </Text>
      )}
    </View>
  );
}

export function ChipsZoneBox(props: {
  readonly placement: PtiloHeaderItemPlacement;
  readonly items: readonly PtiloHeaderItemRule[];
  readonly byId: ReadonlyMap<string, VenireRuleEditorActionMeta>;
  readonly onMoveToZone: (id: string, target: PtiloHeaderItemPlacement) => void;
  readonly onMoveWithinZone: (id: string, delta: number) => void;
  readonly onToggleShaped: (id: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const meta = VENIRE_RULE_ZONE_META[props.placement];
  const isMuted = props.placement === "hidden";

  return (
    <View
      testID={`rule-chips-zone-${props.placement}`}
      style={{
        paddingHorizontal: 12,
        paddingTop: 9,
        paddingBottom: 11,
        borderRadius: 16,
        backgroundColor: isMuted ? c().surfaceContainerLow : c().surfaceContainer,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        gap: 8,
      }}
    >
      <View class="flex-row items-center" style={{ gap: 6 }}>
        <VenireGlyph
          name={meta.glyph}
          size={13}
          color={() => (isMuted ? c().onSurfaceVariant : c().primary)}
        />
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: isMuted ? c().onSurfaceVariant : c().onSurface,
          }}
        >
          {meta.title}
        </Text>
        <CountPill count={props.items.length} muted={isMuted} />
      </View>

      {props.items.length === 0 ? (
        <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
          {meta.emptyHint}
        </Text>
      ) : (
        <View class="flex-row flex-wrap items-center" style={{ gap: 6 }}>
          {props.items.map((rule, idx) => {
            const actionMeta = props.byId.get(rule.id);
            if (!actionMeta) return null;
            const isSlot = Boolean(actionMeta.isSlotPlaceholder);
            return (
              <View
                testID={`rule-chip-${rule.id}`}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingLeft: 8,
                  paddingRight: 6,
                  paddingVertical: 5,
                  borderRadius: 12,
                  gap: 5,
                  backgroundColor: isMuted
                    ? c().surfaceContainerHigh
                    : c().surfaceContainerHighest,
                  borderWidth: 1,
                  borderColor: c().outlineVariant,
                }}
              >
                <VenireGlyph
                  name={actionMeta.glyph}
                  size={14}
                  color={() => (isMuted ? c().onSurfaceVariant : c().onSurface)}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: isMuted ? c().onSurfaceVariant : c().onSurface,
                  }}
                >
                  {actionMeta.label}
                </Text>

                {!isMuted && !isSlot ? (
                  <ShapeSparkleButton
                    testID={`rule-chip-shape-${rule.id}`}
                    shaped={Boolean(rule.shaped)}
                    onPress={() => props.onToggleShaped(rule.id)}
                  />
                ) : null}

                {props.items.length > 1 ? (
                  <View class="flex-row items-center" style={{ gap: 1 }}>
                    <MiniActionButton
                      accessibilityLabel={`前移 ${actionMeta.label}`}
                      label="‹"
                      disabled={idx === 0}
                      onPress={() => props.onMoveWithinZone(rule.id, -1)}
                    />
                    <MiniActionButton
                      accessibilityLabel={`后移 ${actionMeta.label}`}
                      label="›"
                      disabled={idx === props.items.length - 1}
                      onPress={() => props.onMoveWithinZone(rule.id, 1)}
                    />
                  </View>
                ) : null}

                {props.placement === "visible" ? (
                  <MiniActionButton
                    testID={`rule-chip-demote-${rule.id}`}
                    accessibilityLabel={isSlot ? `隐藏 ${actionMeta.label}` : `移入更多 ${actionMeta.label}`}
                    icon={isSlot ? CLOSE : MORE_VERT}
                    onPress={() =>
                      props.onMoveToZone(rule.id, isSlot ? "hidden" : "overflow")
                    }
                  />
                ) : null}

                {props.placement === "overflow" ? (
                  <View class="flex-row items-center" style={{ gap: 1 }}>
                    <MiniActionButton
                      testID={`rule-chip-promote-${rule.id}`}
                      accessibilityLabel={`提升到主栏 ${actionMeta.label}`}
                      icon={ARROW_UPWARD}
                      tone="primary"
                      onPress={() => props.onMoveToZone(rule.id, "visible")}
                    />
                    <MiniActionButton
                      testID={`rule-chip-hide-${rule.id}`}
                      accessibilityLabel={`隐藏 ${actionMeta.label}`}
                      icon={CLOSE}
                      onPress={() => props.onMoveToZone(rule.id, "hidden")}
                    />
                  </View>
                ) : null}

                {props.placement === "hidden" ? (
                  <MiniActionButton
                    testID={`rule-chip-restore-${rule.id}`}
                    accessibilityLabel={`恢复显示 ${actionMeta.label}`}
                    icon={ADD}
                    tone="primary"
                    onPress={() => props.onMoveToZone(rule.id, "visible")}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// =============================================================================
// 3. 预览舞台模式（顶栏横槽 + 右侧更多菜单预览 + 底部隐藏托盘）
// =============================================================================

export function RuleEditorStageView(props: {
  readonly metas: readonly VenireRuleEditorActionMeta[];
  readonly rules: readonly PtiloHeaderItemRule[];
  readonly onChangeRules: (next: PtiloHeaderItemRule[]) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const byId = new Map(props.metas.map((m) => [m.id, m]));
  const available = toAvailableDescriptors(props.metas);
  const visibleItems = itemsInZone(props.rules, "visible");
  const overflowItems = itemsInZone(props.rules, "overflow");
  const hiddenItems = itemsInZone(props.rules, "hidden");

  return (
    <View testID="rule-stage-view" class="w-full" style={{ gap: 8 }}>
      <View
        style={{
          paddingHorizontal: 12,
          paddingTop: 9,
          paddingBottom: 11,
          borderRadius: 18,
          backgroundColor: c().surfaceContainer,
          borderWidth: 1,
          borderColor: c().outlineVariant,
          gap: 8,
        }}
      >
        <View class="flex-row items-center justify-between">
          <View class="flex-row items-center" style={{ gap: 6 }}>
            <VenireGlyph name="sparkles" size={13} color={() => c().primary} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
              顶部功能栏（直接左右调整排序）
            </Text>
          </View>
          <CountPill count={visibleItems.length} />
        </View>

        <Scroll horizontal={true}>
          <View class="flex-row items-center" style={{ gap: 5 }}>
            {visibleItems.length === 0 ? (
              <Text style={{ fontSize: 11, color: c().onSurfaceVariant, paddingVertical: 8 }}>
                从下方提升按钮到顶栏外露
              </Text>
            ) : (
              visibleItems.map((rule, idx) => {
                const actionMeta = byId.get(rule.id);
                if (!actionMeta) return null;
                const isSlot = Boolean(actionMeta.isSlotPlaceholder);
                return (
                  <View
                    style={{
                      height: 38,
                      paddingLeft: 9,
                      paddingRight: 5,
                      borderRadius: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      backgroundColor: c().surfaceContainerHighest,
                      borderWidth: 1,
                      borderColor: c().outlineVariant,
                    }}
                  >
                    <VenireGlyph name={actionMeta.glyph} size={14} color={() => c().onSurface} />
                    <Text style={{ fontSize: 11, fontWeight: "700", color: c().onSurface }}>
                      {actionMeta.label}
                    </Text>
                    {visibleItems.length > 1 ? (
                      <>
                        <MiniActionButton
                          accessibilityLabel={`左移 ${actionMeta.label}`}
                          label="‹"
                          disabled={idx === 0}
                          onPress={() =>
                            props.onChangeRules(moveRuleWithinZone(props.rules, rule.id, -1))
                          }
                        />
                        <MiniActionButton
                          accessibilityLabel={`右移 ${actionMeta.label}`}
                          label="›"
                          disabled={idx === visibleItems.length - 1}
                          onPress={() =>
                            props.onChangeRules(moveRuleWithinZone(props.rules, rule.id, 1))
                          }
                        />
                      </>
                    ) : null}
                    <MiniActionButton
                      accessibilityLabel={`移出顶栏 ${actionMeta.label}`}
                      icon={CLOSE}
                      onPress={() =>
                        props.onChangeRules(
                          moveRuleToZone(
                            props.rules,
                            available,
                            rule.id,
                            isSlot ? "hidden" : "overflow",
                          ),
                        )
                      }
                    />
                  </View>
                );
              })
            )}

            <View
              style={{
                height: 38,
                paddingHorizontal: 10,
                borderRadius: 12,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                backgroundColor:
                  overflowItems.length === 0
                    ? c().surfaceContainerHigh
                    : c().secondaryContainer,
                borderWidth: 1,
                borderColor:
                  overflowItems.length === 0 ? c().outlineVariant : c().primary,
              }}
            >
              <Icon
                source={MORE_VERT}
                size={15}
                color={
                  overflowItems.length === 0
                    ? c().onSurfaceVariant
                    : c().onSecondaryContainer
                }
              />
              {overflowItems.length > 0 ? (
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "800",
                    color: c().onSecondaryContainer,
                  }}
                >
                  {String(overflowItems.length)}
                </Text>
              ) : null}
            </View>
          </View>
        </Scroll>
      </View>

      <View class="w-full items-end">
        <View
          style={{
            width: "100%",
            maxWidth: 320,
            paddingHorizontal: 12,
            paddingVertical: 9,
            borderRadius: 16,
            backgroundColor: c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: c().outlineVariant,
            gap: 6,
          }}
        >
          <View class="flex-row items-center justify-between">
            <View class="flex-row items-center" style={{ gap: 6 }}>
              <Icon source={MORE_VERT} size={14} color={c().primary} />
              <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
                ··· 更多菜单预览
              </Text>
            </View>
            <CountPill count={overflowItems.length} />
          </View>

          {overflowItems.length === 0 ? (
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
              为空时顶栏自动隐藏 ··· 按钮
            </Text>
          ) : (
            overflowItems.map((rule) => {
              const actionMeta = byId.get(rule.id);
              if (!actionMeta) return null;
              return (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 8,
                    paddingVertical: 5,
                    borderRadius: 10,
                    backgroundColor: c().surfaceContainer,
                    gap: 6,
                  }}
                >
                  <VenireGlyph
                    name={actionMeta.glyph}
                    size={14}
                    color={() => c().onSurfaceVariant}
                  />
                  <Text
                    class="truncate"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 12,
                      fontWeight: "600",
                      color: c().onSurface,
                    }}
                  >
                    {actionMeta.label}
                  </Text>
                  <MiniActionButton
                    accessibilityLabel={`提升到顶栏 ${actionMeta.label}`}
                    icon={ARROW_UPWARD}
                    tone="primary"
                    onPress={() =>
                      props.onChangeRules(
                        moveRuleToZone(props.rules, available, rule.id, "visible"),
                      )
                    }
                  />
                  <MiniActionButton
                    accessibilityLabel={`隐藏 ${actionMeta.label}`}
                    icon={CLOSE}
                    onPress={() =>
                      props.onChangeRules(
                        moveRuleToZone(props.rules, available, rule.id, "hidden"),
                      )
                    }
                  />
                </View>
              );
            })
          )}
        </View>
      </View>

      <ChipsZoneBox
        placement="hidden"
        items={hiddenItems}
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
    </View>
  );
}

// =============================================================================
// 4. 单轨闸门模式（单一优先级轨道 + 可调溢出分界线）
// =============================================================================

export function RuleEditorDividerView(props: {
  readonly metas: readonly VenireRuleEditorActionMeta[];
  readonly rules: readonly PtiloHeaderItemRule[];
  readonly onChangeRules: (next: PtiloHeaderItemRule[]) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const byId = new Map(props.metas.map((m) => [m.id, m]));
  const available = toAvailableDescriptors(props.metas);
  const visibleItems = itemsInZone(props.rules, "visible");
  const overflowItems = itemsInZone(props.rules, "overflow");
  const hiddenItems = itemsInZone(props.rules, "hidden");
  const activeCount = visibleItems.length + overflowItems.length;
  const threshold = visibleItems.length;

  const setThreshold = (next: number) => {
    props.onChangeRules(applyVisibleThreshold(props.rules, available, next));
  };

  const renderTrackRow = (
    rule: PtiloHeaderItemRule,
    index: number,
    isOverflow: boolean,
  ) => {
    const actionMeta = byId.get(rule.id);
    if (!actionMeta) return null;
    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 9,
          paddingVertical: 6,
          borderRadius: 11,
          gap: 6,
          backgroundColor: isOverflow
            ? c().surfaceContainerLow
            : c().surfaceContainerHigh,
          borderWidth: 1,
          borderColor: c().outlineVariant,
        }}
      >
        <Text
          style={{
            width: 18,
            textAlign: "center",
            fontSize: 11,
            fontWeight: "800",
            color: isOverflow ? c().onSurfaceVariant : c().primary,
          }}
        >
          {String(index)}
        </Text>
        <VenireGlyph
          name={actionMeta.glyph}
          size={14}
          color={() => (isOverflow ? c().onSurfaceVariant : c().onSurface)}
        />
        <Text
          class="truncate"
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 12,
            fontWeight: "600",
            color: isOverflow ? c().onSurfaceVariant : c().onSurface,
          }}
        >
          {actionMeta.label}
        </Text>
        <MiniActionButton
          accessibilityLabel={`上移优先级 ${actionMeta.label}`}
          icon={ARROW_UPWARD}
          disabled={index === 1}
          onPress={() =>
            props.onChangeRules(moveActiveTrackItem(props.rules, available, rule.id, -1))
          }
        />
        <MiniActionButton
          accessibilityLabel={`下移优先级 ${actionMeta.label}`}
          icon={ARROW_DOWNWARD}
          disabled={index === activeCount}
          onPress={() =>
            props.onChangeRules(moveActiveTrackItem(props.rules, available, rule.id, 1))
          }
        />
        <MiniActionButton
          accessibilityLabel={`隐藏 ${actionMeta.label}`}
          icon={CLOSE}
          onPress={() =>
            props.onChangeRules(
              moveRuleToZone(props.rules, available, rule.id, "hidden"),
            )
          }
        />
      </View>
    );
  };

  return (
    <View testID="rule-divider-view" class="w-full" style={{ gap: 8 }}>
      <View
        style={{
          paddingHorizontal: 12,
          paddingTop: 9,
          paddingBottom: 11,
          borderRadius: 16,
          backgroundColor: c().surfaceContainer,
          borderWidth: 1,
          borderColor: c().outlineVariant,
          gap: 6,
        }}
      >
        <View class="flex-row items-center" style={{ gap: 6 }}>
          <VenireGlyph name="sliders" size={13} color={() => c().primary} />
          <Text style={{ fontSize: 12, fontWeight: "700", color: c().onSurface }}>
            优先级轨道（用闸门切分外露数量）
          </Text>
        </View>

        {visibleItems.map((rule, i) => renderTrackRow(rule, i + 1, false))}

        <View class="flex-row items-center py-[3px]" style={{ gap: 8 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: c().primary, opacity: 0.45 }} />
          <View
            testID="rule-divider-gate"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: c().primaryContainer,
              borderWidth: 1,
              borderColor: c().primary,
            }}
          >
            <MiniActionButton
              testID="rule-divider-decrease"
              accessibilityLabel="减少外露数量"
              icon={REMOVE}
              disabled={threshold <= 0}
              tone="primary"
              onPress={() => setThreshold(threshold - 1)}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: c().onPrimaryContainer,
              }}
            >
              {`外露前 ${threshold} / ${activeCount} 项 · 以下收入更多`}
            </Text>
            <MiniActionButton
              testID="rule-divider-increase"
              accessibilityLabel="增加外露数量"
              icon={ADD}
              disabled={threshold >= activeCount}
              tone="primary"
              onPress={() => setThreshold(threshold + 1)}
            />
          </View>
          <View style={{ flex: 1, height: 1, backgroundColor: c().primary, opacity: 0.45 }} />
        </View>

        {overflowItems.length === 0 ? (
          <Text style={{ fontSize: 11, color: c().onSurfaceVariant, paddingHorizontal: 6 }}>
            当前所有启用项均已外露（自动隐藏 ··· 按钮）
          </Text>
        ) : (
          overflowItems.map((rule, i) =>
            renderTrackRow(rule, visibleItems.length + i + 1, true),
          )
        )}
      </View>

      <ChipsZoneBox
        placement="hidden"
        items={hiddenItems}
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
    </View>
  );
}

// =============================================================================
// 5. 经典列表模式（↑↓ 微调 + 形状开关 + 三段显示区域开关）
// =============================================================================

export function RuleEditorListView(props: {
  readonly metas: readonly VenireRuleEditorActionMeta[];
  readonly rules: readonly PtiloHeaderItemRule[];
  readonly onChangeRules: (next: PtiloHeaderItemRule[]) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const byId = new Map(props.metas.map((m) => [m.id, m]));
  const available = toAvailableDescriptors(props.metas);

  return (
    <Card
      testID="rule-list-view"
      variant="filled"
      radius={16}
      containerColor="surfaceContainer"
      class="w-full"
    >
      <View class="w-full">
        {props.rules.map((rule, idx) => {
          const meta = byId.get(rule.id);
          const label = meta?.label ?? rule.id;
          const isSlot = Boolean(meta?.isSlotPlaceholder);
          const isHidden = rule.placement === "hidden";
          const placements: PtiloHeaderItemPlacement[] = isSlot
            ? ["visible", "hidden"]
            : ["visible", "overflow", "hidden"];

          return (
            <View class="w-full">
              {idx > 0 ? <Divider orientation="horizontal" inset="middle" /> : null}
              <View
                class="w-full flex-row flex-wrap items-center justify-between px-[12px] py-[7px]"
                style={{ gap: 6 }}
              >
                <View class="flex-row items-center" style={{ gap: 6, flex: 1, minWidth: 120 }}>
                  <View class="flex-row items-center" style={{ gap: 2 }}>
                    <IconButton
                      accessibilityLabel={`上移 ${label}`}
                      variant="tonal"
                      size="extraSmall"
                      shape="square"
                      disabled={idx === 0}
                      onPress={() =>
                        props.onChangeRules(moveRuleDelta(props.rules, idx, -1))
                      }
                    >
                      <Icon source={ARROW_UPWARD} size={13} color={c().onSurfaceVariant} />
                    </IconButton>
                    <IconButton
                      accessibilityLabel={`下移 ${label}`}
                      variant="tonal"
                      size="extraSmall"
                      shape="square"
                      disabled={idx === props.rules.length - 1}
                      onPress={() =>
                        props.onChangeRules(moveRuleDelta(props.rules, idx, 1))
                      }
                    >
                      <Icon source={ARROW_DOWNWARD} size={13} color={c().onSurfaceVariant} />
                    </IconButton>
                  </View>
                  {meta ? (
                    <VenireGlyph
                      name={meta.glyph}
                      size={15}
                      color={() => (isHidden ? c().outlineVariant : c().onSurfaceVariant)}
                    />
                  ) : null}
                  <Text
                    class="truncate"
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: isHidden ? c().onSurfaceVariant : c().onSurface,
                      flexShrink: 1,
                    }}
                  >
                    {label}
                  </Text>
                </View>

                <View class="flex-row items-center" style={{ gap: 6 }}>
                  {!isSlot ? (
                    <ShapeSparkleButton
                      testID={`topcustom-list-shape-${rule.id}`}
                      shaped={Boolean(rule.shaped)}
                      onPress={() =>
                        props.onChangeRules(toggleRuleShaped(props.rules, rule.id))
                      }
                    />
                  ) : null}
                  <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
                    {placements.map((p) => (
                      <ButtonGroupItem
                        testID={`topcustom-rule-${rule.id}-${p}`}
                        label={PTILO_HEADER_ITEM_PLACEMENT_LABELS[p]}
                        selected={rule.placement === p}
                        onPress={() =>
                          props.onChangeRules(
                            setTopBarRulePlacement(props.rules, rule.id, p, available),
                          )
                        }
                      />
                    ))}
                  </ButtonGroup>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}
