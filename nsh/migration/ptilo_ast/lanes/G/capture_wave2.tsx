import {
  colorScheme,
  keymap,
  mount,
  Scroll,
  setColorScheme,
  signal,
  Text,
  View,
} from "nsh";
import { getDownloadScheme } from "../../../../packages/venire-ui/src/components/downloads/ptilo_download_models";
import {
  DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
  PtiloDownloadAutomationSettingsSectionAdapter,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadAutomationAdapter";
import {
  K_PTILO_DEFAULT_PATH_TEMPLATE,
  PtiloDownloadPathPlannerCardAdapter,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter";
import { PtiloDownloadStoragePanelAdapter } from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadStorageAdapter";
import { PtiloSpringStackReviewStageAdapter } from "../../../../packages/venire-ui/src/components/quick_review/PtiloQuickReviewStageAdapter";
import { PtiloStackReviewPlaygroundPaneAdapter } from "../../../../packages/venire-ui/src/components/quick_review/PtiloStackReviewPlaygroundAdapter";
import { PtiloBrowserBubbleAdapter } from "../../../../packages/venire-ui/src/components/web_media/PtiloBrowserBubbleAdapter";

function CaptureWave2App() {
  setColorScheme("dark");
  const isDark = () => colorScheme() === "dark";
  const scheme = () => getDownloadScheme(isDark());
  const page = signal<0 | 1 | 2>(0);

  keymap.bind({
    t: () => setColorScheme(isDark() ? "light" : "dark"),
    v: () => page.update((p) => (p === 0 ? 1 : p === 1 ? 2 : 0)),
  });

  return (
    <View style={{ flex: 1, backgroundColor: scheme().surface, padding: 18, rowGap: 12 }}>
      <Scroll style={{ flex: 1 }}>
        <If when={page() === 0}>
          <View style={{ rowGap: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              下载路径规划器与后台自动联动
            </Text>
            <PtiloDownloadPathPlannerCardAdapter
              template={() => K_PTILO_DEFAULT_PATH_TEMPLATE}
              previousTemplate={() => "{id}_{title}.{ext}"}
              previewOptions={() => ({ createIllustSubfolder: true })}
              isDark={isDark}
              onApply={() => {}}
              onRollback={() => {}}
            />
            <View style={{ padding: 14, borderRadius: 18, backgroundColor: scheme().surfaceContainerLow, borderWidth: 1, borderColor: scheme().outlineVariant }}>
              <PtiloDownloadAutomationSettingsSectionAdapter
                config={() => ({
                  ...DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
                  autoBookmark: true,
                  autoKeep: true,
                  autoReact: true,
                  autoReactEmojiIds: ["heart", "fire"],
                })}
                isDark={isDark}
                onChange={() => {}}
              />
            </View>
          </View>
        </If>

        <If when={page() === 1}>
          <View style={{ rowGap: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              多目录存储管理与 .nomedia 巡检
            </Text>
            <PtiloDownloadStoragePanelAdapter
              snapshot={() => ({
                deliveryMode: "direct_visible",
                androidUnifiedDownloads: true,
                androidMediaStoreTargets: { image: "Pictures/Freya", document: "Download/Freya/ptilo" },
                roots: [
                  { rootId: "r1", label: "默认目录", kind: "fs_path", location: "/virtual/downloads/default", isActive: true, permissionOk: true },
                  { rootId: "r2", label: "归档盘", kind: "fs_path", location: "/virtual/downloads/archive", isActive: false, permissionOk: true },
                  { rootId: "r3", label: "SAF 外置卡", kind: "android_saf_tree", location: "content://saf/tree/1", isActive: false, permissionOk: false },
                ],
              })}
              nomediaEntries={() => [
                { role: "app_data", path: "/virtual/.freya/app_data", hasNomedia: true, locked: true },
                { role: "downloads", path: "/virtual/downloads/default", hasNomedia: false, locked: false },
              ]}
              isAndroid={() => true}
              isDark={isDark}
              onRefresh={() => {}}
              onSetDeliveryMode={() => {}}
              onActivateRoot={() => {}}
              onVerifySafHealth={() => {}}
              onOpenMigrationWizard={() => {}}
              onToggleNomedia={() => {}}
            />
          </View>
        </If>

        <If when={page() === 2}>
          <View style={{ rowGap: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: "800", color: scheme().onSurface }}>
              卡片栈回顾舞台 / 原型实验室 / 浏览器气泡
            </Text>
            <PtiloSpringStackReviewStageAdapter
              artworks={() => [
                { id: "a1", numericId: 1, title: "天南星与医生", artistId: "ar1", artistName: "拉皮斯", topColor: "#3D4F3B" },
                { id: "a2", numericId: 2, title: "星轨观测台 · 凌晨三点", artistId: "ar2", artistName: "澄川", topColor: "#2E435A" },
              ]}
              currentIndex={() => 0}
              onAdvanceIndex={() => {}}
              bookmarkedIds={() => new Set(["a1"])}
              isDark={isDark}
            />
            <PtiloStackReviewPlaygroundPaneAdapter isDark={isDark} embedded={true} />
            <PtiloBrowserBubbleAdapter
              workspaceId="ws-demo"
              active={() => true}
              floating={() => false}
              initialUrl="https://example.invalid/gallery"
              isDark={isDark}
              onToggleFloating={() => {}}
              onMinimizeBubble={() => {}}
              onCloseBubble={() => {}}
            />
          </View>
        </If>
      </Scroll>
    </View>
  );
}

mount(CaptureWave2App);
