/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/reactions/ptilo_reaction_wheel_settings_section.dart`.
 *
 * Radial reaction wheel settings section, slot emoji picker, setting entry row,
 * and modal sheet wrapper backed by `nsh-m3` controls and dynamic semantic colors.
 */

import { Each, Text, View, signal, type JSX } from "nsh";
import { Button, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  Tree_PtiloReactionStore_buildEmojiVisual,
  type PtiloReactionCatalogItem,
} from "./ptilo_reaction_store";

export interface PtiloReactionWheelConfig {
  readonly enabled: boolean;
  readonly useTwitterEmojiFont: boolean;
  readonly autoBookmarkOnReact: boolean;
  readonly slotIds: readonly string[];
}

export interface PtiloReactionWheelSlotPickerProps {
  readonly slotIndex: number;
  readonly currentEmojiId: string | null;
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly onPick: (slotIndex: number, emojiId: string) => void;
  readonly onCancel: () => void;
  readonly testID?: string;
}

export interface PtiloReactionWheelSettingsSectionProps {
  readonly config: PtiloReactionWheelConfig;
  readonly catalog: readonly PtiloReactionCatalogItem[];
  readonly onChangeConfig: (next: PtiloReactionWheelConfig) => void;
  readonly onOpenCatalogManager?: () => void;
  readonly onResetDefaults?: () => void;
  readonly testID?: string;
}

export interface PtiloReactionWheelSettingsSheetProps extends PtiloReactionWheelSettingsSectionProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title?: string;
}

export interface PtiloReactionCardsSettingEntryProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly slotCount?: number;
  readonly onPress: () => void;
  readonly testID?: string;
}

/** Inline slot emoji chooser matching `PtiloReactionWheelSettingsSection._pickEmojiForSlot`. */
export function Tree_PtiloReactionWheelSettingsSection__pickEmojiForSlot(
  props: PtiloReactionWheelSlotPickerProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const activeCatalog = () => props.catalog.filter((item) => !item.isDeleted);

  return (
    <View
      testID={props.testID ?? `ptilo_wheel_slot_picker_${props.slotIndex}`}
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
          {`为槽位 #${props.slotIndex + 1} 选择表情`}
        </Text>
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="取消选择"
          onPress={props.onCancel}
        >
          取消
        </Button>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each
          items={activeCatalog()}
          key={(emoji, idx) => `slot_pick_${props.slotIndex}_${emoji.emojiId}_${idx}`}
        >
          {(emoji) => {
            const selected = () => props.currentEmojiId === emoji.emojiId;
            return (
              <View
                role="button"
                accessibilityLabel={emoji.label}
                accessibilityState={{ selected: selected() }}
                onPress={() => props.onPick(props.slotIndex, emoji.emojiId)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: selected()
                    ? theme().colors.primary
                    : theme().colors.outlineVariant,
                  backgroundColor: selected()
                    ? theme().colors.primaryContainer
                    : theme().colors.surfaceContainerLow,
                }}
              >
                <Tree_PtiloReactionStore_buildEmojiVisual emoji={emoji} size={15} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: selected()
                      ? theme().colors.onPrimaryContainer
                      : theme().colors.onSurface,
                  }}
                >
                  {emoji.label}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>
    </View>
  );
}

/** Main settings section for configuring radial reaction wheel slots and preferences. */
export function Tree_PtiloReactionWheelSettingsSection_build(
  props: PtiloReactionWheelSettingsSectionProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const [editingSlotIndex, setEditingSlotIndex] = signal<number | null>(null);

  const catalogById = () => {
    const map: Record<string, PtiloReactionCatalogItem> = {};
    for (const item of props.catalog) {
      map[item.emojiId] = item;
    }
    return map;
  };

  const updateSlot = (slotIndex: number, emojiId: string) => {
    const nextSlots = [...props.config.slotIds];
    nextSlots[slotIndex] = emojiId;
    props.onChangeConfig({ ...props.config, slotIds: nextSlots });
    setEditingSlotIndex(null);
  };

  return (
    <View
      testID={props.testID ?? "ptilo_reaction_wheel_settings_section"}
      style={{ rowGap: 14 }}
    >
      <View style={{ rowGap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 12 }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
              启用快捷反应轮盘
            </Text>
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              固定角度槽位，不会随最近使用重排
            </Text>
          </View>
          <Switch
            checked={props.config.enabled}
            accessibilityLabel="启用快捷反应轮盘"
            onChange={(event) =>
              props.onChangeConfig({ ...props.config, enabled: event.checked })
            }
          />
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 12 }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
              使用 Twemoji 字体渲染
            </Text>
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              统一跨平台表情视觉风格
            </Text>
          </View>
          <Switch
            checked={props.config.useTwitterEmojiFont}
            accessibilityLabel="使用 Twemoji 字体渲染"
            onChange={(event) =>
              props.onChangeConfig({ ...props.config, useTwitterEmojiFont: event.checked })
            }
          />
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", columnGap: 12 }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
              表态时自动远端收藏
            </Text>
            <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
              默认关闭，仅在本地 Keep 同步
            </Text>
          </View>
          <Switch
            checked={props.config.autoBookmarkOnReact}
            accessibilityLabel="表态时自动远端收藏"
            onChange={(event) =>
              props.onChangeConfig({ ...props.config, autoBookmarkOnReact: event.checked })
            }
          />
        </View>
      </View>

      <Divider />

      <View style={{ rowGap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme().colors.onSurface }}>
            轮盘槽位配置
          </Text>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {props.onOpenCatalogManager ? (
              <Button
                variant="text"
                size="extraSmall"
                accessibilityLabel="管理表情目录"
                onPress={() => props.onOpenCatalogManager?.()}
              >
                管理目录
              </Button>
            ) : null}
            {props.onResetDefaults ? (
              <Button
                variant="text"
                size="extraSmall"
                accessibilityLabel="恢复默认轮盘配置"
                onPress={() => props.onResetDefaults?.()}
              >
                恢复默认
              </Button>
            ) : null}
          </View>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Each
            items={props.config.slotIds}
            key={(emojiId, idx) => `wheel_slot_${idx}_${emojiId}`}
          >
            {(emojiId, idx) => {
              const emoji = () => catalogById()[emojiId];
              return (
                <View
                  role="button"
                  accessibilityLabel={`编辑槽位 ${idx() + 1}`}
                  onPress={() => setEditingSlotIndex(idx())}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    columnGap: 6,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor:
                      editingSlotIndex() === idx()
                        ? theme().colors.primary
                        : theme().colors.outlineVariant,
                    backgroundColor: theme().colors.surfaceContainerLow,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "700",
                      color: theme().colors.onSurfaceVariant,
                    }}
                  >
                    {`#${idx() + 1}`}
                  </Text>
                  {emoji() ? (
                    <Tree_PtiloReactionStore_buildEmojiVisual
                      emoji={emoji()!}
                      size={16}
                      useTwitterEmojiFont={props.config.useTwitterEmojiFont}
                    />
                  ) : null}
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: theme().colors.onSurface,
                    }}
                  >
                    {emoji()?.label ?? emojiId}
                  </Text>
                </View>
              );
            }}
          </Each>
        </View>

        {editingSlotIndex() != null ? (
          <Tree_PtiloReactionWheelSettingsSection__pickEmojiForSlot
            slotIndex={editingSlotIndex()!}
            currentEmojiId={props.config.slotIds[editingSlotIndex()!] ?? null}
            catalog={props.catalog}
            onPick={updateSlot}
            onCancel={() => setEditingSlotIndex(null)}
          />
        ) : null}
      </View>
    </View>
  );
}

/** Settings list entry row navigating to the reaction wheel settings sheet. */
export function Tree_buildPtiloReactionCardsSettingEntry(
  props: PtiloReactionCardsSettingEntryProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      role="button"
      testID={props.testID ?? "ptilo_reaction_cards_setting_entry"}
      accessibilityLabel={props.title ?? "反应与快捷轮盘"}
      onPress={props.onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        columnGap: 12,
      }}
    >
      <View style={{ flexShrink: 1, rowGap: 2 }}>
        <Text style={{ fontSize: 14, fontWeight: "600", color: theme().colors.onSurface }}>
          {props.title ?? "反应与快捷轮盘"}
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.subtitle ??
            (props.slotCount != null
              ? `已配置 ${props.slotCount} 个固定槽位`
              : "配置表情目录、轮盘槽位与自动收藏")}
        </Text>
      </View>
      <Text style={{ fontSize: 16, color: theme().colors.onSurfaceVariant }}>›</Text>
    </View>
  );
}

/** Conditional modal sheet wrapper matching `showPtiloReactionWheelSettingsSheet`. */
export function Tree_showPtiloReactionWheelSettingsSheet(
  props: PtiloReactionWheelSettingsSheetProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (!props.open) return null;

  return (
    <View
      testID={props.testID ?? "ptilo_reaction_wheel_settings_sheet"}
      style={{
        padding: 16,
        borderRadius: 24,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ fontSize: 16, fontWeight: "700", color: theme().colors.onSurface }}>
          {props.title ?? "反应轮盘设置"}
        </Text>
        <Button
          variant="text"
          size="extraSmall"
          accessibilityLabel="完成"
          onPress={props.onClose}
        >
          完成
        </Button>
      </View>

      <Divider />

      <Tree_PtiloReactionWheelSettingsSection_build
        config={props.config}
        catalog={props.catalog}
        onChangeConfig={props.onChangeConfig}
        onOpenCatalogManager={props.onOpenCatalogManager}
        onResetDefaults={props.onResetDefaults}
      />
    </View>
  );
}
