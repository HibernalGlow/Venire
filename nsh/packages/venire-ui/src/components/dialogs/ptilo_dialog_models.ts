/**
 * Pure models, tag menu builders, and single-fire/focus-restore contracts for
 * NSH AST Group F (`dialogs/`).
 *
 * Grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart`
 * - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_mirror_filter_dialog.dart`
 * - `flutter/packages/venire_design_system/lib/src/venire_more_menu.dart`
 */

export type PtiloDialogIconName =
  | "translate_rounded"
  | "star_rounded"
  | "star_outline_rounded"
  | "block_rounded"
  | "check_circle_outline_rounded"
  | "search_rounded"
  | "check_box_rounded"
  | "check_box_outline_blank_rounded"
  | "content_copy_rounded"
  | "link_rounded"
  | "check_rounded"
  | "close_rounded"
  | "delete_outline_rounded";

export interface PtiloTagActionMenuItemSpec {
  readonly id: string;
  readonly label: string;
  readonly icon?: PtiloDialogIconName;
  readonly subtitle?: string;
  readonly detail?: string;
  readonly checked?: boolean;
  readonly danger?: boolean;
  readonly dividerBefore?: boolean;
  readonly sectionTitle?: string;
  readonly disabled?: boolean;
  readonly onSelect?: (tag: string) => void;
}

export interface PtiloTagActionMenuOptions {
  readonly tag: string;
  readonly isFavorite: boolean;
  readonly isMuted: boolean;
  readonly isSelected: boolean;
  readonly canViewMeaning?: boolean;
  readonly canToggleFavorite?: boolean;
  readonly canToggleMute?: boolean;
  readonly canSearch?: boolean;
  readonly canSelect?: boolean;
  readonly canCopy?: boolean;
  readonly canCopyLink?: boolean;
  readonly copyLinkLabel?: string;
  readonly items?: readonly PtiloTagActionMenuItemSpec[];
  readonly extraItems?: readonly PtiloTagActionMenuItemSpec[];
}

export type VenireTagTapAction =
  | "toggleSelection"
  | "openMenu"
  | "directTap"
  | "none";

export function cleanTagName(raw: string): string {
  return raw.trim().replace(/^#+/, "").trim();
}

/**
 * Default tag link builder grounded in `ptilo_tag_action_menu.dart` (`pixiv`).
 * Non-Pixiv sites should supply a custom `buildCopyUrl(cleanTag, siteId)` prop.
 */
export function defaultTagCopyUrl(
  rawTag: string,
  siteId?: string,
): string | null {
  const clean = cleanTagName(rawTag);
  if (!clean) return null;
  const site = (siteId ?? "pixiv").trim().toLowerCase();
  if (site === "pixiv") {
    return `https://www.pixiv.net/tags/${encodeURIComponent(clean)}`;
  }
  return null;
}

export function resolveTagTapAction(opts: {
  readonly multiSelectMode?: boolean;
  readonly hasToggleSelection?: boolean;
  readonly openMenuOnTap?: boolean;
  readonly hasDirectTap?: boolean;
}): VenireTagTapAction {
  if (opts.multiSelectMode && opts.hasToggleSelection) {
    return "toggleSelection";
  }
  if (opts.openMenuOnTap) {
    return "openMenu";
  }
  if (opts.hasDirectTap) {
    return "directTap";
  }
  return "none";
}

/**
 * 1:1 port of `PtiloContextMenuGuard` (`ptilo_tag_action_menu.dart#L11-L24`).
 * Prevents nested tag context menus from bubbling/re-entering parent card menus.
 */
export function createVenireContextMenuGuard() {
  let opening = false;
  return {
    isOpening: () => opening,
    acquire(): (() => void) | null {
      if (opening) return null;
      opening = true;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        opening = false;
      };
    },
    runExclusive<T>(action: () => T): T | null {
      if (opening) return null;
      opening = true;
      try {
        return action();
      } finally {
        opening = false;
      }
    },
    async runExclusiveAsync<T>(action: () => Promise<T>): Promise<T | null> {
      if (opening) return null;
      opening = true;
      try {
        return await action();
      } finally {
        opening = false;
      }
    },
  };
}

export const VenireContextMenuGuard = createVenireContextMenuGuard();

/**
 * 1:1 port of the `VenireMoreMenuItem` list built in
 * `PtiloTagMenuRegion._showTagMenu` (`ptilo_tag_action_menu.dart`).
 */
export function buildPtiloTagActionMenuItems(
  opts: PtiloTagActionMenuOptions,
): readonly PtiloTagActionMenuItemSpec[] {
  const items: PtiloTagActionMenuItemSpec[] = [];

  if (opts.canViewMeaning !== false) {
    items.push({
      id: "ptilo_tag_menu_meaning",
      icon: "translate_rounded",
      label: "查看标签释义",
    });
  }
  if (opts.canToggleFavorite !== false) {
    items.push({
      id: "ptilo_tag_menu_favorite",
      icon: opts.isFavorite ? "star_rounded" : "star_outline_rounded",
      label: opts.isFavorite ? "取消收藏标签" : "收藏标签",
      checked: opts.isFavorite,
    });
  }
  if (opts.canToggleMute !== false) {
    items.push({
      id: "ptilo_tag_menu_mute",
      icon: opts.isMuted ? "check_circle_outline_rounded" : "block_rounded",
      label: opts.isMuted ? "取消屏蔽标签" : "屏蔽此标签",
      danger: !opts.isMuted,
    });
  }
  if (opts.canSearch !== false) {
    items.push({
      id: "ptilo_tag_menu_search",
      icon: "search_rounded",
      label: "搜索此标签",
    });
  }
  if (opts.canSelect !== false) {
    items.push({
      id: "ptilo_tag_menu_select",
      icon: opts.isSelected
        ? "check_box_rounded"
        : "check_box_outline_blank_rounded",
      label: opts.isSelected ? "取消选中" : "选中标签",
      checked: opts.isSelected,
    });
  }
  if (opts.canCopy !== false) {
    items.push({
      id: "ptilo_tag_menu_copy",
      icon: "content_copy_rounded",
      label: "复制标签",
      dividerBefore: true,
    });
  }
  if (opts.canCopyLink === true) {
    items.push({
      id: "ptilo_tag_menu_copy_link",
      icon: "link_rounded",
      label: opts.copyLinkLabel ?? "复制标签链接",
    });
  }
  return items;
}

/**
 * Resolves the final menu item list supporting full custom replacement (`items`)
 * or appending custom items (`extraItems`) to the default builder output.
 */
export function resolveTagMenuItems(
  opts: PtiloTagActionMenuOptions,
): readonly PtiloTagActionMenuItemSpec[] {
  if (opts.items) {
    return opts.items;
  }
  const base = buildPtiloTagActionMenuItems(opts);
  if (opts.extraItems && opts.extraItems.length > 0) {
    return [...base, ...opts.extraItems];
  }
  return base;
}

/**
 * Pure single-fire submission guard for dialog confirm/cancel lifecycles.
 * Ensures confirm fires at most once per open session and cancel never submits.
 */
export interface PtiloDialogSubmitGuard {
  readonly isSettled: () => boolean;
  readonly outcome: () => "pending" | "confirmed" | "cancelled";
  readonly confirmOnce: (
    onConfirm: () => void,
    onRestoreFocus?: () => void,
  ) => boolean;
  readonly cancelOnce: (
    onCancel?: () => void,
    onRestoreFocus?: () => void,
  ) => boolean;
  readonly reset: () => void;
}

export function createPtiloDialogSubmitGuard(): PtiloDialogSubmitGuard {
  let state: "pending" | "confirmed" | "cancelled" = "pending";
  return {
    isSettled: () => state !== "pending",
    outcome: () => state,
    confirmOnce(onConfirm, onRestoreFocus) {
      if (state !== "pending") return false;
      state = "confirmed";
      onConfirm();
      onRestoreFocus?.();
      return true;
    },
    cancelOnce(onCancel, onRestoreFocus) {
      if (state !== "pending") return false;
      state = "cancelled";
      onCancel?.();
      onRestoreFocus?.();
      return true;
    },
    reset() {
      state = "pending";
    },
  };
}
