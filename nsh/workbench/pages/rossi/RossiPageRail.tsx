import { computed, effect, Image, List, Scroll, signal, Text, View, type ListRef } from "nsh";
import { ContextMenu, MenuItem, MenuSeparator } from "nsh/base";
import { Icon, IconButton } from "nsh-m3";
import { RossiPageAvatar } from "../../../packages/venire-ui/src/components/bubbles/RossiPageAvatar";
import { CLOSE, HOME, MENU_BOOK, PICTURE_IN_PICTURE, KEYBOARD_ARROW_DOWN, KEYBOARD_ARROW_UP,
  KEYBOARD_ARROW_LEFT, KEYBOARD_ARROW_RIGHT } from "nsh-m3/icons/rounded";
import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import { BubbleDragScope, BubbleDragTarget } from "../../../packages/venire-ui/src/components/bubbles/BubbleDrag";
import { useVenireExpressiveTheme } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import type { BreezePluginInfoRecord } from "../../src/rossiBackend";
import type { RossiPage, RossiPages } from "./rossiPages";

export function PageAction(props:{icon:string; label:string; testID:string; onPress:()=>void}) {
  return <IconButton testID={props.testID} accessibilityLabel={props.label} onPress={props.onPress}>
    <Icon source={props.icon} size={20} color="onSurface" />
  </IconButton>;
}

interface RailProps {
  pages:RossiPages;
  plugins:ReadonlyMap<string,BreezePluginInfoRecord>;
  horizontal:boolean;
  icons:boolean;
  width:number;
  edge:"left"|"right"|"top"|"bottom";
  shelfCover?:number;
  expanded:boolean;
  onToggle:()=>void;
  hidden?:boolean;
  showSelectedClose?:boolean;
  mode?:"expanded" | "compact" | "selectedOnly";
}

// Same compact, code-point-safe label as Flutter plugin_display_label.dart.
export function pluginShortName(name:string) {
  const parts = name.trim().split(/[-_/·| ]+/).filter(Boolean);
  const first = Array.from(parts[0] ?? "");
  if (/^[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/u.test(first[0] ?? "")) {
    return first.slice(0,2).join("");
  }
  if (first.length <= 2 && parts.length > 1) return first[0] + Array.from(parts[1])[0];
  return first.slice(0,3).join("");
}

function Cover(props:RailProps & {item:RossiPage}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const pages = props.pages;
  const id = () => props.item.id;
  const source = () => props.plugins.get(props.item.pluginId);
  const label = () => [source()?.name, props.item.title].filter(Boolean).join(" · ");
  const selected = () => !pages.reader.active() && pages.view().active === id();
  const circle = () => !props.expanded;
  const compact = () => props.horizontal && (props.mode === "compact" || (props.mode==="selectedOnly" && !selected()));
  const coverHeight = () => props.horizontal ? props.shelfCover ?? 96 : Math.min(224,props.width * 1.1);
  const caption = () => <Text testID={"rossi-title-" + id()} class="font-bold text-[12px] leading-[16px]"
    style={{color:selected()?c().onSecondaryContainer:c().onSurface}}>{props.item.title}</Text>;
  const failedImage = signal("");
  const image = () => props.item.cover || (props.icons ? source()?.iconUrl : "");
  const drag = BubbleDragScope();
  const short = () => pluginShortName(source()?.name ?? "");
  let lastPressAt = 0;
  const close = () => { if (drag?.canPress(id()) !== false) pages.send({op:"close",id:id()}); };
  const closeOthers = () => {
    if (drag?.canPress(id()) !== false) pages.send({op:"closeOthers",id:id()});
  };
  const activate = () => {
    if (drag?.canPress(id()) === false) return;
    const now = Date.now();
    if (now - lastPressAt <= 320) {
      lastPressAt = 0;
      close();
      return;
    }
    lastPressAt = now;
    pages.send({op:"select",id:id()});
  };
  const dragItem = () => ({workspaceId:id(),kind:"custom" as const,rossiBadge:props.item.badge,avatarUrl:image() || undefined,displayTitle:label()});
  const dragEdge = () => props.edge === "top" ? "down" : props.edge === "bottom" ? "up" : props.edge === "left" ? "right" : "left";
  const dragActions = {
    dismiss: (id:string) => pages.send({op:"close",id}),
    cycle: (step:number) => pages.send({op:"cycleTabs",step}),
  };
  const drop = signal<"before" | "after" | null>(null);
  const after = (e:{x:number;y:number;width:number;height:number}) =>
    props.horizontal ? e.x > e.width / 2 : e.y > e.height / 2;
  const neighbor = (delta:number, move:boolean) => {
    const tabs = pages.view().tabs;
    const index = tabs.findIndex(t => t.id === id());
    const other = tabs[index + delta];
    if (other) pages.send(move ? {op:"move",id:id(),target:other.id,after:delta>0} : {op:"select",id:other.id});
  };
  const connected = () => Boolean(props.showSelectedClose) && selected();
  const card = () => <View class="relative" testID={"rossi-cover-" + id()}
    style={circle() ? {width:44,height:44,flexShrink:0,borderRadius:22,alignSelf:"center"} :
      {borderRadius:connected()?12:14,overflow:"hidden",flex:(connected() || !props.horizontal)?1:undefined,minWidth:(connected() || !props.horizontal)?0:undefined,
      height:props.horizontal?(connected()?"100%":coverHeight()+52):undefined,
      width:props.horizontal && !connected() ? (compact()?144:194) : undefined,
      backgroundColor:selected()?c().secondaryContainer:c().surfaceContainerHigh,
      borderWidth:connected()?0:2,borderColor:selected() ? c().primary : c().outlineVariant}}
    hoverStyle={circle()?{backgroundColor:c().secondaryContainer}:{borderColor:selected()?c().primary:c().outline}}
    dragValue={id()} canDrop={v => typeof v === "string" && v !== id() && pages.view().tabs.some(t => t.id === v)}
    dragPreview={<View class="px-[12px] py-[8px] rounded-[12px]" style={{backgroundColor:c().primaryContainer}}>
      <Text style={{color:c().onPrimaryContainer}}>{label()}</Text>
    </View>}
    onDragOver={e => drop.set(after(e) ? "after":"before")} onDragLeave={() => drop.set(null)}
    onDrop={e => {
      drop.set(null);
      if (typeof e.value === "string") pages.send({op:"move",id:e.value,target:id(),after:after(e)});
    }}>
    <View role="tab" focusable accessibilityLabel={label()} accessibilityState={{selected:selected()}}
      onPress={activate} testID={"rossi-select-" + id()}
      focusVisibleStyle={{borderWidth:2,borderColor:c().primary}}
      tooltip={label()} pressedStyle={{opacity:0.85}}
      style={circle() ? {position:"relative",width:44,height:44,borderRadius:22,alignItems:"center",justifyContent:"center"} :
        {position:"relative",flexDirection:"column",minHeight:coverHeight()+48}}
      onKeyDown={e => {
        if (e.key === "Delete") close();
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") neighbor(-1,e.modifiers.shift);
        else if (e.key === "ArrowRight" || e.key === "ArrowDown") neighbor(1,e.modifiers.shift);
      }}>
      {circle() ?
        <RossiPageAvatar id={id()} size={44} selected={selected} badge={props.item.badge}
          cover={props.item.cover} fallback={props.icons ? source()?.iconUrl : undefined} /> :
        <View class="items-center justify-center" style={{height:coverHeight(),backgroundColor:c().surfaceContainer}}>
          {image() && failedImage() !== image() ?
            <Image src={image()} onError={()=>failedImage.set(image() ?? "")}
              style={props.item.cover ? {width:"100%",height:"100%",objectFit:"contain"} : {width:40,height:40,borderRadius:10}} /> :
            <Text class="font-bold text-[16px]" style={{color:c().onSurfaceVariant}}>{short() || "R"}</Text>}
        </View>}
      {circle() ? null : <View class="justify-center" style={{minHeight:48,paddingLeft:8,paddingRight:connected()?8:42,paddingVertical:4}}>
        {props.horizontal ?
          <Scroll testID={"rossi-caption-" + id()} style={{maxHeight:40}}>{caption()}</Scroll> :
          caption()}
      </View>}
    </View>
    {circle() || connected() ? null : <View class="absolute right-0 bottom-0">
      <PageAction testID={"rossi-close-" + id()} label={tr("bubble.close",{name:label()})} icon={CLOSE} onPress={close} />
    </View>}
    {drop() ? <View class="absolute" style={{pointerEvents:"none",backgroundColor:c().primary,
      ...(props.horizontal ? {width:4,top:0,bottom:0,left:drop()==="before"?0:undefined,right:drop()==="after"?0:undefined}
        : {height:4,left:0,right:0,top:drop()==="before"?0:undefined,bottom:drop()==="after"?0:undefined})}} /> : null}
  </View>;
  const hasOthers = () => pages.view().tabs.length > 1;
  const toggleIcon = () => {
    switch (props.edge) {
      case "bottom": return circle() ? KEYBOARD_ARROW_UP : KEYBOARD_ARROW_DOWN;
      case "left": return circle() ? KEYBOARD_ARROW_RIGHT : KEYBOARD_ARROW_LEFT;
      case "right": return circle() ? KEYBOARD_ARROW_LEFT : KEYBOARD_ARROW_RIGHT;
      default: return circle() ? KEYBOARD_ARROW_DOWN : KEYBOARD_ARROW_UP;
    }
  };
  const menuItems = () => [
    {id:"detach",label:tr("rossi.detach")},
    {id:"toggle",label:tr(circle() ? "rossi.expand_tabs" : "rossi.collapse_tabs")},
    ...(hasOthers() ? [{id:"closeOthers",label:tr("rossi.close_others")}] : []),
    {id:"close",label:tr("rossi.close"),destructive:true},
  ];
  const handleMenuSelect = (action:string) => {
    if (action === "detach") pages.send({op:"detach",id:id()});
    else if (action === "toggle") props.onToggle();
    else if (action === "closeOthers") closeOthers();
    else if (action === "close") close();
  };
  const menuRow = (key:string, labelText:string, icon:string, onSelect:()=>void, destructive = false) => (
    <MenuItem testID={"rossi-menu-" + key + "-" + id()} destructive={destructive} onSelect={onSelect}
      class="flex-row items-center rounded-[10px]"
      style={{paddingHorizontal:12,paddingVertical:8,gap:10}}
      hoverStyle={{backgroundColor:c().surfaceContainerHighest}}>
      <Icon source={icon} size={18} color={destructive?"error":"onSurfaceVariant"} />
      <Text class="text-[13px] font-medium" style={{color:destructive?c().error:c().onSurface}}>{labelText}</Text>
    </MenuItem>
  );
  const itemWidth = () => (compact() ? 144 : 194);
  const content = (
    <BubbleDragTarget item={dragItem()} edge={dragEdge()} actions={dragActions}
      style={props.horizontal && !circle() ? { width: itemWidth(), flexShrink: 0 } : !circle() ? { alignSelf: "stretch", width: "100%", minWidth: 0, flexShrink: 0 } : { flexShrink: 0 }}>
      <View testID={connected() ? "rossi-connected-" + id() : "rossi-item-" + id()}
        class={circle() ? "flex-row items-stretch self-center" : "flex-row items-stretch"}
        style={connected() ? {
          gap: 2,
          padding: 2,
          flexShrink: 0,
          alignSelf: props.horizontal ? "center" : "stretch",
          width: props.horizontal && !circle() ? itemWidth() : !circle() ? "100%" : undefined,
          minWidth: !props.horizontal && !circle() ? 0 : undefined,
          height: props.horizontal && !circle() ? coverHeight() + 52 : undefined,
          borderRadius: circle() ? 24 : 16,
          borderCurve: "continuous",
          backgroundColor: c().secondaryContainer,
          borderWidth: 1,
          borderColor: c().primary,
        } : {
          flexShrink: 0,
          alignSelf: props.horizontal ? "center" : "stretch",
          width: props.horizontal && !circle() ? itemWidth() : !circle() ? "100%" : undefined,
          minWidth: !props.horizontal && !circle() ? 0 : undefined,
          height: props.horizontal && !circle() ? coverHeight() + 52 : undefined,
        }}>
        {card()}
        {connected() ? (
          <View role="button" focusable testID={"rossi-close-" + id()}
            accessibilityLabel={tr("bubble.close", {name: label()})}
            tooltip={tr("bubble.close", {name: label()})}
            onPress={close} pressedStyle={{opacity: 0.72}}
            class="items-center justify-center shrink-0"
            style={{
              width: circle() ? 28 : 32,
              borderTopLeftRadius: 6,
              borderBottomLeftRadius: 6,
              borderTopRightRadius: circle() ? 20 : 12,
              borderBottomRightRadius: circle() ? 20 : 12,
              borderCurve: "continuous",
              backgroundColor: c().surfaceContainerHigh,
            }}>
            <Icon source={CLOSE} size={14} color="onSecondaryContainer" />
          </View>
        ) : null}
      </View>
    </BubbleDragTarget>
  );
  return <ContextMenu trigger={content} items={menuItems()} onSelect={e => handleMenuSelect(e.id)}
    popupStyle={{minWidth:176,padding:6,borderRadius:14,borderCurve:"continuous",
      backgroundColor:c().surfaceContainerHigh,borderWidth:1,borderColor:c().outlineVariant}}>
    {menuRow("detach", tr("rossi.detach"), PICTURE_IN_PICTURE, () => pages.send({op:"detach",id:id()}))}
    {menuRow("toggle", tr(circle() ? "rossi.expand_tabs" : "rossi.collapse_tabs"), toggleIcon(), props.onToggle)}
    <MenuSeparator style={{height:1,marginVertical:4,marginHorizontal:8,backgroundColor:c().outlineVariant}} />
    {hasOthers() ? menuRow("closeOthers", tr("rossi.close_others"), CLOSE, closeOthers) : null}
    {menuRow("close", tr("rossi.close"), CLOSE, close, true)}
  </ContextMenu>;
}

export function RossiPageRail(props:RailProps) {
  const theme = useVenireExpressiveTheme();
  const pages = props.pages;
  const circle = () => !props.expanded;
  const active = computed(() => pages.view().active);
  const index = computed(() => pages.view().tabs.findIndex(p => p.id === active()));
  let list:ListRef | undefined;
  effect(() => {
    if (props.hidden) return;
    // The selected item's position changes when switching between circles and cards.
    props.expanded;
    const i = index();
    if (i >= 0) list?.scrollToIndex({index:i,viewPosition:0.5,animated:false});
  });
  const home = () => !active() && !pages.reader.active();
  const vertical = () => !props.horizontal && circle();
  const shelf = () => props.horizontal && props.expanded;
  // In a short window, park the controls beside the cards to leave the
  // detail panel usable. In portrait the cards get the full screen width.
  const shortShelf = () => shelf() && (props.shelfCover ?? 96) < 68;
  const deck = () => shelf() && !shortShelf();
  const barHeight = () => shelf() ? (props.shelfCover ?? 96) + (shortShelf()?68:120) : 56;
  const arrow = () => {
    switch (props.edge) {
      case "bottom": return circle() ? KEYBOARD_ARROW_UP : KEYBOARD_ARROW_DOWN;
      case "left": return circle() ? KEYBOARD_ARROW_RIGHT : KEYBOARD_ARROW_LEFT;
      case "right": return circle() ? KEYBOARD_ARROW_LEFT : KEYBOARD_ARROW_RIGHT;
      default: return circle() ? KEYBOARD_ARROW_DOWN : KEYBOARD_ARROW_UP;
    }
  };
  const currentTitle = () => pages.view().tabs[index()]?.title ?? "";
  const activeLabel = () => {
    const item = pages.view().tabs[index()];
    return item ? [props.plugins.get(item.pluginId)?.name,item.title].filter(Boolean).join(" · ")
      : pages.reader.active() ? pages.view().readerTitle || tr("rossi.reader_tab") : tr("rossi.home");
  };
  const pinned = () => <View testID="rossi-pinned" class="items-center justify-center"
      style={{flexDirection:vertical()?"column":"row",flexShrink:0,alignSelf:"center",margin:4,
        borderRadius:22,backgroundColor:theme().colors.surfaceContainerHigh}}>
      <View role="tab" focusable testID="rossi-home" accessibilityLabel={tr("rossi.home")} tooltip={tr("rossi.home")}
        accessibilityState={{selected:home()}} onPress={pages.home}
        class="flex-row items-center justify-center rounded-full"
        style={{height:44,minWidth:44,
          backgroundColor:home()?theme().colors.secondaryContainer:"transparent"}}>
        <Icon source={HOME} size={21} color={home()?"onSecondaryContainer":"onSurface"} />
      </View>
      <View testID="rossi-reader" role="tab" focusable onPress={pages.reader.resume}
        accessibilityLabel={pages.view().readerTitle || tr("rossi.reader_tab")}
        accessibilityState={{selected:pages.reader.active()}} tooltip={pages.view().readerTitle || tr("rossi.reader_tab")}
        class="flex-row items-center justify-center rounded-full"
        style={{height:44,minWidth:44,
          backgroundColor:pages.reader.active()?theme().colors.secondaryContainer:"transparent"}}>
        <Icon source={MENU_BOOK} size={21} color={pages.reader.active()?"onSecondaryContainer":"onSurface"} />
      </View>
    </View>;
  const toggle = () => <PageAction icon={arrow()} testID="rossi-rail-toggle"
    label={tr(circle()?"rossi.expand_tabs":"rossi.collapse_tabs")} onPress={props.onToggle} />;
  const actions = () => active() && !pages.reader.active() ? <View class="items-center"
    style={{flexDirection:vertical()?"column":"row",flexShrink:0}}>
    <PageAction icon={PICTURE_IN_PICTURE} label={tr("rossi.detach")} testID="rossi-detach"
      onPress={() => pages.send({op:"detach",id:active()!})} />
    {circle() && !props.showSelectedClose ? <PageAction icon={CLOSE} testID="rossi-close-active"
      label={tr("bubble.close",{name:currentTitle()})} onPress={() => pages.send({op:"close",id:active()!})} /> : null}
  </View> : null;
  return <View testID="rossi-page-rail" accessibilityElementsHidden={!!props.hidden}
    style={{flexDirection:deck() ? props.edge==="bottom"?"column-reverse":"column" : props.horizontal?"row":"column",
      overflow:"hidden",pointerEvents:props.hidden?"none":"auto",
      ...(props.horizontal ? {height:props.hidden?0:barHeight(),flexShrink:0,minWidth:0} : {flex:1,minHeight:0}),
      alignItems:deck()?"stretch":"center",backgroundColor:theme().colors.surfaceContainerLow}}>
    {deck() ? <View class="flex-row items-center" testID="rossi-expanded-tools" style={{height:52,flexShrink:0}}>
      {pinned()}
      {toggle()}
      <Scroll class="flex-1" testID="rossi-expanded-title" style={{maxHeight:44,minWidth:0}}>
        <Text class="font-bold text-[13px]" style={{color:theme().colors.onSurface}}>{activeLabel()}</Text>
      </Scroll>
      {actions()}
    </View> : shortShelf() ? <View class="flex-col items-center justify-center" testID="rossi-short-tools" style={{flexShrink:0}}>
      {pinned()}
      <View class="flex-row items-center">{toggle()}{actions()}</View>
    </View> : <View class="items-center justify-center" style={{flexDirection:vertical()?"column":"row",flexShrink:0}}>
      {pinned()}
      {toggle()}
    </View>}
    <List testID="rossi-open-pages" role="tablist" accessibilityLabel={tr("rossi.pages")} class="flex-1"
      style={{alignSelf:"stretch",minWidth:0,minHeight:0}}
      ref={r => {list=r;}} horizontal={props.horizontal} each={pages.view().tabs} keyExtractor={p=>p.id}
      initialScrollIndex={index() >= 0 ? index() : undefined} contentStyle={circle()
        ? {paddingHorizontal:props.horizontal?2:8,paddingVertical:props.horizontal?6:2,gap:6} : {padding:8,gap:8}}
      estimatedItemSize={circle()?50:props.horizontal ? (props.mode === "compact" ? 152 : 202) : Math.min(224,props.width*1.1)+60}>
      {p => <Cover {...props} item={p()} />}
    </List>
    {shelf()?null:actions()}
  </View>;
}
