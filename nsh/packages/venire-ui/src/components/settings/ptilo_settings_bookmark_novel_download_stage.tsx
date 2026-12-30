/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_bookmark_novel_download_stage.dart`.
 *
 * Interactive studio stages for Bookmark actions, Novel card filters/exports,
 * and Download pipeline preview.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree_PtiloLabeledSliderRow_build } from "./ptilo_settings_l10n";
import { SettingsGlyph } from "./SettingsGlyph";
import type { Scope } from "../../ptiloBindings";

export function Tree__PtiloBookmarkInteractionStageState_build(props: {
  readonly scope?: Scope;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const inCollection = signal(false);
  const starred = signal(false);
  const privateStar = signal(false);
  const showDialog = signal(true);
  const autoFollow = signal(false);
  const autoDownload = signal(false);
  const trace = signal<string[]>([]);

  const triggerBookmark = () => {
    const next = !starred();
    starred.set(next);
    if (!next) {
      trace.set(["已取消收藏"]);
      return;
    }
    const steps: string[] = [privateStar() ? "私密收藏成功" : "公开收藏成功"];
    if (showDialog()) steps.push("弹出标签框");
    if (autoFollow()) steps.push("自动关注画师");
    if (autoDownload()) steps.push("自动加入下载");
    trace.set(steps);
  };

  return (
    <View
      testID={props.testID ?? "ptilo_settings_bookmark_interaction_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flex: 1, minWidth: 160, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <SettingsGlyph name="favorite" size={16} color={theme().colors.primary} />
          <Text style={{ flexShrink: 1, fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            收藏互动与卡片按钮演练台
          </Text>
        </View>
        <Button
          variant={inCollection() ? "filled" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel={inCollection() ? "关闭我的收藏模拟" : "开启我的收藏模拟"}
          accessibilityState={{ selected: inCollection() }}
          onPress={() => inCollection.set(!inCollection())}
        >
          {inCollection() ? "我的收藏：开" : "模拟我的收藏"}
        </Button>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View
          role="button"
          accessibilityLabel={starred() ? "取消模拟收藏" : "点击模拟收藏"}
          accessibilityState={{ selected: starred() }}
          onPress={triggerBookmark}
          style={{
            width: 88,
            height: 88,
            borderRadius: 16,
            backgroundColor: starred() ? theme().colors.primaryContainer : theme().colors.surfaceContainerHigh,
            alignItems: "center",
            justifyContent: "center",
            rowGap: 4,
            flexShrink: 0,
          }}
        >
          <SettingsGlyph
            name={starred() ? "favorite" : "favorite_border"}
            size={24}
            color={starred() ? theme().colors.primary : theme().colors.onSurfaceVariant}
          />
          <Text style={{ fontSize: 10, fontWeight: "700", color: theme().colors.onSurface }}>
            {starred() ? "已收藏" : "点击收藏"}
          </Text>
        </View>

        <View style={{ flex: 1, minWidth: 0, rowGap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.onSurface, flexShrink: 1 }}>
            互动链路实时追踪
          </Text>
          {trace().length === 0 ? (
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
              点击左侧卡片爱心，检验收藏后的联动动作。
            </Text>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
              {trace().map((step) => (
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: theme().colors.primaryContainer,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: "700", color: theme().colors.onPrimaryContainer }}>
                    {step}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Button
          variant={privateStar() ? "tonal" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="默认私密收藏"
          accessibilityState={{ selected: privateStar() }}
          onPress={() => privateStar.set(!privateStar())}
        >
          默认私密收藏
        </Button>
        <Button
          variant={showDialog() ? "tonal" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="弹出标签框"
          accessibilityState={{ selected: showDialog() }}
          onPress={() => showDialog.set(!showDialog())}
        >
          弹出标签框
        </Button>
        <Button
          variant={autoFollow() ? "tonal" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="自动关注画师"
          accessibilityState={{ selected: autoFollow() }}
          onPress={() => autoFollow.set(!autoFollow())}
        >
          自动关注画师
        </Button>
        <Button
          variant={autoDownload() ? "tonal" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="自动加入下载"
          accessibilityState={{ selected: autoDownload() }}
          onPress={() => autoDownload.set(!autoDownload())}
        >
          自动加入下载
        </Button>
      </View>
    </View>
  );
}

export function Tree__PtiloNovelCardAndFilterStageState_build(props: {
  readonly scope?: Scope;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const showTags = signal(true);
  const minLen = signal(0);
  const exportFmt = signal<"TXT" | "EPUB" | "MD">("TXT");

  const novels = [
    { title: "晨雾中的短篇手记", chars: 850, tags: ["明日方舟", "白面鸮"] },
    { title: "抚云间外传 · 中篇", chars: 4600, tags: ["原创", "科幻", "治愈"] },
    { title: "星轨长卷 · 终章", chars: 22400, tags: ["长篇合集"] },
  ];

  const passedCount = () =>
    novels.filter((n) => minLen() === 0 || n.chars >= minLen()).length;

  return (
    <View
      testID={props.testID ?? "ptilo_settings_novel_filter_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flex: 1, minWidth: 160, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <SettingsGlyph name="menu_book" size={16} color={theme().colors.primary} />
          <Text style={{ flexShrink: 1, fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
            小说卡片展示、字数过滤与导出工坊
          </Text>
        </View>
        <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.primary, flexShrink: 0 }}>
          {`通过 ${passedCount()}/${novels.length}`}
        </Text>
      </View>

      <View style={{ rowGap: 6 }}>
        {novels.map((n) => {
          const ok = minLen() === 0 || n.chars >= minLen();
          return (
            <View
              style={{
                padding: 10,
                borderRadius: 12,
                backgroundColor: ok ? theme().colors.surface : theme().colors.surfaceContainerHighest,
                borderWidth: ok ? 0 : 1,
                borderColor: ok ? theme().colors.outlineVariant : theme().colors.error,
                opacity: ok ? 1 : 0.72,
                rowGap: 4,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <Text
                  style={{
                    flex: 1,
                    minWidth: 0,
                    flexShrink: 1,
                    fontSize: 12,
                    fontWeight: "700",
                    color: theme().colors.onSurface,
                  }}
                >
                  {n.title}
                </Text>
                <Text
                  style={{
                    flexShrink: 0,
                    fontSize: 11,
                    fontWeight: "700",
                    color: ok ? theme().colors.primary : theme().colors.error,
                  }}
                >
                  {`${n.chars} 字`}
                </Text>
              </View>
              {showTags() ? (
                <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant, flexShrink: 1 }}>
                  {n.tags.map((t) => `#${t}`).join(" ")}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 12, fontWeight: "600", color: theme().colors.onSurface }}>
          小说卡片显示标签
        </Text>
        <Switch
          checked={showTags()}
          accessibilityLabel="小说卡片显示标签"
          accessibilityState={{ checked: showTags() }}
          onChange={(v: boolean) => showTags.set(v)}
        />
      </View>

      <Tree_PtiloLabeledSliderRow_build
        label="最小字数过滤"
        valueText={minLen() === 0 ? "不限" : `${Math.round(minLen())} 字`}
        value={minLen()}
        min={0}
        max={10000}
        onChanged={(v) => minLen.set(Math.round(v / 1000) * 1000)}
      />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {(["TXT", "EPUB", "MD"] as const).map((fmt) => (
          <Button
            variant={exportFmt() === fmt ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`导出格式：${fmt}`}
            accessibilityState={{ selected: exportFmt() === fmt }}
            onPress={() => exportFmt.set(fmt)}
          >
            {fmt}
          </Button>
        ))}
      </View>
    </View>
  );
}

export function Tree__PtiloDownloadPipelineStageState_build(props: {
  readonly scope?: Scope;
  readonly testID?: string;
} = {}): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const dateMode = signal<"NONE" | "YEAR" | "YEAR_MONTH" | "YEAR_MONTH_DAY">("NONE");
  const subfolder = signal(false);
  const writeExif = signal(true);
  const exportCaption = signal(true);

  const previewPath = () => {
    const parts = ["Ptilo"];
    if (dateMode() === "YEAR") parts.push("2026");
    if (dateMode() === "YEAR_MONTH") parts.push("2026", "12");
    if (dateMode() === "YEAR_MONTH_DAY") parts.push("2026", "12", "28");
    if (subfolder()) parts.push("12345678_星空");
    parts.push("12345678_星空_p1.jpg");
    return parts.join(" / ");
  };

  return (
    <View
      testID={props.testID ?? "ptilo_settings_download_pipeline_stage"}
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <SettingsGlyph name="downloading" size={16} color={theme().colors.primary} />
        <Text style={{ flex: 1, minWidth: 0, flexShrink: 1, fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
          下载管线、日期分组与缓存配额工坊
        </Text>
      </View>

      <View
        style={{
          padding: 10,
          borderRadius: 12,
          backgroundColor: theme().colors.surface,
          rowGap: 2,
        }}
      >
        <Text style={{ fontSize: 10, color: theme().colors.onSurfaceVariant }}>
          实时推导落盘路径
        </Text>
        <Text style={{ fontSize: 12, fontWeight: "800", color: theme().colors.primary, flexShrink: 1 }}>
          {previewPath()}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {([
          ["NONE", "不分组"],
          ["YEAR", "按年"],
          ["YEAR_MONTH", "按年月"],
          ["YEAR_MONTH_DAY", "按年月日"],
        ] as const).map(([key, label]) => (
          <Button
            variant={dateMode() === key ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel={`日期分组：${label}`}
            accessibilityState={{ selected: dateMode() === key }}
            onPress={() => dateMode.set(key)}
          >
            {label}
          </Button>
        ))}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Button
          variant={subfolder() ? "tonal" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="多图独立子目录"
          accessibilityState={{ selected: subfolder() }}
          onPress={() => subfolder.set(!subfolder())}
        >
          多图独立子目录
        </Button>
        <Button
          variant={writeExif() ? "tonal" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="写入 EXIF"
          accessibilityState={{ selected: writeExif() }}
          onPress={() => writeExif.set(!writeExif())}
        >
          写入 EXIF
        </Button>
        <Button
          variant={exportCaption() ? "tonal" : "outlined"}
          size="extraSmall"
          shape="round"
          accessibilityLabel="导出简介 .txt"
          accessibilityState={{ selected: exportCaption() }}
          onPress={() => exportCaption.set(!exportCaption())}
        >
          导出简介 .txt
        </Button>
      </View>
    </View>
  );
}
