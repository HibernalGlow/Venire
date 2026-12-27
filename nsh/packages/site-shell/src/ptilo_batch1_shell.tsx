/**
 * Batch 1 Ptilo -> NSH framework-first shell scaffolds.
 *
 * Grounded in `nsh/migration/ir/ptilo_batch1_ir.json`.
 * - Imports tokens/UI strictly via `@venire/ui` (never direct `nsh-ui`).
 * - Desktop-first: BottomSheet sources (e.g. `PtiloSearchSourceScopeSheet`)
 *   are adapted to Anchored Popovers (`VENIRE_DESKTOP_FEEL.bottomSheetDisallowed`).
 * - Backend data is delegated entirely to `PtiloBridgeClient`.
 */

import { VENIRE_DESKTOP_FEEL, type VenireThemeMode } from '../../venire-ui/src';
import type {
  AggregatedLayoutMode,
  SiteArchetype,
  SiteDescriptor,
  SiteTabState,
} from './types';
import type { PtiloBridgeClient } from './ptilo_bridge_client';

export interface PtiloSiteMatrixPopoverProps {
  readonly open: boolean;
  readonly sites: readonly SiteDescriptor[];
  readonly onOpenSiteTab: (site: SiteDescriptor) => void;
  readonly onClose: () => void;
}

export interface PtiloSearchScopePopoverProps {
  readonly open: boolean;
  readonly sites: readonly SiteDescriptor[];
  readonly selectedSiteIds: readonly string[];
  readonly onToggleSiteId: (siteId: string) => void;
  readonly onClose: () => void;
}

export interface PtiloDiscoverShellProps {
  readonly tab: SiteTabState;
  readonly themeMode: VenireThemeMode;
  readonly bridge: PtiloBridgeClient;
  readonly onOpenWork: (workId: string) => void;
}

export interface PtiloSearchShellProps {
  readonly tab: SiteTabState;
  readonly layout: AggregatedLayoutMode;
  readonly bridge: PtiloBridgeClient;
  readonly onChangeLayout: (layout: AggregatedLayoutMode) => void;
  readonly onOpenWork: (workId: string) => void;
}

export const PTILO_ARCHETYPE_ORDER: readonly SiteArchetype[] = [
  'pixiv',
  'creator_archive',
  'booru',
  'comic',
  'social',
  'custom_multi',
] as const;

export function groupSitesByArchetype(
  sites: readonly SiteDescriptor[],
): Record<SiteArchetype, SiteDescriptor[]> {
  const grouped: Record<SiteArchetype, SiteDescriptor[]> = {
    pixiv: [],
    creator_archive: [],
    booru: [],
    comic: [],
    social: [],
    custom_multi: [],
  };
  for (const site of sites) {
    grouped[site.archetype].push(site);
  }
  return grouped;
}

/**
 * Framework-level descriptor for Batch 1 Ptilo surfaces.
 * Concrete NSH JSX nodes will bind to `@venire/ui` wrapped `nsh-ui` primitives
 * once NSH 0.11 + `nsh add nsh-ui` is initialized (OpenSpec Task 1.2).
 */
export const PTILO_BATCH1_SHELL_CONTRACT = {
  desktopFeel: VENIRE_DESKTOP_FEEL,
  archetypeOrder: PTILO_ARCHETYPE_ORDER,
  surfaces: [
    'PtiloSiteMatrixPopover',
    'PtiloSearchScopePopover',
    'PtiloSiteHomeLane',
    'PtiloDiscoverShell',
    'PtiloSearchShell',
  ],
} as const;
