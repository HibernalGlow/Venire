/**
 * Reusable progressive-disclosure settings primitives (`VenireSettingsDisclosure`).
 *
 * Flutter source of truth:
 * - `vendor/rossi/lib/page/comic_read/widgets/settings/reader_settings_disclosure.dart`
 * - `vendor/rossi/lib/page/comic_read/widgets/settings/reader_settings_primitives.dart`
 *
 * Zero hardcoded color literals: all colors derive reactively from `useVenireExpressiveTheme()`.
 */

import { signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Icon, ListItem, Slider, Switch } from "nsh-m3";
import { INFO } from "nsh-m3/icons/rounded";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { SettingsGlyph } from "./SettingsGlyph";
import { VenireShapedBox } from "../expressive/VenireShapedWidgets";
import {
  VenireSuperellipseConnectedGroup,
  VenireSuperellipseConnectedItem,
} from "../expressive/VenireSuperellipseButtons";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface VenireSettingsSectionHeaderProps {
  readonly title: string;
  readonly iconSource?: string;
  readonly glyph?: VenireGlyphName;
  readonly trailing?: JSX.Element;
}

export function VenireSettingsSectionHeader(props: VenireSettingsSectionHeaderProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      class="flex-row items-center justify-between"
      style={{ paddingHorizontal: 4, paddingTop: 4, paddingBottom: 6, columnGap: 8 }}
    >
      <View class="flex-1 flex-row items-center" style={{ columnGap: 6, minWidth: 0 }}>
        {props.glyph ? (
          <VenireGlyph name={props.glyph} size={15} color={() => c().primary} />
        ) : props.iconSource ? (
          <Icon source={props.iconSource} size={15} color="primary" />
        ) : null}
        <Text
          style={{
            fontSize: 13,
            lineHeight: 18,
            fontWeight: "700",
            color: c().onSurface,
          }}
        >
          {props.title}
        </Text>
      </View>
      {props.trailing}
    </View>
  );
}

export interface VenireSettingsCardGroupProps {
  readonly children: JSX.Element;
  readonly padding?: number;
  readonly rowGap?: number;
  readonly testID?: string;
}

export function VenireSettingsCardGroup(props: VenireSettingsCardGroupProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      testID={props.testID}
      style={{
        backgroundColor: c().surfaceContainer,
        borderCurve: "continuous",
        borderRadius: 18,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        padding: props.padding ?? 12,
        rowGap: props.rowGap ?? 10,
        overflow: "hidden",
      }}
    >
      {props.children}
    </View>
  );
}

export interface VenireSettingsFoldoutProps {
  readonly title: string;
  readonly summary?: string;
  readonly iconSource?: string;
  readonly glyph?: VenireGlyphName;
  readonly defaultExpanded?: boolean;
  readonly testID?: string;
  readonly children: JSX.Element;
}

/**
 * Collapsible rounded settings card matching `SettingsFoldout` in Rossi mobile/compact sheets.
 * Displays icon + bold title + current-state summary subtitle + chevron toggle.
 */
export function VenireSettingsFoldout(props: VenireSettingsFoldoutProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const expanded = signal(props.defaultExpanded ?? false);

  return (
    <View
      testID={props.testID}
      style={{
        backgroundColor: c().surfaceContainer,
        borderCurve: "continuous",
        borderRadius: 18,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        overflow: "hidden",
      }}
    >
      <Button
        testID={props.testID ? `${props.testID}-header` : undefined}
        accessibilityLabel={`${props.title}${props.summary ? `，${props.summary}` : ""}`}
        accessibilityState={{ expanded: expanded() }}
        onPress={() => expanded.update((v) => !v)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingVertical: 12,
          columnGap: 12,
        }}
      >
        <View class="flex-1 flex-row items-center" style={{ columnGap: 12, minWidth: 0 }}>
          {props.glyph ? (
            <VenireGlyph name={props.glyph} size={18} color={() => c().primary} />
          ) : props.iconSource ? (
            <Icon source={props.iconSource} size={18} color="primary" />
          ) : null}
          <View class="flex-1 flex-col" style={{ rowGap: 2, minWidth: 0 }}>
            <Text
              style={{
                fontSize: 14,
                lineHeight: 20,
                fontWeight: "600",
                color: c().onSurface,
              }}
            >
              {props.title}
            </Text>
            {props.summary ? (
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  color: c().onSurfaceVariant,
                }}
              >
                {props.summary}
              </Text>
            ) : null}
          </View>
        </View>
        <SettingsGlyph
          name={() => (expanded() ? "chevronUp" : "chevronDown")}
          size={18}
          color={() => c().onSurfaceVariant}
        />
      </Button>

      {expanded() ? (
        <View
          style={{
            paddingHorizontal: 12,
            paddingBottom: 12,
            paddingTop: 2,
            rowGap: 8,
          }}
        >
          {props.children}
        </View>
      ) : null}
    </View>
  );
}

export interface VenireSettingsSwitchRowProps {
  readonly title: string;
  readonly description?: string;
  readonly value: boolean;
  readonly onChanged: (value: boolean) => void;
  readonly showDescriptions?: boolean;
  readonly disabled?: boolean;
  readonly testID?: string;
}

/**
 * Progressive-disclosure switch tile matching `SettingsDetailTile` + `M3ESwitch`:
 * includes an independent `info` button to peek description without flipping the switch.
 */
export function VenireSettingsSwitchRow(props: VenireSettingsSwitchRowProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const localDescOpen = signal(false);

  const hasDesc = () => Boolean(props.description && props.description.trim().length > 0);
  const descVisible = () => hasDesc() && (Boolean(props.showDescriptions) || localDescOpen());

  return (
    <>
      {hasDesc() ? (
        <View
          testID={props.testID}
          style={{
            backgroundColor: c().surfaceContainerHigh,
            borderCurve: "continuous",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: c().outlineVariant,
            paddingHorizontal: 12,
            paddingVertical: 10,
            rowGap: 6,
            opacity: props.disabled ? 0.5 : 1,
          }}
        >
          <View class="flex-row items-center justify-between" style={{ columnGap: 8, minHeight: 34 }}>
            <Button
              disabled={props.disabled}
              accessibilityLabel={props.title}
              accessibilityState={{ checked: props.value, disabled: Boolean(props.disabled) }}
              onPress={() => {
                if (!props.disabled) props.onChanged(!props.value);
              }}
              style={{ flex: 1, minWidth: 0, justifyContent: "center" }}
            >
              <Text
                style={{
                  fontSize: 14,
                  lineHeight: 20,
                  fontWeight: props.value ? "600" : "500",
                  color: c().onSurface,
                }}
              >
                {props.title}
              </Text>
            </Button>

            <View class="flex-row items-center" style={{ columnGap: 6, flexShrink: 0 }}>
              <Button
                testID={props.testID ? `${props.testID}-info` : undefined}
                accessibilityLabel={`查看「${props.title}」说明`}
                accessibilityState={{ expanded: descVisible() }}
                onPress={() => localDescOpen.update((v) => !v)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: descVisible() ? c().primaryContainer : "transparent",
                }}
              >
                <Icon
                  source={INFO}
                  size={16}
                  color={descVisible() ? "onPrimaryContainer" : "onSurfaceVariant"}
                />
              </Button>
              <Switch
                checked={props.value}
                disabled={props.disabled}
                accessibilityLabel={props.title}
                onChange={(e) => {
                  if (!props.disabled) props.onChanged(e.checked);
                }}
              />
            </View>
          </View>

          {descVisible() ? (
            <Text
              style={{
                fontSize: 12,
                lineHeight: 17,
                color: c().onSurfaceVariant,
              }}
            >
              {props.description}
            </Text>
          ) : null}
        </View>
      ) : (
        <View
          style={{
            borderCurve: "continuous",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: c().outlineVariant,
            overflow: "hidden",
            opacity: props.disabled ? 0.5 : 1,
          }}
        >
          <ListItem
            testID={props.testID}
            headline={props.title}
            role="switch"
            accessibilityState={{ checked: props.value, disabled: Boolean(props.disabled) }}
            disabled={Boolean(props.disabled)}
            onPress={() => {
              if (!props.disabled) props.onChanged(!props.value);
            }}
            trailing={
              <Switch
                checked={props.value}
                disabled={Boolean(props.disabled)}
                interactive={false}
              />
            }
          />
        </View>
      )}
    </>
  );
}

export interface VenireSettingsSegmentOption<T extends string | number> {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface VenireSettingsSegmentedBarProps<T extends string | number> {
  readonly options: readonly VenireSettingsSegmentOption<T>[];
  readonly selected: T;
  readonly onSelect: (value: T) => void;
  readonly testID?: string;
}

/**
 * Connected equal-width segmented pill bar matching Flutter's `ConnectedButtonGroup.singleSelect`
 * (e.g. 自动 | 黑色 | 白色 | 灰色).
 */
export function VenireSettingsSegmentedBar<T extends string | number>(
  props: VenireSettingsSegmentedBarProps<T>,
) {
  return (
    <VenireSuperellipseConnectedGroup
      testID={props.testID}
      perItemContours
      spacing={2}
      containerStyle={{ width: "100%" }}
      style={{ width: "100%" }}
    >
      {props.options.map((opt, idx) => {
        const active = () => props.selected === opt.value;
        return (
          <VenireSuperellipseConnectedItem
            index={idx}
            count={props.options.length}
            size={38}
            outerRadius={19}
            testID={props.testID ? `${props.testID}-${String(opt.value)}` : undefined}
            label={opt.label}
            selected={active()}
            disabled={opt.disabled}
            accessibilityLabel={opt.label}
            style={{ flex: 1, minWidth: 0 }}
            onPress={() => {
              if (!opt.disabled) props.onSelect(opt.value);
            }}
          />
        );
      })}
    </VenireSuperellipseConnectedGroup>
  );
}

export interface VenireSettingsChoiceChipOption<T extends string | number> {
  readonly value: T;
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly testID?: string;
}

export interface VenireSettingsChoiceChipsProps<T extends string | number> {
  readonly options: readonly VenireSettingsChoiceChipOption<T>[];
  readonly testID?: string;
}

/**
 * Wrapped expressive pill choice chips (e.g. 自适应取色, 边缘渐变).
 */
export function VenireSettingsChoiceChips<T extends string | number>(
  props: VenireSettingsChoiceChipsProps<T>,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  return (
    <View
      testID={props.testID}
      class="flex-row flex-wrap items-center"
      style={{ columnGap: 8, rowGap: 8 }}
    >
      {props.options.map((opt) => (
        <Button
          testID={opt.testID}
          role="button"
          selected={opt.selected}
          accessibilityLabel={opt.label}
          accessibilityState={{ selected: opt.selected }}
          onPress={opt.onPress}
          style={{
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: opt.selected ? 999 : 12,
            backgroundColor: opt.selected ? c().primaryContainer : c().surfaceContainerHigh,
            borderWidth: 1,
            borderColor: opt.selected ? c().primary : c().outlineVariant,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              lineHeight: 18,
              fontWeight: opt.selected ? "700" : "500",
              color: opt.selected ? c().onPrimaryContainer : c().onSurface,
            }}
          >
            {opt.label}
          </Text>
        </Button>
      ))}
    </View>
  );
}

export interface VenireSettingsNoticeBannerProps {
  readonly text: string;
  readonly tone?: "neutral" | "warning";
  readonly testID?: string;
}

/**
 * Shaped info callout banner matching Flutter's `SettingsNoticeCard`.
 */
export function VenireSettingsNoticeBanner(props: VenireSettingsNoticeBannerProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const isWarning = () => props.tone === "warning";

  return (
    <View
      testID={props.testID}
      class="flex-row items-center"
      style={{
        backgroundColor: isWarning() ? c().secondaryContainer : c().surfaceContainerHigh,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: isWarning() ? c().error : c().outlineVariant,
        paddingHorizontal: 12,
        paddingVertical: 10,
        columnGap: 10,
      }}
    >
      <VenireShapedBox
        surface="badge"
        salt={2}
        size={28}
        containerColor={isWarning() ? "error" : "primaryContainer"}
        contentColor={isWarning() ? "onError" : "onPrimaryContainer"}
      >
        <Icon
          source={INFO}
          size={15}
          color={isWarning() ? "onError" : "onPrimaryContainer"}
        />
      </VenireShapedBox>
      <Text
        class="flex-1"
        style={{
          fontSize: 12,
          lineHeight: 18,
          color: isWarning() ? c().onSecondaryContainer : c().onSurfaceVariant,
        }}
      >
        {props.text}
      </Text>
    </View>
  );
}

export interface VenireSettingsScrubRowProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly suffix?: string;
  readonly iconSource?: string;
  readonly glyph?: VenireGlyphName;
  readonly enabled?: boolean;
  readonly onChanged: (value: number) => void;
  readonly testID?: string;
}

/**
 * Expressive pill slider row matching `VenireExpressiveScrubPill` (`背景压暗  [0 %]`).
 */
export function VenireSettingsScrubRow(props: VenireSettingsScrubRowProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const enabled = () => props.enabled !== false;
  const clamped = () => Math.max(props.min, Math.min(props.max, props.value));
  const formatted = () =>
    props.suffix ? `${Math.round(clamped())} ${props.suffix}` : `${Math.round(clamped())}`;

  return (
    <View
      testID={props.testID}
      style={{
        backgroundColor: c().surfaceContainerHigh,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        paddingHorizontal: 12,
        paddingTop: 10,
        paddingBottom: 6,
        rowGap: 4,
        opacity: enabled() ? 1 : 0.45,
      }}
    >
      <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
        <View class="flex-1 flex-row items-center" style={{ columnGap: 8, minWidth: 0 }}>
          {props.glyph ? (
            <VenireGlyph
              name={props.glyph}
              size={15}
              color={() => (enabled() ? c().primary : c().onSurfaceVariant)}
            />
          ) : props.iconSource ? (
            <Icon
              source={props.iconSource}
              size={15}
              color={enabled() ? "primary" : "onSurfaceVariant"}
            />
          ) : null}
          <Text
            style={{
              fontSize: 13,
              lineHeight: 18,
              fontWeight: "600",
              color: c().onSurface,
            }}
          >
            {props.label}
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: c().surfaceContainerHighest,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              lineHeight: 16,
              fontWeight: "700",
              color: c().primary,
            }}
          >
            {formatted()}
          </Text>
        </View>
      </View>

      <Slider
        value={clamped()}
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        disabled={!enabled()}
        accessibilityLabel={props.label}
        onChange={(v: number) => {
          if (enabled()) props.onChanged(Math.round(v));
        }}
      />
    </View>
  );
}

export interface VenireSettingsOptionRowProps<T extends string | number> {
  readonly title: string;
  readonly description?: string;
  readonly value: T;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly onChanged: (value: T) => void;
  readonly showDescriptions?: boolean;
  readonly testID?: string;
}

/**
 * Compact option selector row (renders wrapped pills for <= 5 choices, or - / value / + stepper).
 */
export function VenireSettingsOptionRow<T extends string | number>(
  props: VenireSettingsOptionRowProps<T>,
) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const localDescOpen = signal(false);
  const hasDesc = () => Boolean(props.description && props.description.trim().length > 0);
  const descVisible = () => hasDesc() && (Boolean(props.showDescriptions) || localDescOpen());
  const currentIdx = () => Math.max(0, props.options.findIndex((o) => o.value === props.value));
  const currentLabel = () => props.options[currentIdx()]?.label ?? String(props.value);

  return (
    <View
      testID={props.testID}
      style={{
        backgroundColor: c().surfaceContainerHigh,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: c().outlineVariant,
        paddingHorizontal: 12,
        paddingVertical: 10,
        rowGap: 8,
      }}
    >
      <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
        <Text
          class="flex-1"
          style={{
            fontSize: 14,
            lineHeight: 20,
            fontWeight: "600",
            color: c().onSurface,
          }}
        >
          {props.title}
        </Text>
        <View class="flex-row items-center" style={{ columnGap: 6 }}>
          {hasDesc() ? (
            <Button
              accessibilityLabel={`查看「${props.title}」说明`}
              onPress={() => localDescOpen.update((v) => !v)}
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: descVisible() ? c().primaryContainer : "transparent",
              }}
            >
              <Icon
                source={INFO}
                size={15}
                color={descVisible() ? "onPrimaryContainer" : "onSurfaceVariant"}
              />
            </Button>
          ) : null}

          {props.options.length > 5 ? (
            <View class="flex-row items-center" style={{ columnGap: 4 }}>
              <Button
                accessibilityLabel={`减少${props.title}`}
                disabled={currentIdx() <= 0}
                onPress={() => {
                  const prev = props.options[currentIdx() - 1];
                  if (prev) props.onChanged(prev.value);
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: c().surfaceContainerHighest,
                  opacity: currentIdx() <= 0 ? 0.4 : 1,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>−</Text>
              </Button>
              <View
                style={{
                  minWidth: 44,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: c().primaryContainer,
                  alignItems: "center",
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: c().onPrimaryContainer }}>
                  {currentLabel()}
                </Text>
              </View>
              <Button
                accessibilityLabel={`增加${props.title}`}
                disabled={currentIdx() >= props.options.length - 1}
                onPress={() => {
                  const next = props.options[currentIdx() + 1];
                  if (next) props.onChanged(next.value);
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: c().surfaceContainerHighest,
                  opacity: currentIdx() >= props.options.length - 1 ? 0.4 : 1,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>+</Text>
              </Button>
            </View>
          ) : null}
        </View>
      </View>

      {props.options.length <= 5 ? (
        <VenireSettingsSegmentedBar
          options={props.options}
          selected={props.value}
          onSelect={props.onChanged}
        />
      ) : null}

      {descVisible() ? (
        <Text style={{ fontSize: 12, lineHeight: 17, color: c().onSurfaceVariant }}>
          {props.description}
        </Text>
      ) : null}
    </View>
  );
}
