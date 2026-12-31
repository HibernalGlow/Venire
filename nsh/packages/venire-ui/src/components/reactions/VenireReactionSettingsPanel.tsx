/**
 * `VenireReactionSettingsPanel` — Complete 1:1 Flutter `PtiloReactionWheelSettingsSection`
 * customization panel backed by Rust Crux `ReactionController`.
 *
 * Covers:
 * 1. Core Toggles (Auto-Bookmark on React, Second Ring, Show Slot Labels, Twemoji Font, Haptics)
 * 2. Live Interactive Radial Wheel Preview
 * 3. Inner & Outer Ring Slot Count Steppers (4..8) + Per-Slot Emoji Picker (with duplicate swap)
 * 4. Geometry & Timing Steppers (Inner Radius, Outer Offset, Slot Size, Deadzone, Long-Press Delay) + Reset
 * 5. Full Emoji Catalog Manager (Priority Reorder + Custom Emoji Create / Edit / Delete)
 */

import { computed, Scroll, signal, Text, View } from "nsh";
import { Button, Card, Chip, Switch } from "nsh-m3";
import { detailHexAlpha } from "../detail/detail_tokens";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  VenireCustomEmojiEditor,
  VenireReactionPickerDialog,
} from "./VenireReactionPickerAndEditor";
import { VenireReactionWheel } from "./VenireReactionWheel";
import {
  reactionGroupLabel,
  type ReactionController,
  type ReactionEmoji,
} from "./types";

export interface VenireReactionSettingsPanelProps {
  readonly controller: ReactionController;
  readonly errorText?: () => string;
}

type SettingsTab = "overview" | "slots" | "catalog";

interface StepperRowProps {
  readonly testID: string;
  readonly label: string;
  readonly valueText: string;
  readonly canDecrease: boolean;
  readonly canIncrease: boolean;
  readonly onDecrease: () => void;
  readonly onIncrease: () => void;
}

function GeometryStepperRow(props: StepperRowProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      testID={props.testID}
      class="flex-row items-center justify-between gap-[8px] py-[4px]"
    >
      <Text class="text-[12px] font-semibold" style={{ color: c().onSurface }}>
        {props.label}
      </Text>
      <View class="flex-row items-center gap-[6px]">
        <Button
          testID={`${props.testID}-dec`}
          variant="tonal"
          size="extraSmall"
          label="−"
          disabled={!props.canDecrease}
          onPress={props.onDecrease}
        />
        <Text
          class="text-[12px] font-bold text-center"
          style={{ color: c().primary, minWidth: 52 }}
        >
          {props.valueText}
        </Text>
        <Button
          testID={`${props.testID}-inc`}
          variant="tonal"
          size="extraSmall"
          label="+"
          disabled={!props.canIncrease}
          onPress={props.onIncrease}
        />
      </View>
    </View>
  );
}

export function VenireReactionSettingsPanel(props: VenireReactionSettingsPanelProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const activeTab = signal<SettingsTab>("overview");
  const previewActiveIds = signal<readonly string[]>(["heart"]);
  const previewRating = signal<number | null>(8.5);
  const pickingSlot = signal<{ isOuter: boolean; index: number } | null>(null);
  const editingEmoji = signal<ReactionEmoji | null>(null);
  const creatingCustom = signal(false);

  const view = () => props.controller.view();
  const cfg = () => view().wheelConfig;
  const catalog = () => view().catalog;
  const catalogMap = computed(() => new Map(catalog().map((e) => [e.emojiId, e])));

  const moveCatalogItem = (index: number, delta: -1 | 1) => {
    const list = catalog().map((e) => e.emojiId);
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= list.length) return;
    [list[index], list[nextIdx]] = [list[nextIdx], list[index]];
    props.controller.reorderCatalog(list);
  };

  const renderSlotGrid = (isOuter: boolean, slotIds: readonly string[]) => (
    <View class="flex-col gap-[6px]">
      <View class="flex-row items-center justify-between">
        <Text class="text-[12px] font-bold" style={{ color: c().onSurface }}>
          {isOuter ? "外环槽位" : "内环槽位"}（{slotIds.length} 个）
        </Text>
        <View class="flex-row items-center gap-[4px]">
          <Button
            testID={isOuter ? "wheel-outer-count-dec" : "wheel-inner-count-dec"}
            variant="tonal"
            size="extraSmall"
            label="−"
            disabled={slotIds.length <= 4}
            onPress={() => props.controller.setRingSlotCount(isOuter, slotIds.length - 1)}
          />
          <Text class="text-[12px] font-bold px-[4px]" style={{ color: c().primary }}>
            {slotIds.length}
          </Text>
          <Button
            testID={isOuter ? "wheel-outer-count-inc" : "wheel-inner-count-inc"}
            variant="tonal"
            size="extraSmall"
            label="+"
            disabled={slotIds.length >= 8}
            onPress={() => props.controller.setRingSlotCount(isOuter, slotIds.length + 1)}
          />
        </View>
      </View>

      <View class="flex-row flex-wrap gap-[6px]">
        {slotIds.map((id, idx) => {
          const item = catalogMap().get(id);
          const isEditingThis =
            pickingSlot()?.isOuter === isOuter && pickingSlot()?.index === idx;
          return (
            <View
              testID={`wheel-slot-edit-${isOuter ? "outer" : "inner"}-${idx}`}
              onPress={() =>
                pickingSlot.set(isEditingThis ? null : { isOuter, index: idx })
              }
              class="flex-row items-center gap-[5px] px-[9px] py-[6px] rounded-[12px]"
              style={{
                cursor: "pointer",
                backgroundColor: isEditingThis
                  ? c().primaryContainer
                  : c().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: isEditingThis
                  ? c().primary
                  : detailHexAlpha(c().outlineVariant, 0.4),
              }}
            >
              <Text class="text-[10px] font-bold" style={{ color: c().onSurfaceVariant }}>
                #{idx + 1}
              </Text>
              <Text style={{ fontSize: 15 }}>{item?.glyph ?? "❓"}</Text>
              <Text
                class="text-[12px] font-semibold"
                style={{
                  color: isEditingThis ? c().onPrimaryContainer : c().onSurface,
                }}
              >
                {item?.label ?? id}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <View testID="reaction-settings-panel" class="flex-col gap-[10px]">
      {/* Core Switches & Quick Option Chips (preserves legacy testIDs) */}
      <Switch
        testID="reaction-bookmark"
        label="评价时自动收藏作品"
        checked={view().autoBookmarkOnReact}
        onChange={(e) => props.controller.setAutoBookmarkOnReact(e.checked)}
      />

      <View class="flex-row flex-wrap items-center gap-[6px]">
        <Chip
          testID="wheel-useTwitterEmojiFont"
          variant="filter"
          label="Twemoji 字体"
          selected={cfg().useTwitterEmojiFont}
          onPress={() =>
            props.controller.setWheelOption("useTwitterEmojiFont", !cfg().useTwitterEmojiFont)
          }
        />
        <Chip
          testID="wheel-showSlotLabels"
          variant="filter"
          label="槽位标签"
          selected={cfg().showSlotLabels}
          onPress={() =>
            props.controller.setWheelOption("showSlotLabels", !cfg().showSlotLabels)
          }
        />
        <Chip
          testID="wheel-secondRingEnabled"
          variant="filter"
          label="双环轮盘"
          selected={cfg().secondRingEnabled}
          onPress={() =>
            props.controller.setWheelOption("secondRingEnabled", !cfg().secondRingEnabled)
          }
        />
        <Chip
          testID="wheel-hapticsEnabled"
          variant="filter"
          label="触觉反馈"
          selected={cfg().hapticsEnabled}
          onPress={() =>
            props.controller.setWheelOption("hapticsEnabled", !cfg().hapticsEnabled)
          }
        />
        <Text
          testID="wheel-count"
          class="text-[12px] font-semibold"
          style={{ color: c().onSurfaceVariant }}
        >
          槽位 · {view().activeSlotCount}
        </Text>
      </View>

      {props.errorText?.() ? (
        <Text class="text-[12px] font-semibold" style={{ color: c().error }}>
          {props.errorText()}
        </Text>
      ) : null}

      {/* Section Tabs: Live Preview / Slots & Geometry / Emoji Catalog Manager */}
      <View class="flex-row flex-wrap items-center justify-between gap-[6px]">
        <View class="flex-row items-center gap-[4px]">
          {(
            [
              ["overview", "实时预览"],
              ["slots", "环位与参数"],
              ["catalog", `表情库 (${catalog().length})`],
            ] as const
          ).map(([tabId, label]) => (
            <Chip
              testID={`reaction-settings-tab-${tabId}`}
              variant="filter"
              label={label}
              selected={activeTab() === tabId}
              onPress={() => activeTab.set(tabId)}
            />
          ))}
        </View>
        <Button
          testID="wheel-reset-defaults"
          variant="text"
          size="extraSmall"
          label="恢复默认"
          onPress={() => props.controller.resetWheelConfig()}
        />
      </View>

      {/* Tab 1: Live Interactive Wheel Preview */}
      {activeTab() === "overview" ? (
        <View class="items-center py-[4px]">
          <VenireReactionWheel
            controller={props.controller}
            activeEmojiIds={() => previewActiveIds()}
            currentRating={() => previewRating()}
            hasRatingBar={true}
            previewMode={true}
            onSelectEmoji={(id) => {
              const cur = previewActiveIds();
              previewActiveIds.set(
                cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
              );
            }}
            onSelectRating={(score) => previewRating.set(score)}
          />
        </View>
      ) : null}

      {/* Tab 2: Ring Slot Assignment & Geometry / Timing Parameters */}
      {activeTab() === "slots" ? (
        <Card
          variant="outlined"
          style={{
            padding: 12,
            gap: 12,
            borderRadius: 16,
            backgroundColor: c().surfaceContainerLow,
            borderColor: detailHexAlpha(c().outlineVariant, 0.5),
          }}
        >
          {renderSlotGrid(false, cfg().innerSlotIds)}

          {cfg().secondRingEnabled
            ? renderSlotGrid(true, cfg().outerSlotIds)
            : (
              <Text class="text-[11px]" style={{ color: c().onSurfaceVariant }}>
                开启上方「双环轮盘」后可自定义外环 4–8 个扩展槽位。
              </Text>
            )}

          {pickingSlot() ? (
            <VenireReactionPickerDialog
              controller={props.controller}
              subject="artwork"
              title={`为${pickingSlot()!.isOuter ? "外环" : "内环"} #${pickingSlot()!.index + 1} 选择表情`}
              activeEmojiIds={() => {
                const target = pickingSlot()!;
                const list = target.isOuter ? cfg().outerSlotIds : cfg().innerSlotIds;
                const currentId = list[target.index];
                return currentId ? [currentId] : [];
              }}
              onSelectEmoji={(emojiId) => {
                const target = pickingSlot();
                if (!target) return;
                props.controller.assignRingSlot(target.isOuter, target.index, emojiId);
                pickingSlot.set(null);
              }}
              onClose={() => pickingSlot.set(null)}
            />
          ) : null}

          <View class="flex-col gap-[2px] pt-[4px]">
            <Text class="text-[12px] font-bold mb-[2px]" style={{ color: c().onSurface }}>
              轮盘几何与触控参数
            </Text>
            <GeometryStepperRow
              testID="wheel-param-innerRadius"
              label="内环半径"
              valueText={`${Math.round(cfg().innerRadius)} px`}
              canDecrease={cfg().innerRadius > 58}
              canIncrease={cfg().innerRadius < 120}
              onDecrease={() =>
                props.controller.setWheelGeometry({ innerRadius: cfg().innerRadius - 4 })
              }
              onIncrease={() =>
                props.controller.setWheelGeometry({ innerRadius: cfg().innerRadius + 4 })
              }
            />
            <GeometryStepperRow
              testID="wheel-param-outerRingOffset"
              label="外环间距"
              valueText={`${Math.round(cfg().outerRingOffset)} px`}
              canDecrease={cfg().outerRingOffset > 44}
              canIncrease={cfg().outerRingOffset < 84}
              onDecrease={() =>
                props.controller.setWheelGeometry({
                  outerRingOffset: cfg().outerRingOffset - 4,
                })
              }
              onIncrease={() =>
                props.controller.setWheelGeometry({
                  outerRingOffset: cfg().outerRingOffset + 4,
                })
              }
            />
            <GeometryStepperRow
              testID="wheel-param-slotSize"
              label="槽位尺寸"
              valueText={`${Math.round(cfg().slotSize)} px`}
              canDecrease={cfg().slotSize > 40}
              canIncrease={cfg().slotSize < 60}
              onDecrease={() =>
                props.controller.setWheelGeometry({ slotSize: cfg().slotSize - 2 })
              }
              onIncrease={() =>
                props.controller.setWheelGeometry({ slotSize: cfg().slotSize + 2 })
              }
            />
            <GeometryStepperRow
              testID="wheel-param-deadzoneRadius"
              label="中心死区"
              valueText={`${Math.round(cfg().deadzoneRadius)} px`}
              canDecrease={cfg().deadzoneRadius > 18}
              canIncrease={cfg().deadzoneRadius < 42}
              onDecrease={() =>
                props.controller.setWheelGeometry({
                  deadzoneRadius: cfg().deadzoneRadius - 2,
                })
              }
              onIncrease={() =>
                props.controller.setWheelGeometry({
                  deadzoneRadius: cfg().deadzoneRadius + 2,
                })
              }
            />
            <GeometryStepperRow
              testID="wheel-param-longPressDelayMs"
              label="长按触发延迟"
              valueText={`${cfg().longPressDelayMs} ms`}
              canDecrease={cfg().longPressDelayMs > 80}
              canIncrease={cfg().longPressDelayMs < 400}
              onDecrease={() =>
                props.controller.setWheelGeometry({
                  longPressDelayMs: cfg().longPressDelayMs - 20,
                })
              }
              onIncrease={() =>
                props.controller.setWheelGeometry({
                  longPressDelayMs: cfg().longPressDelayMs + 20,
                })
              }
            />
          </View>
        </Card>
      ) : null}

      {/* Tab 3: Full Emoji Catalog Manager (Reorder + Custom CRUD) */}
      {activeTab() === "catalog" ? (
        <Card
          testID="reaction-catalog-manager"
          variant="outlined"
          style={{
            padding: 12,
            gap: 10,
            borderRadius: 16,
            backgroundColor: c().surfaceContainerLow,
            borderColor: detailHexAlpha(c().outlineVariant, 0.5),
          }}
        >
          <View class="flex-row items-center justify-between">
            <Text class="text-[12px] font-bold" style={{ color: c().onSurface }}>
              表情优先级与自定义管理
            </Text>
            {!creatingCustom() && !editingEmoji() ? (
              <Button
                testID="catalog-add-custom-btn"
                variant="filled"
                size="extraSmall"
                label="+ 新建自定义表情"
                onPress={() => creatingCustom.set(true)}
              />
            ) : null}
          </View>

          {creatingCustom() || editingEmoji() ? (
            <VenireCustomEmojiEditor
              initial={editingEmoji()}
              onSave={(input) => {
                props.controller.upsertCustomEmoji(input);
                creatingCustom.set(false);
                editingEmoji.set(null);
              }}
              onDelete={(id) => {
                props.controller.deleteCustomEmoji(id);
                editingEmoji.set(null);
              }}
              onCancel={() => {
                creatingCustom.set(false);
                editingEmoji.set(null);
              }}
            />
          ) : (
            <Scroll style={{ maxHeight: 300 }}>
              <View class="flex-col gap-[6px]">
                {catalog().map((item, idx) => (
                  <View
                    testID={`catalog-row-${item.emojiId}`}
                    class="flex-row items-center justify-between gap-[8px] px-[10px] py-[6px] rounded-[12px]"
                    style={{
                      backgroundColor: c().surfaceContainerHigh,
                      borderWidth: 1,
                      borderColor: detailHexAlpha(c().outlineVariant, 0.35),
                    }}
                  >
                    <View class="flex-row items-center gap-[8px]" style={{ flexShrink: 1, minWidth: 0 }}>
                      <Text style={{ fontSize: 17 }}>{item.glyph || "★"}</Text>
                      <View class="flex-col" style={{ flexShrink: 1, minWidth: 0 }}>
                        <Text
                          class="text-[12px] font-bold truncate"
                          style={{ color: c().onSurface }}
                        >
                          {item.label}
                        </Text>
                        <Text class="text-[10px]" style={{ color: c().onSurfaceVariant }}>
                          {reactionGroupLabel(item.groupKey)} · {item.builtin ? "内置" : "自定义"}
                          {item.equivalentTag ? ` · #${item.equivalentTag}` : ""}
                        </Text>
                      </View>
                    </View>
                    <View class="flex-row items-center gap-[4px]" style={{ flexShrink: 0 }}>
                      <Button
                        testID={`catalog-up-${item.emojiId}`}
                        variant="text"
                        size="extraSmall"
                        label="↑"
                        disabled={idx === 0}
                        onPress={() => moveCatalogItem(idx, -1)}
                      />
                      <Button
                        testID={`catalog-down-${item.emojiId}`}
                        variant="text"
                        size="extraSmall"
                        label="↓"
                        disabled={idx === catalog().length - 1}
                        onPress={() => moveCatalogItem(idx, 1)}
                      />
                      {!item.builtin ? (
                        <Button
                          testID={`catalog-edit-${item.emojiId}`}
                          variant="tonal"
                          size="extraSmall"
                          label="编辑"
                          onPress={() => editingEmoji.set(item)}
                        />
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </Scroll>
          )}
        </Card>
      ) : null}
    </View>
  );
}
