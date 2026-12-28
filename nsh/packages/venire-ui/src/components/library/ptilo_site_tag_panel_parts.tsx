// vendor/ptilo/flutter/lib/features/library/ptilo_site_tag_panel_parts.dart
import { Each, Text, View } from "nsh";
import { Badge, Button, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph } from "../icons/VenireGlyph";

export interface PtiloAllowTagRuleItem {
  readonly sourceId: string;
  readonly tagName: string;
  readonly filterMode: number;
  readonly isRegex?: boolean;
  readonly enabled: boolean;
}

export interface SiteOptionItem {
  readonly id: string;
  readonly label: string;
}

export function Tree__AllowlistRuleChipWrap_build(props: {
  readonly rules: readonly PtiloAllowTagRuleItem[];
  readonly saving?: boolean;
  readonly onToggle?: (rule: PtiloAllowTagRuleItem) => void;
  readonly onRemove?: (rule: PtiloAllowTagRuleItem) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      <Each
        of={props.rules}
        key={(rule) =>
          `allow-${rule.sourceId}-${rule.filterMode}-${rule.tagName}`
        }
      >
        {(rule) => {
          const isRegex = () =>
            Boolean(rule().isRegex ?? rule().filterMode === 1);
          return (
            <View
              testID={`ptilo_allow_tag_chip_${rule().tagName}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 5,
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderRadius: 10,
                backgroundColor: rule().enabled
                  ? c().primaryContainer
                  : c().surfaceContainerHigh,
                borderWidth: 1,
                borderColor: rule().enabled ? c().primary : c().outlineVariant,
              }}
            >
              <VenireGlyph
                name={rule().enabled ? "check" : "pause"}
                size={13}
                color={rule().enabled ? c().primary : c().onSurfaceVariant}
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: rule().enabled
                    ? c().onPrimaryContainer
                    : c().onSurfaceVariant,
                  textDecorationLine: rule().enabled ? "none" : "line-through",
                }}
              >
                {rule().tagName}
              </Text>
              {isRegex() ? (
                <Badge
                  inline
                  label=".*"
                  containerColor="tertiaryContainer"
                  contentColor="onTertiaryContainer"
                />
              ) : null}
              <Button
                variant="text"
                size="small"
                disabled={props.saving}
                label={rule().enabled ? "停用" : "启用"}
                onPress={() => props.onToggle?.(rule())}
              />
              <Button
                variant="text"
                size="small"
                disabled={props.saving}
                label="移除"
                onPress={() => props.onRemove?.(rule())}
              />
            </View>
          );
        }}
      </Each>
    </View>
  );
}

export function Tree__MuteSubListSegmentedToggle__pill(props: {
  readonly testID?: string;
  readonly label: string;
  readonly iconName: string;
  readonly selected: boolean;
  readonly tone?: "error" | "primary";
  readonly enabled?: boolean;
  readonly onPress?: () => void;
}) {
  return (
    <Button
      testID={props.testID}
      variant={props.selected ? "filled" : "text"}
      size="small"
      disabled={props.enabled === false}
      label={props.label}
      onPress={props.onPress}
    />
  );
}

export function Tree__MuteSubListSegmentedToggle_build(props: {
  readonly allowSelected: boolean;
  readonly blockCount: number;
  readonly allowCount: number;
  readonly enabled?: boolean;
  readonly onChanged?: (allow: boolean) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
        padding: 3,
        borderRadius: 999,
        backgroundColor: c().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      <Tree__MuteSubListSegmentedToggle__pill
        testID="site_tag_sub_block"
        label={`黑名单 (${props.blockCount})`}
        iconName="block"
        selected={!props.allowSelected}
        tone="error"
        enabled={props.enabled}
        onPress={() => props.onChanged?.(false)}
      />
      <Tree__MuteSubListSegmentedToggle__pill
        testID="site_tag_sub_allow"
        label={`白名单 (${props.allowCount})`}
        iconName="check"
        selected={props.allowSelected}
        tone="primary"
        enabled={props.enabled}
        onPress={() => props.onChanged?.(true)}
      />
    </View>
  );
}

export function Tree__TagModeSegmentedToggle__segment(props: {
  readonly testID?: string;
  readonly label: string;
  readonly selected: boolean;
  readonly enabled?: boolean;
  readonly onPress?: () => void;
}) {
  return (
    <Button
      testID={props.testID}
      variant={props.selected ? "tonal" : "text"}
      size="small"
      disabled={props.enabled === false}
      label={props.label}
      onPress={props.onPress}
    />
  );
}

export function Tree__TagModeSegmentedToggle_build(props: {
  readonly muted: boolean;
  readonly favoritesLabel?: string;
  readonly mutesLabel?: string;
  readonly enabled?: boolean;
  readonly onChanged?: (muted: boolean) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <View
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        columnGap: 4,
        padding: 3,
        borderRadius: 999,
        backgroundColor: c().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      <Tree__TagModeSegmentedToggle__segment
        testID="site_tag_mode_favorites"
        label={props.favoritesLabel ?? "收藏标签"}
        selected={!props.muted}
        enabled={props.enabled}
        onPress={() => props.onChanged?.(false)}
      />
      <Tree__TagModeSegmentedToggle__segment
        testID="site_tag_mode_mutes"
        label={props.mutesLabel ?? "屏蔽标签"}
        selected={props.muted}
        enabled={props.enabled}
        onPress={() => props.onChanged?.(true)}
      />
    </View>
  );
}

export function Tree__siteMenu(props: {
  readonly sites: readonly SiteOptionItem[];
  readonly current: string;
  readonly disabled?: boolean;
  readonly onChange?: (siteId: string) => void;
}) {
  const themeState = useVenireExpressiveTheme();
  const c = () => themeState().colors;
  return (
    <Card
      variant="outlined"
      radius={12}
      containerColor="surfaceContainerHigh"
    >
      <View
        testID="tag_site_select"
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 8,
          paddingVertical: 6,
        }}
      >
        <VenireGlyph name="globe" size={14} color={c().onSurfaceVariant} />
        <Each of={props.sites} key={(site) => `site-opt-${site.id}`}>
          {(site) => (
            <Button
              variant={site().id === props.current ? "tonal" : "text"}
              size="small"
              disabled={props.disabled}
              label={site().label}
              onPress={() => props.onChange?.(site().id)}
            />
          )}
        </Each>
      </View>
    </Card>
  );
}
