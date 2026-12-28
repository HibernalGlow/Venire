import { mount, signal, Text, View } from "nsh";
import { Badge, Button, Card, Chip } from "nsh-m3";
import {
  useVenireExpressiveTheme,
  VENIRE_PALETTE_PRESETS,
  VenireExpressiveThemeProvider,
  type VenirePalettePreset,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloSiteGlyph,
  PtiloSiteHomeView,
  type SiteFeedWorkItem,
  type SitePresetConfig,
} from "../../../packages/venire-ui/src/components/sites";
import coverMain from "./assets/cover_main.png";
import coverA from "./assets/cover_a.png";
import coverB from "./assets/cover_b.png";
import coverC from "./assets/cover_c.png";

/**
 * Local AIBooru preset for NSH-21 isolated verification harness
 * (does not modify shared `site_archetype_config.ts`).
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_aibooru.dart` (v1.0.0)
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (kPtiloQuickSiteTemplates)
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart` (resolvePtiloSiteHomeTabs)
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart` (`danbooru` engine)
 */
export const AIBOORU_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "aibooru",
  instanceId: "aibooru",
  providerId: "danbooru_v2",
  name: "AIBooru",
  iconText: "AI",
  subtitle: "AI 绘画图站 · Danbooru2",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  accentColor: VENIRE_PALETTE_PRESETS.indigoNight.seed,
  homeFeeds: ["latest", "day", "week", "month"],
  sorts: ["date_desc", "date_asc", "score_desc", "updated_desc", "fav_desc", "random"],
  contentTypes: ["illustration", "video"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "SENSITIVE",
  anonymousTagLimit: 2,
};

const RATING_FILTERS = ["G", "S", "Q", "E"] as const;
type AibooruRating = (typeof RATING_FILTERS)[number];

const MODEL_FILTERS = [
  { id: "illustrious_xl", label: "Illustrious XL" },
  { id: "flux_dev", label: "FLUX.1 Dev" },
  { id: "novelai_v3", label: "NovelAI v3" },
  { id: "pony_xl", label: "Pony XL" },
] as const;
type AibooruModelId = (typeof MODEL_FILTERS)[number]["id"];

interface AibooruFeedItem extends SiteFeedWorkItem {
  readonly modelTag: AibooruModelId;
}

const SAMPLE_ITEMS: readonly AibooruFeedItem[] = [
  {
    id: "ai-428191",
    characters: ["cyber_portrait"],
    copyrights: ["original"],
    artistName: "ai_creator_01",
    bookmarkCount: 842,
    cover: coverMain,
    aspectRatio: 0.78,
    isAi: true,
    ratingBadge: "G",
    modelTag: "illustrious_xl",
    tags: [
      { name: "ai_generated", kind: "favorite" },
      { name: "illustrious_xl", kind: "favorite" },
      { name: "neon_light", kind: "normal" },
    ],
  },
  {
    id: "ai-428154",
    characters: ["twilight_city"],
    copyrights: ["scenery"],
    artistName: "ai_creator_02",
    bookmarkCount: 1520,
    cover: coverA,
    aspectRatio: 0.85,
    isAi: true,
    ratingBadge: "S",
    modelTag: "flux_dev",
    tags: [
      { name: "flux_dev", kind: "favorite" },
      { name: "twilight", kind: "favorite" },
      { name: "cityscape", kind: "normal" },
    ],
  },
  {
    id: "ai-428098",
    characters: ["pastel_sky"],
    copyrights: ["landscape"],
    artistName: "ai_creator_03",
    bookmarkCount: 615,
    cover: coverB,
    aspectRatio: 0.72,
    isAi: true,
    ratingBadge: "G",
    modelTag: "novelai_v3",
    tags: [
      { name: "novelai_v3", kind: "favorite" },
      { name: "landscape", kind: "normal" },
    ],
  },
  {
    id: "ai-428012",
    characters: [],
    copyrights: ["concept_art"],
    artistName: "ai_creator_04",
    bookmarkCount: 409,
    cover: coverC,
    aspectRatio: 0.8,
    isAi: true,
    ratingBadge: "Q",
    modelTag: "pony_xl",
    tags: [
      { name: "pony_xl", kind: "favorite" },
      { name: "concept_art", kind: "normal" },
    ],
  },
];

interface AibooruParityBodyProps {
  readonly isDark: () => boolean;
  readonly isCompact: () => boolean;
  readonly themePreset: () => VenirePalettePreset;
  readonly onToggleTheme: () => void;
  readonly onToggleEnergy: () => void;
  readonly onToggleCompact: () => void;
}

function AibooruParityBody(props: AibooruParityBodyProps) {
  const theme = useVenireExpressiveTheme();
  const selectedRating = signal<AibooruRating | "ALL">("ALL");
  const selectedModel = signal<AibooruModelId | "ALL">("ALL");
  const showTagLimitError = signal(false);

  const filteredItems = () => {
    const r = selectedRating();
    const m = selectedModel();
    return SAMPLE_ITEMS.filter((item) => {
      if (r !== "ALL" && item.ratingBadge !== r) return false;
      if (m !== "ALL" && item.modelTag !== m) return false;
      return true;
    });
  };

  const hasActiveFilter = () =>
    selectedRating() !== "ALL" || selectedModel() !== "ALL";

  const clearAllFilters = () => {
    selectedRating.set("ALL");
    selectedModel.set("ALL");
  };

  const resolvedPreset = (): SitePresetConfig => ({
    ...AIBOORU_SITE_PRESET,
    accentColor: theme().colors.primary,
  });

  return (
    <View
      testID="aibooru-parity-root"
      accessibilityLabel="AIBooru 站点首页适配预览"
      style={{ flex: 1, width: "100%", height: "100%" }}
    >
      {/* AIBooru nsh-m3 state control strip: glyph + badge + ratings G/S/Q/E + theme/layout */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 10,
          paddingTop: 6,
          paddingBottom: 4,
          gap: 6,
        }}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          <View
            accessibilityLabel="AIBooru 站点图标"
            style={{ width: 20, height: 20, alignItems: "center", justifyContent: "center" }}
          >
            <PtiloSiteGlyph
              siteKey="aibooru"
              size={18}
              color={() => theme().colors.primary}
              detailColor={() => theme().colors.tertiary}
            />
          </View>
          <Badge
            inline
            label="Danbooru2 · AI"
            containerColor="primaryContainer"
            contentColor="onPrimaryContainer"
          />
          {RATING_FILTERS.map((rating) => (
            <Chip
              testID={`rating-filter-${rating}`}
              accessibilityLabel={`筛选评级 ${rating}`}
              variant="filter"
              label={`评级 ${rating}`}
              selected={selectedRating() === rating}
              onPress={() =>
                selectedRating.set(selectedRating() === rating ? "ALL" : rating)
              }
            />
          ))}
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          <Button
            testID="toggle-tag-limit"
            accessibilityLabel={showTagLimitError() ? "清除 HTTP 422 tag_limit 错误状态" : "模拟 HTTP 422 tag_limit 错误状态"}
            variant={showTagLimitError() ? "filled" : "outlined"}
            size="extraSmall"
            label={showTagLimitError() ? "清除 422 限制" : "模拟 422 tag_limit"}
            onPress={() => showTagLimitError.update((v) => !v)}
          />
          <Button
            testID="toggle-energy"
            accessibilityLabel={props.themePreset() === "energy" ? "切换回靛蓝主题" : "切换到 EnergyUI 主题"}
            variant={props.themePreset() === "energy" ? "filled" : "tonal"}
            size="extraSmall"
            label={props.themePreset() === "energy" ? "EnergyUI" : "Indigo"}
            onPress={props.onToggleEnergy}
          />
          <Button
            testID="toggle-theme"
            accessibilityLabel={props.isDark() ? "切换为浅色主题" : "切换为深色主题"}
            variant="tonal"
            size="extraSmall"
            label={props.isDark() ? "浅色" : "深色"}
            onPress={props.onToggleTheme}
          />
          <Button
            testID="toggle-compact"
            accessibilityLabel={props.isCompact() ? "切换为桌面端布局" : "切换为移动端布局"}
            variant="outlined"
            size="extraSmall"
            label={props.isCompact() ? "桌面态" : "移动态"}
            onPress={props.onToggleCompact}
          />
        </View>
      </View>

      {/* AI model & generation tag filter row */}
      <View
        testID="aibooru-model-filter-row"
        accessibilityLabel="AI 模型与生成标签筛选栏"
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          paddingHorizontal: 10,
          paddingBottom: 6,
          gap: 6,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: theme().colors.onSurfaceVariant,
          }}
        >
          {"模型标签"}
        </Text>
        {MODEL_FILTERS.map((model) => (
          <Chip
            testID={`model-filter-${model.id}`}
            accessibilityLabel={`按模型 ${model.label} 筛选`}
            variant="filter"
            label={model.label}
            selected={selectedModel() === model.id}
            onPress={() =>
              selectedModel.set(selectedModel() === model.id ? "ALL" : model.id)
            }
          />
        ))}
        {hasActiveFilter() ? (
          <Button
            testID="clear-filters-inline"
            accessibilityLabel="清空全部评级与模型筛选条件"
            variant="text"
            size="extraSmall"
            label="清空筛选"
            onPress={clearAllFilters}
          />
        ) : null}
      </View>

      {/* HTTP 422 tag_limit error state */}
      {showTagLimitError() ? (
        <View style={{ paddingHorizontal: 10, paddingBottom: 6 }}>
          <Card
            testID="aibooru-tag-limit-banner"
            accessibilityLabel="HTTP 422 标签数量超限错误提示"
            variant="filled"
            radius={12}
            containerColor="errorContainer"
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 12,
                paddingVertical: 8,
                gap: 8,
              }}
            >
              <View style={{ flex: 1, rowGap: 2 }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: theme().colors.error,
                  }}
                >
                  {"HTTP 422 · tag_limit：当前查询超出 AIBooru 标签数量上限"}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: theme().colors.onSurfaceVariant,
                  }}
                >
                  {"请减少筛选标签，或在站点设置中登录后重试（loginApiKey / aibooru.online）。"}
                </Text>
              </View>
              <Button
                testID="dismiss-tag-limit"
                accessibilityLabel="关闭 HTTP 422 错误提示并恢复浏览"
                variant="outlined"
                size="extraSmall"
                label="知道了"
                onPress={() => showTagLimitError.set(false)}
              />
            </View>
          </Card>
        </View>
      ) : null}

      {/* Empty state when active rating/model combination matches no works */}
      {filteredItems().length === 0 ? (
        <View
          style={{
            flex: 1,
            paddingHorizontal: 16,
            paddingVertical: 24,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Card
            testID="aibooru-empty-state"
            accessibilityLabel="当前筛选条件下暂无匹配作品"
            variant="outlined"
            radius={20}
            containerColor="surfaceContainerLow"
          >
            <View
              style={{
                paddingHorizontal: 24,
                paddingVertical: 20,
                alignItems: "center",
                rowGap: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "700",
                  color: theme().colors.onSurface,
                }}
              >
                {"暂无匹配作品"}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: theme().colors.onSurfaceVariant,
                }}
              >
                {"当前评级或模型标签组合下没有可展示的 AI 作品，请调整筛选条件。"}
              </Text>
              <Button
                testID="clear-filters"
                accessibilityLabel="重置筛选条件以显示全部作品"
                variant="filled"
                size="small"
                label="重置筛选"
                onPress={clearAllFilters}
              />
            </View>
          </Card>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <PtiloSiteHomeView
            preset={resolvedPreset()}
            items={filteredItems()}
            isDark={props.isDark}
            isCompact={props.isCompact}
            testID="aibooru-site-home"
          />
        </View>
      )}
    </View>
  );
}

export default function AibooruRealParity() {
  const isDark = signal(true);
  const isCompact = signal(false);
  const themePreset = signal<VenirePalettePreset>("indigoNight");

  return (
    <VenireExpressiveThemeProvider
      preset={themePreset()}
      appearanceOverride={isDark() ? "dark" : "light"}
      containerColor="surface"
    >
      <AibooruParityBody
        isDark={isDark}
        isCompact={isCompact}
        themePreset={themePreset}
        onToggleTheme={() => isDark.update((v) => !v)}
        onToggleEnergy={() =>
          themePreset.update((p) => (p === "energy" ? "indigoNight" : "energy"))
        }
        onToggleCompact={() => isCompact.update((v) => !v)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(AibooruRealParity);
