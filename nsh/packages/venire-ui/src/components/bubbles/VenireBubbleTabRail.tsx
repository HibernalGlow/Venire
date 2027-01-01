import { computed, effect, Image, List, Scroll, signal, Text, View, type JSX, type ImageAsset, type ListRef, type WheelEvent } from "nsh";
import { ContextMenu, MenuItem, MenuSeparator } from "nsh/base";
import { Icon, IconButton } from "nsh-m3";
import {
  CLOSE,
  KEYBOARD_ARROW_DOWN,
  KEYBOARD_ARROW_LEFT,
  KEYBOARD_ARROW_RIGHT,
  KEYBOARD_ARROW_UP,
  PICTURE_IN_PICTURE,
} from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { BubbleDragScope, BubbleDragTarget } from "./BubbleDrag";
import { RossiPageAvatar, type RossiPageBadge } from "./RossiPageAvatar";

export type VenireBubbleTabEdge = "left" | "right" | "top" | "bottom";
export type VenireBubbleTabMode = "expanded" | "compact" | "selectedOnly" | "labelOnly";

export interface VenireBubbleTabItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly tooltip?: string;
  readonly cover?: string | ImageAsset | null;
  readonly fallbackIcon?: string;
  readonly fallbackLabel?: string;
  readonly badge?: RossiPageBadge;
}

export interface VenireBubbleTabRailProps {
  readonly items: readonly VenireBubbleTabItem[];
  readonly activeId?: string | null;
  readonly horizontal: boolean;
  readonly edge?: VenireBubbleTabEdge;
  readonly width?: number;
  readonly shelfCover?: number;
  readonly expanded: boolean;
  readonly mode?: VenireBubbleTabMode;
  readonly hidden?: boolean;
  readonly showSelectedClose?: boolean;
  readonly showInlineClose?: boolean;
  readonly flushLeading?: boolean;
  readonly onVerticalWheel?: (e: WheelEvent) => void;
  readonly idPrefix?: string;
  readonly railTestID?: string;
  readonly listTestID?: string;
  readonly listAccessibilityLabel?: string;
  readonly itemWidth?: number;
  readonly rowLayout?: boolean;
  readonly onSelect: (id: string) => void;
  readonly onClose?: (id: string) => void;
  readonly onCloseToRight?: (id:string) => void;
  readonly onCloseAll?: () => void;
  readonly onCloseOthers?: (keepId: string) => void;
  readonly onMove?: (id: string, targetId: string, after: boolean) => void;
  readonly onDetach?: (id: string) => void;
  readonly onToggle?: () => void;
  readonly onCycleTabs?: (step: number) => void;
  readonly tabTestID?: (id: string) => string;
  readonly tabCloseTestID?: (id: string) => string;
  readonly header?: () => JSX.Element;
  readonly leading?: () => JSX.Element;
  readonly trailing?: () => JSX.Element;
  readonly shortTools?: () => JSX.Element;
}

export function VenireBubbleTabAction(props: {
  icon: string;
  label: string;
  testID: string;
  onPress: () => void;
}) {
  return (
    <IconButton testID={props.testID} accessibilityLabel={props.label} onPress={props.onPress}>
      <Icon source={props.icon} size={20} color="onSurface" />
    </IconButton>
  );
}

function resolveToggleIcon(edge: VenireBubbleTabEdge, circle: boolean) {
  switch (edge) {
    case "bottom":
      return circle ? KEYBOARD_ARROW_UP : KEYBOARD_ARROW_DOWN;
    case "left":
      return circle ? KEYBOARD_ARROW_RIGHT : KEYBOARD_ARROW_LEFT;
    case "right":
      return circle ? KEYBOARD_ARROW_LEFT : KEYBOARD_ARROW_RIGHT;
    default:
      return circle ? KEYBOARD_ARROW_DOWN : KEYBOARD_ARROW_UP;
  }
}

function BubbleTabCard(props: VenireBubbleTabRailProps & { item: VenireBubbleTabItem }) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const prefix = () => props.idPrefix ?? "bubble-tab";
  const edge = (): VenireBubbleTabEdge => props.edge ?? (props.horizontal ? "top" : "left");
  const id = () => props.item.id;
  const label = () => props.item.tooltip || props.item.title;
  const selected = () => props.activeId === id();
  const circle = () => !props.expanded;
  const labelOnly = () => props.expanded && props.mode === "labelOnly";
  const rowLayout = () => props.expanded && props.horizontal && Boolean(props.rowLayout) && !labelOnly();
  const compact = () =>
    props.horizontal &&
    (props.mode === "compact" || (props.mode === "selectedOnly" && !selected()));
  const coverHeight = () =>
    labelOnly() || rowLayout()
      ? 0
      : props.horizontal
        ? (props.shelfCover ?? 96)
        : Math.min(224, (props.width ?? 168) * 1.1);
  const horizontalWidth = () => {
    if (props.itemWidth && props.mode === "selectedOnly" && !selected()) {
      return Math.max(48, props.itemWidth - 48);
    }
    if (props.itemWidth) return props.itemWidth;
    if (labelOnly()) return 140;
    return compact() ? 144 : 194;
  };
  const caption = () => (
    <View class="flex-col" style={{ minWidth: 0, flexShrink: 1, gap: 0 }}>
      <Text
        testID={`${prefix()}-title-${id()}`}
        class="font-bold text-[12px] leading-[15px]"
        style={{
          color: selected() ? c().onSecondaryContainer : c().onSurface,
          ...(labelOnly() || rowLayout()
            ? { flexWrap: "nowrap" as const, overflow: "hidden" as const, textOverflow: "ellipsis" as const }
            : {}),
        }}
      >
        {props.item.title}
      </Text>
      {props.item.subtitle && !compact() ? (
        <Text
          class="text-[10px] leading-[12px]"
          style={{
            color: selected() ? c().onSecondaryContainer : c().onSurfaceVariant,
            flexWrap: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {props.item.subtitle}
        </Text>
      ) : null}
    </View>
  );

  const failedImage = signal<string | ImageAsset | null>(null);
  const image = (): string | ImageAsset | null => props.item.cover || props.item.fallbackIcon || null;
  const drag = BubbleDragScope();
  const short = () =>
    props.item.fallbackLabel || (props.item.title.trim().slice(0, 1).toUpperCase() || "T");

  let lastPressAt = 0;
  const close = () => {
    if (props.onClose && drag?.canPress(id()) !== false) props.onClose(id());
  };
  const closeOthers = () => {
    if (props.onCloseOthers) {
      props.onCloseOthers(id());
      return;
    }
    if (!props.onClose) return;
    const current = id();
    for (const t of props.items) {
      if (t.id !== current) props.onClose(t.id);
    }
  };
  const activate = () => {
    if (drag?.canPress(id()) === false) return;
    const now = Date.now();
    if (props.onClose && now - lastPressAt <= 320) {
      lastPressAt = 0;
      close();
      return;
    }
    lastPressAt = now;
    props.onSelect(id());
  };

  const dragItem = () => ({
    workspaceId: id(),
    kind: "custom" as const,
    rossiBadge: props.item.badge ?? "favorite",
    avatarUrl: typeof image() === "string" ? (image() as string) || undefined : undefined,
    displayTitle: label(),
  });
  const dragEdge = () =>
    edge() === "top" ? "down" : edge() === "bottom" ? "up" : edge() === "left" ? "right" : "left";
  const dragActions = {
    dismiss: (targetId: string) => props.onClose?.(targetId),
    cycle: (step: number) => props.onCycleTabs?.(step),
  };

  const drop = signal<"before" | "after" | null>(null);
  const after = (e: { x: number; y: number; width: number; height: number }) =>
    props.horizontal ? e.x > e.width / 2 : e.y > e.height / 2;

  const neighbor = (delta: number, move: boolean) => {
    const list = props.items;
    const idx = list.findIndex((t) => t.id === id());
    const other = list[idx + delta];
    if (!other) return;
    if (move && props.onMove) {
      props.onMove(id(), other.id, delta > 0);
    } else if (!move) {
      props.onSelect(other.id);
    }
  };

  const connected = () => Boolean(props.showSelectedClose) && Boolean(props.onClose) && selected();
  const canReorder = () => Boolean(props.onMove);
  const bodyMinHeight = () => (labelOnly() || rowLayout() ? 38 : coverHeight() + 48);
  const cardTestID = () => `${prefix()}-cover-${id()}`;
  const selectTestID = () => props.tabTestID ? props.tabTestID(id()) : `${prefix()}-select-${id()}`;
  const closeTestID = () => props.tabCloseTestID ? props.tabCloseTestID(id()) : `${prefix()}-close-${id()}`;

  const card = () => (
    <View
      class="relative"
      testID={cardTestID()}
      style={
        circle()
          ? { width: 44, height: 44, flexShrink: 0, borderRadius: 22, alignSelf: "center" }
          : {
              borderRadius: connected() ? 12 : 14,
              borderCurve: "continuous",
              overflow: "hidden",
              flex: connected() ? 1 : undefined,
              height: props.horizontal ? (labelOnly() || rowLayout() ? 38 : coverHeight() + 52) : undefined,
              width: props.horizontal && !connected() ? horizontalWidth() : undefined,
              backgroundColor: selected() ? c().secondaryContainer : c().surfaceContainerHigh,
              borderWidth: connected() ? 0 : 1.5,
              borderColor: selected() ? c().primary : c().outlineVariant,
            }
      }
      hoverStyle={
        circle()
          ? { backgroundColor: c().secondaryContainer }
          : { borderColor: selected() ? c().primary : c().outline }
      }
      dragValue={canReorder() ? id() : undefined}
      canDrop={
        canReorder()
          ? (v) => typeof v === "string" && v !== id() && props.items.some((t) => t.id === v)
          : undefined
      }
      dragPreview={
        canReorder() ? (
          <View class="px-[12px] py-[8px] rounded-[12px]" style={{ backgroundColor: c().primaryContainer }}>
            <Text style={{ color: c().onPrimaryContainer }}>{label()}</Text>
          </View>
        ) : undefined
      }
      onDragOver={canReorder() ? (e) => drop.set(after(e) ? "after" : "before") : undefined}
      onDragLeave={canReorder() ? () => drop.set(null) : undefined}
      onDrop={
        canReorder()
          ? (e) => {
              drop.set(null);
              if (typeof e.value === "string") props.onMove?.(e.value, id(), after(e));
            }
          : undefined
      }
    >
      <View
        role="tab"
        focusable
        accessibilityLabel={label()}
        accessibilityState={{ selected: selected() }}
        onPress={activate}
        testID={selectTestID()}
        focusVisibleStyle={{ borderWidth: 2, borderColor: c().primary }}
        tooltip={label()}
        pressedStyle={{ opacity: 0.85 }}
        style={
          circle()
            ? {
                position: "relative",
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
              }
            : rowLayout()
              ? {
                  position: "relative",
                  flexDirection: "row",
                  alignItems: "center",
                  height: 38,
                  paddingLeft: 6,
                  paddingRight: connected() ? 6 : props.onClose && props.showInlineClose !== false ? 34 : 10,
                  gap: 7,
                  overflow: "hidden",
                }
              : {
                  position: "relative",
                  flexDirection: "column",
                  minHeight: bodyMinHeight(),
                  justifyContent: labelOnly() ? "center" : undefined,
                }
        }
        onKeyDown={(e) => {
          if (e.key === "Delete") close();
          else if (e.key === "ArrowLeft" || e.key === "ArrowUp") neighbor(-1, e.modifiers.shift);
          else if (e.key === "ArrowRight" || e.key === "ArrowDown") neighbor(1, e.modifiers.shift);
        }}
      >
        {circle() ? (
          <RossiPageAvatar
            id={id()}
            size={44}
            selected={selected}
            badge={props.item.badge ?? "favorite"}
            cover={props.item.cover}
            fallback={props.item.fallbackIcon}
          />
        ) : labelOnly() ? null : rowLayout() ? (
          <View
            class="items-center justify-center overflow-hidden shrink-0"
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              borderCurve: "continuous",
              backgroundColor: c().surfaceContainer,
            }}
          >
            {image() && failedImage() !== image() ? (
              <Image
                src={image()!}
                onError={() => failedImage.set(image())}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <Text class="font-bold text-[11px]" style={{ color: c().onSurfaceVariant }}>
                {short()}
              </Text>
            )}
          </View>
        ) : (
          <View
            class="items-center justify-center"
            style={{ height: coverHeight(), backgroundColor: c().surfaceContainer }}
          >
            {image() && failedImage() !== image() ? (
              <Image
                src={image()!}
                onError={() => failedImage.set(image())}
                style={
                  props.item.cover
                    ? { width: "100%", height: "100%", objectFit: "contain" }
                    : { width: 40, height: 40, borderRadius: 10 }
                }
              />
            ) : (
              <Text class="font-bold text-[16px]" style={{ color: c().onSurfaceVariant }}>
                {short()}
              </Text>
            )}
          </View>
        )}
        {circle() ? null : rowLayout() ? (
          <View style={{ flex: 1, minWidth: 0, overflow: "hidden", justifyContent: "center" }}>
            {caption()}
          </View>
        ) : (
          <View
            class="justify-center"
            style={{
              minHeight: labelOnly() ? 38 : 48,
              paddingLeft: labelOnly() ? 12 : 8,
              paddingRight: connected() ? 8 : props.onClose && props.showInlineClose !== false ? 42 : 12,
              paddingVertical: 4,
            }}
          >
            {props.horizontal && !labelOnly() ? (
              <Scroll testID={`${prefix()}-caption-${id()}`} style={{ maxHeight: 40 }}>
                {caption()}
              </Scroll>
            ) : (
              caption()
            )}
          </View>
        )}
      </View>
      {circle() || connected() || !props.onClose || props.showInlineClose === false ? null : (
        <View
          class="absolute right-0"
          style={labelOnly() || rowLayout() ? { top: 0, bottom: 0, justifyContent: "center" } : { bottom: 0 }}
        >
          <VenireBubbleTabAction
            testID={closeTestID()}
            label={tr("bubble.close", { name: label() })}
            icon={CLOSE}
            onPress={close}
          />
        </View>
      )}
      {drop() ? (
        <View
          class="absolute"
          style={{
            pointerEvents: "none",
            backgroundColor: c().primary,
            ...(props.horizontal
              ? {
                  width: 4,
                  top: 0,
                  bottom: 0,
                  left: drop() === "before" ? 0 : undefined,
                  right: drop() === "after" ? 0 : undefined,
                }
              : {
                  height: 4,
                  left: 0,
                  right: 0,
                  top: drop() === "before" ? 0 : undefined,
                  bottom: drop() === "after" ? 0 : undefined,
                }),
          }}
        />
      ) : null}
    </View>
  );

  const hasRight = () => props.onCloseToRight && props.items.at(-1)?.id !== id();
  const hasOthers = () => props.items.length > 1;
  const toggleIcon = () => resolveToggleIcon(edge(), circle());
  const menuItems = () => [
    ...(props.onDetach ? [{ id: "detach", label: tr("rossi.detach") }] : []),
    ...(props.onToggle
      ? [{ id: "toggle", label: tr(circle() ? "rossi.expand_tabs" : "rossi.collapse_tabs") }]
      : []),
    ...(props.onClose && hasOthers() ? [{ id: "closeOthers", label: tr("rossi.close_others") }] : []),
    ...(hasRight() ? [{id:"closeRight",label:tr("detail.close_right")}] : []),
    ...(props.onCloseAll && hasOthers() ? [{id:"closeAll",label:tr("detail.close_all")}] : []),
    ...(props.onClose ? [{ id: "close", label: tr("rossi.close"), destructive: true }] : []),
  ];

  const handleMenuSelect = (action: string) => {
    if (action === "detach") props.onDetach?.(id());
    else if (action === "toggle") props.onToggle?.();
    else if (action === "closeRight") props.onCloseToRight?.(id());
    else if (action === "closeAll") props.onCloseAll?.();
    else if (action === "closeOthers") closeOthers();
    else if (action === "close") close();
  };

  const menuRow = (
    key: string,
    labelText: string,
    icon: string,
    onSelect: () => void,
    destructive = false,
  ) => (
    <MenuItem
      testID={`${prefix()}-menu-${key}-${id()}`}
      destructive={destructive}
      onSelect={onSelect}
      class="flex-row items-center rounded-[10px]"
      style={{ paddingHorizontal: 12, paddingVertical: 8, gap: 10 }}
      hoverStyle={{ backgroundColor: c().surfaceContainerHighest }}
    >
      <Icon source={icon} size={18} color={destructive ? "error" : "onSurfaceVariant"} />
      <Text class="text-[13px] font-medium" style={{ color: destructive ? c().error : c().onSurface }}>
        {labelText}
      </Text>
    </MenuItem>
  );

  const content = (
    <BubbleDragTarget item={dragItem()} edge={dragEdge()} actions={dragActions}>
      {connected() ? (
        <View
          testID={`${prefix()}-connected-${id()}`}
          class="flex-row items-stretch self-center"
          style={{
            gap: 2,
            padding: 2,
            width: props.horizontal && !circle() ? horizontalWidth() : undefined,
            borderRadius: circle() ? 24 : 16,
            borderCurve: "continuous",
            backgroundColor: c().secondaryContainer,
            borderWidth: 1,
            borderColor: c().primary,
          }}
        >
          {card()}
          <View
            role="button"
            focusable
            testID={closeTestID()}
            accessibilityLabel={tr("bubble.close", { name: label() })}
            tooltip={tr("bubble.close", { name: label() })}
            onPress={close}
            pressedStyle={{ opacity: 0.72 }}
            class="items-center justify-center shrink-0"
            style={{
              width: circle() ? 28 : 32,
              borderTopLeftRadius: 6,
              borderBottomLeftRadius: 6,
              borderTopRightRadius: circle() ? 20 : 12,
              borderBottomRightRadius: circle() ? 20 : 12,
              borderCurve: "continuous",
              backgroundColor: c().surfaceContainerHigh,
            }}
          >
            <Icon source={CLOSE} size={14} color="onSecondaryContainer" />
          </View>
        </View>
      ) : (
        card()
      )}
    </BubbleDragTarget>
  );

  const itemsForMenu = menuItems();
  if (itemsForMenu.length === 0) return content;

  return (
    <ContextMenu
      trigger={content}
      items={itemsForMenu}
      onSelect={(e) => handleMenuSelect(e.id)}
      popupStyle={{
        minWidth: 176,
        padding: 6,
        borderRadius: 14,
        borderCurve: "continuous",
        backgroundColor: c().surfaceContainerHigh,
        borderWidth: 1,
        borderColor: c().outlineVariant,
      }}
    >
      {props.onDetach
        ? menuRow("detach", tr("rossi.detach"), PICTURE_IN_PICTURE, () => props.onDetach?.(id()))
        : null}
      {props.onToggle
        ? menuRow("toggle", tr(circle() ? "rossi.expand_tabs" : "rossi.collapse_tabs"), toggleIcon(), () =>
            props.onToggle?.(),
          )
        : null}
      {(props.onDetach || props.onToggle) && props.onClose ? (
        <MenuSeparator
          style={{ height: 1, marginVertical: 4, marginHorizontal: 8, backgroundColor: c().outlineVariant }}
        />
      ) : null}
      {props.onClose && hasOthers()
        ? menuRow("closeOthers", tr("rossi.close_others"), CLOSE, closeOthers)
        : null}
      {hasRight() ? menuRow("closeRight", tr("detail.close_right"), CLOSE, () => props.onCloseToRight?.(id())) : null}
      {props.onCloseAll && hasOthers() ? menuRow("closeAll", tr("detail.close_all"), CLOSE, props.onCloseAll) : null}
      {props.onClose ? menuRow("close", tr("rossi.close"), CLOSE, close, true) : null}
    </ContextMenu>
  );
}

/**
 * Shared optimized bubble tab rail extracted from `RossiPageRail`.
 * Supports collapsed circular avatars with corner badges, expanded cover cards,
 * compact/labelOnly modes, connected close pill on the active tab, drag-to-reorder,
 * `BubbleDragTarget` swipe/drag dismiss, right-click context menu, double-click close,
 * keyboard arrow/Shift+arrow/Delete navigation, and auto-scrolling to the active tab.
 */
export function VenireBubbleTabRail(props: VenireBubbleTabRailProps) {
  const theme = useVenireExpressiveTheme();
  const circle = () => !props.expanded;
  const labelOnly = () => props.expanded && props.mode === "labelOnly";
  const rowLayout = () => props.expanded && props.horizontal && Boolean(props.rowLayout) && !labelOnly();
  const edge = (): VenireBubbleTabEdge => props.edge ?? (props.horizontal ? "top" : "left");
  const active = computed(() => props.activeId ?? undefined);
  const index = computed(() => props.items.findIndex((p) => p.id === active()));

  let list: ListRef | undefined;
  effect(() => {
    if (props.hidden) return;
    props.expanded;
    const i = index();
    if (i >= 0) {
      list?.scrollToIndex({ index: i, viewPosition: props.flushLeading ? 0 : 0.5, animated: false });
    }
  });

  const shelf = () => props.horizontal && props.expanded && !rowLayout();
  const shortShelf = () => shelf() && !labelOnly() && (props.shelfCover ?? 96) < 68;
  const deck = () => shelf() && !shortShelf() && Boolean(props.header);
  const barHeight = () => {
    if (labelOnly() || rowLayout()) return props.flushLeading ? 46 : 54;
    if (shelf()) {
      const coverH = props.shelfCover ?? 96;
      if (deck()) return coverH + 120;
      return coverH + 68;
    }
    return props.flushLeading ? 52 : 56;
  };

  return (
    <View
      testID={props.railTestID ?? `${props.idPrefix ?? "bubble-tab"}-rail`}
      accessibilityElementsHidden={Boolean(props.hidden)}
      onWheel={props.onVerticalWheel ? (e) => {
        if (Math.abs(e.delta.y) > Math.abs(e.delta.x)) props.onVerticalWheel?.(e);
      } : undefined}
      style={{
        flexDirection: deck()
          ? edge() === "bottom"
            ? "column-reverse"
            : "column"
          : props.horizontal
            ? "row"
            : "column",
        overflow: "hidden",
        pointerEvents: props.hidden ? "none" : "auto",
        ...(props.horizontal
          ? { height: props.hidden ? 0 : barHeight(), flexShrink: 0, minWidth: 0 }
          : { flex: 1, minHeight: 0 }),
        alignItems: deck() ? "stretch" : "center",
        backgroundColor: props.flushLeading ? "transparent" : theme().colors.surfaceContainerLow,
      }}
    >
      {deck()
        ? props.header?.()
        : shortShelf() && props.shortTools
          ? props.shortTools()
          : props.leading?.()}

      <List
        testID={props.listTestID ?? `${props.idPrefix ?? "bubble-tab"}-list`}
        role="tablist"
        accessibilityLabel={props.listAccessibilityLabel ?? tr("rossi.pages")}
        class="flex-1"
        style={{ alignSelf: "stretch", minWidth: 0, minHeight: 0 }}
        ref={(r) => {
          list = r;
        }}
        horizontal={props.horizontal}
        each={props.items}
        keyExtractor={(p) => p.id}
        initialScrollIndex={index() >= 0 ? index() : undefined}
        contentStyle={
          props.flushLeading
            ? {
                paddingLeft: 0,
                paddingRight: 4,
                paddingVertical: 4,
                gap: 6,
              }
            : circle()
              ? {
                  paddingHorizontal: props.horizontal ? 2 : 8,
                  paddingVertical: props.horizontal ? 6 : 2,
                  gap: 6,
                }
              : { padding: 8, gap: 8 }
        }
        estimatedItemSize={
          circle()
            ? 50
            : props.horizontal
              ? props.itemWidth
                ? props.itemWidth + 8
                : labelOnly()
                  ? 156
                  : props.mode === "compact"
                    ? 152
                    : 202
              : Math.min(224, (props.width ?? 168) * 1.1) + 60
        }
      >
        {(p) => <BubbleTabCard {...props} item={p()} />}
      </List>

      {shelf() && props.header ? null : props.trailing?.()}
    </View>
  );
}
