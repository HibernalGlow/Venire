/**
 * Flutter -> NSH 1:1 parity for `flutter/packages/venire_design_system/lib/src/`:
 * - `icons/animated_glyph_icon.dart`: `AnimatedGlyphIcon`
 * - `icons/morphing_glyph.dart`: `MorphingGlyph`
 * - `icons/app_glyphs.dart`: `AppGlyphs` (incl. `sidebar`, `playPause`, `backFor`)
 * - `icons/venire_glyph_resolver.dart`: `VenireGlyphs`, `VenireAutoGlyphIcon`
 * - Re-exports `notify`, `context_menu`, `desktop` from `./icons_menu_desktop_part{2,3,4}`.
 */
import { Canvas, Text, View, cleanup, signal, type JSX, type ViewStyle } from "nsh";
import { useVenireExpressiveTheme } from "../../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { VenireGlyph, type VenireGlyphName } from "../../../../packages/venire-ui/src/components/icons/VenireGlyph";

export * from "./icons_menu_desktop_part2";
export * from "./icons_menu_desktop_part3";
export * from "./icons_menu_desktop_part4";

export enum GlyphRole {
  stroke = "stroke",
  detail = "detail",
}

export interface GlyphVertex { readonly x: number; readonly y: number; readonly radius: number; }
export interface GlyphPolyline { readonly kind: "polyline"; readonly vertices: readonly GlyphVertex[]; readonly closed: boolean; readonly role: GlyphRole; }
export interface GlyphBox { readonly kind: "box"; readonly left: number; readonly top: number; readonly right: number; readonly bottom: number; readonly radius: number; readonly role: GlyphRole; }
export type GlyphShape = GlyphPolyline | GlyphBox;
export interface Glyph { readonly name?: VenireGlyphName | string; readonly shapes?: readonly GlyphShape[]; readonly matchTextDirection?: boolean; }
export type TargetPlatformName = "macOS" | "iOS" | "windows" | "linux" | "android" | "fuchsia" | "web";

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}
function lerpNum(a: number, b: number, t: number): number { return a + (b - a) * t; }
function lerpPoint(a: readonly [number, number], b: readonly [number, number], t: number): readonly [number, number] {
  return [lerpNum(a[0], b[0], t), lerpNum(a[1], b[1], t)];
}
function turnedVertex(corner: readonly [number, number], angle: number): GlyphVertex {
  const dx = corner[0] - 12, dy = corner[1] - 12;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return { x: 12 + dx * cos - dy * sin, y: 12 + dx * sin + dy * cos, radius: 1.2 };
}
const g = (name: string, matchTextDirection = false): Glyph => ({ name, matchTextDirection });

const PLAY_CORNERS: readonly (readonly [number, number])[] = [[8.3, 5.6], [18.8, 12], [8.3, 18.4]];
const PLAY_HALVES: readonly (readonly [readonly (readonly [number, number])[], readonly (readonly [number, number])[]])[] = [
  [[[8.3, 5.6], [18.8, 12], [18.8, 12], [8.3, 12]], [[5.9, 6.9], [18.1, 6.9], [18.1, 9.1], [5.9, 9.1]]],
  [[[8.3, 12], [18.8, 12], [18.8, 12], [8.3, 18.4]], [[5.9, 14.9], [18.1, 14.9], [18.1, 17.1], [5.9, 17.1]]],
];

export const AppGlyphs = {
  dashboard: g("dashboard"), proxies: g("proxies"), profiles: g("profiles"), requests: g("requests"),
  clock: g("requests"), history: g("history"), connections: g("connections"), dns: g("dns"),
  resources: g("resources"), logs: g("logs"), tools: g("tools"), target: g("target"),
  arrowBack: g("arrowBack", true), chevronBack: g("chevronBack", true), chevronForward: g("chevronForward", true),
  chevronDown: g("chevronDown"), chevronUp: g("chevronUp"), picker: g("picker"), caretDown: g("caretDown"),
  arrowUp: g("arrowUp"), arrowDown: g("arrowDown"), scrollToTop: g("scrollToTop"), openExternal: g("openExternal", true),
  undo: g("undo", true), redo: g("redo", true), sync: g("sync"), refresh: g("refresh"),
  reset: g("reset"), export: g("export", true), upload: g("upload"), add: g("add"),
  addCircle: g("addCircle"), remove: g("remove"), close: g("close"), check: g("check"),
  checkDouble: g("checkDouble"), checkCircle: g("checkCircle"), block: g("block"), info: g("info"),
  warning: g("warning"), error: g("error"), more: g("more"), moreCircle: g("moreCircle"),
  dragHandle: g("dragHandle"), sort: g("sort"), sortAlpha: g("sortAlpha"), textShort: g("textShort"),
  wrap: g("wrap"), listAdd: g("listAdd"), edit: g("edit"), compose: g("compose"),
  delete: g("delete"), clearAll: g("clearAll"), copy: g("copy"), cut: g("cut"),
  paste: g("paste"), selectAll: g("selectAll"), deselect: g("deselect"), search: g("search"),
  findReplace: g("findReplace"), save: g("save"), importFile: g("importFile"), cloudDownload: g("cloudDownload"),
  cloudSync: g("cloudSync"), link: g("link"), send: g("send", true), rules: g("rules"),
  code: g("code"), settings: g("settings"), sliders: g("sliders"), wrench: g("wrench"),
  toggle: g("toggle"), pin: g("pin"), eye: g("eye"), eyeOff: g("eyeOff"),
  lock: g("lock"), lockOpen: g("lockOpen"), key: g("key"), password: g("password"),
  account: g("account"), sparkle: g("sparkle"), bolt: g("bolt"), locate: g("locate"),
  star: g("star"), puzzle: g("puzzle"), customize: g("customize"), layers: g("layers"),
  sun: g("sun"), moon: g("moon"), themeAuto: g("themeAuto"), pureBlack: g("pureBlack"),
  palette: g("palette"), paintbrush: g("paintbrush"), eyedropper: g("eyedropper"), motion: g("motion"),
  blur: g("blur"), textSize: g("textSize"), language: g("language"), keyboard: g("keyboard"),
  photos: g("photos"), camera: g("camera"), qrCode: g("qrCode"), torch: g("torch"),
  torchOff: g("torchOff"), torchAuto: g("torchAuto"), vpn: g("vpn"), shuffle: g("shuffle"),
  split: g("split"), speed: g("speed"), dataUsage: g("dataUsage"), memory: g("memory"),
  cpu: g("cpu"), devices: g("devices"), broom: g("broom"), wifi: g("wifi"),
  wifiOff: g("wifiOff"), networkCheck: g("networkCheck"), gavel: g("gavel"), appsList: g("appsList"),
  layoutList: g("layoutList"), layoutTabs: g("layoutTabs"), columnsThree: g("columnsThree"), columnsTwo: g("columnsTwo"),
  columnsOne: g("columnsOne"), cardLarge: g("cardLarge"), cardMedium: g("cardMedium"), cardSmall: g("cardSmall"),
  iconTile: g("iconTile"), iconPlain: g("iconPlain"), arrowForward: g("arrowForward", true), home: g("home"),
  folder: g("folder"), book: g("book"), tree: g("tree"), passThrough: g("passThrough"),
  fold: g("fold"), unfold: g("unfold"), rowsTwo: g("rowsTwo"), resize: g("resize"),
  openBook: g("openBook"), play: g("play"), pause: g("pause"), playCircle: g("playCircle"),
  pauseCircle: g("pauseCircle"), stopCircle: g("stopCircle"), skipNext: g("skipNext"), skipPrevious: g("skipPrevious"),
  seekForward: g("seekForward"), seekBackward: g("seekBackward"), fullscreen: g("fullscreen"), fullscreenExit: g("fullscreenExit"),
  zoomIn: g("zoomIn"), fitScreen: g("fitScreen"), openInFull: g("openInFull"), height: g("height"),
  article: g("article"), cropFree: g("cropFree"), cropSquare: g("cropSquare"), cropPortrait: g("cropPortrait"),
  aspectRatio: g("aspectRatio"), panorama: g("panorama"), slideshow: g("slideshow"), rotateRight: g("rotateRight"),
  rotateLeft: g("rotateLeft"), flip: g("flip"), heart: g("heart"), translate: g("translate"),
  hand: g("hand"), touch: g("touch"), gesture: g("gesture"), mouse: g("mouse"),
  bell: g("bell"), bellOff: g("bellOff"), volume: g("volume"), signalBars: g("signalBars"),
  signalBarsOff: g("signalBarsOff"), bluetooth: g("bluetooth"), router: g("router"), satellite: g("satellite"),
  cloud: g("cloud"), cloudDone: g("cloudDone"), download: g("download"), downloadDone: g("downloadDone"),
  downloading: g("downloading"), gridPlus: g("gridPlus"), quality: g("quality"), linearScale: g("linearScale"),
  place: g("place"), hourglass: g("hourglass"), storage: g("storage"), archive: g("archive"),
  box: g("box"), bookmark: g("bookmark"), wand: g("wand"), checklist: g("checklist"),
  equalizer: g("equalizer"), alignLeft: g("alignLeft"), alignCenter: g("alignCenter"), alignRight: g("alignRight"),
  alignHorizontalCenter: g("alignHorizontalCenter"), alignVerticalCenter: g("alignVerticalCenter"),
  vAlignTop: g("vAlignTop"), vAlignBottom: g("vAlignBottom"), comment: g("comment"), globe: g("globe"),
  brightnessAuto: g("brightnessAuto"), viewAgenda: g("viewAgenda"), folderCopy: g("folderCopy"), gradient: g("gradient"),
  dot: g("dot"), ring: g("ring"), checkBox: g("checkBox"), sell: g("sell"),
  battery6: g("battery6"), battery5: g("battery5"), battery4: g("battery4"), battery3: g("battery3"),
  battery2: g("battery2"), battery1: g("battery1"), batteryCharging: g("batteryCharging"), batteryAlert: g("batteryAlert"),
  trophy: g("trophy"), fire: g("fire"), dice: g("dice"), compass: g("compass"),
  storefront: g("storefront"), apps: g("apps"), category: g("category"), donut: g("donut"),
  subtitles: g("subtitles"), gamepad: g("gamepad"), rocket: g("rocket"), highlight: g("highlight"),
  bug: g("bug"), volumeOff: g("volumeOff"), contrast: g("contrast"), loop: g("loop"),
  power: g("power"), searchOff: g("searchOff"), shield: g("shield"), trend: g("trend"),
  calendar: g("calendar"), pieChart: g("pieChart"), music: g("music"), folderPlus: g("folderPlus"),
  menu: g("menu"), compress: g("compress"), pip: g("pip"), windowMinimize: g("windowMinimize"),
  windowMaximize: g("windowMaximize"), windowRestore: g("windowRestore"), brokenImage: g("brokenImage"),
  science: g("science"), reply: g("reply", true), attach: g("attach"), radioChecked: g("radioChecked"),
  layersClear: g("layersClear"), leaderboard: g("leaderboard"), calendarDay: g("calendarDay"),
  calendarWeek: g("calendarWeek"), calendarMonth: g("calendarMonth"), gridView: g("gridView"),
  filter: g("filter"), filterOff: g("filterOff"), people: g("people"), personAdd: g("personAdd"),
  personRemove: g("personRemove"), bookmarkAdd: g("bookmarkAdd"), bookmarkRemove: g("bookmarkRemove"),
  loopOne: g("loopOne"), northWest: g("northWest"), merge: g("merge"), login: g("login"),
  textIncrease: g("textIncrease"), textDecrease: g("textDecrease"), headphones: g("headphones"),
  thumbUp: g("thumbUp"), rssFeed: g("rssFeed"), subtitlesOff: g("subtitlesOff"), puzzleOff: g("puzzleOff"),
  keyOff: g("keyOff"), unarchive: g("unarchive"), volumeDown: g("volumeDown"),
  chevronDoubleBack: g("chevronDoubleBack", true), chevronDoubleForward: g("chevronDoubleForward", true),
  badgeNew: g("badgeNew"), paw: g("paw"), barChart: g("barChart"), dynamicFeed: g("dynamicFeed"),
  workspaces: g("workspaces"), pixiv: g("pixiv"), pixivSearch: g("pixivSearch"),

  sidebar(progress: number): Glyph {
    const divider = lerpNum(8.5, 11.5, progress);
    const shapes: GlyphShape[] = [
      { kind: "box", left: 3, top: 4.5, right: 21, bottom: 19.5, radius: 3.5, role: GlyphRole.stroke },
      { kind: "polyline", vertices: [{ x: divider, y: 4.5, radius: 0 }, { x: divider, y: 19.5, radius: 0 }], closed: false, role: GlyphRole.detail },
      ...[8.5, 11.0, 13.5].map((y): GlyphPolyline => ({
        kind: "polyline", vertices: [{ x: 5.5, y, radius: 0 }, { x: divider - 2.5, y, radius: 0 }], closed: false, role: GlyphRole.detail,
      })),
    ];
    return { name: "sidebar", shapes, matchTextDirection: true };
  },

  playPause(progress: number): Glyph {
    const fold = Math.max(0, Math.min(1, progress));
    const turn = (Math.PI / 2) * progress;
    if (fold === 0) {
      return {
        name: "play",
        shapes: [{ kind: "polyline", vertices: PLAY_CORNERS.map((c) => turnedVertex(c, turn)), closed: true, role: GlyphRole.stroke }],
      };
    }
    return {
      name: fold >= 1 ? "pause" : "playPause",
      shapes: PLAY_HALVES.map(([half, bar]): GlyphPolyline => ({
        kind: "polyline", vertices: bar.map((t, i) => turnedVertex(lerpPoint(half[i], t, fold), turn)), closed: true, role: GlyphRole.stroke,
      })),
    };
  },

  backFor(platform: TargetPlatformName): Glyph {
    if (platform === "web") return AppGlyphs.arrowBack;
    if (platform === "iOS" || platform === "macOS") return AppGlyphs.chevronBack;
    return AppGlyphs.arrowBack;
  },
} as const;

export interface GlyphIconProps { readonly glyph: Glyph; readonly fill?: number; readonly size?: number; readonly color?: string; }

export function GlyphIcon(props: GlyphIconProps): JSX.Element {
  const theme = useVenireExpressiveTheme()();
  const size = props.size ?? 20;
  const color = props.color ?? theme.colors.onSurface;
  const fill = Math.max(0, Math.min(1, props.fill ?? 0));
  if (props.glyph.shapes && props.glyph.shapes.length > 0) {
    const shapes = props.glyph.shapes;
    return (
      <Canvas
        style={{ width: size, height: size }}
        draw={(cx, box) => {
          const sx = box.width / 24, sy = box.height / 24;
          cx.lineWidth = Math.max(1.2, 1.75 * Math.min(sx, sy));
          cx.lineCap = "round"; cx.lineJoin = "round"; cx.strokeStyle = color; cx.fillStyle = color;
          for (const shape of shapes) {
            if (shape.kind === "box") {
              const x = shape.left * sx, y = shape.top * sy, w = (shape.right - shape.left) * sx, h = (shape.bottom - shape.top) * sy;
              const r = Math.min(shape.radius * Math.min(sx, sy), w / 2, h / 2);
              cx.beginPath(); cx.moveTo(x + r, y); cx.lineTo(x + w - r, y);
              cx.quadraticCurveTo(x + w, y, x + w, y + r); cx.lineTo(x + w, y + h - r);
              cx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); cx.lineTo(x + r, y + h);
              cx.quadraticCurveTo(x, y + h, x, y + h - r); cx.lineTo(x, y + r);
              cx.quadraticCurveTo(x, y, x + r, y); cx.closePath(); cx.stroke();
            } else if (shape.vertices.length > 0) {
              cx.beginPath(); cx.moveTo(shape.vertices[0].x * sx, shape.vertices[0].y * sy);
              for (let i = 1; i < shape.vertices.length; i++) cx.lineTo(shape.vertices[i].x * sx, shape.vertices[i].y * sy);
              if (shape.closed) { cx.closePath(); if (fill > 0.25) cx.fill(); else cx.stroke(); }
              else cx.stroke();
            }
          }
        }}
      />
    );
  }
  return <VenireGlyph name={(props.glyph.name ?? "info") as VenireGlyphName} size={size} color={() => color} />;
}

const FILL_DURATION_MS = 350;
const POP_SCALE = 0.1;

export interface AnimatedGlyphIconProps { readonly glyph: Glyph; readonly filled: boolean; readonly size?: number; readonly color?: string; }

export function AnimatedGlyphIcon(props: AnimatedGlyphIconProps): JSX.Element {
  const fillVal = signal(props.filled ? 1 : 0);
  const popVal = signal(0);
  const timer = setInterval(() => {
    const cur = fillVal(), goal = props.filled ? 1 : 0, step = 16 / FILL_DURATION_MS;
    if (Math.abs(cur - goal) > 0.001) {
      fillVal.set(cur < goal ? Math.min(goal, cur + step) : Math.max(goal, cur - step));
      if (goal === 1 && cur < goal) popVal.set(Math.min(1, popVal() + step));
    } else if (popVal() > 0) popVal.set(0);
  }, 16);
  cleanup(() => clearInterval(timer));
  const wrapStyle: ViewStyle = { alignItems: "center", justifyContent: "center", transform: [{ scale: 1 + Math.sin(Math.PI * popVal()) * POP_SCALE }] };
  return (
    <View testID="animated_glyph_icon" style={wrapStyle}>
      <GlyphIcon glyph={props.glyph} fill={easeInOutCubic(fillVal())} size={props.size} color={props.color} />
    </View>
  );
}

export interface MorphingGlyphProps {
  readonly on: boolean; readonly builder?: (progress: number) => Glyph; readonly glyph?: Glyph;
  readonly turns?: number; readonly size?: number; readonly color?: string; readonly isRtl?: boolean;
}

export function MorphingGlyph(props: MorphingGlyphProps): JSX.Element {
  const raw = signal(props.on ? 1 : 0);
  const timer = setInterval(() => {
    const cur = raw(), goal = props.on ? 1 : 0, step = 16 / MorphingGlyph.durationMs;
    if (Math.abs(cur - goal) > 0.001) raw.set(cur < goal ? Math.min(goal, cur + step) : Math.max(goal, cur - step));
  }, 16);
  cleanup(() => clearInterval(timer));
  const progress = easeInOutCubic(raw());
  const rendered = props.builder ? props.builder(progress) : (props.glyph ?? AppGlyphs.dot);
  const turns = props.turns ?? 0;
  if (turns === 0) return <GlyphIcon glyph={rendered} size={props.size} color={props.color} />;
  const sign = rendered.matchTextDirection && props.isRtl ? -1 : 1;
  return (
    <View style={{ alignItems: "center", justifyContent: "center", transform: [{ rotate: `${sign * turns * progress * 360}deg` }] }}>
      <GlyphIcon glyph={rendered} size={props.size} color={props.color} />
    </View>
  );
}
MorphingGlyph.durationMs = 350;

export interface ResolvedVenireGlyph { readonly glyph: Glyph; readonly filled: boolean; }

const ICON_DATA_MAP: Readonly<Record<string, ResolvedVenireGlyph>> = {
  arrow_back: { glyph: AppGlyphs.arrowBack, filled: false }, arrow_back_rounded: { glyph: AppGlyphs.arrowBack, filled: false },
  arrow_forward_rounded: { glyph: AppGlyphs.arrowForward, filled: false }, arrow_upward_rounded: { glyph: AppGlyphs.arrowUp, filled: false },
  arrow_downward_rounded: { glyph: AppGlyphs.arrowDown, filled: false }, chevron_left_rounded: { glyph: AppGlyphs.chevronBack, filled: false },
  chevron_right_rounded: { glyph: AppGlyphs.chevronForward, filled: false }, keyboard_arrow_down_rounded: { glyph: AppGlyphs.chevronDown, filled: false },
  expand_more_rounded: { glyph: AppGlyphs.chevronDown, filled: false }, keyboard_arrow_up_rounded: { glyph: AppGlyphs.chevronUp, filled: false },
  expand_less_rounded: { glyph: AppGlyphs.chevronUp, filled: false }, home_rounded: { glyph: AppGlyphs.home, filled: true },
  home_outlined: { glyph: AppGlyphs.home, filled: false }, vertical_align_top_rounded: { glyph: AppGlyphs.vAlignTop, filled: false },
  vertical_align_bottom_rounded: { glyph: AppGlyphs.vAlignBottom, filled: false }, open_in_new_rounded: { glyph: AppGlyphs.openExternal, filled: false },
  fullscreen_rounded: { glyph: AppGlyphs.fullscreen, filled: false }, fullscreen_exit_rounded: { glyph: AppGlyphs.fullscreenExit, filled: false },
  menu_rounded: { glyph: AppGlyphs.menu, filled: false }, view_sidebar_rounded: { glyph: AppGlyphs.sidebar(0), filled: false },
  favorite: { glyph: AppGlyphs.heart, filled: true }, favorite_rounded: { glyph: AppGlyphs.heart, filled: true },
  favorite_border_rounded: { glyph: AppGlyphs.heart, filled: false }, bookmark_rounded: { glyph: AppGlyphs.bookmark, filled: true },
  bookmark_border_rounded: { glyph: AppGlyphs.bookmark, filled: false }, star_rounded: { glyph: AppGlyphs.star, filled: true },
  star_border_rounded: { glyph: AppGlyphs.star, filled: false }, person_rounded: { glyph: AppGlyphs.account, filled: true },
  person_outline_rounded: { glyph: AppGlyphs.account, filled: false }, push_pin_rounded: { glyph: AppGlyphs.pin, filled: true },
  push_pin_outlined: { glyph: AppGlyphs.pin, filled: false }, close: { glyph: AppGlyphs.close, filled: false },
  close_rounded: { glyph: AppGlyphs.close, filled: false }, add_rounded: { glyph: AppGlyphs.add, filled: false },
  remove_rounded: { glyph: AppGlyphs.remove, filled: false }, check_rounded: { glyph: AppGlyphs.check, filled: false },
  check_circle_rounded: { glyph: AppGlyphs.checkCircle, filled: true }, circle_outlined: { glyph: AppGlyphs.ring, filled: false },
  refresh_rounded: { glyph: AppGlyphs.refresh, filled: false }, restart_alt_rounded: { glyph: AppGlyphs.reset, filled: false },
  sync_rounded: { glyph: AppGlyphs.sync, filled: false }, download_rounded: { glyph: AppGlyphs.download, filled: false },
  upload_rounded: { glyph: AppGlyphs.upload, filled: false }, edit_rounded: { glyph: AppGlyphs.edit, filled: false },
  delete_rounded: { glyph: AppGlyphs.delete, filled: true }, delete_outline_rounded: { glyph: AppGlyphs.delete, filled: false },
  copy_rounded: { glyph: AppGlyphs.copy, filled: false }, more_vert_rounded: { glyph: AppGlyphs.more, filled: false },
  more_horiz_rounded: { glyph: AppGlyphs.moreCircle, filled: false }, drag_handle_rounded: { glyph: AppGlyphs.dragHandle, filled: false },
  search_rounded: { glyph: AppGlyphs.search, filled: false }, dashboard_customize_rounded: { glyph: AppGlyphs.customize, filled: true },
  settings_rounded: { glyph: AppGlyphs.settings, filled: true }, settings_outlined: { glyph: AppGlyphs.settings, filled: false },
  filter_list_rounded: { glyph: AppGlyphs.filter, filled: false }, sort_rounded: { glyph: AppGlyphs.sort, filled: false },
  visibility_rounded: { glyph: AppGlyphs.eye, filled: true }, visibility_off_rounded: { glyph: AppGlyphs.eyeOff, filled: true },
  notifications_rounded: { glyph: AppGlyphs.bell, filled: true }, notifications_off_rounded: { glyph: AppGlyphs.bellOff, filled: true },
  info_rounded: { glyph: AppGlyphs.info, filled: true }, warning_amber_rounded: { glyph: AppGlyphs.warning, filled: false },
  error_rounded: { glyph: AppGlyphs.error, filled: true }, play_arrow_rounded: { glyph: AppGlyphs.play, filled: true },
  pause_rounded: { glyph: AppGlyphs.pause, filled: false }, folder_rounded: { glyph: AppGlyphs.folder, filled: true },
  lock_rounded: { glyph: AppGlyphs.lock, filled: true }, lock_open_rounded: { glyph: AppGlyphs.lockOpen, filled: false },
  translate_rounded: { glyph: AppGlyphs.translate, filled: false }, palette_rounded: { glyph: AppGlyphs.palette, filled: true },
  dark_mode_rounded: { glyph: AppGlyphs.moon, filled: true }, light_mode_rounded: { glyph: AppGlyphs.sun, filled: true },
};

export const VenireGlyphs = {
  resolve(iconName: string): ResolvedVenireGlyph | null { return ICON_DATA_MAP[iconName] ?? null; },
} as const;

export interface VenireAutoGlyphIconProps {
  readonly glyph?: Glyph | null; readonly iconData?: string | null; readonly filled?: boolean;
  readonly animated?: boolean; readonly size?: number; readonly color?: string;
}

export function VenireAutoGlyphIcon(props: VenireAutoGlyphIconProps): JSX.Element {
  const theme = useVenireExpressiveTheme()();
  const resolvedColor = props.color ?? theme.colors.onSurface;
  const resolvedSize = props.size ?? 20;
  let effectiveGlyph: Glyph | null = null;
  let effectiveFilled = props.filled ?? false;
  if (props.glyph) { effectiveGlyph = props.glyph; effectiveFilled = props.filled ?? false; }
  else if (props.iconData) {
    const mapped = VenireGlyphs.resolve(props.iconData);
    if (!mapped) return <Text style={{ fontSize: resolvedSize * 0.8, color: resolvedColor }}>•</Text>;
    effectiveGlyph = mapped.glyph; effectiveFilled = props.filled ?? mapped.filled;
  } else return <View style={{ width: 0, height: 0 }} />;
  if (props.animated) return <AnimatedGlyphIcon glyph={effectiveGlyph} filled={effectiveFilled} size={resolvedSize} color={resolvedColor} />;
  return <GlyphIcon glyph={effectiveGlyph} fill={effectiveFilled ? 1 : 0} size={resolvedSize} color={resolvedColor} />;
}
VenireAutoGlyphIcon.fromIconData = (iconData: string, options?: { filled?: boolean; animated?: boolean; size?: number; color?: string }): JSX.Element => (
  <VenireAutoGlyphIcon iconData={iconData} filled={options?.filled} animated={options?.animated} size={options?.size} color={options?.color} />
);
