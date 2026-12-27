/**
 * Independent NSH leaf adapters for settings headings, descriptions, cards, and
 * segmented containers:
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart`
 *   (`PtiloSegmentedTile`, `PtiloSettingsPaneHeader`, `PtiloSettingsGroupCard`,
 *    `PtiloSettingsSectionHeading`)
 * - `vendor/ptilo/flutter/lib/features/settings/ptilo_sync_backup_sections.dart`
 *   (`PtiloSyncSectionHeading`)
 */
import { Text, View } from "nsh";
import { Button } from "nsh/base";
import { SettingsGlyph, type SettingsGlyphName } from "./SettingsGlyph";
import {
  SETTINGS_FONT_SANS,
  ptiloSettingsCardBackground,
  type SettingsScheme,
} from "./settings_tokens";

export interface CornerRadii {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomLeft: number;
  readonly bottomRight: number;
}

/** Port of `PtiloSegmentedTile._radius` (`ptilo_settings_sections.dart:280-296`). */
export function ptiloSegmentedTileRadius(index: number, count: number): CornerRadii {
  if (count <= 1) {
    return { topLeft: 24, topRight: 24, bottomLeft: 24, bottomRight: 24 };
  }
  if (index === 0) {
    return { topLeft: 24, topRight: 24, bottomLeft: 6, bottomRight: 6 };
  }
  if (index === count - 1) {
    return { topLeft: 6, topRight: 6, bottomLeft: 24, bottomRight: 24 };
  }
  return { topLeft: 6, topRight: 6, bottomLeft: 6, bottomRight: 6 };
}

export interface PtiloSegmentedTileProps {
  readonly testID?: string;
  readonly index: number;
  readonly count: number;
  readonly onTap?: (() => void) | null;
  readonly disabled?: () => boolean;
  readonly paddingHorizontal?: number;
  readonly paddingVertical?: number;
  readonly semanticLabel?: () => string | null | undefined;
  readonly scheme: () => SettingsScheme;
  readonly children?: JSX.Element;
}

/**
 * Port of `PtiloSegmentedTile` (`ptilo_settings_sections.dart:262-325`).
 * Default padding: `horizontal: 16, vertical: 12`; bottom gap `2` when `index < count - 1`.
 */
export function PtiloSegmentedTile(props: PtiloSegmentedTileProps) {
  const radii = ptiloSegmentedTileRadius(props.index, props.count);
  const ph = props.paddingHorizontal ?? 16;
  const pv = props.paddingVertical ?? 12;

  function isDisabled(): boolean {
    return props.disabled?.() ?? false;
  }
  function cardStyle() {
    const sc = props.scheme();
    return {
      backgroundColor: ptiloSettingsCardBackground(sc),
      borderWidth: sc.isEnergy ? 1 : 0,
      borderColor: sc.isEnergy ? sc.outlineVariant : "#00000000",
      borderTopLeftRadius: radii.topLeft,
      borderTopRightRadius: radii.topRight,
      borderBottomLeftRadius: radii.bottomLeft,
      borderBottomRightRadius: radii.bottomRight,
      paddingHorizontal: ph,
      paddingVertical: pv,
      opacity: isDisabled() ? 0.5 : 1,
    };
  }

  return (
    <View style={{ paddingBottom: props.index < props.count - 1 ? 2 : 0 }}>
      <If
        when={props.onTap != null}
        else={
          <View testID={props.testID} style={cardStyle()}>
            {props.children}
          </View>
        }
      >
        <Button
          testID={props.testID}
          disabled={isDisabled()}
          accessibilityLabel={props.semanticLabel?.() ?? null}
          onPress={() => {
            if (isDisabled()) return;
            props.onTap?.();
          }}
          style={cardStyle()}
        >
          {props.children}
        </Button>
      </If>
    </View>
  );
}

export interface PtiloSettingsSectionHeadingProps {
  readonly testID?: string;
  readonly title: () => string;
  readonly subtitle?: () => string | null | undefined;
  readonly trailing?: () => JSX.Element | null;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloSettingsSectionHeading` (`ptilo_settings_sections.dart:442-492`).
 * Padding `(4, 6, 4, 8)`, primary bold title, optional subtitle (hidden when empty/null).
 */
export function PtiloSettingsSectionHeading(props: PtiloSettingsSectionHeadingProps) {
  function subtitleText(): string {
    return props.subtitle?.() ?? "";
  }
  function hasSubtitle(): boolean {
    return subtitleText().length > 0;
  }

  return (
    <View
      testID={props.testID}
      style={{
        paddingLeft: 4,
        paddingTop: 6,
        paddingRight: 4,
        paddingBottom: 8,
        flexDirection: "column",
        alignItems: "stretch",
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 13.5,
              lineHeight: 19,
              fontWeight: "800",
              color: props.scheme().primary,
            }}
          >
            {props.title()}
          </Text>
        </View>
        <If when={props.trailing != null}>
          {() => (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ width: 8 }} />
              {props.trailing?.() ?? <View />}
            </View>
          )}
        </If>
      </View>
      <If when={hasSubtitle()}>
        <View style={{ height: 2 }} />
        <Text
          style={{
            fontFamily: SETTINGS_FONT_SANS,
            fontSize: 12,
            lineHeight: 16,
            color: props.scheme().onSurfaceVariant,
          }}
        >
          {subtitleText()}
        </Text>
      </If>
    </View>
  );
}

export interface PtiloSettingsPaneHeaderProps {
  readonly testID?: string;
  readonly title: () => string;
  readonly subtitle: () => string;
  readonly onBack?: (() => void) | null;
  readonly backDisabled?: () => boolean;
  readonly backTooltip?: () => string;
  readonly trailing?: () => JSX.Element | null;
  readonly scheme: () => SettingsScheme;
}

/**
 * Port of `PtiloSettingsPaneHeader` (`ptilo_settings_sections.dart:328-385`).
 * Renders narrow-screen tonal back button (`ptilo_settings_detail_back`) when `onBack` is set.
 */
export function PtiloSettingsPaneHeader(props: PtiloSettingsPaneHeaderProps) {
  function isBackDisabled(): boolean {
    return props.backDisabled?.() ?? false;
  }

  return (
    <View
      testID={props.testID}
      style={{ paddingBottom: 14, flexDirection: "column", alignItems: "stretch" }}
    >
      <If when={props.onBack != null}>
        <Button
          testID="ptilo_settings_detail_back"
          disabled={isBackDisabled()}
          accessibilityLabel={props.backTooltip?.() ?? "返回分类"}
          onPress={() => {
            if (isBackDisabled()) return;
            props.onBack?.();
          }}
          style={{
            width: 38,
            height: 38,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            alignSelf: "flex-start",
            backgroundColor: props.scheme().secondaryContainer,
            opacity: isBackDisabled() ? 0.45 : 1,
          }}
        >
          <SettingsGlyph
            name={() => "arrowBack"}
            size={18}
            color={() => props.scheme().onSecondaryContainer}
          />
        </Button>
        <View style={{ height: 10 }} />
      </If>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1, flexDirection: "column", alignItems: "flex-start" }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 22,
              lineHeight: 28,
              fontWeight: "700",
              color: props.scheme().onSurface,
            }}
          >
            {props.title()}
          </Text>
          <View style={{ height: 2 }} />
          <Text
            numberOfLines={2}
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 12,
              lineHeight: 16,
              color: props.scheme().onSurfaceVariant,
            }}
          >
            {props.subtitle()}
          </Text>
        </View>
        <If when={props.trailing != null}>
          {() => (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ width: 8 }} />
              {props.trailing?.() ?? <View />}
            </View>
          )}
        </If>
      </View>
    </View>
  );
}

export interface PtiloSettingsGroupCardProps {
  readonly testID?: string;
  readonly title: () => string;
  readonly subtitle?: () => string | null | undefined;
  readonly scheme: () => SettingsScheme;
  readonly children?: JSX.Element;
}

/**
 * Port of `PtiloSettingsGroupCard` (`ptilo_settings_sections.dart:388-440`).
 * 24dp radius tonal surface card (`surfaceBright` light / `surfaceContainerHigh` dark).
 */
export function PtiloSettingsGroupCard(props: PtiloSettingsGroupCardProps) {
  function subtitleText(): string {
    return props.subtitle?.() ?? "";
  }
  function hasSubtitle(): boolean {
    return subtitleText().length > 0;
  }

  return (
    <View
      testID={props.testID}
      style={{
        backgroundColor: ptiloSettingsCardBackground(props.scheme()),
        borderRadius: 24,
        borderWidth: props.scheme().isEnergy ? 1 : 0,
        borderColor: props.scheme().isEnergy ? props.scheme().outlineVariant : "#00000000",
        padding: 16,
        flexDirection: "column",
        alignItems: "stretch",
      }}
    >
      <Text
        style={{
          fontFamily: SETTINGS_FONT_SANS,
          fontSize: 13.5,
          lineHeight: 19,
          fontWeight: "800",
          color: props.scheme().primary,
        }}
      >
        {props.title()}
      </Text>
      <If when={hasSubtitle()}>
        <View style={{ height: 2 }} />
        <Text
          style={{
            fontFamily: SETTINGS_FONT_SANS,
            fontSize: 12,
            lineHeight: 16,
            color: props.scheme().onSurfaceVariant,
          }}
        >
          {subtitleText()}
        </Text>
      </If>
      <View style={{ height: 12 }} />
      {props.children}
    </View>
  );
}

/** Port of `PtiloSyncSectionHeading` (`ptilo_sync_backup_sections.dart:11-39`). */
export function PtiloSyncSectionHeading(props: {
  readonly testID?: string;
  readonly icon: () => SettingsGlyphName;
  readonly title: () => string;
  readonly scheme: () => SettingsScheme;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        paddingLeft: 4,
        paddingBottom: 8,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <SettingsGlyph
        name={props.icon}
        size={18}
        color={() => props.scheme().primary}
      />
      <View style={{ width: 8 }} />
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: SETTINGS_FONT_SANS,
            fontSize: 15,
            lineHeight: 20,
            fontWeight: "800",
            color: props.scheme().primary,
          }}
        >
          {props.title()}
        </Text>
      </View>
    </View>
  );
}
