/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/search/ptilo_search_syntax_guide.dart`.
 *
 * External source search syntax guide sheet and compact inline syntax strip.
 */

import { Each, Scroll, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloSyntaxExampleItem {
  readonly query: string;
  readonly label?: string;
}

export interface PtiloSyntaxRuleItem {
  readonly token: string;
  readonly description: string;
}

export interface PtiloSearchSyntaxSheetProps {
  readonly sourceLabel?: string;
  readonly title?: string;
  readonly description?: string;
  readonly examples?: readonly PtiloSyntaxExampleItem[];
  readonly rules?: readonly PtiloSyntaxRuleItem[];
  readonly onOpenVisualBuilder?: () => void;
  readonly onPickExample?: (query: string) => void;
  readonly testID?: string;
}

/** Modal sheet displaying external search syntax reference and runnable examples. */
export function Tree_showPtiloSearchSyntaxSheet(
  props: PtiloSearchSyntaxSheetProps,
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const examples = () => props.examples ?? [];
  const rules = () => props.rules ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_search_syntax_sheet"}
      style={{ padding: 16, rowGap: 14 }}
    >
      <View
        style={{
          padding: 14,
          borderRadius: 18,
          backgroundColor: theme().colors.surfaceContainerHigh,
          rowGap: 6,
        }}
      >
        <Text
          style={{
            fontSize: 15,
            fontWeight: "700",
            color: theme().colors.onSurface,
          }}
        >
          {props.title ?? `${props.sourceLabel ?? "外站"} 搜索语法`}
        </Text>
        <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
          {props.description ?? "使用站点原生标签与修饰符组合精确筛选作品。"}
        </Text>
        {props.onOpenVisualBuilder ? (
          <View style={{ paddingTop: 4, alignItems: "flex-start" }}>
            <Button
              variant="tonal"
              size="extraSmall"
              shape="round"
              onPress={() => props.onOpenVisualBuilder?.()}
            >
              打开可视化搜索生成器
            </Button>
          </View>
        ) : null}
      </View>

      {examples().length > 0 ? (
        <View style={{ rowGap: 8 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: theme().colors.onSurfaceVariant,
            }}
          >
            点击示例立即搜索
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
            <Each
              items={examples()}
              key={(item, idx) => `syntax_ex_${idx}_${item.query}`}
            >
              {(item) => (
                <Button
                  variant="outlined"
                  size="extraSmall"
                  shape="round"
                  onPress={() => props.onPickExample?.(item.query)}
                >
                  {item.label ?? item.query}
                </Button>
              )}
            </Each>
          </View>
        </View>
      ) : null}

      {rules().length > 0 ? (
        <View style={{ rowGap: 8 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: "700",
              color: theme().colors.onSurfaceVariant,
            }}
          >
            常用语法速查
          </Text>
          <View style={{ rowGap: 4 }}>
            <Each
              items={rules()}
              key={(rule, idx) => `syntax_rule_${idx}_${rule.token}`}
            >
              {(rule) => (
                <View
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    borderRadius: 14,
                    backgroundColor: theme().colors.surfaceContainerHigh,
                    rowGap: 2,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: theme().colors.primary,
                    }}
                  >
                    {rule.token}
                  </Text>
                  <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
                    {rule.description}
                  </Text>
                </View>
              )}
            </Each>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export interface PtiloExternalSearchSyntaxStripProps {
  readonly visible?: boolean;
  readonly sourceLabel?: string;
  readonly hintText?: string;
  readonly quickTokens?: readonly string[];
  readonly onOpenVisualBuilder?: () => void;
  readonly onOpenSyntaxSheet?: () => void;
  readonly onInsertToken?: (token: string) => void;
  readonly testID?: string;
}

/** Inline helper strip shown under the search bar on external sources. */
export function Tree_PtiloExternalSearchSyntaxStrip_build(
  props: PtiloExternalSearchSyntaxStripProps,
): JSX.Element | null {
  const theme = useVenireExpressiveTheme();
  if (props.visible === false) return null;
  const tokens = () => props.quickTokens ?? [];

  return (
    <View
      testID={props.testID ?? "ptilo_external_syntax_strip"}
      style={{
        marginTop: 6,
        marginBottom: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: theme().colors.surfaceContainerLow,
        rowGap: 6,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 8,
          rowGap: 4,
        }}
      >
        {props.sourceLabel ? (
          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "700",
                color: theme().colors.onSecondaryContainer,
              }}
            >
              {props.sourceLabel}
            </Text>
          </View>
        ) : null}
        {props.hintText ? (
          <Text
            style={{
              flexGrow: 1,
              flexShrink: 1,
              fontSize: 12,
              color: theme().colors.onSurfaceVariant,
            }}
          >
            {props.hintText}
          </Text>
        ) : null}
        {props.onOpenVisualBuilder ? (
          <Button
            variant="tonal"
            size="extraSmall"
            shape="round"
            onPress={() => props.onOpenVisualBuilder?.()}
          >
            可视化构建
          </Button>
        ) : null}
        {props.onOpenSyntaxSheet ? (
          <Button
            variant="text"
            size="extraSmall"
            onPress={() => props.onOpenSyntaxSheet?.()}
          >
            语法说明
          </Button>
        ) : null}
      </View>

      {tokens().length > 0 ? (
        <Scroll horizontal={true}>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 6 }}>
            <Each
              items={tokens()}
              key={(tok, idx) => `syntax_tok_${idx}_${tok}`}
            >
              {(tok) => (
                <Button
                  variant="outlined"
                  size="extraSmall"
                  shape="round"
                  onPress={() => props.onInsertToken?.(tok)}
                >
                  {tok}
                </Button>
              )}
            </Each>
          </View>
        </Scroll>
      ) : null}
    </View>
  );
}
