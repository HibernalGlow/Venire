// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_local_site_picker.dart
import { Scroll, signal, Text, View, type JSX } from "nsh";
import { Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloActiveSiteScope,
  usePtiloActiveSiteScope,
  type PtiloActiveSiteContextValue,
} from "./ptilo_active_site_scope.gen";

export const PTILO_COMBINED_SITE_ID = "all_prisma";

export interface PtiloSiteMenuOption {
  readonly id: string;
  readonly label: string;
  readonly isCombined?: boolean;
}

export const DEFAULT_LOCAL_SITE_OPTIONS: readonly PtiloSiteMenuOption[] = [
  { id: "pixiv", label: "Pixiv" },
];

export interface PtiloSiteMenuProps {
  readonly options?: readonly PtiloSiteMenuOption[];
  readonly value?: string;
  readonly includeCombined?: boolean;
  readonly combinedLabel?: string;
  readonly onChanged?: (siteId: string) => void;
}

export function Tree_PtiloSiteMenu_build(props: PtiloSiteMenuProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const baseOptions = () => props.options ?? DEFAULT_LOCAL_SITE_OPTIONS;
  const allOptions = (): readonly PtiloSiteMenuOption[] => {
    const base = baseOptions();
    if (!props.includeCombined) return base;
    if (base.some((o) => o.id === PTILO_COMBINED_SITE_ID)) return base;
    return [
      {
        id: PTILO_COMBINED_SITE_ID,
        label: props.combinedLabel ?? "聚合多源",
        isCombined: true,
      },
      ...base,
    ];
  };
  const selectedId = () => props.value ?? allOptions()[0]?.id ?? "pixiv";

  return (
    <View testID="ptilo-site-menu" class="flex-col" style={{ gap: 6 }}>
      <Scroll horizontal={true}>
        <View class="flex-row items-center" style={{ gap: 6 }}>
          {allOptions().map((opt) => {
            const active = opt.id === selectedId();
            return (
              <Chip
                testID={`site-menu-chip-${opt.id}`}
                variant="filter"
                selected={active}
                label={opt.label}
                accessibilityLabel={`选择站点：${opt.label}`}
                onPress={() => props.onChanged?.(opt.id)}
              />
            );
          })}
        </View>
      </Scroll>
      {allOptions().length === 0 ? (
        <Text style={{ fontSize: 12, color: themeState().colors.onSurfaceVariant }}>
          暂无可选站点
        </Text>
      ) : null}
    </View>
  );
}

export interface PtiloLocalSitePickerProps {
  readonly options?: readonly PtiloSiteMenuOption[];
  readonly initialSiteId?: string;
  readonly includeCombined?: boolean;
  readonly onSiteChange?: (siteId: string) => void;
  readonly children?: JSX.Element;
}

export function Tree__PtiloLocalSitePickerState_build(props: PtiloLocalSitePickerProps = {}) {
  const inherited = usePtiloActiveSiteScope();
  const localOverride = signal<string | null>(null);

  const resolvedId = () =>
    localOverride() ??
    props.initialSiteId ??
    (inherited?.isMultiSource ? PTILO_COMBINED_SITE_ID : (inherited?.sourceId ?? "pixiv"));

  const resolvedSite = (): PtiloActiveSiteContextValue => {
    const id = resolvedId();
    const combined = id === PTILO_COMBINED_SITE_ID;
    const match = (props.options ?? DEFAULT_LOCAL_SITE_OPTIONS).find((o) => o.id === id);
    return {
      workspaceId: inherited?.workspaceId ?? "ptilo",
      sourceId: id,
      engine: id,
      displayName: combined ? "聚合多源" : (match?.label ?? id),
      isMultiSource: combined,
      archetype: combined ? "multiSource" : id === "pixiv" ? "pixiv" : "booru",
      baseUrl: combined ? "" : id === "pixiv" ? "https://www.pixiv.net" : "",
      hasCredentials: id === "pixiv" ? Boolean(inherited?.hasCredentials) : false,
    };
  };

  return (
    <PtiloActiveSiteScope site={resolvedSite()}>
      <View testID="ptilo-local-site-picker" class="flex-col" style={{ gap: 10 }}>
        <Tree_PtiloSiteMenu_build
          options={props.options}
          value={resolvedId()}
          includeCombined={props.includeCombined ?? true}
          onChanged={(siteId) => {
            localOverride.set(siteId);
            props.onSiteChange?.(siteId);
          }}
        />
        {props.children}
      </View>
    </PtiloActiveSiteScope>
  );
}
