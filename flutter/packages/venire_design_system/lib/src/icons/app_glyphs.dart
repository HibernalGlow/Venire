// 来源：FlClash（https://github.com/chen08209/FlClash），GPL-3.0；
// 并合并 Rossi（`vendor/rossi/lib/icons/app_glyphs.dart`）补充符号与 Ptilo 共享符号。
// 按 Venire 单文件 <= 1000 行规范拆分到 `app_glyphs_part*.dart`，对外 API 保持 1:1 兼容。
import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/widgets.dart';
import 'package:prism_ui/icons/glyph.dart';

part 'app_glyphs_part1.dart';
part 'app_glyphs_part2.dart';
part 'app_glyphs_part3.dart';
part 'app_glyphs_part4.dart';
part 'app_glyphs_part5.dart';
part 'app_glyphs_part6.dart';

abstract final class AppGlyphs {
  static const dashboard = _g_dashboard;
  static const proxies = _g_proxies;
  static const profiles = _g_profiles;
  static const requests = _g_requests;
  static const clock = requests;
  static const history = _g_history;
  static const connections = _g_connections;
  static const dns = _g_dns;
  static const resources = _g_resources;
  static const logs = _g_logs;
  static const tools = _g_tools;
  static const target = _g_target;
  static const arrowBack = _g_arrowBack;
  static const chevronBack = _g_chevronBack;
  static const chevronForward = _g_chevronForward;
  static const chevronDown = _g_chevronDown;
  static const chevronUp = _g_chevronUp;
  static const picker = _g_picker;
  static const caretDown = _g_caretDown;
  static const arrowUp = _g_arrowUp;
  static const arrowDown = _g_arrowDown;
  static const scrollToTop = _g_scrollToTop;
  static const openExternal = _g_openExternal;
  static const undo = _g_undo;
  static const redo = _g_redo;
  static const sync = _g_sync;
  static const refresh = _g_refresh;
  static const reset = _g_reset;
  static const export = _g_export;
  static const upload = _g_upload;
  static const add = _g_add;
  static const addCircle = _g_addCircle;
  static const remove = _g_remove;
  static const close = _g_close;
  static const check = _g_check;
  static const checkDouble = _g_checkDouble;
  static const checkCircle = _g_checkCircle;
  static const block = _g_block;
  static const info = _g_info;
  static const warning = _g_warning;
  static const error = _g_error;
  static const more = _g_more;
  static const moreCircle = _g_moreCircle;
  static const dragHandle = _g_dragHandle;
  static const sort = _g_sort;
  static const sortAlpha = _g_sortAlpha;
  static const textShort = _g_textShort;
  static const wrap = _g_wrap;
  static const listAdd = _g_listAdd;
  static const edit = _g_edit;
  static const compose = _g_compose;
  static const delete = _g_delete;
  static const clearAll = _g_clearAll;
  static const copy = _g_copy;
  static const cut = _g_cut;
  static const paste = _g_paste;
  static const selectAll = _g_selectAll;
  static const deselect = _g_deselect;
  static const search = _g_search;
  static const findReplace = _g_findReplace;
  static const save = _g_save;
  static const importFile = _g_importFile;
  static const cloudDownload = _g_cloudDownload;
  static const cloudSync = _g_cloudSync;
  static const link = _g_link;
  static const send = _g_send;
  static const rules = _g_rules;
  static const code = _g_code;
  static const settings = _g_settings;
  static const sliders = _g_sliders;
  static const wrench = _g_wrench;
  static const toggle = _g_toggle;
  static const pin = _g_pin;
  static const eye = _g_eye;
  static const eyeOff = _g_eyeOff;
  static const lock = _g_lock;
  static const lockOpen = _g_lockOpen;
  static const key = _g_key;
  static const password = _g_password;
  static const account = _g_account;
  static const sparkle = _g_sparkle;
  static const bolt = _g_bolt;
  static const locate = _g_locate;
  static const star = _g_star;
  static const puzzle = _g_puzzle;
  static const customize = _g_customize;
  static const layers = _g_layers;
  static const sun = _g_sun;
  static const moon = _g_moon;
  static const themeAuto = _g_themeAuto;
  static const pureBlack = _g_pureBlack;
  static const palette = _g_palette;
  static const paintbrush = _g_paintbrush;
  static const eyedropper = _g_eyedropper;
  static const motion = _g_motion;
  static const blur = _g_blur;
  static const textSize = _g_textSize;
  static const language = _g_language;
  static const keyboard = _g_keyboard;
  static const photos = _g_photos;
  static const camera = _g_camera;
  static const qrCode = _g_qrCode;
  static const torch = _g_torch;
  static const torchOff = _g_torchOff;
  static const torchAuto = _g_torchAuto;
  static const vpn = _g_vpn;
  static const shuffle = _g_shuffle;
  static const split = _g_split;
  static const speed = _g_speed;
  static const dataUsage = _g_dataUsage;
  static const memory = _g_memory;
  static const cpu = _g_cpu;
  static const devices = _g_devices;
  static const broom = _g_broom;
  static const wifi = _g_wifi;
  static const wifiOff = _g_wifiOff;
  static const networkCheck = _g_networkCheck;
  static const gavel = _g_gavel;
  static const appsList = _g_appsList;
  static const layoutList = _g_layoutList;
  static const layoutTabs = _g_layoutTabs;
  static const columnsThree = _g_columnsThree;
  static const columnsTwo = _g_columnsTwo;
  static const columnsOne = _g_columnsOne;
  static const cardLarge = _g_cardLarge;
  static const cardMedium = _g_cardMedium;
  static const cardSmall = _g_cardSmall;
  static const iconTile = _g_iconTile;
  static const iconPlain = _g_iconPlain;
  static const arrowForward = _g_arrowForward;
  static const home = _g_home;
  static const folder = _g_folder;
  static const book = _g_book;
  static const tree = _g_tree;
  static const passThrough = _g_passThrough;
  static const fold = _g_fold;
  static const unfold = _g_unfold;
  static const rowsTwo = _g_rowsTwo;
  static const resize = _g_resize;
  static const openBook = _g_openBook;
  static const play = _g_play;
  static const pause = _g_pause;
  static const playCircle = _g_playCircle;
  static const pauseCircle = _g_pauseCircle;
  static const stopCircle = _g_stopCircle;
  static const skipNext = _g_skipNext;
  static const skipPrevious = _g_skipPrevious;
  static const seekForward = _g_seekForward;
  static const seekBackward = _g_seekBackward;
  static const fullscreen = _g_fullscreen;
  static const fullscreenExit = _g_fullscreenExit;
  static const zoomIn = _g_zoomIn;
  static const fitScreen = _g_fitScreen;
  static const openInFull = _g_openInFull;
  static const height = _g_height;
  static const article = _g_article;
  static const cropFree = _g_cropFree;
  static const cropSquare = _g_cropSquare;
  static const cropPortrait = _g_cropPortrait;
  static const aspectRatio = _g_aspectRatio;
  static const panorama = _g_panorama;
  static const slideshow = _g_slideshow;
  static const rotateRight = _g_rotateRight;
  static const rotateLeft = _g_rotateLeft;
  static const flip = _g_flip;
  static const heart = _g_heart;
  static const translate = _g_translate;
  static const hand = _g_hand;
  static const touch = _g_touch;
  static const gesture = _g_gesture;
  static const mouse = _g_mouse;
  static const bell = _g_bell;
  static const bellOff = _g_bellOff;
  static const volume = _g_volume;
  static const signalBars = _g_signalBars;
  static const signalBarsOff = _g_signalBarsOff;
  static const bluetooth = _g_bluetooth;
  static const router = _g_router;
  static const satellite = _g_satellite;
  static const cloud = _g_cloud;
  static const cloudDone = _g_cloudDone;
  static const download = _g_download;
  static const downloadDone = _g_downloadDone;
  static const downloading = _g_downloading;
  static const gridPlus = _g_gridPlus;
  static const quality = _g_quality;
  static const linearScale = _g_linearScale;
  static const place = _g_place;
  static const hourglass = _g_hourglass;
  static const storage = _g_storage;
  static const archive = _g_archive;
  static const box = _g_box;
  static const bookmark = _g_bookmark;
  static const wand = _g_wand;
  static const checklist = _g_checklist;
  static const equalizer = _g_equalizer;
  static const alignLeft = _g_alignLeft;
  static const alignCenter = _g_alignCenter;
  static const alignRight = _g_alignRight;
  static const alignHorizontalCenter = _g_alignHorizontalCenter;
  static const alignVerticalCenter = _g_alignVerticalCenter;
  static const vAlignTop = _g_vAlignTop;
  static const vAlignBottom = _g_vAlignBottom;
  static const comment = _g_comment;
  static const globe = _g_globe;
  static const brightnessAuto = _g_brightnessAuto;
  static const viewAgenda = _g_viewAgenda;
  static const folderCopy = _g_folderCopy;
  static const gradient = _g_gradient;
  static const dot = _g_dot;
  static const ring = _g_ring;
  static const checkBox = _g_checkBox;
  static const sell = _g_sell;
  static const battery6 = _g_battery6;
  static const battery5 = _g_battery5;
  static const battery4 = _g_battery4;
  static const battery3 = _g_battery3;
  static const battery2 = _g_battery2;
  static const battery1 = _g_battery1;
  static const batteryCharging = _g_batteryCharging;
  static const batteryAlert = _g_batteryAlert;
  static const trophy = _g_trophy;
  static const fire = _g_fire;
  static const dice = _g_dice;
  static const compass = _g_compass;
  static const storefront = _g_storefront;
  static const apps = _g_apps;
  static const category = _g_category;
  static const donut = _g_donut;
  static const subtitles = _g_subtitles;
  static const gamepad = _g_gamepad;
  static const rocket = _g_rocket;
  static const highlight = _g_highlight;
  static const bug = _g_bug;
  static const volumeOff = _g_volumeOff;
  static const contrast = _g_contrast;
  static const loop = _g_loop;
  static const power = _g_power;
  static const searchOff = _g_searchOff;
  static const shield = _g_shield;
  static const trend = _g_trend;
  static const calendar = _g_calendar;
  static const pieChart = _g_pieChart;
  static const music = _g_music;
  static const folderPlus = _g_folderPlus;
  static const menu = _g_menu;
  static const compress = _g_compress;
  static const pip = _g_pip;
  static const windowMinimize = _g_windowMinimize;
  static const windowMaximize = _g_windowMaximize;
  static const windowRestore = _g_windowRestore;
  static const brokenImage = _g_brokenImage;
  static const science = _g_science;
  static const reply = _g_reply;
  static const attach = _g_attach;
  static const radioChecked = _g_radioChecked;
  static const layersClear = _g_layersClear;
  static const leaderboard = _g_leaderboard;
  static const calendarDay = _g_calendarDay;
  static const calendarWeek = _g_calendarWeek;
  static const calendarMonth = _g_calendarMonth;
  static const gridView = _g_gridView;
  static const filter = _g_filter;
  static const filterOff = _g_filterOff;
  static const people = _g_people;
  static const personAdd = _g_personAdd;
  static const personRemove = _g_personRemove;
  static const bookmarkAdd = _g_bookmarkAdd;
  static const bookmarkRemove = _g_bookmarkRemove;
  static const loopOne = _g_loopOne;
  static const northWest = _g_northWest;
  static const merge = _g_merge;
  static const login = _g_login;
  static const textIncrease = _g_textIncrease;
  static const textDecrease = _g_textDecrease;
  static const headphones = _g_headphones;
  static const thumbUp = _g_thumbUp;
  static const rssFeed = _g_rssFeed;
  static const subtitlesOff = _g_subtitlesOff;
  static const puzzleOff = _g_puzzleOff;
  static const keyOff = _g_keyOff;
  static const unarchive = _g_unarchive;
  static const volumeDown = _g_volumeDown;
  static const chevronDoubleBack = _g_chevronDoubleBack;
  static const chevronDoubleForward = _g_chevronDoubleForward;
  static const badgeNew = _g_badgeNew;
  static const paw = _g_paw;
  static const barChart = _g_barChart;
  static const dynamicFeed = _g_dynamicFeed;
  static const workspaces = _g_workspaces;
  static const pixiv = _g_pixiv;
  static const pixivSearch = _g_pixivSearch;

  static Glyph sidebar(double progress) {
    final divider = lerpDouble(8.5, 11.5, progress)!;
    return Glyph([
      const GlyphBox(3, 4.5, 21, 19.5, 3.5),
      GlyphPolyline([
        GlyphVertex(divider, 4.5),
        GlyphVertex(divider, 19.5),
      ], role: GlyphRole.detail),
      for (final y in const [8.5, 11.0, 13.5])
        GlyphPolyline([
          GlyphVertex(5.5, y),
          GlyphVertex(divider - 2.5, y),
        ], role: GlyphRole.detail),
    ], matchTextDirection: true);
  }

  /// Play at 0, pause at 1; past either end it keeps turning, so it bounces.
  static Glyph playPause(double progress) {
    final fold = progress.clamp(0.0, 1.0);
    final turn = math.pi / 2 * progress;
    if (fold == 0) {
      return Glyph([
        GlyphPolyline([
          for (final corner in _playCorners) _turnedVertex(corner, turn),
        ], closed: true),
      ]);
    }
    return Glyph([
      for (final (half, bar) in _playHalves)
        GlyphPolyline([
          for (var i = 0; i < bar.length; i++)
            _turnedVertex(Offset.lerp(half[i], bar[i], fold)!, turn),
        ], closed: true),
    ]);
  }

  static const _playCorners = [
    Offset(8.3, 5.6),
    Offset(18.8, 12),
    Offset(8.3, 18.4),
  ];

  static const _playHalves = [
    (
      [Offset(8.3, 5.6), Offset(18.8, 12), Offset(18.8, 12), Offset(8.3, 12)],
      [
        Offset(5.9, 6.9),
        Offset(18.1, 6.9),
        Offset(18.1, 9.1),
        Offset(5.9, 9.1),
      ],
    ),
    (
      [Offset(8.3, 12), Offset(18.8, 12), Offset(18.8, 12), Offset(8.3, 18.4)],
      [
        Offset(5.9, 14.9),
        Offset(18.1, 14.9),
        Offset(18.1, 17.1),
        Offset(5.9, 17.1),
      ],
    ),
  ];

  static GlyphVertex _turnedVertex(Offset corner, double angle) {
    final offset = corner - const Offset(12, 12);
    return GlyphVertex(
      12 + offset.dx * math.cos(angle) - offset.dy * math.sin(angle),
      12 + offset.dx * math.sin(angle) + offset.dy * math.cos(angle),
      1.2,
    );
  }

  static Glyph backFor(TargetPlatform platform) {
    if (kIsWeb) {
      return arrowBack;
    }
    return switch (platform) {
      TargetPlatform.iOS || TargetPlatform.macOS => chevronBack,
      _ => arrowBack,
    };
  }

}
