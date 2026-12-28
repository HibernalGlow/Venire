// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_panel.dart

import { Each, Pressable, Show, signal, Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DownloadRootItemTile,
  NomediaItemTile,
  SelectableOptionTile,
  type FreyaDownloadRootEntry,
  type FreyaNomediaEntry,
} from "./ptilo_download_storage_tiles.gen";

export type FreyaDownloadDeliveryMode =
  | "directVisible"
  | "privateWithOneWayPublish";

export interface FreyaDownloadRootsSnapshot {
  readonly deliveryMode: FreyaDownloadDeliveryMode;
  readonly androidUnifiedDownloads: boolean;
  readonly androidMediaStoreTargets: Readonly<Record<string, string>>;
  readonly roots: readonly FreyaDownloadRootEntry[];
}

export interface PtiloDownloadStoragePanelProps {
  readonly snapshot?: FreyaDownloadRootsSnapshot | null;
  readonly nomediaEntries?: readonly FreyaNomediaEntry[];
  readonly loading?: boolean;
  readonly mutating?: boolean;
  readonly isAndroid?: boolean;
  readonly isNarrow?: boolean;
  readonly error?: string | null;
  readonly statusNotice?: string | null;
  readonly onRefresh?: () => void;
  readonly onChangeDeliveryMode?: (mode: FreyaDownloadDeliveryMode) => void;
  readonly onChangeAndroidUnified?: (unified: boolean) => void;
  readonly onCreateUnifiedDirectory?: () => void;
  readonly onActivateRoot?: (root: FreyaDownloadRootEntry) => void;
  readonly onVerifySaf?: (root: FreyaDownloadRootEntry) => void;
  readonly onPickDesktopRoot?: () => void;
  readonly onPickSafRoot?: () => void;
  readonly onOpenMigrationWizard?: () => void;
  readonly onToggleNomedia?: (entry: FreyaNomediaEntry, hidden: boolean) => void;
}

function formatMediaTargetLabel(key: string): string {
  switch (key) {
    case "image":
      return "图片";
    case "video":
      return "视频";
    case "document":
      return "文档/其他";
    default:
      return key;
  }
}

export function PtiloDownloadStoragePanel(
  props: PtiloDownloadStoragePanelProps,
) {
  const theme = useVenireExpressiveTheme();
  const isNarrow = () => Boolean(props.isNarrow);
  const isMutating = () => Boolean(props.mutating);
  const snap = () => props.snapshot ?? null;
  const targets = () =>
    Object.entries(snap()?.androidMediaStoreTargets ?? {}).map(([k, v]) => ({
      key: k,
      label: formatMediaTargetLabel(k),
      value: v,
    }));
  const nomedia = () => props.nomediaEntries ?? [];

  return (
    <Card
      variant="filled"
      radius={22}
      containerColor={theme().scheme.surfaceContainerLow}
    >
      <View
        style={() => ({
          padding: isNarrow() ? 12 : 16,
          flexDirection: "column",
          gap: 12,
        })}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 10,
          }}
        >
          <View
            style={() => ({
              width: isNarrow() ? 32 : 36,
              height: isNarrow() ? 32 : 36,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.primaryContainer,
            })}
          >
            <DownloadGlyph
              name="storage"
              size={isNarrow() ? 18 : 20}
              color={() => theme().scheme.onPrimaryContainer}
            />
          </View>
          <View style={{ flex: 1, flexDirection: "column", gap: 2 }}>
            <Text
              style={() => ({
                fontSize: 16,
                fontWeight: "800",
                color: theme().scheme.onSurface,
              })}
            >
              可见下载域、多目录切换与相册可见性
            </Text>
            <Text
              style={() => ({
                fontSize: 12,
                lineHeight: 17,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              内部数据 (.freya/) 自动隐藏；可见下载支持多目录历史回溯与安全迁移
            </Text>
          </View>
          <Pressable
            disabled={() => Boolean(props.loading) || isMutating()}
            onPress={() => props.onRefresh?.()}
            style={() => ({
              width: 32,
              height: 32,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().scheme.surfaceContainerHigh,
              opacity: props.loading || isMutating() ? 0.5 : 1,
            })}
          >
            <DownloadGlyph
              name="retry"
              size={16}
              color={() => theme().scheme.onSurface}
            />
          </Pressable>
        </View>

        <Show when={() => Boolean(props.statusNotice)}>
          <View
            style={() => ({
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              backgroundColor: theme().scheme.secondaryContainer,
            })}
          >
            <Text
              style={() => ({
                fontSize: 12,
                fontWeight: "600",
                color: theme().scheme.onSecondaryContainer,
              })}
            >
              {props.statusNotice ?? ""}
            </Text>
          </View>
        </Show>

        <Show when={() => Boolean(props.error)}>
          <View
            style={() => ({
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              backgroundColor: theme().scheme.errorContainer,
            })}
          >
            <Text
              style={() => ({
                fontSize: 12,
                color: theme().scheme.onErrorContainer,
              })}
            >
              {props.error ?? ""}
            </Text>
          </View>
        </Show>

        <Show
          when={() => Boolean(props.loading) && snap() === null}
          fallback={
            <Show when={() => snap() !== null}>
              <View style={{ flexDirection: "column", gap: 14 }}>
                <View style={{ flexDirection: "column", gap: 6 }}>
                  <Text
                    style={() => ({
                      fontSize: 13,
                      fontWeight: "800",
                      color: theme().scheme.onSurface,
                    })}
                  >
                    下载交付模式
                  </Text>
                  <Text
                    style={() => ({
                      fontSize: 12,
                      lineHeight: 16,
                      color: theme().scheme.onSurfaceVariant,
                    })}
                  >
                    仅支持直落或单向发布，不做双向同步，系统相册删图不会删除应用内元数据记录。
                  </Text>
                  <View
                    style={() => ({
                      flexDirection: isNarrow() ? "column" : "row",
                      gap: 6,
                    })}
                  >
                    <View style={{ flex: 1 }}>
                      <SelectableOptionTile
                        selected={() => snap()?.deliveryMode === "directVisible"}
                        icon="image"
                        title="直落可见目录"
                        subtitle="文件直接保存到系统可见下载目录，文件管理器与相册立即可见"
                        disabled={isMutating}
                        onPress={() =>
                          props.onChangeDeliveryMode?.("directVisible")
                        }
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <SelectableOptionTile
                        selected={() =>
                          snap()?.deliveryMode === "privateWithOneWayPublish"
                        }
                        icon="open"
                        title="私有保存 + 单向发布"
                        subtitle="先写入应用私有空间，按需单向发布到可见目录，隔离外部误删"
                        disabled={isMutating}
                        onPress={() =>
                          props.onChangeDeliveryMode?.(
                            "privateWithOneWayPublish",
                          )
                        }
                      />
                    </View>
                  </View>
                </View>

                <Show
                  when={() => Boolean(props.isAndroid) || targets().length > 0}
                >
                  <View style={{ flexDirection: "column", gap: 6 }}>
                    <Text
                      style={() => ({
                        fontSize: 13,
                        fontWeight: "800",
                        color: theme().scheme.onSurface,
                      })}
                    >
                      Android MediaStore 落盘布局
                    </Text>
                    <View
                      style={() => ({
                        flexDirection: isNarrow() ? "column" : "row",
                        gap: 6,
                      })}
                    >
                      <View style={{ flex: 1 }}>
                        <SelectableOptionTile
                          selected={() => !snap()?.androidUnifiedDownloads}
                          icon="layers"
                          title="按类型分桶保存"
                          subtitle="图片进 Pictures、视频进 Movies、文档进 Download，贴合系统相册分类"
                          disabled={isMutating}
                          onPress={() => props.onChangeAndroidUnified?.(false)}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <SelectableOptionTile
                          selected={() => Boolean(snap()?.androidUnifiedDownloads)}
                          icon="storage"
                          title="统一落盘 (Download/Freya)"
                          subtitle="全部作品集中保存到 Download/Freya/ptilo，方便文件管理器统一查找与备份"
                          disabled={isMutating}
                          onPress={() => props.onChangeAndroidUnified?.(true)}
                        />
                      </View>
                    </View>
                    <Pressable
                      disabled={isMutating}
                      onPress={() => props.onCreateUnifiedDirectory?.()}
                      style={() => ({
                        alignSelf: isNarrow() ? "stretch" : "flex-start",
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 999,
                        backgroundColor: theme().scheme.secondaryContainer,
                        opacity: isMutating() ? 0.56 : 1,
                      })}
                    >
                      <DownloadGlyph
                        name="storage"
                        size={16}
                        color={() => theme().scheme.onSecondaryContainer}
                      />
                      <Text
                        style={() => ({
                          fontSize: 13,
                          fontWeight: "700",
                          color: theme().scheme.onSecondaryContainer,
                        })}
                      >
                        {isMutating()
                          ? "正在创建并检查…"
                          : "自动创建并检查统一下载目录"}
                      </Text>
                    </Pressable>
                    <Show when={() => targets().length > 0}>
                      <Show
                        when={isNarrow}
                        fallback={
                          <View
                            style={{
                              flexDirection: "row",
                              flexWrap: "wrap",
                              gap: 6,
                            }}
                          >
                            <Each of={targets} key={(entry) => entry.key}>
                              {(entry) => (
                                <Badge
                                  inline
                                  label={`${entry.key}: ${entry.value}`}
                                  containerColor={
                                    theme().scheme.surfaceContainerHigh
                                  }
                                  contentColor={theme().scheme.onSurfaceVariant}
                                />
                              )}
                            </Each>
                          </View>
                        }
                      >
                        <View
                          style={() => ({
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            borderRadius: 12,
                            backgroundColor: theme().scheme.surfaceContainerLow,
                            flexDirection: "column",
                            gap: 4,
                          })}
                        >
                          <Text
                            style={() => ({
                              fontSize: 11,
                              fontWeight: "700",
                              color: theme().scheme.onSurfaceVariant,
                            })}
                          >
                            当前 MediaStore 落盘目标
                          </Text>
                          <Each of={targets} key={(entry) => entry.key}>
                            {(entry) => (
                              <View
                                style={{
                                  flexDirection: "row",
                                  alignItems: "flex-start",
                                  gap: 6,
                                }}
                              >
                                <Text
                                  style={() => ({
                                    width: 60,
                                    fontSize: 11,
                                    fontWeight: "700",
                                    color: theme().scheme.primary,
                                  })}
                                >
                                  {entry.label}
                                </Text>
                                <Text
                                  style={() => ({
                                    flex: 1,
                                    fontSize: 12,
                                    color: theme().scheme.onSurface,
                                  })}
                                >
                                  {entry.value}
                                </Text>
                              </View>
                            )}
                          </Each>
                        </View>
                      </Show>
                    </Show>
                  </View>
                </Show>

                <View style={{ flexDirection: "column", gap: 6 }}>
                  <Text
                    style={() => ({
                      fontSize: 13,
                      fontWeight: "800",
                      color: theme().scheme.onSurface,
                    })}
                  >
                    已注册下载根目录（历史资产跨目录可读）
                  </Text>
                  <Each
                    of={() => snap()?.roots ?? []}
                    key={(root) => root.rootId}
                  >
                    {(root) => (
                      <DownloadRootItemTile
                        root={root}
                        isNarrow={isNarrow}
                        mutating={isMutating}
                        onActivate={props.onActivateRoot}
                        onVerifySaf={props.onVerifySaf}
                      />
                    )}
                  </Each>
                  <View
                    style={() => ({
                      flexDirection: isNarrow() ? "column" : "row",
                      flexWrap: "wrap",
                      gap: 8,
                    })}
                  >
                    <Show when={() => !props.isAndroid}>
                      <Pressable
                        disabled={isMutating}
                        onPress={() => props.onPickDesktopRoot?.()}
                        style={() => ({
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          borderRadius: 999,
                          backgroundColor: theme().scheme.secondaryContainer,
                          opacity: isMutating() ? 0.56 : 1,
                        })}
                      >
                        <DownloadGlyph
                          name="storage"
                          size={15}
                          color={() => theme().scheme.onSecondaryContainer}
                        />
                        <Text
                          style={() => ({
                            fontSize: 13,
                            fontWeight: "700",
                            color: theme().scheme.onSecondaryContainer,
                          })}
                        >
                          选择自定义目录
                        </Text>
                      </Pressable>
                    </Show>
                    <Show when={() => Boolean(props.isAndroid)}>
                      <Pressable
                        disabled={isMutating}
                        onPress={() => props.onPickSafRoot?.()}
                        style={() => ({
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          borderRadius: 999,
                          backgroundColor: theme().scheme.secondaryContainer,
                          opacity: isMutating() ? 0.56 : 1,
                        })}
                      >
                        <DownloadGlyph
                          name="open"
                          size={15}
                          color={() => theme().scheme.onSecondaryContainer}
                        />
                        <Text
                          style={() => ({
                            fontSize: 13,
                            fontWeight: "700",
                            color: theme().scheme.onSecondaryContainer,
                          })}
                        >
                          授权自定义 SAF 目录
                        </Text>
                      </Pressable>
                    </Show>
                    <Pressable
                      disabled={isMutating}
                      onPress={() => props.onOpenMigrationWizard?.()}
                      style={() => ({
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: theme().scheme.outlineVariant,
                        backgroundColor: theme().scheme.surfaceContainerLow,
                        opacity: isMutating() ? 0.56 : 1,
                      })}
                    >
                      <DownloadGlyph
                        name="open"
                        size={15}
                        color={() => theme().scheme.onSurface}
                      />
                      <Text
                        style={() => ({
                          fontSize: 13,
                          fontWeight: "700",
                          color: theme().scheme.onSurface,
                        })}
                      >
                        一键迁移旧下载目录
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <View style={{ flexDirection: "column", gap: 6 }}>
                  <Text
                    style={() => ({
                      fontSize: 13,
                      fontWeight: "800",
                      color: theme().scheme.onSurface,
                    })}
                  >
                    相册可见性与 .nomedia 巡检
                  </Text>
                  <Text
                    style={() => ({
                      fontSize: 12,
                      lineHeight: 16,
                      color: theme().scheme.onSurfaceVariant,
                    })}
                  >
                    内部数据/模型/词典/缓存目录永久锁定隐藏；下载根目录可自由切换是否在系统相册显示。
                  </Text>
                  <Each
                    of={nomedia}
                    key={(entry) => `${entry.role}:${entry.path}`}
                  >
                    {(entry) => (
                      <NomediaItemTile
                        entry={entry}
                        isNarrow={isNarrow}
                        mutating={isMutating}
                        onToggle={props.onToggleNomedia}
                      />
                    )}
                  </Each>
                </View>
              </View>
            </Show>
          }
        >
          <View
            style={{
              paddingVertical: 16,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={() => ({
                fontSize: 13,
                color: theme().scheme.onSurfaceVariant,
              })}
            >
              正在加载下载存储状态…
            </Text>
          </View>
        </Show>
      </View>
    </Card>
  );
}

export function Tree__PtiloDownloadStoragePanelState__openMigrationWizard(
  props: {
    readonly message?: string;
    readonly onOpen?: () => void;
    readonly onDismiss?: () => void;
  } = {},
) {
  const theme = useVenireExpressiveTheme();
  const visible = signal(true);
  return (
    <Show when={visible}>
      <View
        style={() => ({
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 12,
          backgroundColor: theme().scheme.inverseSurface,
        })}
      >
        <Text
          style={() => ({
            flex: 1,
            fontSize: 13,
            color: theme().scheme.inverseOnSurface,
          })}
        >
          {props.message ?? "请先准备可写入的下载根目录后再开始迁移。"}
        </Text>
        <Pressable
          onPress={() => {
            visible.set(false);
            props.onOpen?.();
            props.onDismiss?.();
          }}
          style={{ paddingHorizontal: 8, paddingVertical: 4 }}
        >
          <Text
            style={() => ({
              fontSize: 12,
              fontWeight: "700",
              color: theme().scheme.inversePrimary,
            })}
          >
            知道了
          </Text>
        </Pressable>
      </View>
    </Show>
  );
}

export function Tree__PtiloDownloadStoragePanelState_build(
  props: PtiloDownloadStoragePanelProps,
) {
  return <PtiloDownloadStoragePanel {...props} />;
}
