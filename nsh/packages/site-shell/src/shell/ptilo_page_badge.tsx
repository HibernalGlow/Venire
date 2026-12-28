// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_page_badge.dart (R44).
// Preserves legacy `Tree_PtiloPageBadge_build` export while exposing typed `PtiloPageBadge`.

import { View } from "nsh";
import { Icon } from "nsh-m3";
import {
  APPS,
  AUTO_AWESOME,
  DOWNLOAD,
  EXPLORE,
  FAVORITE,
  HISTORY,
  LAYERS,
  PERSON,
  PLAY_ARROW,
  PUBLIC,
  SCHEDULE,
  SEARCH,
  SETTINGS,
  STAR,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export type PtiloPageBadgeFamily =
  | "primary"
  | "secondary"
  | "tertiary"
  | "neutral";

export interface PtiloPageBadgeMeta {
  readonly icon: string;
  readonly family: PtiloPageBadgeFamily;
  readonly radiusRatio: number;
  readonly label: string;
}

const PAGE_BADGE_MAP: Readonly<Record<string, PtiloPageBadgeMeta>> = {
  telegram: { icon: PUBLIC, family: "tertiary", radiusRatio: 0.34, label: "Telegram" },
  recommend: { icon: EXPLORE, family: "primary", radiusRatio: 0.5, label: "推荐" },
  archiveHome: { icon: EXPLORE, family: "primary", radiusRatio: 0.5, label: "归档首页" },
  booruHome: { icon: EXPLORE, family: "primary", radiusRatio: 0.5, label: "图站首页" },
  discover: { icon: AUTO_AWESOME, family: "secondary", radiusRatio: 0.34, label: "发现" },
  ranking: { icon: STAR, family: "tertiary", radiusRatio: 0.28, label: "排行榜" },
  following: { icon: LAYERS, family: "primary", radiusRatio: 0.3, label: "关注" },
  archiveFollowing: { icon: LAYERS, family: "primary", radiusRatio: 0.3, label: "关注归档" },
  search: { icon: SEARCH, family: "secondary", radiusRatio: 0.38, label: "搜索" },
  library: { icon: FAVORITE, family: "tertiary", radiusRatio: 0.42, label: "收藏库" },
  keep: { icon: HISTORY, family: "secondary", radiusRatio: 0.28, label: "暂存" },
  watchLater: { icon: SCHEDULE, family: "tertiary", radiusRatio: 0.4, label: "稍后看" },
  quickReview: { icon: PLAY_ARROW, family: "primary", radiusRatio: 0.45, label: "快阅" },
  stats: { icon: APPS, family: "secondary", radiusRatio: 0.32, label: "统计" },
  me: { icon: PERSON, family: "primary", radiusRatio: 0.46, label: "我的" },
  downloads: { icon: DOWNLOAD, family: "secondary", radiusRatio: 0.36, label: "下载" },
  settings: { icon: SETTINGS, family: "neutral", radiusRatio: 0.36, label: "设置" },
  browser: { icon: PUBLIC, family: "tertiary", radiusRatio: 0.5, label: "浏览器" },
};

export function resolvePtiloPageBadgeMeta(pageId: string): PtiloPageBadgeMeta {
  return (
    PAGE_BADGE_MAP[pageId] ?? {
      icon: EXPLORE,
      family: "primary",
      radiusRatio: 0.35,
      label: pageId || "页面",
    }
  );
}

export interface PtiloPageBadgeProps {
  readonly pageId?: string;
  readonly size?: number;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export function PtiloPageBadge(props: PtiloPageBadgeProps) {
  const theme = useVenireExpressiveTheme();
  const size = () => Math.max(16, props.size ?? 26);
  const meta = () => resolvePtiloPageBadgeMeta(props.pageId ?? "recommend");
  const containerBg = () => {
    const c = theme().colors;
    switch (meta().family) {
      case "primary":
        return c.primaryContainer;
      case "secondary":
        return c.secondaryContainer;
      case "tertiary":
        return c.tertiaryContainer;
      default:
        return c.surfaceContainerHigh;
    }
  };
  const iconRole = () => {
    switch (meta().family) {
      case "primary":
        return "onPrimaryContainer" as const;
      case "secondary":
        return "onSecondaryContainer" as const;
      case "tertiary":
        return "onTertiaryContainer" as const;
      default:
        return "onSurfaceVariant" as const;
    }
  };

  return (
    <View
      testID={props.testID ?? `ptilo-page-badge-${props.pageId ?? "default"}`}
      accessibilityLabel={props.accessibilityLabel ?? meta().label}
      style={{
        width: size(),
        height: size(),
        borderRadius: Math.round(size() * meta().radiusRatio),
        backgroundColor: containerBg(),
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Icon
        source={meta().icon}
        size={Math.max(12, Math.round(size() * 0.58))}
        color={iconRole()}
      />
    </View>
  );
}

export function Tree_PtiloPageBadge_build(props: PtiloPageBadgeProps = {}) {
  return <PtiloPageBadge {...props} />;
}
