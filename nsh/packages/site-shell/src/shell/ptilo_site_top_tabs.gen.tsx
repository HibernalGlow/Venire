// Hand-rewritten NSH TSX component from vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart (R44).
// Preserves legacy `Tree_*` exports while exposing typed tab spec builders & `PtiloSiteTopBarTitle`.

import { Text, View } from "nsh";
import { Badge } from "nsh-m3";
import {
  APPS,
  AUTO_AWESOME,
  FAVORITE,
  PUBLIC,
  SCHEDULE,
  STAR,
} from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { PtiloPageBadge } from "./ptilo_page_badge.gen";

export interface PtiloHeaderTabOption {
  readonly id: string;
  readonly value: string;
  readonly label: string;
  readonly icon: string;
  readonly popularRange?: "day" | "week" | "month";
  readonly sort?: string;
  readonly usesRankingLayout?: boolean;
}

export const DEFAULT_SITE_HOME_TABS: readonly PtiloHeaderTabOption[] = [
  { id: "latest", value: "latest", label: "最新", icon: SCHEDULE, sort: "date_desc" },
  { id: "day", value: "day", label: "日榜", icon: STAR, popularRange: "day", usesRankingLayout: true },
  { id: "week", value: "week", label: "周榜", icon: STAR, popularRange: "week", usesRankingLayout: true },
  { id: "month", value: "month", label: "月榜", icon: STAR, popularRange: "month", usesRankingLayout: true },
  { id: "random", value: "random", label: "随机", icon: AUTO_AWESOME, sort: "random" },
];

export function formatPtiloCreatorServiceLabel(serviceId: string): string {
  switch (serviceId.trim().toLowerCase()) {
    case "all":
      return "全部";
    case "fanbox":
      return "Fanbox";
    case "patreon":
      return "Patreon";
    case "fantia":
      return "Fantia";
    case "gumroad":
      return "Gumroad";
    case "subscribestar":
      return "SubscribeStar";
    case "boosty":
      return "Boosty";
    case "afdian":
      return "爱发电";
    case "discord":
      return "Discord";
    default: {
      const s = serviceId.trim();
      return s ? s[0].toUpperCase() + s.slice(1) : s;
    }
  }
}

export function buildPtiloSiteHomeTabOptions(
  specs: readonly PtiloHeaderTabOption[] = DEFAULT_SITE_HOME_TABS,
  maxTabs = 5,
): readonly PtiloHeaderTabOption[] | null {
  const sliced = specs.slice(0, Math.max(1, maxTabs));
  return sliced.length <= 1 ? null : sliced;
}

export function buildPtiloCreatorServiceTabOptions(
  rawServices: readonly string[],
): readonly PtiloHeaderTabOption[] | null {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const raw of rawServices) {
    const id = raw.trim().toLowerCase();
    if (id && !seen.has(id)) {
      seen.add(id);
      normalized.push(id);
    }
  }
  if (normalized.length < 2) return null;
  normalized.sort();
  const keys = ["all", ...normalized.slice(0, 4)];
  return keys.map((service) => ({
    id: `ptilo_creators_service_${service}`,
    value: service,
    label: formatPtiloCreatorServiceLabel(service),
    icon: service === "all" ? APPS : service === "patreon" ? FAVORITE : PUBLIC,
  }));
}

export interface PtiloSiteTopBarTitleProps {
  readonly pageId?: string;
  readonly title?: string;
  readonly badgeLabel?: string | null;
  readonly testID?: string;
}

export function PtiloSiteTopBarTitle(props: PtiloSiteTopBarTitleProps) {
  const theme = useVenireExpressiveTheme();
  const pageId = () => props.pageId ?? "recommend";
  const title = () => props.title ?? "站点首页";

  return (
    <View
      testID={props.testID ?? `ptilo-site-top-title-${pageId()}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        minWidth: 0,
        flexShrink: 1,
      }}
    >
      <PtiloPageBadge pageId={pageId()} size={26} />
      <Text
        style={{
          fontSize: 18,
          lineHeight: 24,
          fontWeight: "800",
          color: theme().colors.onSurface,
          textOverflow: "ellipsis",
          flexShrink: 1,
          minWidth: 0,
        }}
      >
        {title()}
      </Text>
      {props.badgeLabel ? <Badge label={props.badgeLabel} /> : null}
    </View>
  );
}

export function Tree_buildPtiloSiteHomeTabOptions(
  props: { readonly specs?: readonly PtiloHeaderTabOption[]; readonly maxTabs?: number } = {},
) {
  return buildPtiloSiteHomeTabOptions(props.specs, props.maxTabs);
}

export function Tree_buildPtiloCreatorServiceTabOptions(
  props: { readonly services?: readonly string[] } = {},
) {
  return buildPtiloCreatorServiceTabOptions(props.services ?? []);
}

export function Tree_PtiloSiteTopBarTitle_build(props: PtiloSiteTopBarTitleProps = {}) {
  return <PtiloSiteTopBarTitle {...props} />;
}
