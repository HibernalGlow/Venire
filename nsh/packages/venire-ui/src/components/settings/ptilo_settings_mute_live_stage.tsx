/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_mute_live_stage.dart`.
 *
 * Mute & filter live preview stage comparing a normal artwork card against a
 * tag-intercepted card, with interactive context toggles and quick mute presets.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PtiloMiniBadgePill } from "./PtiloMiniBadgePill";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

const MUTE_CONTEXT_OPTIONS = [
  { key: "discover", label: "发现与推荐", defaultOn: true },
  { key: "following", label: "关注动态", defaultOn: true },
  { key: "search", label: "搜索结果", defaultOn: true },
  { key: "localRanking", label: "排行榜", defaultOn: true },
  { key: "quickReview", label: "快速回顾", defaultOn: true },
  { key: "related", label: "相关作品", defaultOn: true },
  { key: "artistWorks", label: "画师作品", defaultOn: false },
  { key: "library", label: "收藏库", defaultOn: false },
] as const;

const MUTE_PRESET_TAGS = ["R-18", "R-18G", "AI", "腐", "猎奇", "BL", "百合"] as const;

export interface PtiloMuteLiveStageProps {
  readonly scope?: Scope;
  readonly masterEnabled?: boolean;
  readonly mutedTags?: readonly string[];
  readonly onToggleMaster?: (enabled: boolean) => void;
  readonly onToggleContext?: (contextKey: string, enabled: boolean) => void;
  readonly onTogglePresetTag?: (tag: string, selected: boolean) => void;
  readonly testID?: string;
}

export function Tree__PtiloMuteLiveStageState_build(
  props: PtiloMuteLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const master = signal(props.masterEnabled !== false);
  const contextState = signal<Record<string, boolean>>({
    discover: true,
    following: true,
    search: true,
    localRanking: true,
    quickReview: true,
    related: true,
    artistWorks: false,
    library: false,
  });
  const tags = signal<string[]>(
    props.mutedTags ? [...props.mutedTags] : ["R-18", "AI"],
  );

  const isIntercepted = () => master() && (contextState().discover ?? true);

  const toggleCtx = (key: string) => {
    const next = !(contextState()[key] ?? false);
    contextState.set({ ...contextState(), [key]: next });
    props.onToggleContext?.(key, next);
  };

  const toggleTag = (tag: string) => {
    const current = tags();
    const exists = current.includes(tag);
    const next = exists ? current.filter((t) => t !== tag) : [...current, tag];
    tags.set(next);
    props.onTogglePresetTag?.(tag, !exists);
  };

  return (
    <View
      testID={props.testID ?? "ptilo_settings_mute_live_stage"}
      accessibilityLabel="屏蔽与过滤实时预览舞台"
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <SettingsGlyph name="block" size={16} color={theme().colors.error} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
              屏蔽与过滤实时舞台
            </Text>
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
              对比正常作品与命中屏蔽标签的作品拦截效果
            </Text>
          </View>
        </View>
        <View style={{ flexShrink: 0 }}>
          <PtiloMiniBadgePill
            label={`${tags().length} 条屏蔽`}
            tone={tags().length > 0 ? "primary" : "neutral"}
          />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View
          accessibilityLabel="正常作品卡片预览"
          style={{
            flex: 1,
            minWidth: 0,
            height: 116,
            borderRadius: 14,
            backgroundColor: theme().colors.surfaceContainerHigh,
            padding: 10,
            justifyContent: "flex-end",
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
            正常作品卡片
          </Text>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
            #插画 #风景
          </Text>
        </View>

        <View
          accessibilityLabel={isIntercepted() ? "命中屏蔽标签已拦截预览" : "当前未拦截预览"}
          style={{
            flex: 1,
            minWidth: 0,
            height: 116,
            borderRadius: 14,
            backgroundColor: theme().colors.surfaceContainerHigh,
            padding: 10,
            justifyContent: "center",
            alignItems: "center",
            borderWidth: 1,
            borderColor: isIntercepted() ? theme().colors.error : theme().colors.outlineVariant,
            opacity: isIntercepted() ? 0.85 : 1,
            rowGap: 6,
          }}
        >
          {isIntercepted() ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: theme().colors.errorContainer,
                maxWidth: "100%",
              }}
            >
              <SettingsGlyph name="visibility_off" size={13} color={theme().colors.onErrorContainer} />
              <Text style={{ fontSize: 11, fontWeight: "800", color: theme().colors.onErrorContainer, flexShrink: 1 }}>
                已拦截
              </Text>
            </View>
          ) : (
            <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
              当前未拦截
            </Text>
          )}
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1, textAlign: "center" }}>
            {tags().slice(0, 3).map((t) => `#${t}`).join(" ") || "未配置命中标签"}
          </Text>
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          浏览上下文屏蔽规则
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Button
            variant={master() ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={master() ? "屏蔽总开关已开启，点击关闭" : "屏蔽总开关已关闭，点击开启"}
            accessibilityState={{ selected: master() }}
            onPress={() => {
              const next = !master();
              master.set(next);
              props.onToggleMaster?.(next);
            }}
          >
            {master() ? "总开关：开" : "总开关：关"}
          </Button>
          {MUTE_CONTEXT_OPTIONS.map((opt) => {
            const active = Boolean(contextState()[opt.key]);
            return (
              <Button
                key={opt.key}
                variant={active ? "tonal" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel={`切换${opt.label}屏蔽规则`}
                accessibilityState={{ selected: active }}
                onPress={() => toggleCtx(opt.key)}
              >
                {opt.label}
              </Button>
            );
          })}
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
          快速预设标签
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {MUTE_PRESET_TAGS.map((tag) => {
            const selected = tags().includes(tag);
            return (
              <Button
                key={tag}
                variant={selected ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel={`切换屏蔽标签 ${tag}`}
                accessibilityState={{ selected }}
                onPress={() => toggleTag(tag)}
              >
                {`#${tag}`}
              </Button>
            );
          })}
        </View>
      </View>
    </View>
  );
}
