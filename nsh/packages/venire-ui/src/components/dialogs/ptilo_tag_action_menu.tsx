// vendor/ptilo/flutter/lib/features/dialogs/ptilo_tag_action_menu.dart
// Generic customizable tag action menu reusing nsh-m3 Menu/MenuItem and VenireContextMenuGuard (NSH-118).

import { Clipboard, Text, View, signal, type JSX } from "nsh";
import { Menu, MenuDivider, MenuItem } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import {
  VenireContextMenuGuard,
  cleanTagName,
  defaultTagCopyUrl,
  resolveTagMenuItems,
  resolveTagTapAction,
  type PtiloDialogIconName,
  type PtiloTagActionMenuItemSpec,
} from "./ptilo_dialog_models";

function mapDialogIconToGlyph(icon?: PtiloDialogIconName): VenireGlyphName | null {
  switch (icon) {
    case "translate_rounded":
      return "translate";
    case "star_rounded":
    case "star_outline_rounded":
      return "star";
    case "block_rounded":
      return "block";
    case "check_circle_outline_rounded":
      return "checkCircle";
    case "search_rounded":
      return "search";
    case "check_box_rounded":
      return "checkBox";
    case "check_box_outline_blank_rounded":
      return "cropSquare";
    case "content_copy_rounded":
      return "copy";
    case "link_rounded":
      return "link";
    case "check_rounded":
      return "check";
    case "close_rounded":
      return "close";
    case "delete_outline_rounded":
      return "delete";
    default:
      return null;
  }
}

export {
  createVenireContextMenuGuard,
  VenireContextMenuGuard,
  cleanTagName,
  defaultTagCopyUrl,
  resolveTagMenuItems,
  resolveTagTapAction,
  type PtiloTagActionMenuItemSpec,
} from "./ptilo_dialog_models";

export interface VenireTagActionMenuTriggerContext {
  readonly cleanTag: string;
  readonly menuOpen: () => boolean;
  readonly openMenu: () => void;
  readonly closeMenu: () => void;
}

export interface VenireTagActionMenuProps {
  readonly tag: string;
  readonly zhLabel?: string;
  readonly siteId?: string;
  readonly isFavorite?: boolean;
  readonly isMuted?: boolean;
  readonly isSelected?: boolean;
  readonly isStarred?: boolean;
  readonly isBlocked?: boolean;
  readonly multiSelectMode?: boolean;
  readonly openMenuOnTap?: boolean;
  readonly disabled?: boolean;
  readonly copyLinkLabel?: string;
  readonly buildCopyUrl?: (cleanTag: string, siteId?: string) => string | null;
  readonly items?: readonly PtiloTagActionMenuItemSpec[];
  readonly extraItems?: readonly PtiloTagActionMenuItemSpec[];
  readonly children?: JSX.Element;
  readonly renderTrigger?: (ctx: VenireTagActionMenuTriggerContext) => JSX.Element;
  readonly onTapDirect?: (tag: string) => void;
  readonly onShowMeaning?: (tag: string) => void;
  readonly onInspectMeaning?: (tag: string) => void;
  readonly onToggleFavorite?: (tag: string) => void;
  readonly onToggleStar?: (tag: string) => void;
  readonly onToggleMute?: (tag: string) => void;
  readonly onToggleBlock?: (tag: string) => void;
  readonly onSearchTag?: (tag: string) => void;
  readonly onToggleSelection?: (tag: string) => void;
  readonly onToggleSelect?: (tag: string) => void;
  readonly onCopyTag?: (tag: string) => void;
  readonly onCopyLink?: (url: string, tag: string) => void;
  readonly onCopyPixivLink?: (tag: string) => void;
  readonly onCopiedFeedback?: (message: string) => void;
  readonly onSelectItem?: (item: PtiloTagActionMenuItemSpec, tag: string) => void;
}

export type PtiloTagMenuRegionProps = VenireTagActionMenuProps;

export function VenireTagActionMenu(props: VenireTagActionMenuProps) {
  const theme = useVenireExpressiveTheme();
  const menuOpen = signal(false);

  let releaseGuard: (() => void) | null = null;
  const cleanTag = () => cleanTagName(props.tag);
  const isFav = () => Boolean(props.isFavorite ?? props.isStarred);
  const isMuted = () => Boolean(props.isMuted ?? props.isBlocked);
  const handleMeaning = () => props.onInspectMeaning ?? props.onShowMeaning;
  const handleFavorite = () => props.onToggleFavorite ?? props.onToggleStar;
  const handleMute = () => props.onToggleMute ?? props.onToggleBlock;
  const handleSelect = () => props.onToggleSelection ?? props.onToggleSelect;

  const copyUrl = (): string | null => {
    const clean = cleanTag();
    if (!clean) return null;
    if (props.buildCopyUrl) {
      return props.buildCopyUrl(clean, props.siteId);
    }
    return defaultTagCopyUrl(clean, props.siteId);
  };

  const openMenu = () => {
    if (props.disabled || !cleanTag() || menuOpen()) return;
    const release = VenireContextMenuGuard.acquire();
    if (!release) return;
    releaseGuard = release;
    menuOpen.set(true);
  };

  const closeMenu = () => {
    menuOpen.set(false);
    const release = releaseGuard;
    releaseGuard = null;
    release?.();
  };

  const handleOpenChange = (e: { open: boolean; reason?: string }) => {
    if (!e.open) {
      closeMenu();
      return;
    }
    if (props.disabled) {
      closeMenu();
      return;
    }
    const clean = cleanTag();
    if (!clean) {
      closeMenu();
      return;
    }
    if (e.reason === "triggerPress") {
      const action = resolveTagTapAction({
        multiSelectMode: props.multiSelectMode,
        hasToggleSelection: Boolean(handleSelect()),
        openMenuOnTap: props.openMenuOnTap ?? true,
        hasDirectTap: Boolean(props.onTapDirect),
      });
      if (action === "toggleSelection") {
        handleSelect()?.(clean);
        closeMenu();
        return;
      }
      if (action === "directTap") {
        props.onTapDirect?.(clean);
        closeMenu();
        return;
      }
      if (action === "none") {
        closeMenu();
        return;
      }
    }
    openMenu();
  };

  const handleItemPress = (item: PtiloTagActionMenuItemSpec) => {
    if (item.disabled) return;
    const clean = cleanTag();
    closeMenu();
    if (item.onSelect) {
      item.onSelect(clean);
      props.onSelectItem?.(item, clean);
      return;
    }
    switch (item.id) {
      case "ptilo_tag_menu_meaning":
        handleMeaning()?.(clean);
        break;
      case "ptilo_tag_menu_favorite":
        handleFavorite()?.(clean);
        break;
      case "ptilo_tag_menu_mute":
        handleMute()?.(clean);
        break;
      case "ptilo_tag_menu_search":
        props.onSearchTag?.(clean);
        break;
      case "ptilo_tag_menu_select":
        handleSelect()?.(clean);
        break;
      case "ptilo_tag_menu_copy":
        if (props.onCopyTag) {
          props.onCopyTag(clean);
        } else {
          void Clipboard.writeText(clean).catch(() => {});
        }
        props.onCopiedFeedback?.(`已复制「${clean}」`);
        break;
      case "ptilo_tag_menu_copy_link": {
        const url = copyUrl();
        if (props.onCopyLink && url) {
          props.onCopyLink(url, clean);
        } else if (props.onCopyPixivLink) {
          props.onCopyPixivLink(clean);
        } else if (url) {
          void Clipboard.writeText(url).catch(() => {});
        }
        if (url || props.onCopyPixivLink) {
          props.onCopiedFeedback?.("已复制标签链接");
        }
        break;
      }
      default:
        break;
    }
    props.onSelectItem?.(item, clean);
  };

  const resolvedItems = (): readonly PtiloTagActionMenuItemSpec[] => {
    const url = copyUrl();
    return resolveTagMenuItems({
      tag: cleanTag(),
      isFavorite: isFav(),
      isMuted: isMuted(),
      isSelected: Boolean(props.isSelected),
      canViewMeaning: Boolean(handleMeaning()),
      canToggleFavorite: Boolean(handleFavorite()),
      canToggleMute: Boolean(handleMute()),
      canSearch: Boolean(props.onSearchTag),
      canSelect: Boolean(handleSelect()),
      canCopy: true,
      canCopyLink: Boolean(url || props.onCopyPixivLink || props.onCopyLink),
      copyLinkLabel: props.copyLinkLabel,
      items: props.items,
      extraItems: props.extraItems,
    });
  };

  const triggerCtx: VenireTagActionMenuTriggerContext = {
    get cleanTag() {
      return cleanTag();
    },
    menuOpen,
    openMenu,
    closeMenu,
  };

  return (
    <Menu
      testID={`ptilo_tag_menu_${cleanTag()}`}
      open={menuOpen()}
      presentation="auto"
      placement="bottom"
      align="start"
      onOpenChange={handleOpenChange}
      onClose={closeMenu}
      onCancel={closeMenu}
      trigger={
        <View
          testID={`ptilo_tag_region_${cleanTag()}`}
          role="button"
          focusable={!props.disabled}
          accessibilityLabel={`标签操作菜单：${props.zhLabel ?? cleanTag()}`}
          accessibilityState={{
            disabled: Boolean(props.disabled),
            selected: Boolean(props.isSelected),
            expanded: menuOpen(),
          }}
          onLongPress={() => openMenu()}
          onKeyDown={(e) => {
            if (e.key === "F10" && e.modifiers.shift) {
              openMenu();
            }
          }}
        >
          {props.renderTrigger ? (
            props.renderTrigger(triggerCtx)
          ) : props.children ? (
            props.children
          ) : (
            <Text class="text-[13px]" style={{ color: theme().colors.primary }}>
              #{props.zhLabel ?? cleanTag()}
            </Text>
          )}
        </View>
      }
    >
      {resolvedItems().flatMap((item, index) => {
        const glyphName = mapDialogIconToGlyph(item.icon);
        const iconFilled =
          item.checked === true &&
          (item.icon === "star_rounded" || item.icon === "check_box_rounded");
        const menuItem = (
          <MenuItem
            testID={item.id}
            label={item.label}
            disabled={item.disabled}
            destructive={item.danger}
            checked={item.checked}
            role={item.checked !== undefined ? "menuitemcheckbox" : undefined}
            trailingText={item.detail}
            leadingIcon={
              glyphName ? (
                <VenireGlyph
                  name={glyphName}
                  size={18}
                  filled={iconFilled}
                  color={() =>
                    item.danger ? theme().colors.error : theme().colors.onSurface
                  }
                />
              ) : undefined
            }
            onSelect={() => handleItemPress(item)}
          />
        );
        return item.dividerBefore && index > 0
          ? [<MenuDivider />, menuItem]
          : [menuItem];
      })}
    </Menu>
  );
}

/** Backward-compatible export alias for AST-ported callers. */
export function Tree_PtiloTagMenuRegion_build(props: PtiloTagMenuRegionProps) {
  return <VenireTagActionMenu {...props} />;
}
