// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_panel.dart

import { signal, Text, View, type JSX } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import { DownloadGlyph } from "./DownloadGlyph";
import {
  DownloadRootItemTile,
  NomediaItemTile,
  SelectableOptionTile,
  type FreyaDownloadRootEntry,
  type FreyaNomediaEntry,
} from "./ptilo_download_storage_tiles";

export type FreyaDownloadDeliveryMode =
  | "direct_visible"
  | "private_with_one_way_publish";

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
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isNarrow = () => Boolean(props.isNarrow);
  const isMutating = () => Boolean(props.mutating);
  const isBusy = () => Boolean(props.loading) || isMutating();
  const snap = () => props.snapshot ?? null;
  const targets = () =>
    Object.entries(snap()?.androidMediaStoreTargets ?? {}).map(([k, v]) => ({
      key: k,
      label: formatMediaTargetLabel(k),
      value: v,
    }));
  const nomedia = () => props.nomediaEntries ?? [];
  const errorBg = () => theme().colors.error;
  const errorFg = () => theme().colors.onError;

  return (
    <Card
      variant="filled"
      radius={22}
      containerColor={theme().colors.surfaceContainerLow}
    >
      <View
        style={{
          padding: isNarrow() ? 12 : 16,
          flexDirection: "column",
          gap: 12,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 10,
          }}
        >
          <View
            style={{
              width: isNarrow() ? 32 : 36,
              height: isNarrow() ? 32 : 36,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().colors.primaryContainer,
            }}
          >
            <DownloadGlyph
              name="storage"
              size={isNarrow() ? 18 : 20}
              color={() => theme().colors.onPrimaryContainer}
            />
          </View>
          <View style={{ flex: 1, flexDirection: "column", gap: 2 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "800",
                color: theme().colors.onSurface,
              }}
            >
              可见下载域、多目录切换与相册可见性
            </Text>
            <Text
              style={{
                fontSize: 12,
                lineHeight: 17,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              内部数据 (.freya/) 自动隐藏；可见下载支持多目录历史回溯与安全迁移
            </Text>
          </View>
          <View
            role="button"
            accessibilityState={{ disabled: isBusy() }}
            onPress={() => {
              if (!isBusy()) props.onRefresh?.();
            }}
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme().colors.surfaceContainerHigh,
              opacity: isBusy() ? 0.5 : 1,
            }}
          >
            <DownloadGlyph
              name="retry"
              size={16}
              color={() => theme().colors.onSurface}
            />
          </View>
        </View>

        {props.statusNotice ? (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              backgroundColor: theme().colors.secondaryContainer,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: theme().colors.onSecondaryContainer,
              }}
            >
              {props.statusNotice}
            </Text>
          </View>
        ) : null}

        {props.error ? (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 10,
              backgroundColor: errorBg(),
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: errorFg(),
              }}
            >
              {props.error}
            </Text>
          </View>
        ) : null}

        {props.loading && snap() === null ? (
          <View
            style={{
              paddingVertical: 16,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontSize: 13,
                color: theme().colors.onSurfaceVariant,
              }}
            >
              正在加载下载存储状态…
            </Text>
          </View>
        ) : snap() !== null ? (
          <View style={{ flexDirection: "column", gap: 14 }}>
            <View style={{ flexDirection: "column", gap: 6 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: theme().colors.onSurface,
                }}
              >
                下载交付模式
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  color: theme().colors.onSurfaceVariant,
                }}
              >
                仅支持直落或单向发布，不做双向同步，系统相册删图不会删除应用内元数据记录。
              </Text>
              <View
                style={{
                  flexDirection: isNarrow() ? "column" : "row",
                  gap: 6,
                }}
              >
                <View style={{ flex: 1 }}>
                  <SelectableOptionTile
                    selected={() => snap()?.deliveryMode === "direct_visible"}
                    icon="image"
                    title="直落可见目录"
                    subtitle="文件直接保存到系统可见下载目录，文件管理器与相册立即可见"
                    disabled={isMutating}
                    onPress={() =>
                      props.onChangeDeliveryMode?.("direct_visible")
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <SelectableOptionTile
                    selected={() =>
                      snap()?.deliveryMode === "private_with_one_way_publish"
                    }
                    icon="open"
                    title="私有保存 + 单向发布"
                    subtitle="先写入应用私有空间，按需单向发布到可见目录，隔离外部误删"
                    disabled={isMutating}
                    onPress={() =>
                      props.onChangeDeliveryMode?.(
                        "private_with_one_way_publish",
                      )
                    }
                  />
                </View>
              </View>
            </View>

            {props.isAndroid || targets().length > 0 ? (
              <View style={{ flexDirection: "column", gap: 6 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "800",
                    color: theme().colors.onSurface,
                  }}
                >
                  Android MediaStore 落盘布局
                </Text>
                <View
                  style={{
                    flexDirection: isNarrow() ? "column" : "row",
                    gap: 6,
                  }}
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
                <View
                  role="button"
                  accessibilityState={{ disabled: isMutating() }}
                  onPress={() => {
                    if (!isMutating()) props.onCreateUnifiedDirectory?.();
                  }}
                  style={{
                    alignSelf: isNarrow() ? "stretch" : "flex-start",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 999,
                    backgroundColor: theme().colors.secondaryContainer,
                    opacity: isMutating() ? 0.56 : 1,
                  }}
                >
                  <DownloadGlyph
                    name="storage"
                    size={16}
                    color={() => theme().colors.onSecondaryContainer}
                  />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: theme().colors.onSecondaryContainer,
                    }}
                  >
                    {isMutating()
                      ? "正在创建并检查…"
                      : "自动创建并检查统一下载目录"}
                  </Text>
                </View>
                {targets().length > 0 ? (
                  isNarrow() ? (
                    <View
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        borderRadius: 12,
                        backgroundColor: theme().colors.surfaceContainerHigh,
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "700",
                          color: theme().colors.onSurfaceVariant,
                        }}
                      >
                        当前 MediaStore 落盘目标
                      </Text>
                      {targets().map((entry) => (
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "flex-start",
                            gap: 6,
                          }}
                        >
                          <Text
                            style={{
                              width: 60,
                              fontSize: 11,
                              fontWeight: "700",
                              color: theme().colors.primary,
                            }}
                          >
                            {entry.label}
                          </Text>
                          <Text
                            style={{
                              flex: 1,
                              fontSize: 12,
                              color: theme().colors.onSurface,
                            }}
                          >
                            {entry.value}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <View
                      style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        gap: 6,
                      }}
                    >
                      {targets().map((entry) => (
                        <Badge
                          inline
                          label={`${entry.key}: ${entry.value}`}
                          containerColor={theme().colors.surfaceContainerHigh}
                          contentColor={theme().colors.onSurfaceVariant}
                        />
                      ))}
                    </View>
                  )
                ) : null}
              </View>
            ) : null}

            <View style={{ flexDirection: "column", gap: 6 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: theme().colors.onSurface,
                }}
              >
                已注册下载根目录（历史资产跨目录可读）
              </Text>
              {(snap()?.roots ?? []).map((root) => (
                <DownloadRootItemTile
                  root={root}
                  isNarrow={isNarrow}
                  mutating={isMutating}
                  onActivate={props.onActivateRoot}
                  onVerifySaf={props.onVerifySaf}
                />
              ))}
              <View
                style={{
                  flexDirection: isNarrow() ? "column" : "row",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                {!props.isAndroid ? (
                  <View
                    role="button"
                    accessibilityState={{ disabled: isMutating() }}
                    onPress={() => {
                      if (!isMutating()) props.onPickDesktopRoot?.();
                    }}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 999,
                      backgroundColor: theme().colors.secondaryContainer,
                      opacity: isMutating() ? 0.56 : 1,
                    }}
                  >
                    <DownloadGlyph
                      name="storage"
                      size={15}
                      color={() => theme().colors.onSecondaryContainer}
                    />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: theme().colors.onSecondaryContainer,
                      }}
                    >
                      选择自定义目录
                    </Text>
                  </View>
                ) : null}
                {props.isAndroid ? (
                  <View
                    role="button"
                    accessibilityState={{ disabled: isMutating() }}
                    onPress={() => {
                      if (!isMutating()) props.onPickSafRoot?.();
                    }}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 999,
                      backgroundColor: theme().colors.secondaryContainer,
                      opacity: isMutating() ? 0.56 : 1,
                    }}
                  >
                    <DownloadGlyph
                      name="open"
                      size={15}
                      color={() => theme().colors.onSecondaryContainer}
                    />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: theme().colors.onSecondaryContainer,
                      }}
                    >
                      授权自定义 SAF 目录
                    </Text>
                  </View>
                ) : null}
                <View
                  role="button"
                  accessibilityState={{ disabled: isMutating() }}
                  onPress={() => {
                    if (!isMutating()) props.onOpenMigrationWizard?.();
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: theme().colors.outlineVariant,
                    backgroundColor: theme().colors.surfaceContainerLow,
                    opacity: isMutating() ? 0.56 : 1,
                  }}
                >
                  <DownloadGlyph
                    name="open"
                    size={15}
                    color={() => theme().colors.onSurface}
                  />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: theme().colors.onSurface,
                    }}
                  >
                    一键迁移旧下载目录
                  </Text>
                </View>
              </View>
            </View>

            <View style={{ flexDirection: "column", gap: 6 }}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: theme().colors.onSurface,
                }}
              >
                相册可见性与 .nomedia 巡检
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  color: theme().colors.onSurfaceVariant,
                }}
              >
                内部数据/模型/词典/缓存目录永久锁定隐藏；下载根目录可自由切换是否在系统相册显示。
              </Text>
              {nomedia().map((entry) => (
                <NomediaItemTile
                  entry={entry}
                  isNarrow={isNarrow}
                  mutating={isMutating}
                  onToggle={props.onToggleNomedia}
                />
              ))}
            </View>
          </View>
        ) : null}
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
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const visible = signal(true);
  const inverseSurface = () => theme().colors.onSurface;

  return (
    <View>
      {visible() ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: inverseSurface(),
          }}
        >
          <Text
            style={{
              flex: 1,
              fontSize: 13,
              color: theme().colors.inverseOnSurface,
            }}
          >
            {props.message ?? "请先准备可写入的下载根目录后再开始迁移。"}
          </Text>
          <View
            role="button"
            onPress={() => {
              visible.set(false);
              props.onOpen?.();
              props.onDismiss?.();
            }}
            style={{ paddingHorizontal: 8, paddingVertical: 4 }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: theme().colors.primaryContainer,
              }}
            >
              知道了
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function Tree__PtiloDownloadStoragePanelState_build(
  props: PtiloDownloadStoragePanelProps,
): JSX.Element {
  return <PtiloDownloadStoragePanel {...props} />;
}
