/**
 * Isolated Ptilo Multi-source Search Workspace 1:1 parity & motion harness (`560×260`):
 * - Row 1: `PtiloSearchBar` (48px stadium pill, type switcher, query, clear/submit, focus halo)
 * - Row 2: `PtiloSearchModeTabs` (`作品 / 画师 / 小说`)
 * - Row 3: `PtiloSearchSourceScopeStrip` (`图源` + `跨源统一` + `MD5去重` + media lens pills)
 * - Row 4: `PtiloSearchWarningsBanner` (cross-source degradation hint)
 */

import { mount, signal, Text, View } from "nsh";
import {
  evalSearchFocusProgress,
  PtiloSearchBar,
  PtiloSearchModeTabs,
  PtiloSearchSourceScopeStrip,
  PtiloSearchWarningsBanner,
  type PtiloMediaLensId,
  type PtiloSearchTypeId,
} from "../packages/venire-ui/src/components/search_workspace";

const KEYFRAME_MS = [0, 40, 80, 120, 160, 200, 240] as const;

function SearchShowcase() {
  const isDark = signal(true);
  const query = signal("星海幻境");
  const searchType = signal<PtiloSearchTypeId>("smart");
  const searchMode = signal(0);
  const selectedMedia = signal<PtiloMediaLensId>("illust");
  const md5Dedupe = signal(true);
  const focused = signal(true);
  const motionStep = signal(-1);

  const focusP = () => {
    const idx = motionStep();
    if (idx >= 0) return evalSearchFocusProgress(KEYFRAME_MS[idx], 240);
    return focused() ? 1 : 0;
  };

  return (
    <View
      testID="search-showcase-root"
      style={{
        width: 560,
        height: 260,
        padding: 16,
        backgroundColor: isDark() ? "#111317" : "#FFFFFF",
        flexDirection: "column",
        rowGap: 14,
      }}
    >
      {/* Invisible test-driver strip */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          flexDirection: "row",
          opacity: 0.001,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          onPress={() => isDark.update((v) => !v)}
        >
          <Text>toggle-theme</Text>
        </View>
        <View
          role="button"
          testID="step-motion"
          onPress={() =>
            motionStep.update((idx) =>
              idx + 1 >= KEYFRAME_MS.length ? -1 : idx + 1,
            )
          }
        >
          <Text>step-motion</Text>
        </View>
        <View
          role="button"
          testID="toggle-focus"
          onPress={() => focused.update((v) => !v)}
        >
          <Text>toggle-focus</Text>
        </View>
      </View>

      {/* Row 1: Search Bar with EnergyUI focus halo */}
      <PtiloSearchBar
        query={query}
        searchType={searchType}
        isDark={isDark}
        focusProgress={focusP}
        onClear={() => query.set("")}
      />

      {/* Row 2: Mode Tabs */}
      <PtiloSearchModeTabs
        selectedMode={searchMode}
        onSelectMode={(m) => searchMode.set(m)}
        isDark={isDark}
      />

      {/* Row 3: Source Scope & Media Filter Strip */}
      <PtiloSearchSourceScopeStrip
        sourceLabel={() => "跨源统一"}
        isExternalActive={() => true}
        showMd5Dedupe={() => true}
        md5DedupeSelected={md5Dedupe}
        onToggleMd5Dedupe={() => md5Dedupe.update((v) => !v)}
        selectedMedia={selectedMedia}
        onSelectMedia={(id) => selectedMedia.set(id)}
        isDark={isDark}
      />

      {/* Row 4: Cross-source Warnings Banner */}
      <PtiloSearchWarningsBanner
        warnings={[
          "跨源统一模式：部分外部 Booru 站点不支持小说检索，已自动保留支持站点。",
        ]}
        isDark={isDark}
      />
    </View>
  );
}

mount(SearchShowcase);
