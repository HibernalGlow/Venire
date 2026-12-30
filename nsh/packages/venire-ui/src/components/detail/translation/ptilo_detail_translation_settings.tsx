// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/translation/ptilo_detail_translation_settings.dart

import { Each, Scroll, Show, Text, View } from "nsh";
import { Button, Card, Chip, Divider, Switch } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../expressive";
import { DetailGlyph } from "../DetailGlyph";
import {
  PtiloTranslationRouteEditor,
  type PtiloTranslationPriorityItem,
} from "./ptilo_translation_route_editor";
import {
  INDEX_TRANSLATION_MODEL_OPTIONS,
  IndexTranslationModel,
  formatIndexTranslationModelLabel,
  formatTranslationError,
} from "./venire_translation_parity";

export interface TranslationDictionarySummary {
  readonly id: string;
  readonly name: string;
  readonly entryCount?: number;
  readonly enabled?: boolean;
}

export interface PtiloTranslationSettingsDialogProps {
  readonly title?: string;
  readonly autoTranslate?: boolean;
  readonly showOriginBadge?: boolean;
  readonly displayModeLabel?: string;
  readonly targetLanguageLabel?: string;
  readonly modelStatusText?: string;
  readonly modelDownloading?: boolean;
  readonly selectedModel?: IndexTranslationModel | string;
  readonly modelError?: unknown;
  readonly availableEngines?: readonly PtiloTranslationPriorityItem[];
  readonly routeOrder?: readonly string[];
  readonly dictionaries?: readonly TranslationDictionarySummary[];
  readonly onToggleAutoTranslate?: (value: boolean) => void;
  readonly onToggleOriginBadge?: (value: boolean) => void;
  readonly onCycleDisplayMode?: () => void;
  readonly onCycleTargetLanguage?: () => void;
  readonly onSelectModel?: (model: IndexTranslationModel) => void;
  readonly onToggleEngine?: (id: string) => void;
  readonly onMoveEngine?: (from: number, to: number) => void;
  readonly onRemoveEngine?: (id: string) => void;
  readonly onResetRoute?: () => void;
  readonly onManageDictionary?: () => void;
  readonly onDownloadModel?: () => void;
  readonly onCancel?: () => void;
  readonly onApply?: () => void;
}

function SettingSelectRow(props: {
  label: string;
  value: string;
  onPress?: () => void;
}) {
  const theme = useVenireExpressiveTheme();
  return (
    <View
      role="button"
      accessibilityLabel={props.value ? `${props.label}，当前：${props.value}` : props.label}
      onPress={() => props.onPress?.()}
      style={() => ({
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: theme().colors.surfaceContainer,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      })}
    >
      <Text
        style={() => ({
          fontSize: 13,
          fontWeight: "600",
          color: theme().colors.onSurface,
        })}
      >
        {props.label}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Text
          style={() => ({
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
          })}
        >
          {props.value}
        </Text>
        <DetailGlyph
          name="chevronRight"
          size={14}
          color={() => theme().colors.onSurfaceVariant}
        />
      </View>
    </View>
  );
}

export function PtiloTranslationSettingsDialog(
  props: PtiloTranslationSettingsDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const dictionaries = () => props.dictionaries ?? [];
  const activeModel = () => props.selectedModel ?? IndexTranslationModel.twoB;
  const hasModelError = () =>
    props.modelError !== undefined && props.modelError !== null;

  return (
    <Card
      variant="elevated"
      radius={24}
      containerColor={theme().colors.surfaceContainerHigh}
    >
      <View
        style={{
          width: 520,
          maxWidth: "100%",
          padding: 20,
          flexDirection: "column",
          gap: 14,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <DetailGlyph name="translate" size={18} color={() => theme().colors.primary} />
          <Text
            style={() => ({
              fontSize: 16,
              fontWeight: "700",
              color: theme().colors.onSurface,
            })}
          >
            {props.title ?? "详情页翻译设置"}
          </Text>
        </View>

        <Scroll style={{ maxHeight: 460 }}>
          <View style={{ flexDirection: "column", gap: 14 }}>
            <View
              style={() => ({
                borderRadius: 14,
                paddingHorizontal: 12,
                paddingVertical: 10,
                backgroundColor: theme().colors.surfaceContainer,
                flexDirection: "column",
                gap: 10,
              })}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={() => ({
                      fontSize: 13,
                      fontWeight: "600",
                      color: theme().colors.onSurface,
                    })}
                  >
                    自动翻译标题与标签
                  </Text>
                </View>
                <Switch
                  checked={props.autoTranslate ?? false}
                  onChange={(event) =>
                    props.onToggleAutoTranslate?.(Boolean(event.checked))
                  }
                />
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={() => ({
                      fontSize: 13,
                      fontWeight: "600",
                      color: theme().colors.onSurface,
                    })}
                  >
                    显示翻译来源角标
                  </Text>
                </View>
                <Switch
                  checked={props.showOriginBadge ?? true}
                  onChange={(event) =>
                    props.onToggleOriginBadge?.(Boolean(event.checked))
                  }
                />
              </View>
            </View>

            <View style={{ flexDirection: "column", gap: 8 }}>
              <SettingSelectRow
                label="显示模式"
                value={props.displayModeLabel ?? "双语对照"}
                onPress={props.onCycleDisplayMode}
              />
              <SettingSelectRow
                label="目标语言"
                value={props.targetLanguageLabel ?? "简体中文"}
                onPress={props.onCycleTargetLanguage}
              />
            </View>

            <Divider />

            <PtiloTranslationRouteEditor
              availableEngines={props.availableEngines}
              routeOrder={props.routeOrder}
              onToggleEngine={props.onToggleEngine}
              onMoveEngine={props.onMoveEngine}
              onRemoveEngine={props.onRemoveEngine}
              onReset={props.onResetRoute}
            />

            <Divider />

            <View style={{ flexDirection: "column", gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text
                    style={() => ({
                      fontSize: 13,
                      fontWeight: "700",
                      color: theme().colors.onSurface,
                    })}
                  >
                    离线模型
                  </Text>
                  <Text
                    style={() => ({
                      fontSize: 11,
                      color: theme().colors.onSurfaceVariant,
                    })}
                  >
                    {props.modelDownloading
                      ? "正在下载离线翻译模型…"
                      : props.modelStatusText ??
                        `当前选择：${formatIndexTranslationModelLabel(activeModel())}`}
                  </Text>
                </View>
                <Button
                  variant="tonal"
                  disabled={Boolean(props.modelDownloading)}
                  onPress={() => props.onDownloadModel?.()}
                >
                  {props.modelDownloading ? "下载中" : "检查/下载"}
                </Button>
              </View>

              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Each of={INDEX_TRANSLATION_MODEL_OPTIONS} key={(item) => item.id}>
                  {(item) => (
                    <Chip
                      selected={activeModel() === item.id}
                      onPress={() => props.onSelectModel?.(item.id)}
                    >
                      {item.label}
                    </Chip>
                  )}
                </Each>
              </View>

              <Show when={() => hasModelError()}>
                <Text
                  style={() => ({
                    fontSize: 11,
                    color: theme().colors.error,
                  })}
                >
                  {formatTranslationError(props.modelError)}
                </Text>
              </Show>
            </View>

            <Show when={() => dictionaries().length > 0}>
              <View style={{ flexDirection: "column", gap: 6 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text
                    style={() => ({
                      fontSize: 13,
                      fontWeight: "700",
                      color: theme().colors.onSurface,
                    })}
                  >
                    标签词典
                  </Text>
                  <Button variant="text" onPress={() => props.onManageDictionary?.()}>
                    管理词典
                  </Button>
                </View>
                <Each of={dictionaries()} key={(dict, idx) => `${dict.id}_${idx}`}>
                  {(dict) => (
                    <View
                      style={() => ({
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        borderRadius: 12,
                        backgroundColor: theme().colors.surfaceContainer,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                      })}
                    >
                      <Text
                        style={() => ({
                          fontSize: 12,
                          fontWeight: "600",
                          color: theme().colors.onSurface,
                        })}
                      >
                        {dict.name}
                      </Text>
                      <Show when={() => typeof dict.entryCount === "number"}>
                        <Text
                          style={() => ({
                            fontSize: 11,
                            color: theme().colors.onSurfaceVariant,
                          })}
                        >
                          {`${dict.entryCount} 条`}
                        </Text>
                      </Show>
                    </View>
                  )}
                </Each>
              </View>
            </Show>
          </View>
        </Scroll>

        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Button variant="text" onPress={() => props.onCancel?.()}>
            取消
          </Button>
          <Button variant="filled" onPress={() => props.onApply?.()}>
            应用
          </Button>
        </View>
      </View>
    </Card>
  );
}

export function Tree__TranslationSettingsDialogState__openDictionaryManager(props: {
  children?: unknown;
  onClose?: () => void;
}) {
  return (
    <Card
      variant="elevated"
      radius={24}
      containerColor={theme().colors.surfaceContainerHigh}
    >
      <View style={{ padding: 18, flexDirection: "column", gap: 12 }}>
        <Scroll style={{ maxHeight: 360 }}>{props.children as any}</Scroll>
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <Button variant="text" onPress={() => props.onClose?.()}>
            关闭
          </Button>
        </View>
      </View>
    </Card>
  );
}

export function Tree__TranslationSettingsDialogState__select(props: {
  label?: string;
  value?: string;
  onPress?: () => void;
}) {
  return (
    <SettingSelectRow
      label={props.label ?? ""}
      value={props.value ?? ""}
      onPress={props.onPress}
    />
  );
}

export function Tree__TranslationSettingsDialogState_build(
  props: PtiloTranslationSettingsDialogProps,
) {
  return <PtiloTranslationSettingsDialog {...props} />;
}
