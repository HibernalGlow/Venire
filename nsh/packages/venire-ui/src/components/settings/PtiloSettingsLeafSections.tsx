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
  withAlpha,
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
  readonly accessibilityState?: () => {
    readonly checked?: boolean;
    readonly selected?: boolean;
    readonly disabled?: boolean;
  };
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
      borderColor: sc.isEnergy ? sc.outlineVariant : "transparent",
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
      {props.onTap != null ? (
        <Button
          testID={props.testID}
          disabled={isDisabled()}
          accessibilityLabel={props.semanticLabel?.() ?? null}
          accessibilityState={{
            ...(props.accessibilityState?.() ?? {}),
            disabled: isDisabled(),
          }}
          onPress={() => {
            if (isDisabled()) return;
            props.onTap?.();
          }}
          style={cardStyle()}
        >
          {props.children}
        </Button>
      ) : (
        <View testID={props.testID} style={cardStyle()}>
          {props.children}
        </View>
      )}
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
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 13.5,
              lineHeight: 19,
              fontWeight: "800",
              color: props.scheme().primary,
              flexShrink: 1,
            }}
          >
            {props.title()}
          </Text>
        </View>
        {props.trailing != null ? (
          <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 0 }}>
            <View style={{ width: 8 }} />
            {props.trailing?.() ?? <View />}
          </View>
        ) : null}
      </View>
      {hasSubtitle() ? (
        <>
          <View style={{ height: 2 }} />
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 12,
              lineHeight: 16,
              color: props.scheme().onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {subtitleText()}
          </Text>
        </>
      ) : null}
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
      {props.onBack != null ? (
        <>
          <Button
            testID="ptilo_settings_detail_back"
            disabled={isBackDisabled()}
            accessibilityLabel={props.backTooltip?.() ?? "返回分类"}
            accessibilityState={{ disabled: isBackDisabled() }}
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
        </>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "column", alignItems: "flex-start" }}>
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 22,
              lineHeight: 28,
              fontWeight: "700",
              color: props.scheme().onSurface,
              flexShrink: 1,
            }}
          >
            {props.title()}
          </Text>
          <View style={{ height: 2 }} />
          <Text
            class="line-clamp-2"
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 12,
              lineHeight: 16,
              color: props.scheme().onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {props.subtitle()}
          </Text>
        </View>
        {props.trailing != null ? (
          <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 0 }}>
            <View style={{ width: 8 }} />
            {props.trailing?.() ?? <View />}
          </View>
        ) : null}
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
        borderColor: props.scheme().isEnergy ? props.scheme().outlineVariant : "transparent",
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
          flexShrink: 1,
        }}
      >
        {props.title()}
      </Text>
      {hasSubtitle() ? (
        <>
          <View style={{ height: 2 }} />
          <Text
            style={{
              fontFamily: SETTINGS_FONT_SANS,
              fontSize: 12,
              lineHeight: 16,
              color: props.scheme().onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {subtitleText()}
          </Text>
        </>
      ) : null}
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
      <View style={{ width: 8, flexShrink: 0 }} />
      <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
        <Text
          style={{
            fontFamily: SETTINGS_FONT_SANS,
            fontSize: 15,
            lineHeight: 20,
            fontWeight: "800",
            color: props.scheme().primary,
            flexShrink: 1,
          }}
        >
          {props.title()}
        </Text>
      </View>
    </View>
  );
}

export interface PtiloExpressiveDialogShellProps {
  readonly testID?: string;
  readonly title: () => string;
  readonly subtitle?: () => string | null | undefined;
  readonly badgeText?: () => string | null | undefined;
  readonly leading?: () => JSX.Element | null;
  readonly showCloseButton?: boolean;
  readonly showHeaderDivider?: boolean;
  readonly showFooterDivider?: boolean;
  readonly maxWidth?: number;
  readonly closeDisabled?: () => boolean;
  readonly onClose?: (() => void) | null;
  readonly footer?: () => JSX.Element | null;
  readonly scheme: () => SettingsScheme;
  readonly children?: JSX.Element;
}

/**
 * Port of `PtiloExpressiveDialogShell` (`ptilo_expressive_dialog_shell.dart:4-210`).
 * Defaults: `showCloseButton = true`, `showHeaderDivider = false`,
 * `showFooterDivider = false`, `maxWidth = 540`.
 */
export function PtiloExpressiveDialogShell(props: PtiloExpressiveDialogShellProps) {
  const showClose = props.showCloseButton ?? true;
  const showHeaderDiv = props.showHeaderDivider ?? false;
  const showFooterDiv = props.showFooterDivider ?? false;
  const maxWidth = props.maxWidth ?? 540;

  function badge(): string {
    return props.badgeText?.() ?? "";
  }
  function subtitle(): string {
    return props.subtitle?.() ?? "";
  }
  function isCloseDisabled(): boolean {
    return (props.closeDisabled?.() ?? false) || props.onClose == null;
  }

  return (
    <View
      testID={props.testID}
      style={{
        maxWidth,
        borderRadius: 28,
        overflow: "hidden",
        backgroundColor: props.scheme().isEnergy
          ? props.scheme().isDark
            ? props.scheme().surfaceContainerLow
            : props.scheme().surfaceBright
          : props.scheme().surfaceContainerLow,
        borderWidth: props.scheme().isEnergy ? 1 : 0,
        borderColor: props.scheme().isEnergy ? props.scheme().outlineVariant : "transparent",
      }}
    >
      {props.scheme().isEnergy ? (
        <View style={{ height: 2.5, backgroundColor: props.scheme().tertiary }} />
      ) : null}
      <View
        style={{
          paddingLeft: 22,
          paddingRight: 22,
          paddingTop: props.scheme().isEnergy ? 18 : 20,
          paddingBottom: 18,
          flexDirection: "column",
          alignItems: "stretch",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {props.leading != null ? (
            <View style={{ flexDirection: "row", alignItems: "center", flexShrink: 0 }}>
              {props.leading?.() ?? <View />}
              <View style={{ width: 12 }} />
            </View>
          ) : null}
          <View style={{ flex: 1, flexShrink: 1, minWidth: 0, flexDirection: "column", alignItems: "flex-start" }}>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                columnGap: 8,
                rowGap: 4,
              }}
            >
              <Text
                style={{
                  fontFamily: SETTINGS_FONT_SANS,
                  fontSize: 18,
                  lineHeight: 24,
                  fontWeight: "800",
                  color: props.scheme().onSurface,
                  flexShrink: 1,
                }}
              >
                {props.title()}
              </Text>
              {badge().length > 0 ? (
                <View
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: props.scheme().surfaceContainerHighest,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: SETTINGS_FONT_SANS,
                      fontSize: 11,
                      lineHeight: 14,
                      fontWeight: "700",
                      color: props.scheme().onSurfaceVariant,
                      flexShrink: 1,
                    }}
                  >
                    {badge()}
                  </Text>
                </View>
              ) : null}
            </View>
            {subtitle().length > 0 ? (
              <>
                <View style={{ height: 3 }} />
                <Text
                  style={{
                    fontFamily: SETTINGS_FONT_SANS,
                    fontSize: 12,
                    lineHeight: 16,
                    color: props.scheme().onSurfaceVariant,
                    flexShrink: 1,
                  }}
                >
                  {subtitle()}
                </Text>
              </>
            ) : null}
          </View>
          {showClose ? (
            <>
              <View style={{ width: 8, flexShrink: 0 }} />
              <Button
                testID={props.testID ? `${props.testID}_close` : undefined}
                disabled={isCloseDisabled()}
                accessibilityLabel="关闭"
                accessibilityState={{ disabled: isCloseDisabled() }}
                onPress={() => {
                  if (isCloseDisabled()) return;
                  props.onClose?.();
                }}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: props.scheme().secondaryContainer,
                  opacity: isCloseDisabled() ? 0.45 : 1,
                  flexShrink: 0,
                }}
              >
                <SettingsGlyph
                  name={() => "close"}
                  size={18}
                  color={() => props.scheme().onSecondaryContainer}
                />
              </Button>
            </>
          ) : null}
        </View>
        {showHeaderDiv ? (
          <>
            <View style={{ height: 12 }} />
            <View
              style={{
                height: 1,
                backgroundColor: withAlpha(props.scheme().outlineVariant, 0.45),
              }}
            />
          </>
        ) : null}
        <View style={{ height: 14 }} />
        {props.children}
        {props.footer != null ? (
          <View style={{ flexDirection: "column", alignItems: "stretch" }}>
            {showFooterDiv ? (
              <>
                <View style={{ height: 12 }} />
                <View
                  style={{
                    height: 1,
                    backgroundColor: withAlpha(props.scheme().outlineVariant, 0.45),
                  }}
                />
              </>
            ) : null}
            <View style={{ height: 12 }} />
            {props.footer?.() ?? <View />}
          </View>
        ) : null}
      </View>
    </View>
  );
}
