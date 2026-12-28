// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_active_site_scope.dart
import { context, Text, View, type JSX } from "nsh";
import { Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export type PtiloSiteArchetype = "pixiv" | "booru" | "creatorArchive" | "multiSource";

export interface PtiloActiveSiteContextValue {
  readonly workspaceId: string;
  readonly sourceId: string;
  readonly engine: string;
  readonly displayName: string;
  readonly isMultiSource: boolean;
  readonly archetype: PtiloSiteArchetype;
  readonly baseUrl: string;
  readonly hasCredentials: boolean;
  readonly accentColor?: string;
}

export const PIXIV_DEFAULT_SITE_CONTEXT: PtiloActiveSiteContextValue = {
  workspaceId: "ptilo",
  sourceId: "pixiv",
  engine: "pixiv",
  displayName: "Pixiv",
  isMultiSource: false,
  archetype: "pixiv",
  baseUrl: "https://www.pixiv.net",
  hasCredentials: false,
};

export function normalizePtiloActiveSourceKey(raw: string | null | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

export function isPtiloSiteContextExternal(site: PtiloActiveSiteContextValue): boolean {
  return !site.isMultiSource && (site.archetype === "creatorArchive" || site.archetype === "booru");
}

export function matchesPtiloSourceId(
  site: PtiloActiveSiteContextValue,
  rawSourceId: string | null | undefined,
): boolean {
  if (site.isMultiSource) return true;
  const target = normalizePtiloActiveSourceKey(rawSourceId);
  const current = normalizePtiloActiveSourceKey(site.sourceId);
  if (!target) return site.archetype === "pixiv";
  return target === current;
}

export const PtiloActiveSiteContext = context<PtiloActiveSiteContextValue | null>(null);

export interface PtiloActiveSiteScopeProps {
  readonly site: PtiloActiveSiteContextValue;
  readonly children?: JSX.Element;
}

export function PtiloActiveSiteScope(props: PtiloActiveSiteScopeProps) {
  return (
    <PtiloActiveSiteContext.Provider value={props.site}>
      {props.children}
    </PtiloActiveSiteContext.Provider>
  );
}

export function usePtiloActiveSiteScope(): PtiloActiveSiteContextValue | null {
  return PtiloActiveSiteContext();
}

export interface TreeActiveSiteScopeProps {
  readonly site?: PtiloActiveSiteContextValue | null;
  readonly children?: JSX.Element;
}

export function Tree_PtiloActiveSiteScope_maybeOf(props: TreeActiveSiteScopeProps = {}) {
  const resolved = props.site !== undefined ? props.site : usePtiloActiveSiteScope();
  if (!resolved) return <>{props.children}</>;
  return <PtiloActiveSiteScope site={resolved}>{props.children}</PtiloActiveSiteScope>;
}

export interface PtiloSiteScopeLockPillProps {
  readonly siteName?: string;
  readonly locked?: boolean;
  readonly onToggle?: () => void;
}

export function Tree_PtiloSiteScopeLockPill_build(props: PtiloSiteScopeLockPillProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const inherited = usePtiloActiveSiteScope();
  const locked = Boolean(props.locked ?? true);
  const name = props.siteName ?? inherited?.displayName ?? "当前站点";
  const label = locked ? `仅看 ${name}` : "全部站点";

  return (
    <View testID="ptilo-site-scope-lock-pill" class="flex-row items-center">
      <Chip
        variant="filter"
        selected={locked}
        label={label}
        accessibilityLabel={locked ? `取消锁定站点：${name}` : `仅显示站点：${name}`}
        onPress={props.onToggle}
      />
      {!props.onToggle ? (
        <Text style={{ fontSize: 10, color: themeState().colors.onSurfaceVariant, marginLeft: 4 }}>
          {locked ? "已锁定" : "未锁定"}
        </Text>
      ) : null}
    </View>
  );
}
