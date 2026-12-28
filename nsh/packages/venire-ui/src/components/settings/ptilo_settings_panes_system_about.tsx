/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_system_about.dart`.
 *
 * Download and About panes for Ptilo system settings.
 */

import { Text, View, type JSX } from "nsh";
import { Button, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface AboutLinkItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly onPress?: () => void;
}

export interface PtiloAboutStageProps {
  readonly version?: string;
  readonly links?: readonly AboutLinkItem[];
  readonly onCopyVersion?: () => void;
  readonly onOpenLicense?: () => void;
}

export function Tree__PtiloSystemDownloadAboutPanes__buildDownloadPane(
  props: { readonly title?: string; readonly subtitle?: string } = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 6,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: theme().colors.onSurface }}>
        {props.title ?? "下载与存储"}
      </Text>
      <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
        {props.subtitle ?? "目录、命名模板与并发线程设置"}
      </Text>
    </View>
  );
}

export function Tree__PtiloSystemDownloadAboutPanes__buildAboutPane(
  props: PtiloAboutStageProps = {},
): JSX.Element {
  return <Tree__PtiloAboutStageState_build {...props} />;
}

export function Tree__PtiloAboutStageState_build(
  props: PtiloAboutStageProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const links = props.links ?? [
    { id: "repo", title: "源代码仓库", subtitle: "查看更新日志与开源协议" },
    { id: "docs", title: "使用文档", subtitle: "常见问题与迁移说明" },
  ];

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 14,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <View style={{ rowGap: 2, flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: theme().colors.onSurface }}>
            Ptilo
          </Text>
          <Text style={{ fontSize: 12, color: theme().colors.onSurfaceVariant }}>
            {props.version ?? "Venire NSH Edition"}
          </Text>
        </View>
        <Button variant="tonal" size="extraSmall" shape="round" onPress={props.onCopyVersion}>
          复制版本
        </Button>
      </View>

      <Divider />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {links.map((item) => (
          <View
            key={item.id}
            role="button"
            onPress={item.onPress}
            style={{
              flex: 1,
              minWidth: 180,
              padding: 12,
              borderRadius: 14,
              backgroundColor: theme().colors.surfaceContainerHigh,
              rowGap: 2,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: theme().colors.onSurface }}>
              {item.title}
            </Text>
            <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
              {item.subtitle}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row", justifyContent: "flex-start" }}>
        <Button variant="tonal" size="extraSmall" shape="round" onPress={props.onOpenLicense}>
          GNU GPL v3.0
        </Button>
      </View>
    </View>
  );
}
