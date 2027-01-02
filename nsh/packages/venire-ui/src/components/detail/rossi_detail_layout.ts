/** Display preferences only. The Rossi page and bubble engines retain navigation ownership. */
export interface RossiDetailLayout {
  readonly fullscreen: boolean;
  readonly previewPercent: number;
  readonly tagsFirst: boolean;
  readonly showLikeAction?: boolean;
  readonly showCommentAction?: boolean;
  readonly showLocalCollectAction?: boolean;
  readonly showCloudCollectAction?: boolean;
}

export const ROSSI_DETAIL_DEFAULTS: RossiDetailLayout = {
  fullscreen: false,
  previewPercent: 28,
  tagsFirst: false,
  showLikeAction: true,
  showCommentAction: true,
  showLocalCollectAction: true,
  showCloudCollectAction: true,
};
export const ROSSI_PREVIEW_MIN = 15;
export const ROSSI_PREVIEW_MAX = 60;

export interface RossiDetailLayouts {
  read: (pluginId: string) => RossiDetailLayout;
  independent: (pluginId: string) => boolean;
  setIndependent: (pluginId: string, enabled: boolean) => Promise<void>;
  update: (pluginId: string, patch: Partial<RossiDetailLayout>) => Promise<void>;
}

export function previewPercent(value: number): number {
  return Number.isFinite(value)
    ? Math.min(ROSSI_PREVIEW_MAX, Math.max(ROSSI_PREVIEW_MIN, Math.round(value)))
    : ROSSI_DETAIL_DEFAULTS.previewPercent;
}

/** Include the thumbnail rail in the chosen budget. Keep the toolbar and a
 * scrollable row reachable in short windows even at the largest preference. */
export function rossiPreviewHeight(height: number, strip: number, percent: number): number {
  const budget = Math.round(height * previewPercent(percent) / 100);
  return Math.max(60, Math.min(height - 145, budget) - strip);
}
