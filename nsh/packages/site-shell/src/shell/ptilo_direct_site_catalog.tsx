// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
import { Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export const PTILO_DIRECT_SITE_PREFIX = "site:";

export type PtiloDirectSiteCategory = "creator" | "booru" | "illustration" | "other";

export interface PtiloDirectSiteEntry {
  readonly id: string;
  readonly canonicalKey: string;
  readonly displayName: string;
  readonly category: PtiloDirectSiteCategory;
  readonly subtitle?: string;
  readonly badgeText?: string;
  readonly accentColor?: string;
  readonly pinned?: boolean;
  readonly active?: boolean;
  readonly authenticated?: boolean;
}

export interface PtiloDirectSiteSidebarItem {
  readonly id: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle: string;
  readonly badgeText: string;
  readonly accentColor?: string;
  readonly pinned: boolean;
}

export function normalizePtiloSiteKey(raw: string | null | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

export function ptiloDirectSiteTargetId(canonicalKey: string): string {
  return `${PTILO_DIRECT_SITE_PREFIX}${normalizePtiloSiteKey(canonicalKey)}`;
}

function initialsForSite(name: string, fallbackKey: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, "");
  if (cleaned.length >= 2) return cleaned.slice(0, 2).toUpperCase();
  if (cleaned.length > 0) return cleaned.toUpperCase();
  const keyClean = fallbackKey.replace(/[^A-Za-z0-9]/g, "");
  if (keyClean.length >= 2) return keyClean.slice(0, 2).toUpperCase();
  return "ST";
}

export function ptiloDirectSiteEntryToSidebarItem(
  entry: PtiloDirectSiteEntry,
): PtiloDirectSiteSidebarItem {
  const defaultBadge =
    entry.category === "creator"
      ? "创作者"
      : entry.category === "booru"
        ? "Booru"
        : entry.category === "illustration"
          ? "插画"
          : "站点";
  return {
    id: entry.id.startsWith(PTILO_DIRECT_SITE_PREFIX)
      ? entry.id
      : ptiloDirectSiteTargetId(entry.canonicalKey),
    name: entry.displayName,
    iconText: initialsForSite(entry.displayName, entry.canonicalKey),
    subtitle: entry.subtitle ?? entry.canonicalKey,
    badgeText: entry.badgeText ?? defaultBadge,
    accentColor: entry.accentColor,
    pinned: Boolean(entry.pinned),
  };
}

export interface TreeDirectSiteSidebarItemProps {
  readonly entry?: PtiloDirectSiteEntry;
  readonly selected?: boolean;
  readonly onSelect?: (entry: PtiloDirectSiteEntry) => void;
}

export function Tree_PtiloDirectSiteEntry_toSidebarItem(props: TreeDirectSiteSidebarItemProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const entry = props.entry;
  if (!entry) return null;
  const item = ptiloDirectSiteEntryToSidebarItem(entry);
  const selected = Boolean(props.selected ?? entry.active);

  return (
    <Card
      testID={`direct-site-item-${entry.canonicalKey}`}
      variant={selected ? "filled" : "outlined"}
      shape="large"
      containerColor={selected ? "secondaryContainer" : "surfaceContainerLow"}
    >
      <View
        role="button"
        accessibilityLabel={`切换到站点：${item.name}`}
        onPress={() => props.onSelect?.(entry)}
        class="flex-row items-center justify-between"
        style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 10, cursor: "pointer" }}
      >
        <View class="flex-row items-center" style={{ gap: 8, flex: 1, minWidth: 0 }}>
          <View
            style={{
              width: 26,
              height: 26,
              borderRadius: 9,
              backgroundColor: item.accentColor ?? themeState().colors.primaryContainer,
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "800",
                color: themeState().colors.onPrimaryContainer,
              }}
            >
              {item.iconText}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: selected ? "800" : "600",
                color: selected
                  ? themeState().colors.onSecondaryContainer
                  : themeState().colors.onSurface,
                textOverflow: "ellipsis",
              }}
            >
              {item.name}
            </Text>
            <Text
              style={{
                fontSize: 10.5,
                color: themeState().colors.onSurfaceVariant,
                textOverflow: "ellipsis",
              }}
            >
              {item.subtitle}
            </Text>
          </View>
        </View>
        <Badge
          inline={true}
          label={item.badgeText}
          containerColor={selected ? "primaryContainer" : "surfaceContainerHighest"}
          contentColor={selected ? "onPrimaryContainer" : "onSurfaceVariant"}
        />
      </View>
    </Card>
  );
}
