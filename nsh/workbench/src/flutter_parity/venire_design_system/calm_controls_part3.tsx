/**
 * Flutter -> NSH 1:1 parity (part 3) for `flutter/packages/venire_design_system/lib/src/calm/`:
 * - `calm_selection.dart`: `CalmCheckbox`, `CalmCheckboxTile`, `CalmStepper`, `CalmPinField`
 * - `calm_text_fields.dart`: `CalmTextField`, `CalmTextArea`
 */
import { Text, View, signal, type JSX, type ViewStyle } from "nsh";
import { TextField, type KeyboardType } from "nsh-m3";
import { VenireGlyph } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";
import { CALM_DESKTOP_METRICS, renderCalmIcon, useCalmPalette, type CalmIconInput } from "./calm_controls";

// ---------------------------------------------------------------------------
// calm_selection.dart
// ---------------------------------------------------------------------------

export interface CalmCheckboxProps {
  readonly value: boolean;
  readonly onChanged?: ((value: boolean) => void) | null;
  readonly size?: number;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

/** 常规二态复选框（柔和圆角方框 + 缩放对勾）。 */
export function CalmCheckbox(props: CalmCheckboxProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const effectiveSize = props.size ?? m.checkboxSize;
  const enabled = props.onChanged != null;

  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? (props.value ? "取消勾选" : "勾选")}
      accessibilityState={{ checked: props.value, disabled: !enabled }}
      onPress={enabled ? () => props.onChanged?.(!props.value) : undefined}
      style={{
        width: effectiveSize,
        height: effectiveSize,
        borderRadius: 5.5,
        backgroundColor: props.value ? c.accent : c.surface,
        borderWidth: 1.4,
        borderColor: props.value ? c.accent : c.borderStrong,
        opacity: enabled ? 1.0 : 0.45,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {props.value ? <VenireGlyph name="check" size={effectiveSize * 0.72} color={() => c.accentFg} /> : null}
    </View>
  );
}

export interface CalmCheckboxTileProps {
  readonly label: string;
  readonly value: boolean;
  readonly onChanged: (value: boolean) => void;
  readonly subtitle?: string;
  readonly testID?: string;
}

/** 高密度复选框列表行（选中时带柔和主色底）。 */
export function CalmCheckboxTile(props: CalmCheckboxTileProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={`${props.label}${props.value ? "（已勾选）" : ""}`}
      accessibilityState={{ checked: props.value }}
      onPress={() => props.onChanged(!props.value)}
      style={{
        marginVertical: 2,
        paddingHorizontal: 11,
        paddingVertical: m.rowVPadding,
        borderRadius: 11,
        backgroundColor: props.value ? c.accentSoft : "transparent",
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
      }}
    >
      <CalmCheckbox value={props.value} onChanged={props.onChanged} accessibilityLabel={props.label} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: m.bodyLarge, fontWeight: props.value ? "600" : "400", color: props.value ? c.accent : c.text, lineHeight: m.bodyLarge * 1.25 }}>
          {props.label}
        </Text>
        {props.subtitle != null ? <Text style={{ fontSize: m.listSubtitle, color: c.text3 }}>{props.subtitle}</Text> : null}
      </View>
    </View>
  );
}

export interface CalmStepperProps {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly onChanged: (value: number) => void;
  readonly step?: number;
  readonly suffix?: string;
  readonly testID?: string;
}

/** 紧凑胶囊数字步进器（用于列数、并发数、页码、间隔调节）。 */
export function CalmStepper(props: CalmStepperProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const step = props.step ?? 1;
  const suffix = props.suffix ?? "";
  const canDec = props.value - step >= props.min;
  const canInc = props.value + step <= props.max;

  const btnBase: ViewStyle = {
    width: m.stepperBtnSize,
    height: m.stepperBtnSize,
    borderRadius: m.stepperBtnSize / 2,
    backgroundColor: c.surface,
    alignItems: "center",
    justifyContent: "center",
  };

  return (
    <View
      testID={props.testID}
      style={{
        minHeight: m.stepperHeight,
        padding: 3,
        borderRadius: 999,
        backgroundColor: c.surface2,
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
      }}
    >
      <View
        role="button"
        accessibilityLabel="减少数值"
        accessibilityState={{ disabled: !canDec }}
        onPress={canDec ? () => props.onChanged(Math.max(props.min, Math.min(props.max, props.value - step))) : undefined}
        style={{ ...btnBase, opacity: canDec ? 1.0 : 0.35 }}
      >
        <View style={{ width: m.stepperBtnSize * 0.48, height: 1.8, borderRadius: 1, backgroundColor: c.text }} />
      </View>
      <View style={{ minWidth: 44, paddingHorizontal: 6, alignItems: "center" }}>
        <Text style={{ fontSize: m.bodyCompact, fontWeight: "600", color: c.text, fontVariant: ["tabular-nums"] }}>
          {`${props.value}${suffix}`}
        </Text>
      </View>
      <View
        role="button"
        accessibilityLabel="增加数值"
        accessibilityState={{ disabled: !canInc }}
        onPress={canInc ? () => props.onChanged(Math.max(props.min, Math.min(props.max, props.value + step))) : undefined}
        style={{ ...btnBase, opacity: canInc ? 1.0 : 0.35 }}
      >
        <VenireGlyph name="add" size={m.stepperBtnSize * 0.58} color={() => c.text} />
      </View>
    </View>
  );
}

export interface CalmPinFieldProps {
  readonly length?: number;
  readonly obscure?: boolean;
  readonly initialValue?: string;
  readonly onChanged?: (value: string) => void;
  readonly onCompleted?: (value: string) => void;
  readonly testID?: string;
}

/** 分段式数字 PIN 码输入框（4 位或 6 位，隐私锁与验证弹窗通用）。 */
export function CalmPinField(props: CalmPinFieldProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const length = props.length ?? 4;
  const obscure = props.obscure ?? false;
  const text = signal((props.initialValue ?? "").replace(/\D/g, "").slice(0, length));
  const focused = signal(false);

  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, length);
    text.set(digits);
    props.onChanged?.(digits);
    if (digits.length === length) props.onCompleted?.(digits);
  };

  const current = text();
  const activeIdx = Math.min(current.length, length - 1);
  const cells: number[] = [];
  for (let i = 0; i < length; i++) cells.push(i);

  return (
    <View testID={props.testID} style={{ gap: 8, alignItems: "center" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {cells.map((i) => {
          const filled = i < current.length;
          const borderColor = focused() && i === activeIdx ? c.accent : filled ? c.accentBorder : "transparent";
          return (
            <View
              style={{
                width: m.pinBoxWidth,
                height: m.pinBoxHeight,
                borderRadius: 12,
                backgroundColor: c.surface2,
                borderWidth: 1.6,
                borderColor,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {filled ? (
                obscure ? (
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.text }} />
                ) : (
                  <Text style={{ fontSize: m.pinDigit, fontWeight: "600", color: c.text, fontVariant: ["tabular-nums"] }}>
                    {current[i]}
                  </Text>
                )
              ) : null}
            </View>
          );
        })}
      </View>
      <View style={{ width: length * m.pinBoxWidth + (length - 1) * 8 }}>
        <TextField
          variant="filled"
          size="compact"
          value={current}
          masked={obscure}
          maxLength={length}
          keyboardType="number-pad"
          placeholder={`输入 ${length} 位数字`}
          onFocus={() => focused.set(true)}
          onBlur={() => focused.set(false)}
          onChange={(e) => handleChange(e.value)}
        />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// calm_text_fields.dart
// ---------------------------------------------------------------------------

export interface CalmTextFieldProps {
  readonly value?: string;
  readonly hintText?: string;
  readonly prefixIcon?: CalmIconInput;
  readonly shortcutHint?: string;
  readonly errorText?: string;
  readonly obscureText?: boolean;
  readonly clearable?: boolean;
  readonly onChanged?: (value: string) => void;
  readonly onSubmitted?: (value: string) => void;
  readonly keyboardType?: KeyboardType;
  readonly testID?: string;
}

/** 胶囊风格输入框 / 搜索框（带清空按钮、快捷键徽章、错误提示，复用 nsh-m3 `TextField`）。 */
export function CalmTextField(props: CalmTextFieldProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const localText = signal(props.value ?? "");
  const obscured = signal(props.obscureText ?? false);
  const clearable = props.clearable ?? true;
  const currentValue = props.value !== undefined ? props.value : localText();
  const hasError = Boolean(props.errorText && props.errorText.length > 0);
  const hasText = currentValue.length > 0;

  const trailing = props.obscureText ? (
    <View
      role="button"
      accessibilityLabel={obscured() ? "显示密码" : "隐藏密码"}
      onPress={() => obscured.update((v) => !v)}
      style={{ paddingHorizontal: 4, alignItems: "center", justifyContent: "center" }}
    >
      <VenireGlyph name={obscured() ? "eyeOff" : "eye"} size={16} color={() => c.text3} />
    </View>
  ) : clearable && hasText ? (
    <View
      role="button"
      accessibilityLabel="清空输入"
      onPress={() => {
        localText.set("");
        props.onChanged?.("");
      }}
      style={{ paddingHorizontal: 4, alignItems: "center", justifyContent: "center" }}
    >
      <VenireGlyph name="close" size={16} color={() => c.text3} />
    </View>
  ) : props.shortcutHint != null ? (
    <View style={{ minHeight: 18, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: 9.5, fontWeight: "500", color: c.text3 }}>{props.shortcutHint}</Text>
    </View>
  ) : undefined;

  return (
    <View testID={props.testID} style={{ gap: 4 }}>
      <TextField
        variant="filled"
        size="compact"
        shape="full"
        value={currentValue}
        placeholder={props.hintText}
        masked={Boolean(props.obscureText && obscured())}
        error={hasError}
        errorText={props.errorText}
        keyboardType={props.keyboardType}
        leadingIcon={props.prefixIcon !== undefined ? (renderCalmIcon(props.prefixIcon, 15, c.text3) ?? undefined) : undefined}
        trailingIcon={trailing}
        onChange={(e) => {
          localText.set(e.value);
          props.onChanged?.(e.value);
        }}
        onSubmit={(e) => props.onSubmitted?.(e.value)}
      />
      {hasError ? <Text style={{ fontSize: m.micro, color: c.danger, paddingLeft: 12 }}>{props.errorText}</Text> : null}
    </View>
  );
}

export interface CalmTextAreaProps {
  readonly value?: string;
  readonly hintText?: string;
  readonly minLines?: number;
  readonly maxLines?: number;
  readonly maxLength?: number | null;
  readonly errorText?: string;
  readonly onChanged?: (value: string) => void;
  readonly testID?: string;
}

/** 轻盈多行文本域（用于评论回复、漫画简介编辑、屏蔽词与多行配置，复用 nsh-m3 `TextField`）。 */
export function CalmTextArea(props: CalmTextAreaProps): JSX.Element {
  const c = useCalmPalette();
  const m = CALM_DESKTOP_METRICS;
  const localText = signal(props.value ?? "");
  const currentValue = props.value !== undefined ? props.value : localText();
  const hasError = Boolean(props.errorText && props.errorText.length > 0);
  const len = currentValue.length;
  const overLimit = props.maxLength != null && len > props.maxLength;

  return (
    <View testID={props.testID} style={{ gap: 4 }}>
      <TextField
        variant="filled"
        shape="large"
        multiline
        value={currentValue}
        placeholder={props.hintText}
        maxLength={props.maxLength ?? undefined}
        error={hasError || overLimit}
        errorText={props.errorText}
        onChange={(e) => {
          localText.set(e.value);
          props.onChanged?.(e.value);
        }}
      />
      {hasError || props.maxLength != null ? (
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8 }}>
          <Text style={{ flex: 1, fontSize: m.micro, color: c.danger }}>{hasError ? props.errorText : ""}</Text>
          {props.maxLength != null ? (
            <Text style={{ fontSize: m.micro, color: overLimit ? c.danger : c.text3, fontVariant: ["tabular-nums"] }}>
              {`${len} / ${props.maxLength}`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
