/**
 * Extracted presentational tiles and pure helpers for `PtiloMePage.tsx`.
 * Keeps `PtiloMePage.tsx` strictly <= 1000 lines while reusing
 * `components/me/me_card_helpers.ts` semantic helpers.
 */

import { Text, View } from "nsh";
import { Icon, Shape, type ColorOverrides } from "nsh-m3";
import {
  ARROW_BACK as CHEVRON_LEFT,
  BOOKMARK,
  CHEVRON_RIGHT,
  EXPLORE as LANGUAGE,
  LAYERS as FOLDER,
  MORE_HORIZ,
  PERSON,
  REFRESH as SHUFFLE,
  REFRESH as SWAP_HORIZ,
  SCHEDULE,
  SCHEDULE as HISTORY,
  SETTINGS,
  TUNE,
} from "nsh-m3/icons/rounded";
import {
  useVenireExpressiveTheme,
  type VenireResolvedColors,
} from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireSuperellipseSurface } from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import {
  resolveMeFallbackGradients,
  type MeColorScheme,
  type MeLibraryPreviewItem,
  type MeThemePalette,
  type MeWidgetPlacement,
  type PtiloDownloadTaskSummary,
  type PtiloMeAccountProfile,
} from "../../packages/venire-ui/src/components/me";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { PtiloMeAccountSummaryLike, PtiloMeArtworkLike } from "./PtiloMePage";

export const DISCONNECTED_PROFILE: PtiloMeAccountProfile = {
  get displayName() { return tr("me.signed_out_account"); },
  authenticated: false,
  authState: "unauthenticated",
  avatarInitial: "?",
};

export const EXPIRED_PROFILE: PtiloMeAccountProfile = {
  get displayName() { return tr("me.session_expired"); },
  authenticated: false,
  authState: "expired",
  avatarInitial: "!",
};

export const BACKEND_UNINITIALIZED_PROFILE: PtiloMeAccountProfile = {
  get displayName() { return tr("me.offline_mode"); },
  authenticated: false,
  authState: "backendUninitialized",
  avatarInitial: "—",
};

export const LOADING_PROFILE: PtiloMeAccountProfile = {
  get displayName() { return tr("me.syncing_account"); },
  get handle() { return tr("me.reading_auth_status"); },
  authenticated: false,
  avatarInitial: "…",
};

export const EMPTY_DOWNLOAD_TASKS: readonly PtiloDownloadTaskSummary[] = [];

/** Typed `nsh-m3/icons/rounded` URI constants passed to `nsh-m3` `<Icon>`. */
export const ME_ICON_SVG = {
  person: PERSON,
  history: HISTORY,
  settings: SETTINGS,
  similarity: SWAP_HORIZ,
  bookmark: BOOKMARK,
  keep: FOLDER,
  watchLater: SCHEDULE,
  chevronLeft: CHEVRON_LEFT,
  chevronRight: CHEVRON_RIGHT,
  language: LANGUAGE,
  moreHoriz: MORE_HORIZ,
  shuffle: SHUFFLE,
  tune: TUNE,
} as const;

export function meSchemeFromResolvedColors(
  colors: VenireResolvedColors,
  isDark: boolean,
): MeColorScheme {
  return {
    surface: colors.surface,
    surfaceContainerLow: colors.surfaceContainerLow,
    surfaceContainer: colors.surfaceContainer,
    surfaceContainerHigh: colors.surfaceContainerHigh,
    surfaceContainerHighest: colors.surfaceContainerHighest,
    outlineVariant: colors.outlineVariant,
    primary: colors.primary,
    onPrimary: colors.onPrimary,
    primaryContainer: colors.primaryContainer,
    onPrimaryContainer: colors.onPrimaryContainer,
    secondary: colors.secondary,
    onSecondary: colors.onSecondary,
    secondaryContainer: colors.secondaryContainer,
    onSecondaryContainer: colors.onSecondaryContainer,
    tertiary: colors.tertiary,
    onTertiary: colors.onTertiary,
    tertiaryContainer: colors.tertiaryContainer,
    onTertiaryContainer: colors.onTertiaryContainer,
    onSurface: colors.onSurface,
    onSurfaceVariant: colors.onSurfaceVariant,
    error: colors.error,
    errorContainer: isDark ? colors.surfaceContainerHighest : colors.secondaryContainer,
    onErrorContainer: colors.error,
  };
}

export function toM3ColorOverrides(scheme: MeColorScheme, dark: boolean): ColorOverrides {
  return {
    surface: scheme.surface,
    surfaceContainerLow: scheme.surfaceContainerLow,
    surfaceContainer: scheme.surfaceContainer,
    surfaceContainerHigh: scheme.surfaceContainerHigh,
    surfaceContainerHighest: scheme.surfaceContainerHighest,
    outlineVariant: scheme.outlineVariant,
    primary: scheme.primary,
    onPrimary: scheme.onPrimary,
    primaryContainer: scheme.primaryContainer,
    onPrimaryContainer: scheme.onPrimaryContainer,
    secondary: scheme.secondary,
    onSecondary: scheme.onSecondary,
    secondaryContainer: scheme.secondaryContainer,
    onSecondaryContainer: scheme.onSecondaryContainer,
    tertiary: scheme.tertiary,
    onTertiary: scheme.onTertiary,
    tertiaryContainer: scheme.tertiaryContainer,
    onTertiaryContainer: scheme.onTertiaryContainer,
    onSurface: scheme.onSurface,
    onSurfaceVariant: scheme.onSurfaceVariant,
    error: scheme.error,
  };
}

export interface ProfileFromAccountOptions {
  readonly authenticated?: boolean;
  readonly backendReady?: boolean;
  readonly sessionExpired?: boolean;
}

export function profileFromAccount(
  account: PtiloMeAccountSummaryLike | null | undefined,
  loading: boolean,
  options?: ProfileFromAccountOptions,
): PtiloMeAccountProfile {
  if (options?.backendReady === false) {
    return BACKEND_UNINITIALIZED_PROFILE;
  }
  if (loading && !account) {
    return LOADING_PROFILE;
  }
  const isExpired =
    options?.sessionExpired === true ||
    (options?.authenticated === false && Boolean(account));
  if (isExpired) {
    if (!account) {
      return EXPIRED_PROFILE;
    }
    const name = account.userName || account.userAccount || EXPIRED_PROFILE.displayName;
    return {
      displayName: name,
      handle: account.userAccount || undefined,
      userId: account.userId > 0 ? String(account.userId) : undefined,
      authenticated: false,
      authState: "expired",
      avatarInitial: Array.from(name.trim())[0]?.toUpperCase() ?? "!",
    };
  }
  if (options?.authenticated === false) {
    return DISCONNECTED_PROFILE;
  }
  if (!account) {
    return options?.authenticated === true
      ? {
          displayName: tr("me.pixiv_user_fallback"),
          authenticated: true,
          authState: "authenticated",
          avatarInitial: "U",
        }
      : DISCONNECTED_PROFILE;
  }
  const name = account.userName || account.userAccount || tr("me.pixiv_user_fallback");
  return {
    displayName: name,
    handle: account.userAccount || undefined,
    userId: account.userId > 0 ? String(account.userId) : undefined,
    authenticated: true,
    authState: "authenticated",
    avatarInitial: Array.from(name.trim())[0]?.toUpperCase() ?? "U",
  };
}

export function toPreviewItems(
  artworks: readonly PtiloMeArtworkLike[] | undefined,
  scheme: MeColorScheme,
): readonly MeLibraryPreviewItem[] | undefined {
  if (!artworks) return undefined;
  const gradients = resolveMeFallbackGradients(scheme);
  return artworks.slice(0, 6).map((art, idx) => {
    const [top, bottom] = gradients[idx % gradients.length];
    const resolvedCover =
      typeof art.cover === "string" && art.cover.trim().length > 0
        ? art.cover.trim()
        : art.previewUrl?.trim() || undefined;
    return {
      id: art.id,
      title: art.title,
      top,
      bottom,
      coverUrl: resolvedCover,
    };
  });
}

export function findPlacement(
  list: readonly MeWidgetPlacement[],
  id: string,
): MeWidgetPlacement {
  return (
    list.find((p) => p.id === id) ?? {
      id,
      cols: 1,
      rows: 1,
      customHeightDp: 118,
      surfaceStyle: "card",
      chromeMode: "ambient",
      shapeToken: "cookie4Sided",
      visible: true,
    }
  );
}

export function computeProgressPct(
  explicitPct: number | undefined,
  tasks: readonly PtiloDownloadTaskSummary[],
): number {
  if (explicitPct !== undefined) {
    return Math.max(0, Math.min(100, Math.round(explicitPct)));
  }
  if (tasks.length === 0) return 0;
  const total = tasks.reduce((acc, task) => acc + Math.max(0, Math.min(1, task.progress)), 0);
  return Math.round((total / tasks.length) * 100);
}

interface QuickActionTileProps {
  readonly testID: string;
  readonly label: string;
  readonly kind: "history" | "similarity" | "settings";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly palette?: () => MeThemePalette;
  readonly usePrimaryContainer?: boolean;
  readonly disconnected?: boolean;
  readonly onPress?: () => void;
}

export function MeQuickActionTile(props: QuickActionTileProps) {
  const theme = useVenireExpressiveTheme();
  const s = () => theme().colors;
  const badgeSize = () => (props.isPhone() ? 32 : 34);
  const iconSource = () =>
    props.kind === "history"
      ? ME_ICON_SVG.history
      : props.kind === "settings"
        ? ME_ICON_SVG.settings
        : ME_ICON_SVG.similarity;
  const actionA11yLabel = () => {
    if (props.disconnected) return tr("me.action_disconnected_a11y", { label: props.label });
    if (!props.onPress) return tr("me.action_unavailable_a11y", { label: props.label });
    return props.label;
  };

  return (
    <VenireSuperellipseSurface
      radius={24}
      fillColor={s().surfaceContainerLow}
      borderWidth={0}
      style={{ flex: 1, opacity: props.disconnected ? 0.72 : 1 }}
    >
      <View
        testID={props.testID}
        accessibilityLabel={actionA11yLabel()}
        role="button"
        onPress={props.onPress}
        class="flex-1 flex-row items-center"
        style={{
          gap: 10,
          paddingHorizontal: props.isPhone() ? 12 : 16,
          paddingVertical: props.isPhone() ? 11 : 14,
        }}
      >
        <Shape
          shape="clover4Leaf"
          size={badgeSize()}
          containerColor={
            props.usePrimaryContainer ? "primaryContainer" : "secondaryContainer"
          }
          contentColor={
            props.usePrimaryContainer
              ? "onPrimaryContainer"
              : "onSecondaryContainer"
          }
        >
          <Icon
            source={iconSource()}
            size={16}
            color={
              props.usePrimaryContainer
                ? "onPrimaryContainer"
                : "onSecondaryContainer"
            }
          />
        </Shape>
        <View class="flex-1 flex-col" style={{ minWidth: 0 }}>
          <Text
            class="font-bold truncate"
            style={{
              fontSize: props.isPhone() ? 13.5 : 14,
              lineHeight: 18,
              color: s().onSurface,
            }}
          >
            {props.label}
          </Text>
        </View>
        <Icon
          source={ME_ICON_SVG.chevronRight}
          size={17}
          color="onSurfaceVariant"
        />
      </View>
    </VenireSuperellipseSurface>
  );
}

interface DirectEntryProps {
  readonly testID: string;
  readonly label: string;
  readonly displayCount: string;
  readonly tone: "primary" | "secondary" | "tertiary" | "muted";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly palette?: () => MeThemePalette;
  readonly onPress?: () => void;
}

export function MeDirectEntryTile(props: DirectEntryProps) {
  const theme = useVenireExpressiveTheme();
  const s = () => theme().colors;
  const containerRole = () => {
    switch (props.tone) {
      case "primary":
        return "primaryContainer" as const;
      case "secondary":
        return "secondaryContainer" as const;
      case "tertiary":
        return "tertiaryContainer" as const;
      default:
        return "surfaceContainerHighest" as const;
    }
  };
  const contentRole = () => {
    switch (props.tone) {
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
  const iconSource = () => {
    switch (props.tone) {
      case "primary":
        return ME_ICON_SVG.bookmark;
      case "secondary":
        return ME_ICON_SVG.keep;
      case "tertiary":
        return ME_ICON_SVG.watchLater;
      default:
        return ME_ICON_SVG.history;
    }
  };
  const size = () => (props.isPhone() ? 32 : 34);
  const entryA11yLabel = () => {
    if (props.displayCount === "…") return tr("me.entry_loading_a11y", { label: props.label });
    if (props.displayCount === "—") return tr("me.entry_empty_a11y", { label: props.label });
    return tr("me.entry_count_a11y", { label: props.label, count: props.displayCount });
  };

  return (
    <VenireSuperellipseSurface
      radius={18}
      fillColor={s().surfaceContainerHigh}
      borderWidth={0}
      style={{ flex: 1 }}
    >
      <View
        testID={props.testID}
        accessibilityLabel={entryA11yLabel()}
        role="button"
        onPress={props.onPress}
        class="flex-1 flex-row items-center"
        style={{
          gap: 10,
          paddingHorizontal: props.isPhone() ? 12 : 14,
          paddingVertical: props.isPhone() ? 10 : 12,
        }}
      >
        <Shape
          shape="cookie4Sided"
          size={size()}
          containerColor={containerRole()}
          contentColor={contentRole()}
        >
          <Icon source={iconSource()} size={props.isPhone() ? 16 : 17} color={contentRole()} />
        </Shape>
        <View class="flex-1 flex-col gap-[2px]" style={{ minWidth: 0 }}>
          <Text
            class="font-bold truncate"
            style={{
              fontSize: props.isPhone() ? 13.5 : 14,
              lineHeight: 18,
              color: s().onSurface,
            }}
          >
            {props.label}
          </Text>
          <Text
            class="font-semibold"
            style={{
              fontSize: 12,
              lineHeight: 15,
              color: s().onSurfaceVariant,
            }}
          >
            {props.displayCount}
          </Text>
        </View>
      </View>
    </VenireSuperellipseSurface>
  );
}

