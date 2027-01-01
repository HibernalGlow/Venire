// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_page_badge.dart
// and flutter/packages/venire_design_system/lib/src/ui/venire_page_badge.dart.
// Preserves legacy `Tree_PtiloPageBadge_build` export while exposing typed `PtiloPageBadge`.

import { View } from "nsh";
import { Icon, Shape, type ColorRole, type MaterialShape } from "nsh-m3";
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

export type PtiloPageBadgeAccentFamily =
  | "blue"
  | "cyan"
  | "red"
  | "violet"
  | "yellow"
  | "green";

export type PtiloPageBadgeFamily =
  | "primary"
  | "secondary"
  | "tertiary"
  | "neutral";

export interface PtiloPageBadgeMeta {
  readonly icon: string;
  readonly shape: MaterialShape;
  readonly accentFamily: PtiloPageBadgeAccentFamily;
  readonly family: PtiloPageBadgeFamily;
  readonly radiusRatio: number;
  readonly label: string;
}

const PAGE_BADGE_MAP: Readonly<Record<string, PtiloPageBadgeMeta>> = {
  telegram: { icon: PUBLIC, shape: "clover4Leaf", accentFamily: "blue", family: "primary", radiusRatio: 0.34, label: "Telegram" },
  recommend: { icon: EXPLORE, shape: "sunny", accentFamily: "blue", family: "primary", radiusRatio: 0.5, label: "推荐" },
  archiveHome: { icon: EXPLORE, shape: "sunny", accentFamily: "blue", family: "primary", radiusRatio: 0.5, label: "归档首页" },
  booruHome: { icon: EXPLORE, shape: "sunny", accentFamily: "blue", family: "primary", radiusRatio: 0.5, label: "图站首页" },
  discover: { icon: AUTO_AWESOME, shape: "clover4Leaf", accentFamily: "red", family: "tertiary", radiusRatio: 0.34, label: "发现" },
  ranking: { icon: STAR, shape: "gem", accentFamily: "yellow", family: "secondary", radiusRatio: 0.28, label: "排行榜" },
  following: { icon: LAYERS, shape: "slanted", accentFamily: "cyan", family: "primary", radiusRatio: 0.3, label: "关注" },
  archiveFollowing: { icon: LAYERS, shape: "slanted", accentFamily: "cyan", family: "primary", radiusRatio: 0.3, label: "关注归档" },
  search: { icon: SEARCH, shape: "puffyDiamond", accentFamily: "yellow", family: "secondary", radiusRatio: 0.38, label: "搜索" },
  library: { icon: FAVORITE, shape: "flower", accentFamily: "violet", family: "tertiary", radiusRatio: 0.42, label: "收藏库" },
  keep: { icon: HISTORY, shape: "cookie4Sided", accentFamily: "green", family: "secondary", radiusRatio: 0.28, label: "暂存" },
  watchLater: { icon: SCHEDULE, shape: "cookie9Sided", accentFamily: "yellow", family: "secondary", radiusRatio: 0.4, label: "稍后看" },
  quickReview: { icon: PLAY_ARROW, shape: "softBurst", accentFamily: "red", family: "tertiary", radiusRatio: 0.45, label: "快阅" },
  stats: { icon: APPS, shape: "pentagon", accentFamily: "cyan", family: "primary", radiusRatio: 0.32, label: "统计" },
  me: { icon: PERSON, shape: "arch", accentFamily: "violet", family: "tertiary", radiusRatio: 0.46, label: "我的" },
  downloads: { icon: DOWNLOAD, shape: "puffy", accentFamily: "green", family: "secondary", radiusRatio: 0.36, label: "下载" },
  settings: { icon: SETTINGS, shape: "cookie6Sided", accentFamily: "blue", family: "primary", radiusRatio: 0.36, label: "设置" },
  browser: { icon: PUBLIC, shape: "oval", accentFamily: "cyan", family: "primary", radiusRatio: 0.5, label: "浏览器" },
};

export function resolvePtiloPageBadgeMeta(pageId: string): PtiloPageBadgeMeta {
  return (
    PAGE_BADGE_MAP[pageId] ?? {
      icon: EXPLORE,
      shape: "sunny",
      accentFamily: "blue",
      family: "primary",
      radiusRatio: 0.35,
      label: pageId || "页面",
    }
  );
}

interface ExpressiveBadgeRoles {
  readonly face: ColorRole;
  readonly ink: ColorRole;
  readonly underlay: ColorRole;
}

function resolveExpressiveRoles(family: PtiloPageBadgeAccentFamily): ExpressiveBadgeRoles {
  switch (family) {
    case "blue":
    case "cyan":
      return { face: "primary", ink: "onPrimary", underlay: "tertiaryContainer" };
    case "red":
    case "violet":
      return { face: "tertiary", ink: "onTertiary", underlay: "primaryContainer" };
    default:
      return { face: "secondary", ink: "onSecondary", underlay: "primaryContainer" };
  }
}

export interface PtiloPageBadgeProps {
  readonly pageId?: string;
  readonly size?: number;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export function PtiloPageBadge(props: PtiloPageBadgeProps) {
  const size = () => Math.max(16, props.size ?? 26);
  const meta = () => resolvePtiloPageBadgeMeta(props.pageId ?? "recommend");
  const roles = () => resolveExpressiveRoles(meta().accentFamily);
  const underlaySize = () => Math.max(12, Math.round(size() * 0.8));
  const faceSize = () => Math.max(14, Math.round(size() * 0.88));
  const iconSize = () => Math.max(11, Math.round(size() * 0.5));

  return (
    <View
      testID={props.testID ?? `ptilo-page-badge-${props.pageId ?? "default"}`}
      accessibilityLabel={props.accessibilityLabel ?? meta().label}
      style={{
        position: "relative",
        width: size(),
        height: size(),
        flexShrink: 0,
      }}
    >
      <View style={{ position: "absolute", top: 0, left: 0 }}>
        <Shape
          shape="circle"
          size={underlaySize()}
          containerColor={roles().underlay}
        />
      </View>
      <View style={{ position: "absolute", right: 0, bottom: 0 }}>
        <Shape
          shape={meta().shape}
          size={faceSize()}
          containerColor={roles().face}
          contentColor={roles().ink}
        >
          <Icon
            source={meta().icon}
            size={iconSize()}
            color={roles().ink}
          />
        </Shape>
      </View>
    </View>
  );
}

export function Tree_PtiloPageBadge_build(props: PtiloPageBadgeProps = {}) {
  return <PtiloPageBadge {...props} />;
}
