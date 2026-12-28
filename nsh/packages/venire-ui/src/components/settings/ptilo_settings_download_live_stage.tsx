/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_download_live_stage.dart`.
 *
 * Download live preview stage combining storage delivery summary, queue
 * concurrency, conflict strategy, ugoira format, category split, and
 * save-while-reading quick toggle.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { PtiloMiniBadgePill } from "./PtiloMiniBadgePill";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export interface PtiloDownloadLiveStageProps {
  readonly scope?: Scope;
  readonly folderSummary?: string;
  readonly concurrent?: number;
  readonly ugoiraFormat?: "GIF" | "WebP" | "ZIP";
  readonly conflictStrategy?: "SKIP" | "OVERWRITE" | "RENAME";
  readonly r18Split?: boolean;
  readonly aiSplit?: boolean;
  readonly testID?: string;
}

export function Tree__PtiloDownloadLiveStageState_build(
  props: PtiloDownloadLiveStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const concurrent = signal(props.concurrent ?? 3);
  const format = signal<"GIF" | "WebP" | "ZIP">(props.ugoiraFormat ?? "GIF");
  const conflict = signal<"SKIP" | "OVERWRITE" | "RENAME">(props.conflictStrategy ?? "OVERWRITE");
  const r18Split = signal(props.r18Split ?? false);
  const aiSplit = signal(props.aiSplit ?? false);
  const delivery = signal<"DIRECT_VISIBLE" | "PRIVATE_PLUS_PUBLISH">("DIRECT_VISIBLE");

  const folder = props.folderSummary ?? "Downloads / Ptilo";

  return (
    <View
      testID={props.testID ?? "ptilo_settings_download_live_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <SettingsGlyph name="drive_folder_upload" size={16} color={theme().colors.primary} />
        <View>
          <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            下载输出与管线实时舞台
          </Text>
          <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
            目录交付、并发队列、同名策略与动图格式即时预览
          </Text>
        </View>
      </View>

      <View
        style={{
          padding: 10,
          borderRadius: 14,
          backgroundColor: theme().colors.surfaceContainer,
          rowGap: 4,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface }}>
          {folder}
        </Text>
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          {delivery() === "PRIVATE_PLUS_PUBLISH"
            ? "私有保存 + 单向发布"
            : "直落可见目录 · 历史多目录可读"}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        <PtiloMiniBadgePill label={`并发 ×${concurrent()}`} tone="primary" />
        <PtiloMiniBadgePill label={`动图 ${format()}`} tone="secondary" />
        <PtiloMiniBadgePill label={`同名 ${conflict()}`} tone="neutral" />
        {r18Split() ? <PtiloMiniBadgePill label="R-18 分流" tone="primary" /> : null}
        {aiSplit() ? <PtiloMiniBadgePill label="AI 分流" tone="secondary" /> : null}
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
          并发数与交付模式
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {[1, 2, 3, 4, 6, 8].map((n) => (
            <Button
              variant={concurrent() === n ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              onPress={() => concurrent.set(n)}
            >
              {`×${n}`}
            </Button>
          ))}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Button
            variant={delivery() === "DIRECT_VISIBLE" ? "tonal" : "outlined"}
            size="extraSmall"
            shape="round"
            onPress={() => delivery.set("DIRECT_VISIBLE")}
          >
            直落可见目录
          </Button>
          <Button
            variant={delivery() === "PRIVATE_PLUS_PUBLISH" ? "tonal" : "outlined"}
            size="extraSmall"
            shape="round"
            onPress={() => delivery.set("PRIVATE_PLUS_PUBLISH")}
          >
            私有 + 单向发布
          </Button>
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
          同名策略与动图格式
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {(["SKIP", "OVERWRITE", "RENAME"] as const).map((s) => (
            <Button
              variant={conflict() === s ? "filled" : "outlined"}
              size="extraSmall"
              shape="round"
              onPress={() => conflict.set(s)}
            >
              {s === "SKIP" ? "跳过" : s === "OVERWRITE" ? "覆盖" : "重命名"}
            </Button>
          ))}
          {(["GIF", "WebP", "ZIP"] as const).map((f) => (
            <Button
              variant={format() === f ? "tonal" : "outlined"}
              size="extraSmall"
              shape="round"
              onPress={() => format.set(f)}
            >
              {f}
            </Button>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 6 }}>
        <Button
          variant={r18Split() ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          onPress={() => r18Split.set(!r18Split())}
        >
          R-18 独立目录
        </Button>
        <Button
          variant={aiSplit() ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          onPress={() => aiSplit.set(!aiSplit())}
        >
          AI 独立目录
        </Button>
      </View>
    </View>
  );
}
