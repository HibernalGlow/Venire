/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_extra_dialog_parts.dart`.
 *
 * Interactive customization dialog for the multi-page detail thumbnail strip.
 */

import { Text, View, signal, type JSX } from "nsh";
import { Button, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { Tree_PtiloLabeledSliderRow_build } from "./ptilo_settings_l10n";
import type { Scope } from "../../ptiloBindings";

export interface PtiloThumbnailBarCustomizeDialogProps {
  readonly scope?: Scope;
  readonly onResetDefaults?: () => void;
  readonly onClose?: () => void;
  readonly testID?: string;
}

export function Tree_showPtiloThumbnailBarCustomizeDialog(
  props: PtiloThumbnailBarCustomizeDialogProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const activePage = signal(0);
  const mediaMode = signal<"auto" | "tabs" | "strip">("auto");
  const tabsPlacement = signal<"overlay" | "outside">("overlay");
  const counterPos = signal<"right" | "left">("right");
  const containerStyle = signal<"capsule" | "card" | "glass" | "minimal">("capsule");
  const itemShape = signal<"morph" | "round" | "square">("morph");
  const thumbSize = signal(40);
  const visibleCount = signal(0);
  const showCounter = signal(true);
  const wheelHorizontal = signal(false);
  const distancePaging = signal(false);

  const containerStyleLabels: Record<"capsule" | "card" | "glass" | "minimal", string> = {
    capsule: "胶囊",
    card: "卡片",
    glass: "毛玻璃",
    minimal: "极简",
  };

  const resetAll = () => {
    mediaMode.set("auto");
    tabsPlacement.set("overlay");
    counterPos.set("right");
    containerStyle.set("capsule");
    itemShape.set("morph");
    thumbSize.set(40);
    visibleCount.set(0);
    showCounter.set(true);
    wheelHorizontal.set(false);
    distancePaging.set(false);
    props.onResetDefaults?.();
  };

  return (
    <View
      testID={props.testID ?? "ptilo_thumbnail_bar_customize_dialog"}
      accessibilityLabel="多图缩略图底栏细节自定义对话框"
      style={{
        padding: 16,
        borderRadius: 22,
        backgroundColor: theme().colors.surface,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 12,
      }}
    >
      <View style={{ rowGap: 2 }}>
        <Text
          style={{
            fontSize: 16,
            fontWeight: "800",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          多图缩略图底栏细节自定义
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          自由调整数字按钮位置、图片数量与尺寸、容器与形变风格
        </Text>
      </View>

      <View
        style={{
          padding: 12,
          borderRadius: 16,
          backgroundColor: theme().colors.surfaceContainerLowest,
          rowGap: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: theme().colors.primary,
              flexShrink: 1,
            }}
          >
            实时效果预览（可点击交互）
          </Text>
          <Text
            style={{
              fontSize: 11,
              color: theme().colors.onSurfaceVariant,
              flexShrink: 1,
            }}
          >
            {`${counterPos() === "left" ? "左侧" : "右侧"} · ${containerStyleLabels[containerStyle()]}`}
          </Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          {showCounter() && counterPos() === "left" ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: theme().colors.primaryContainer,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.onPrimaryContainer }}>
                {`${activePage() + 1}/16`}
              </Text>
            </View>
          ) : null}
          {[0, 1, 2, 3, 4].map((idx) => (
            <View
              role="button"
              accessibilityLabel={`预览第 ${idx + 1} 张缩略图`}
              accessibilityState={{ selected: activePage() === idx }}
              onPress={() => activePage.set(idx)}
              style={{
                width: Math.max(24, Math.round(thumbSize() * 0.85)),
                height: Math.max(24, Math.round(thumbSize() * 0.85)),
                borderRadius: itemShape() === "round" ? 999 : itemShape() === "morph" ? 10 : 6,
                backgroundColor:
                  activePage() === idx
                    ? theme().colors.primary
                    : theme().colors.surfaceContainerHigh,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "700",
                  color: activePage() === idx ? theme().colors.onPrimary : theme().colors.onSurfaceVariant,
                }}
              >
                {`P${idx + 1}`}
              </Text>
            </View>
          ))}
          {showCounter() && counterPos() === "right" ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: theme().colors.primaryContainer,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.onPrimaryContainer }}>
                {`${activePage() + 1}/16`}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.primary }}>
          多图切换模式
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {(["auto", "tabs", "strip"] as const).map((m) => {
            const label = m === "auto" ? "自动" : m === "tabs" ? "标签页" : "缩略条";
            return (
              <Button
                variant={mediaMode() === m ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel={`多图切换模式：${label}`}
                onPress={() => mediaMode.set(m)}
              >
                {label}
              </Button>
            );
          })}
        </View>
      </View>

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.primary }}>
          数字按钮位置 / 标签栏位置
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Button
            variant={counterPos() === "right" ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="数字按钮位置：右侧（默认）"
            onPress={() => counterPos.set("right")}
          >
            右侧（默认）
          </Button>
          <Button
            variant={counterPos() === "left" ? "filled" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="数字按钮位置：左侧"
            onPress={() => counterPos.set("left")}
          >
            左侧
          </Button>
          <Button
            variant={tabsPlacement() === "overlay" ? "tonal" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="标签栏位置：画布内嵌"
            onPress={() => tabsPlacement.set("overlay")}
          >
            画布内嵌
          </Button>
          <Button
            variant={tabsPlacement() === "outside" ? "tonal" : "outlined"}
            size="extraSmall"
            shape="round"
            accessibilityLabel="标签栏位置：画布下方"
            onPress={() => tabsPlacement.set("outside")}
          >
            画布下方
          </Button>
        </View>
      </View>

      <Tree_PtiloLabeledSliderRow_build
        label="图片基准大小"
        valueText={`${Math.round(thumbSize())} dp`}
        value={thumbSize()}
        min={32}
        max={56}
        minLabel="紧凑 32dp"
        midLabel="标准 40dp"
        maxLabel="宽大 56dp"
        onChanged={(v) => thumbSize.set(Math.round(v))}
      />

      <View style={{ rowGap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: "700", color: theme().colors.primary }}>
          单屏视窗图片数量限制
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {[0, 5, 7, 9, 11].map((n) => {
            const label = n === 0 ? "全部滚动" : `${n}张`;
            return (
              <Button
                variant={visibleCount() === n ? "filled" : "outlined"}
                size="extraSmall"
                shape="round"
                accessibilityLabel={`单屏视窗图片数量：${label}`}
                onPress={() => visibleCount.set(n)}
              >
                {label}
              </Button>
            );
          })}
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          显示数字角标按钮
        </Text>
        <Switch
          checked={showCounter()}
          accessibilityLabel="显示数字角标按钮"
          onChange={(v: boolean) => showCounter.set(v)}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          图片上滚轮横向滚动
        </Text>
        <Switch
          checked={wheelHorizontal()}
          accessibilityLabel="图片上滚轮横向滚动"
          onChange={(v: boolean) => wheelHorizontal.set(v)}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: theme().colors.onSurface,
            flexShrink: 1,
          }}
        >
          按拖动距离翻页
        </Text>
        <Switch
          checked={distancePaging()}
          accessibilityLabel="按拖动距离翻页"
          onChange={(v: boolean) => distancePaging.set(v)}
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 8,
        }}
      >
        <Button
          variant="text"
          size="extraSmall"
          shape="round"
          accessibilityLabel="恢复缩略图底栏默认设置"
          onPress={resetAll}
        >
          恢复默认
        </Button>
        <Button
          variant="tonal"
          size="extraSmall"
          shape="round"
          accessibilityLabel="完成缩略图底栏自定义"
          onPress={() => props.onClose?.()}
        >
          完成
        </Button>
      </View>
    </View>
  );
}
