/**
 * Reusable Ptilo settings & toolbar consumer built strictly on top of
 * `ConnectedButtonGroup` and `PtiloConnectedPillGroup`.
 *
 * Demonstrates real interactive state transitions for:
 * - Card info display style setting (`below` / `overlay` / `minimal`)
 * - Feed sort toolbar (`latest` / `score` / `random` / `disabled`)
 */

import { signal, Text, View } from "nsh";
import {
  APPS as CROP_SQUARE,
  LAYERS,
  LAYERS as VIEW_AGENDA,
} from "nsh-m3/icons/rounded";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import {
  ConnectedButtonGroup,
  PtiloConnectedPillGroup,
  type PtiloConnectedPillOption,
} from "./ConnectedButtonGroup";

export type ToolbarSortMode = "latest" | "score" | "random";
export type CardInfoSettingMode = "below" | "overlay" | "minimal";

const CARD_STYLE_OPTIONS: readonly PtiloConnectedPillOption<CardInfoSettingMode>[] = [
  { value: "below", label: "图下信息", icon: VIEW_AGENDA },
  { value: "overlay", label: "叠层标题", icon: LAYERS },
  { value: "minimal", label: "纯净画框", icon: CROP_SQUARE },
];

const SORT_LABELS: Record<ToolbarSortMode, string> = {
  latest: "最新",
  score: "最高分",
  random: "随机",
};

export interface ConnectedSettingsToolbarProps {
  readonly isDark?: () => boolean;
  readonly compact?: boolean;
  readonly initialCardStyle?: CardInfoSettingMode;
  readonly initialSortMode?: ToolbarSortMode;
  readonly testID?: string;
}

export function ConnectedSettingsToolbar(props: ConnectedSettingsToolbarProps) {
  const cardStyle = signal<CardInfoSettingMode>(props.initialCardStyle ?? "below");
  const sortMode = signal<ToolbarSortMode>(props.initialSortMode ?? "latest");
  const isDark = () => (props.isDark ? props.isDark() : true);
  const palette = () =>
    isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark : VENIRE_EXPRESSIVE_SURFACES.light;
  const cardStyleLabel = () =>
    CARD_STYLE_OPTIONS.find((opt) => opt.value === cardStyle())?.label ?? cardStyle();
  const sortLabel = () => SORT_LABELS[sortMode()];

  return (
    <View
      testID={props.testID ?? "connected-settings-toolbar"}
      style={{
        padding: props.compact ? 10 : 14,
        borderRadius: props.compact ? 16 : 20,
        backgroundColor: palette().surfaceContainer,
        rowGap: props.compact ? 8 : 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text
          style={{
            fontSize: 13,
            lineHeight: 19,
            fontWeight: "700",
            color: palette().onSurface,
          }}
        >
          画框信息与排序
        </Text>
        <Text
          testID="connected-settings-active-summary"
          style={{
            fontSize: 11,
            lineHeight: 19,
            fontWeight: "600",
            color: palette().onSurfaceVariant,
          }}
        >
          {`${cardStyleLabel()} · ${sortLabel()}`}
        </Text>
      </View>

      <PtiloConnectedPillGroup
        testID="connected-settings-card-style"
        options={CARD_STYLE_OPTIONS}
        selectedValue={cardStyle()}
        expand={!props.compact}
        displayMode={props.compact ? "iconOnly" : "expanded"}
        size={props.compact ? "xs" : "s"}
        isDark={isDark}
        onSelected={(next) => cardStyle.set(next)}
      />

      <ConnectedButtonGroup
        testID="connected-toolbar-sort"
        size={props.compact ? "xs" : "s"}
        style="outlined"
        equalWidth={!props.compact}
        showSelectedCheckmark
        isDark={isDark}
        items={[
          { id: "latest", label: SORT_LABELS.latest, selected: sortMode() === "latest" },
          { id: "score", label: SORT_LABELS.score, selected: sortMode() === "score" },
          { id: "random", label: SORT_LABELS.random, selected: sortMode() === "random" },
          { id: "locked", label: "锁定", enabled: false },
        ]}
        onSelect={(id) => {
          if (id === "latest" || id === "score" || id === "random") {
            sortMode.set(id);
          }
        }}
      />
    </View>
  );
}
