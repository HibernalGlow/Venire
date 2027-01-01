import { computed, Scroll, signal, Text, View } from "nsh";
import { Button, Chip } from "nsh-m3";
import { RossiDetailSettings } from "../../../packages/venire-ui/src/components/detail/RossiDetailSettings";
import {
  PtiloComicChaptersModule,
  type ComicChapterItem,
} from "../../../packages/venire-ui/src/components/detail/PtiloComicChaptersModule";
import {
  previewPercent,
  rossiPreviewHeight,
} from "../../../packages/venire-ui/src/components/detail/rossi_detail_layout";
import { detailSchemeFromExpressiveColors } from "../../../packages/venire-ui/src/components/detail/detail_tokens";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { createRossiDetailLayouts } from "../../../workbench/src/rossiDetailLayouts";

const MULTI_CHAPTERS: readonly ComicChapterItem[] = Array.from({ length: 12 }, (_, i) => ({
  chapterId: `ch-${i + 1}`,
  title: `第 ${i + 1} 话 ${i === 0 ? "序章" : i === 4 ? "续读点" : "章节"}`,
  order: i + 1,
  updatedAt: `2026-12-${String(i + 1).padStart(2, "0")}`,
}));

const SINGLE_CHAPTER: readonly ComicChapterItem[] = [
  { chapterId: "one-1", title: "单行本全一话", order: 1, updatedAt: "2026-12-20" },
];

const SAMPLE_TAGS = ["科幻", "短篇", "全彩", "剧情", "奇幻", "冒险"];

function createMemoryStore() {
  const version = signal(0);
  const data = new Map<string, string>();
  return {
    stringValue(key: string, fallback: string) {
      version();
      return data.get(key) ?? fallback;
    },
    async setSettingValue(key: string, value: unknown) {
      data.set(key, JSON.stringify(value));
      version.update((v) => v + 1);
    },
    snapshot() {
      version();
      return Object.fromEntries(data.entries());
    },
  };
}

function RossiDetailHarnessBody(props: {
  initialDark?: boolean;
  initialWide?: boolean;
  initialSingle?: boolean;
  initialDetached?: boolean;
  initialSettingsOpen?: boolean;
  initialTagsFirst?: boolean;
  initialPercent?: number;
}) {
  const store = createMemoryStore();
  const layouts = createRossiDetailLayouts(store);
  const pluginId = signal("jm");
  const isDark = signal(props.initialDark ?? true);
  const wide = signal(props.initialWide ?? true);
  const single = signal(props.initialSingle ?? false);
  const detached = signal(props.initialDetached ?? false);
  const settingsOpen = signal(props.initialSettingsOpen ?? true);
  const draftPercent = signal<number | undefined>(undefined);
  const lastAction = signal("none");
  const chapterSelection = signal(false);

  if (props.initialTagsFirst) {
    void layouts.update(pluginId(), { tagsFirst: true });
  }
  if (props.initialPercent !== undefined) {
    void layouts.update(pluginId(), { previewPercent: previewPercent(props.initialPercent) });
  }

  const theme = useVenireExpressiveTheme();
  const scheme = () => detailSchemeFromExpressiveColors(theme().colors, isDark(), false);
  const layout = computed(() => layouts.read(pluginId()));
  const percent = () => draftPercent() ?? layout().previewPercent;
  const chapters = () => (single() ? SINGLE_CHAPTER : MULTI_CHAPTERS);
  const viewportHeight = () => (wide() ? 800 : 844);
  const stripHeight = () => (single() ? 0 : 66);
  const mediaHeight = computed(() => rossiPreviewHeight(viewportHeight(), stripHeight(), percent()));

  const renderTags = () => (
    <View
      testID="rossi-tags-row"
      class="flex-row flex-wrap"
      style={{
        columnGap: 6,
        rowGap: 6,
        padding: 10,
        borderRadius: 14,
        backgroundColor: scheme().surfaceContainerLow,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
      }}
    >
      {SAMPLE_TAGS.map((tag) => (
        <Chip
          testID={`rossi-tag-${tag}`}
          label={tag}
          onPress={() => lastAction.set(`tag:${tag}`)}
        />
      ))}
    </View>
  );

  const renderChapters = () => (
    <PtiloComicChaptersModule
      compact={true}
      selection={chapterSelection}
      chapters={chapters()}
      lastReadChapterId={single() ? undefined : "ch-5"}
      lastReadPageIndex={single() ? undefined : 6}
      readChapterIds={single() ? [] : ["ch-1", "ch-2", "ch-3", "ch-4"]}
      downloadedChapterIds={single() ? [] : ["ch-1", "ch-2"]}
      onOpenChapter={(ch, pageIndex) => lastAction.set(`open:${ch.chapterId}@${pageIndex ?? 0}`)}
      onBatchDownload={async (ids) => {
        lastAction.set(`dl:${ids ? ids.join(",") : "missing"}`);
        return ids ? ids.length : 1;
      }}
      onBatchMarkRead={(ids) => lastAction.set(`read:${ids.join(",")}`)}
    />
  );

  const renderMediaFrame = () => (
    <View
      testID="rossi-preview-stage"
      class="flex-col justify-between overflow-hidden"
      style={{
        height: mediaHeight(),
        borderRadius: 16,
        padding: 14,
        backgroundColor: scheme().surfaceContainerHighest,
        borderWidth: 1,
        borderColor: scheme().outlineVariant,
      }}
    >
      <View class="flex-row items-center justify-between">
        <Text class="text-sm font-bold" style={{ color: scheme().onSurface }}>
          {single() ? "Rossi 单话作品示例" : "Rossi 多话作品示例"}
        </Text>
        <Text class="text-xs" style={{ color: scheme().onSurfaceVariant }}>
          {`预算 ${percent()}% · 图区 ${mediaHeight()}px · 缩略条 ${stripHeight()}px`}
        </Text>
      </View>
      <View class="flex-row items-center justify-between">
        <Text class="text-xs" style={{ color: scheme().primary }}>
          {layout().fullscreen ? "全屏模式已开启" : "普通详情模式"}
        </Text>
        <Text class="text-xs" style={{ color: scheme().onSurfaceVariant }}>
          {`源: ${pluginId()} · ${layouts.independent(pluginId()) ? "独立" : "跟随整站"}`}
        </Text>
      </View>
    </View>
  );

  return (
    <View
      testID="nsh117-root"
      class="flex-1 flex-col"
      style={{ backgroundColor: scheme().surface }}
    >
      {!layout().fullscreen ? (
        <View
          testID="nsh117-topbar"
          class="flex-row items-center justify-between px-3 py-2"
          style={{
            borderBottomWidth: 1,
            borderColor: scheme().outlineVariant,
            backgroundColor: scheme().surfaceContainerLow,
          }}
        >
          <Text class="text-sm font-bold" style={{ color: scheme().onSurface }}>
            NSH-117 Rossi 漫画详情
          </Text>
          <View class="flex-row items-center gap-2">
            <Button
              testID="nsh117-toggle-source"
              size="small"
              variant="text"
              label={pluginId() === "jm" ? "源:jm" : "源:pica"}
              onPress={() => pluginId.set(pluginId() === "jm" ? "pica" : "jm")}
            />
            <Button
              testID="nsh117-toggle-single"
              size="small"
              variant="text"
              label={single() ? "切多话" : "切单话"}
              onPress={() => single.update((v) => !v)}
            />
            <Button
              testID="nsh117-toggle-detached"
              size="small"
              variant="text"
              label={detached() ? "悬浮台" : "普通页"}
              onPress={() => detached.update((v) => !v)}
            />
            <Button
              testID="nsh117-toggle-theme"
              size="small"
              variant="text"
              label={isDark() ? "深色" : "浅色"}
              onPress={() => isDark.update((v) => !v)}
            />
            <Button
              testID="nsh117-toggle-settings"
              size="small"
              variant="tonal"
              label={settingsOpen() ? "收起设置" : "详情设置"}
              onPress={() => settingsOpen.update((v) => !v)}
            />
          </View>
        </View>
      ) : (
        <View
          testID="nsh117-fullscreen-bar"
          class="flex-row items-center justify-end gap-2 px-3 py-1"
        >
          <Button
            testID="nsh117-toggle-settings"
            size="small"
            variant="tonal"
            label={settingsOpen() ? "收起设置" : "详情设置"}
            onPress={() => settingsOpen.update((v) => !v)}
          />
        </View>
      )}

      <View
        class="flex-1 p-3 gap-3"
        style={{ flexDirection: wide() ? "row" : "column" }}
      >
        <View class="flex-1 gap-3" style={{ minWidth: 0 }}>
          {renderMediaFrame()}
          <Scroll class="flex-1">
            <View testID="nsh117-main-order" class="gap-3 pb-6">
              {layout().tagsFirst ? (
                <>
                  {renderTags()}
                  {renderChapters()}
                </>
              ) : (
                <>
                  {renderChapters()}
                  {renderTags()}
                </>
              )}
              <Text
                testID="nsh117-state-readout"
                class="text-xs"
                style={{ color: scheme().onSurfaceVariant }}
              >
                {`ORDER:${layout().tagsFirst ? "tags-first" : "read-first"}|FS:${layout().fullscreen}|PCT:${layout().previewPercent}|IND:${layouts.independent(pluginId())}|ACT:${lastAction()}`}
              </Text>
            </View>
          </Scroll>
        </View>

        {settingsOpen() ? (
          <View
            testID="nsh117-settings-panel"
            style={{
              width: wide() ? 320 : "100%",
              padding: 14,
              borderRadius: 18,
              backgroundColor: scheme().surfaceContainerLow,
              borderWidth: 1,
              borderColor: scheme().outlineVariant,
            }}
          >
            <RossiDetailSettings
              layouts={layouts}
              pluginId={pluginId()}
              source={pluginId() === "jm" ? "禁漫" : "哔咔"}
              scheme={scheme}
              detached={detached()}
              preview={draftPercent.set}
              percent={percent}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function Nsh117RossiDetailParity(props?: {
  initialDark?: boolean;
  initialWide?: boolean;
  initialSingle?: boolean;
  initialDetached?: boolean;
  initialSettingsOpen?: boolean;
  initialTagsFirst?: boolean;
  initialPercent?: number;
}) {
  const dark = () => props?.initialDark ?? true;
  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={dark() ? "dark" : "light"}
    >
      <RossiDetailHarnessBody {...props} />
    </VenireExpressiveThemeProvider>
  );
}
