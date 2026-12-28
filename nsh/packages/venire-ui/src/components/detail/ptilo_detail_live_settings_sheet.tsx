// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_live_settings_sheet.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Button, Card, Chip, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DetailGlyph } from "./DetailGlyph";
import { PtiloDetailModuleOrderEditor } from "./ptilo_detail_module_order_editor";
import { PtiloImageLoadFrameSettingsCard } from "./ptilo_image_load_frame_settings_card";
import { PtiloUgoiraSettings } from "./ptilo_ugoira_settings";

const LAYOUT_CHOICES = [
  { id: "sideLeft", label: "左侧栏" },
  { id: "sideRight", label: "右侧栏" },
  { id: "floatingCenter", label: "悬浮居中" },
  { id: "domeSheet", label: "圆顶展开" },
] as const;

const CONTEXT_SCOPES = [
  { id: "global", label: "全局默认" },
  { id: "recommend", label: "推荐" },
  { id: "timeline", label: "动态" },
  { id: "artist", label: "画师页" },
  { id: "search", label: "搜索" },
  { id: "bookmarks", label: "收藏" },
] as const;

const PLAYER_BACKENDS = [
  { id: "rossi", label: "Rossi MPV" },
  { id: "fushi", label: "Fushi" },
  { id: "webview", label: "WebView" },
] as const;

export interface PtiloDetailLiveSettingsSheetProps {
  readonly initialContextId?: string;
  readonly initialLayout?: "sideLeft" | "sideRight" | "floatingCenter" | "domeSheet";
  readonly onClose?: () => void;
}

export function PtiloDetailLiveSettingsBody(
  props: PtiloDetailLiveSettingsSheetProps,
) {
  const theme = useVenireExpressiveTheme();
  const scopeId = signal(props.initialContextId ?? "global");
  const layoutChoice = signal<string>(props.initialLayout ?? "sideRight");
  const autoNarrow = signal(true);
  const pinSidebar = signal(true);
  const horizontalWheel = signal(true);
  const swipeSwitch = signal(false);
  const groupTags = signal(true);
  const compactToolbar = signal(false);
  const showDragHandle = signal(true);
  const danmakuEnabled = signal(false);
  const playerBackend = signal("rossi");
  const moduleOrder = signal<string[]>([
    "identity",
    "tags",
    "comments",
    "artistMore",
    "related",
    "stats",
  ]);

  return (
    <View style={{ padding: 16, flexDirection: "column", gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={() => ({
            width: 34,
            height: 34,
            borderRadius: 12,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme().scheme.primaryContainer,
          })}
        >
          <DetailGlyph name="layers" size={17} color={() => theme().scheme.onPrimaryContainer} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={() => ({ fontSize: 16, fontWeight: "800", color: theme().scheme.onSurface })}>
            自定义详情页与工具区
          </Text>
          <Text style={() => ({ fontSize: 11, color: theme().scheme.onSurfaceVariant })}>
            支持全局默认与按场景独立覆盖，修改即时持久化生效
          </Text>
        </View>
        <Show when={() => Boolean(props.onClose)}>
          <Pressable
            onPress={() => props.onClose?.()}
            style={() => ({
              width: 34,
              height: 34,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.surfaceContainerHigh,
            })}
          >
            <DetailGlyph name="close" size={18} color={() => theme().scheme.onSurface} />
          </Pressable>
        </Show>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Each of={CONTEXT_SCOPES} key={(sc) => sc.id}>
          {(sc) => (
            <Chip
              variant="filter"
              selected={scopeId() === sc.id}
              label={sc.label}
              onPress={() => scopeId.set(sc.id)}
            />
          )}
        </Each>
      </View>

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10 }}>
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            展开方式与固定
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Each of={LAYOUT_CHOICES} key={(opt) => opt.id}>
              {(opt) => (
                <Chip
                  variant="filter"
                  selected={layoutChoice() === opt.id}
                  label={opt.label}
                  onPress={() => layoutChoice.set(opt.id)}
                />
              )}
            </Each>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
              窄宽度自动切换布局
            </Text>
            <Switch
              checked={autoNarrow()}
              onChange={(event) => autoNarrow.set(event.checked)}
            />
          </View>
          <Show when={() => layoutChoice() === "sideLeft" || layoutChoice() === "sideRight"}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
                固定侧栏 (Pin)
              </Text>
              <Switch
                checked={pinSidebar()}
                onChange={(event) => pinSidebar.set(event.checked)}
              />
            </View>
          </Show>
        </View>
      </Card>

      <PtiloImageLoadFrameSettingsCard showPreview={false} />

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10 }}>
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            图片交互与标签展示
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
              图片上滚轮横向滚动
            </Text>
            <Switch
              checked={horizontalWheel()}
              onChange={(event) => horizontalWheel.set(event.checked)}
            />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
              左右滑动切换作品
            </Text>
            <Switch
              checked={swipeSwitch()}
              onChange={(event) => swipeSwitch.set(event.checked)}
            />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
              标签默认按分类分组
            </Text>
            <Switch
              checked={groupTags()}
              onChange={(event) => groupTags.set(event.checked)}
            />
          </View>
        </View>
      </Card>

      <PtiloUgoiraSettings />

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10 }}>
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            视频播放器内核
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Each of={PLAYER_BACKENDS} key={(b) => b.id}>
              {(b) => (
                <Chip
                  variant="filter"
                  selected={playerBackend() === b.id}
                  label={b.label}
                  onPress={() => playerBackend.set(b.id)}
                />
              )}
            </Each>
          </View>
        </View>
      </Card>

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10 }}>
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            工具区与弹幕控制
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
              工具区紧凑图标模式
            </Text>
            <Switch
              checked={compactToolbar()}
              onChange={(event) => compactToolbar.set(event.checked)}
            />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
              显示工具区顶部拖动手柄
            </Text>
            <Switch
              checked={showDragHandle()}
              onChange={(event) => showDragHandle.set(event.checked)}
            />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={() => ({ fontSize: 13, color: theme().scheme.onSurface })}>
              画布弹幕
            </Text>
            <Switch
              checked={danmakuEnabled()}
              onChange={(event) => danmakuEnabled.set(event.checked)}
            />
          </View>
        </View>
      </Card>

      <Card
        variant="filled"
        radius={20}
        containerColor={theme().scheme.surfaceContainerLow}
      >
        <View style={{ padding: 14, gap: 10 }}>
          <Text style={() => ({ fontSize: 13, fontWeight: "700", color: theme().scheme.onSurface })}>
            详情页模块顺序
          </Text>
          <PtiloDetailModuleOrderEditor
            order={moduleOrder()}
            onChanged={(next) => moduleOrder.set(next)}
          />
        </View>
      </Card>

      <Show when={() => Boolean(props.onClose)}>
        <Button variant="filled" onPress={() => props.onClose?.()}>
          完成
        </Button>
      </Show>
    </View>
  );
}

export function Tree_showPtiloDetailLiveSettingsSheet(
  props: PtiloDetailLiveSettingsSheetProps,
) {
  return <PtiloDetailLiveSettingsBody {...props} />;
}

export function Tree__PtiloDetailLiveSettingsBodyState_build(
  props: PtiloDetailLiveSettingsSheetProps,
) {
  return <PtiloDetailLiveSettingsBody {...props} />;
}
