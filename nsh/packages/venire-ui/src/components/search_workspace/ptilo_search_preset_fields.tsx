/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_preset_fields.dart`.
 *
 * Expressive field box primitive plus PresetNameField, PresetTagField, and
 * PresetSitesField used by the search preset editor dialog.
 */

import { Each, Scroll, Text, TextInput, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

/** Split a query string into terms while keeping quoted phrases intact. */
export function presetTerms(text: string): string[] {
  const matches = text.match(/(?:[^\s,，"]+|"[^"]*"?)+/g);
  return matches ? [...matches] : [];
}

function formatTagForQuery(raw: string): string {
  const trimmed = raw.trim();
  if (/[\s,，]/.test(trimmed) && !(trimmed.startsWith('"') && trimmed.endsWith('"'))) {
    return `"${trimmed}"`;
  }
  return trimmed;
}

export interface ExpressiveFieldBoxProps {
  readonly label: string;
  readonly leadingGlyph?: string;
  readonly helperText?: string | null;
  readonly trailing?: JSX.Element;
  readonly focused?: boolean;
  readonly onClear?: () => void;
  readonly children: JSX.Element;
  readonly testID?: string;
}

/** Expressive container box for labeled preset form inputs. */
export function Tree__ExpressiveFieldBoxState_build(
  props: ExpressiveFieldBoxProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const labelColor = () =>
    props.focused ? theme().colors.primary : theme().colors.onSurfaceVariant;
  const borderColor = () =>
    props.focused ? theme().colors.primary : theme().colors.outlineVariant;

  return (
    <View testID={props.testID} style={{ rowGap: 6 }}>
      <View
        style={{
          paddingHorizontal: 4,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: labelColor(),
          }}
        >
          {props.label}
        </Text>
        {props.trailing ?? null}
      </View>

      <View
        style={{
          paddingLeft: 14,
          paddingRight: 8,
          paddingVertical: 10,
          borderRadius: 16,
          backgroundColor: theme().colors.surfaceContainerHigh,
          borderWidth: props.focused ? 1.4 : 1,
          borderColor: borderColor(),
          flexDirection: "row",
          alignItems: "center",
          columnGap: 10,
        }}
      >
        {props.leadingGlyph ? (
          <Text style={{ fontSize: 15, color: labelColor() }}>{props.leadingGlyph}</Text>
        ) : null}
        <View style={{ flexGrow: 1, flexShrink: 1 }}>{props.children}</View>
        {props.onClear ? (
          <Button
            variant="text"
            size="extraSmall"
            shape="round"
            accessibilityLabel="清空输入"
            onPress={() => props.onClear?.()}
          >
            ×
          </Button>
        ) : null}
      </View>

      {props.helperText ? (
        <Text
          style={{
            paddingHorizontal: 6,
            fontSize: 11,
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {props.helperText}
        </Text>
      ) : null}
    </View>
  );
}

export interface PresetNameFieldProps {
  readonly value: string;
  readonly label?: string;
  readonly placeholder?: string;
  readonly onChange: (next: string) => void;
  readonly testID?: string;
}

/** Preset name input field. */
export function Tree_PresetNameField_build(
  props: PresetNameFieldProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <Tree__ExpressiveFieldBoxState_build
      label={props.label ?? "预设名称"}
      leadingGlyph="✎"
      onClear={props.value.length > 0 ? () => props.onChange("") : undefined}
    >
      <TextInput
        testID={props.testID ?? "preset_edit_name"}
        value={props.value}
        placeholder={props.placeholder ?? "输入预设名称"}
        onChange={props.onChange}
        style={{
          fontSize: 15,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      />
    </Tree__ExpressiveFieldBoxState_build>
  );
}

export interface PresetTagFieldProps {
  readonly value: string;
  readonly quickTags?: readonly string[];
  readonly label?: string;
  readonly helperText?: string;
  readonly onChange: (next: string) => void;
  readonly testID?: string;
}

/** Multi-tag query field with removable chips and quick-add suggestions. */
export function Tree_PresetTagField_build(
  props: PresetTagFieldProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const tags = () => presetTerms(props.value);
  const suggestions = () => {
    const existing = new Set(
      tags().map((t) => t.replace(/"/g, "").trim().toLowerCase()),
    );
    return (props.quickTags ?? [])
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && !existing.has(t.toLowerCase()))
      .slice(0, 10);
  };

  return (
    <View style={{ rowGap: 8 }}>
      <Tree__ExpressiveFieldBoxState_build
        label={props.label ?? "标签 / 查询词"}
        leadingGlyph="#"
        helperText={props.helperText ?? "空格分隔标签，含空格词组可使用双引号"}
        trailing={
          tags().length > 0 ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: theme().colors.primaryContainer,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: theme().colors.onPrimaryContainer,
                }}
              >
                {`${tags().length} 个标签`}
              </Text>
            </View>
          ) : undefined
        }
        onClear={props.value.length > 0 ? () => props.onChange("") : undefined}
      >
        <TextInput
          testID={props.testID ?? "preset_edit_query"}
          value={props.value}
          placeholder="输入标签或搜索词"
          onChange={props.onChange}
          style={{
            fontSize: 14,
            fontWeight: "500",
            color: theme().colors.onSurface,
          }}
        />
      </Tree__ExpressiveFieldBoxState_build>

      {tags().length > 0 ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: 6,
            rowGap: 6,
          }}
        >
          <Each
            items={tags()}
            key={(tag, idx) => `preset_tag_${idx}_${tag}`}
          >
            {(tag, idx) => (
              <View
                testID={`preset_tag_${idx()}`}
                role="button"
                onPress={() => {
                  const next = tags().filter((_, i) => i !== idx());
                  props.onChange(next.join(" "));
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: theme().colors.secondaryContainer,
                  flexDirection: "row",
                  alignItems: "center",
                  columnGap: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: theme().colors.onSecondaryContainer,
                  }}
                >
                  {`#${tag}`}
                </Text>
                <Text style={{ fontSize: 11, color: theme().colors.onSecondaryContainer }}>
                  ×
                </Text>
              </View>
            )}
          </Each>
        </View>
      ) : null}

      {suggestions().length > 0 ? (
        <View style={{ rowGap: 6 }}>
          <Text
            style={{
              paddingHorizontal: 4,
              fontSize: 11,
              fontWeight: "600",
              color: theme().colors.onSurfaceVariant,
            }}
          >
            常用标签
          </Text>
          <Scroll horizontal={true}>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
              <Each
                items={suggestions()}
                key={(tag, idx) => `preset_quick_${idx}_${tag}`}
              >
                {(tag) => (
                  <Button
                    testID={`preset_quick_tag_${tag}`}
                    variant="outlined"
                    size="extraSmall"
                    shape="round"
                    onPress={() => {
                      const current = props.value.trim();
                      const token = formatTagForQuery(tag);
                      props.onChange(current.length === 0 ? token : `${current} ${token}`);
                    }}
                  >
                    {`+ ${tag.replace(/^#+/, "")}`}
                  </Button>
                )}
              </Each>
            </View>
          </Scroll>
        </View>
      ) : null}
    </View>
  );
}

export interface PresetSitesFieldProps {
  readonly primary: string;
  readonly availableSites?: readonly string[];
  readonly extra?: readonly string[];
  readonly editing?: boolean;
  readonly onPrimary: (site: string) => void;
  readonly onExtra: (sites: string[]) => void;
  readonly testID?: string;
}

/** Primary site selector plus extra site inclusion pills. */
export function Tree_PresetSitesField_build(
  props: PresetSitesFieldProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const extraList = () => props.extra ?? [];
  const available = () => {
    const set = new Set<string>(["pixiv", props.primary, ...extraList()]);
    for (const s of props.availableSites ?? []) set.add(s);
    return [...set];
  };
  const others = () => available().filter((s) => s !== props.primary);
  const selectedOthers = () => others().filter((s) => extraList().includes(s));
  const unselectedOthers = () => others().filter((s) => !extraList().includes(s));

  return (
    <View
      testID={props.testID ?? (props.editing ? "preset_edit_site" : "preset_save_site")}
      style={{
        padding: 12,
        borderRadius: 16,
        backgroundColor: theme().colors.surfaceContainerHigh,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 10,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: "700",
            color: theme().colors.onSurface,
          }}
        >
          主站点
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6 }}>
          <Each
            items={available()}
            key={(site) => `preset_primary_${site}`}
          >
            {(site) => (
              <Button
                variant={site === props.primary ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                onPress={() => props.onPrimary(site)}
              >
                {site}
              </Button>
            )}
          </Each>
        </View>
      </View>

      {others().length > 0 ? (
        <View style={{ rowGap: 8 }}>
          <Divider />
          <View style={{ rowGap: 2 }}>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: theme().colors.onSurfaceVariant,
              }}
            >
              附加同步站点
            </Text>
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
              勾选后将同步在多个站点保存此预设
            </Text>
          </View>

          {selectedOthers().length > 0 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6, rowGap: 6 }}>
              <Each
                items={selectedOthers()}
                key={(site) => `preset_extra_${site}`}
              >
                {(site) => (
                  <Button
                    testID={`preset_extra_${site}`}
                    variant="filled"
                    size="extraSmall"
                    shape="round"
                    onPress={() => props.onExtra(extraList().filter((id) => id !== site))}
                  >
                    {`${site} ×`}
                  </Button>
                )}
              </Each>
            </View>
          ) : null}

          {unselectedOthers().length > 0 ? (
            <Scroll horizontal={true}>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
                <Each
                  items={unselectedOthers()}
                  key={(site) => `preset_include_${site}`}
                >
                  {(site) => (
                    <Button
                      testID={`preset_include_${site}`}
                      variant="outlined"
                      size="extraSmall"
                      shape="round"
                      onPress={() => props.onExtra([...extraList(), site])}
                    >
                      {`+ ${site}`}
                    </Button>
                  )}
                </Each>
              </View>
            </Scroll>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
