/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_ai_translate_stage_canvas.dart`.
 *
 * Translation & AI live preview stage canvas anchoring cloud engine, artwork
 * bilingual title preview, tag dictionary chips, offline models, and download mirror.
 */

import { Text, View, type JSX } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloAiTranslateStageCanvasProps {
  readonly scope?: Scope;
  readonly cloudEngine?: string;
  readonly modelMirror?: "DIRECT" | "GH_PROXY" | "GHFAST";
  readonly excludeAi?: boolean;
  readonly transEnabled?: boolean;
  readonly bilingualMode?: "translatedOnly" | "originalOnly" | "translatedAbove" | "translatedBelow";
  readonly dictChipLabel?: string;
  readonly totalPresets?: number;
  readonly updatesAvailable?: number;
  readonly offlineModels?: readonly string[];
  readonly testID?: string;
}

export function Tree_PtiloAiTranslateStageCanvas_build(
  props: PtiloAiTranslateStageCanvasProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const transEnabled = props.transEnabled !== false;
  const excludeAi = props.excludeAi ?? false;
  const cloudEngine = props.cloudEngine ?? "DeepL / 本地词典";
  const mirror = props.modelMirror ?? "DIRECT";
  const mirrorLabel =
    mirror === "GH_PROXY" ? "gh-proxy" : mirror === "GHFAST" ? "ghfast" : "直连 GitHub";
  const mode = props.bilingualMode ?? "translatedBelow";
  const tags = transEnabled ? ["星空", "美术馆", "译文"] : ["星空", "美術館", "オリジナル"];
  const models = props.offlineModels ?? ["Real-ESRGAN", "Real-CUGAN", "U2Net-P", "ISNet-Anime"];
  const originalTitle = "星降る夜の美術館";
  const translatedTitle = "星坠之夜的美术馆";

  return (
    <View
      testID={props.testID ?? "ptilo_settings_ai_translate_stage_canvas"}
      style={{ maxWidth: 320, flexDirection: "column", alignItems: "stretch", rowGap: 8 }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 14,
          backgroundColor: theme().colors.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
        }}
      >
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            backgroundColor: transEnabled ? theme().colors.primary : theme().colors.outlineVariant,
          }}
        />
        <SettingsGlyph name="translate" size={14} color={theme().colors.primary} />
        <Text
          style={{
            flex: 1,
            minWidth: 0,
            flexShrink: 1,
            fontSize: 11,
            fontWeight: "700",
            color: theme().colors.onSurface,
          }}
        >
          {cloudEngine}
        </Text>
        <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 0 }}>
          {transEnabled ? "自动译文" : "仅原文"}
        </Text>
      </View>

      <View
        style={{
          borderRadius: 18,
          backgroundColor: theme().colors.surfaceContainerLow,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: 110,
            padding: 8,
            backgroundColor: theme().colors.primaryContainer,
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "flex-start",
            gap: 6,
          }}
        >
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: theme().colors.surface,
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: "800", color: theme().colors.onSurface }}>
              2P
            </Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 3,
              paddingHorizontal: 7,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: excludeAi ? theme().colors.error : theme().colors.surface,
            }}
          >
            <SettingsGlyph
              name={excludeAi ? "visibility_off" : "auto_awesome"}
              size={11}
              color={excludeAi ? theme().colors.onError : theme().colors.onSurface}
            />
            <Text
              style={{
                fontSize: 10,
                fontWeight: "800",
                color: excludeAi ? theme().colors.onError : theme().colors.onSurface,
              }}
            >
              {excludeAi ? "AI 已过滤" : "AI"}
            </Text>
          </View>
        </View>

        <View style={{ padding: 10, rowGap: 6 }}>
          <View style={{ rowGap: 2 }}>
            {mode === "translatedBelow" ? (
              <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
                {originalTitle}
              </Text>
            ) : null}
            <Text
              style={{
                fontSize: 13,
                fontWeight: "800",
                color: theme().colors.onSurface,
                flexShrink: 1,
              }}
            >
              {mode === "originalOnly" ? originalTitle : translatedTitle}
            </Text>
            {mode === "translatedAbove" ? (
              <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
                {originalTitle}
              </Text>
            ) : null}
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
            {tags.map((tag) => (
              <View
                style={{
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: theme().colors.secondaryContainer,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "600",
                    color: theme().colors.onSecondaryContainer,
                  }}
                >
                  {`#${tag}`}
                </Text>
              </View>
            ))}
            {(props.totalPresets ?? 0) > 0 ? (
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "600",
                  flexShrink: 1,
                  color:
                    (props.updatesAvailable ?? 0) > 0
                      ? theme().colors.tertiary
                      : theme().colors.onSurfaceVariant,
                }}
              >
                {props.dictChipLabel ?? "词典"}
              </Text>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <Text
              style={{
                flex: 1,
                minWidth: 0,
                flexShrink: 1,
                fontSize: 10,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              示例画师 · 词典 → 云端
            </Text>
            <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 0 }}>
              ♥ 4.8K
            </Text>
          </View>
        </View>
      </View>

      <View
        style={{
          padding: 8,
          borderRadius: 14,
          backgroundColor: theme().colors.surfaceContainerLow,
          borderWidth: 1,
          borderColor: theme().colors.outlineVariant,
          rowGap: 6,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
          }}
        >
          <Text
            style={{
              flex: 1,
              minWidth: 0,
              flexShrink: 1,
              fontSize: 11,
              fontWeight: "700",
              color: theme().colors.onSurface,
            }}
          >
            MediaAI 离线模型 6/8
          </Text>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 0 }}>
            293.1 MB
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
          {models.map((m) => (
            <View
              style={{
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 8,
                backgroundColor: theme().colors.surfaceContainerHigh,
              }}
            >
              <Text style={{ fontSize: 9.5, fontWeight: "600", color: theme().colors.onSurface }}>
                {m}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
            下载线路
          </Text>
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 999,
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: theme().colors.onSecondaryContainer,
              }}
            >
              {mirrorLabel}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
