/**
 * Platform-agnostic Venire (Rossi + Ptilo) Workbench entry stub.
 *
 * Mounted inside `nsh/hosts/desktop-gpui` via `nsh-platform-gpui`'s `AppView`
 * (Apache Maka pattern) and reusable across standalone NSH hosts.
 */

import type { VenireThemeMode } from '../../packages/venire-ui/src';
import type { SiteTabState, SplitLaneState } from '../../packages/site-shell/src/types';
import type { ReaderShellState } from '../../packages/reader-kit/src/posture';

export interface VenireWorkbenchBootstrap {
  readonly themeMode: VenireThemeMode;
  readonly skwirPanelMode: 'rail' | 'panel' | 'fullscreen';
  readonly tabs: readonly SiteTabState[];
  readonly splitLane: SplitLaneState;
  readonly reader: ReaderShellState;
}

export const INITIAL_WORKBENCH_STATE: VenireWorkbenchBootstrap = {
  themeMode: 'calm_m3e',
  skwirPanelMode: 'panel',
  tabs: [
    {
      tabUid: 'tab-agg-default',
      kind: 'aggregated_search',
      title: '聚合 · 全部',
      siteIds: ['pixiv', 'danbooru', 'breeze.copymanga', 'breeze.jmcomic'],
      aggregatedLayout: 'grouped_lanes',
      scrollOffsetY: 0,
    },
  ],
  splitLane: {
    primaryTabUid: 'tab-agg-default',
    secondaryTabUid: null,
  },
  reader: {
    posture: 'docked',
    inspectorOpen: true,
    activeInspectorTab: 'details',
    activeSession: null,
  },
};
