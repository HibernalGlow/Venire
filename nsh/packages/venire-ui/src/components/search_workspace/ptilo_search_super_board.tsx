/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_super_board.dart`.
 *
 * Modular search widget board supporting single and stacked member cards,
 * flexible band rows, sub-bands, edit mode controls, and reset-to-default action.
 */

import { Each, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSearchBoardMember {
  readonly id: string;
  readonly title: string;
  readonly content: JSX.Element;
}

export interface PtiloSearchBoardSlot {
  readonly id: string;
  readonly members: readonly PtiloSearchBoardMember[];
}

export interface PtiloSearchBoardBand {
  readonly id: string;
  readonly slots: readonly PtiloSearchBoardSlot[];
}

export interface PtiloSearchSuperBoardProps {
  readonly title?: string;
  readonly editing?: boolean;
  readonly canReset?: boolean;
  readonly bands?: readonly PtiloSearchBoardBand[];
  readonly onToggleEdit?: () => void;
  readonly onReset?: () => void;
  readonly onRemoveMember?: (memberId: string) => void;
  readonly testID?: string;
}

/** Placeholder hook matching `PtiloSearchWidgetVisualScope.maybeOf`. */
export function Tree_PtiloSearchWidgetVisualScope_maybeOf(): { readonly editing: boolean } {
  return { editing: false };
}

/** Single widget card wrapper with optional edit controls. */
export function Tree__PtiloSearchSuperBoardState__buildSingleMemberCard(props: {
  readonly member: PtiloSearchBoardMember;
  readonly editing?: boolean;
  readonly onRemove?: (id: string) => void;
}): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID={`search_board_member_${props.member.id}`}
      style={{
        borderRadius: 20,
        padding: 12,
        backgroundColor: theme().colors.surfaceContainerHigh,
        borderWidth: props.editing ? 1 : 0,
        borderColor: props.editing ? theme().colors.primary : "transparent",
        rowGap: 8,
      }}
    >
      {props.editing ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: theme().colors.primary,
            }}
          >
            {props.member.title}
          </Text>
          {props.onRemove ? (
            <Button
              variant="text"
              size="extraSmall"
              onPress={() => props.onRemove?.(props.member.id)}
            >
              移除
            </Button>
          ) : null}
        </View>
      ) : null}
      {props.member.content}
    </View>
  );
}

/** Slot container holding either one card or a vertical stack of cards. */
export function Tree__PtiloSearchSuperBoardState__buildSlotWidget(props: {
  readonly slot: PtiloSearchBoardSlot;
  readonly editing?: boolean;
  readonly onRemove?: (id: string) => void;
}): JSX.Element | null {
  if (props.slot.members.length === 0) return null;

  return (
    <View style={{ flexGrow: 1, flexShrink: 1, rowGap: 10 }}>
      <Each
        items={props.slot.members}
        key={(member, idx) => `slot_${props.slot.id}_${member.id}_${idx}`}
      >
        {(member) => (
          <Tree__PtiloSearchSuperBoardState__buildSingleMemberCard
            member={member}
            editing={props.editing}
            onRemove={props.onRemove}
          />
        )}
      </Each>
    </View>
  );
}

/** Renders a row band of side-by-side slots. */
export function Tree__PtiloSearchSuperBoardState__buildBandWidget(props: {
  readonly band: PtiloSearchBoardBand;
  readonly editing?: boolean;
  readonly onRemove?: (id: string) => void;
}): JSX.Element {
  return (
    <View
      testID={`search_board_band_${props.band.id}`}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        columnGap: 10,
      }}
    >
      <Each
        items={props.band.slots}
        key={(slot, idx) => `band_${props.band.id}_slot_${slot.id}_${idx}`}
      >
        {(slot) => (
          <Tree__PtiloSearchSuperBoardState__buildSlotWidget
            slot={slot}
            editing={props.editing}
            onRemove={props.onRemove}
          />
        )}
      </Each>
    </View>
  );
}

/** Renders stacked sub-bands inside a column container. */
export function Tree__PtiloSearchSuperBoardState__buildSubBands(props: {
  readonly bands: readonly PtiloSearchBoardBand[];
  readonly editing?: boolean;
  readonly onRemove?: (id: string) => void;
}): JSX.Element {
  return (
    <View style={{ rowGap: 10 }}>
      <Each
        items={props.bands}
        key={(band, idx) => `subband_${band.id}_${idx}`}
      >
        {(band) => (
          <Tree__PtiloSearchSuperBoardState__buildBandWidget
            band={band}
            editing={props.editing}
            onRemove={props.onRemove}
          />
        )}
      </Each>
    </View>
  );
}

/** Renders flexible top-level bands. */
export function Tree__PtiloSearchSuperBoardState__buildFlexibleBands(props: {
  readonly bands: readonly PtiloSearchBoardBand[];
  readonly editing?: boolean;
  readonly onRemove?: (id: string) => void;
}): JSX.Element {
  return <Tree__PtiloSearchSuperBoardState__buildSubBands {...props} />;
}

/** Full search widget super board with header bar and edit controls. */
export function Tree__PtiloSearchSuperBoardState_build(
  props: PtiloSearchSuperBoardProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const bands = () => props.bands ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_search_super_board"}
      style={{ rowGap: 10 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 8,
        }}
      >
        <View
          style={{
            width: 4,
            height: 16,
            borderRadius: 2,
            backgroundColor: theme().colors.primary,
          }}
        />
        <Text
          style={{
            flexGrow: 1,
            flexShrink: 1,
            fontSize: 15,
            fontWeight: "700",
            color: theme().colors.onSurface,
          }}
        >
          {props.title ?? "搜索小组件看板"}
        </Text>

        {props.canReset && props.onReset ? (
          <Button
            variant="outlined"
            size="extraSmall"
            shape="round"
            onPress={() => props.onReset?.()}
          >
            恢复默认
          </Button>
        ) : null}

        {props.onToggleEdit ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            onPress={() => props.onToggleEdit?.()}
          >
            {props.editing ? "完成" : "编辑看板"}
          </Button>
        ) : null}
      </View>

      <Tree__PtiloSearchSuperBoardState__buildFlexibleBands
        bands={bands()}
        editing={props.editing}
        onRemove={props.onRemoveMember}
      />
    </View>
  );
}
