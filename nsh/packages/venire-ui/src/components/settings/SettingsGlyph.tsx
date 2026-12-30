import { Canvas } from "nsh";

/**
 * Vector glyph names used by real callers of Ptilo settings leaf components
 * (`ptilo_cards_setting_controls.dart`, `ptilo_cards_setting_entries.dart`,
 * `ptilo_settings_sections.dart`, `ptilo_network_proxy_bypass_tile.dart`,
 * `ptilo_network_mode_settings.dart`, `ptilo_settings_window_chrome.dart`,
 * `ptilo_performance_settings.dart`, `ptilo_sync_backup_sections.dart`).
 */
export type SettingsGlyphName =
  | "check"
  | "checkCircle"
  | "close"
  | "chevronDown"
  | "chevronUp"
  | "chevronForward"
  | "arrowBack"
  | "split"
  | "bolt"
  | "title"
  | "person"
  | "favorite"
  | "sparkle"
  | "visibilityOff"
  | "hd"
  | "speed"
  | "public"
  | "lock"
  | "gridView"
  | "viewDay"
  | "palette"
  | "menuBook"
  | "bookmark"
  | "backup"
  | "restore"
  | "dataObject"
  | "cropPortrait"
  | "gradient"
  | "viewAgenda"
  | "eco"
  | "motionPhotos"
  | "tune";

const SETTINGS_GLYPH_LABELS: Record<SettingsGlyphName, string> = {
  check: "已选",
  checkCircle: "已完成",
  close: "关闭",
  chevronDown: "展开",
  chevronUp: "收起",
  chevronForward: "前往",
  arrowBack: "返回",
  split: "分栏",
  bolt: "性能",
  title: "标题",
  person: "账号",
  favorite: "收藏",
  sparkle: "智能",
  visibilityOff: "隐藏",
  hd: "高清",
  speed: "速度",
  public: "网络",
  lock: "安全",
  gridView: "网格视图",
  viewDay: "单日视图",
  palette: "主题配色",
  menuBook: "阅读",
  bookmark: "书签",
  backup: "备份",
  restore: "恢复",
  dataObject: "数据",
  cropPortrait: "竖屏",
  gradient: "渐变",
  viewAgenda: "列表视图",
  eco: "节能",
  motionPhotos: "动效",
  tune: "调节",
};

export interface SettingsGlyphProps {
  readonly name: () => SettingsGlyphName;
  readonly size: number;
  readonly color: () => string;
  readonly accessibilityLabel?: string;
}

export function SettingsGlyph(props: SettingsGlyphProps) {
  return (
    <Canvas
      accessibilityLabel={props.accessibilityLabel ?? SETTINGS_GLYPH_LABELS[props.name()]}
      style={{ width: props.size, height: props.size, flexShrink: 0 }}
      draw={(cx, sz) => {
        const u = Math.min(sz.width, sz.height) / 24;
        const col = props.color();
        cx.strokeStyle = col;
        cx.fillStyle = col;
        cx.lineWidth = 2.0 * u;
        cx.lineCap = "round";
        cx.lineJoin = "round";

        switch (props.name()) {
          case "check":
            cx.beginPath();
            cx.moveTo(5.2 * u, 12.6 * u);
            cx.lineTo(10.0 * u, 17.2 * u);
            cx.lineTo(18.8 * u, 7.2 * u);
            cx.stroke();
            break;
          case "checkCircle":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 9.2 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(8.0 * u, 12.2 * u);
            cx.lineTo(10.8 * u, 15.0 * u);
            cx.lineTo(16.2 * u, 9.2 * u);
            cx.stroke();
            break;
          case "close":
            cx.beginPath();
            cx.moveTo(6.5 * u, 6.5 * u);
            cx.lineTo(17.5 * u, 17.5 * u);
            cx.moveTo(17.5 * u, 6.5 * u);
            cx.lineTo(6.5 * u, 17.5 * u);
            cx.stroke();
            break;
          case "chevronDown":
            cx.beginPath();
            cx.moveTo(6.5 * u, 9.5 * u);
            cx.lineTo(12 * u, 15 * u);
            cx.lineTo(17.5 * u, 9.5 * u);
            cx.stroke();
            break;
          case "chevronUp":
            cx.beginPath();
            cx.moveTo(6.5 * u, 14.5 * u);
            cx.lineTo(12 * u, 9 * u);
            cx.lineTo(17.5 * u, 14.5 * u);
            cx.stroke();
            break;
          case "chevronForward":
            cx.beginPath();
            cx.moveTo(9.5 * u, 6.5 * u);
            cx.lineTo(15 * u, 12 * u);
            cx.lineTo(9.5 * u, 17.5 * u);
            cx.stroke();
            break;
          case "arrowBack":
            cx.beginPath();
            cx.moveTo(19 * u, 12 * u);
            cx.lineTo(5.5 * u, 12 * u);
            cx.moveTo(11.5 * u, 6 * u);
            cx.lineTo(5.5 * u, 12 * u);
            cx.lineTo(11.5 * u, 18 * u);
            cx.stroke();
            break;
          case "split":
            cx.beginPath();
            cx.moveTo(12 * u, 19.5 * u);
            cx.lineTo(12 * u, 11.5 * u);
            cx.lineTo(6.5 * u, 6 * u);
            cx.moveTo(12 * u, 11.5 * u);
            cx.lineTo(17.5 * u, 6 * u);
            cx.moveTo(6.5 * u, 9.5 * u);
            cx.lineTo(6.5 * u, 6 * u);
            cx.lineTo(10 * u, 6 * u);
            cx.moveTo(14 * u, 6 * u);
            cx.lineTo(17.5 * u, 6 * u);
            cx.lineTo(17.5 * u, 9.5 * u);
            cx.stroke();
            break;
          case "bolt":
            cx.beginPath();
            cx.moveTo(13.5 * u, 3.5 * u);
            cx.lineTo(6.5 * u, 13 * u);
            cx.lineTo(12 * u, 13 * u);
            cx.lineTo(10.5 * u, 20.5 * u);
            cx.lineTo(17.5 * u, 11 * u);
            cx.lineTo(12 * u, 11 * u);
            cx.closePath();
            cx.fill();
            break;
          case "title":
            cx.beginPath();
            cx.moveTo(5 * u, 6 * u);
            cx.lineTo(19 * u, 6 * u);
            cx.moveTo(12 * u, 6 * u);
            cx.lineTo(12 * u, 19 * u);
            cx.stroke();
            break;
          case "person":
            cx.beginPath();
            cx.arc(12 * u, 8.2 * u, 3.6 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(5.2 * u, 19.2 * u);
            cx.quadraticCurveTo(12 * u, 13.8 * u, 18.8 * u, 19.2 * u);
            cx.stroke();
            break;
          case "favorite":
            cx.beginPath();
            cx.moveTo(12 * u, 19.2 * u);
            cx.bezierCurveTo(4.2 * u, 14.2 * u, 4.0 * u, 7.6 * u, 8.2 * u, 6.2 * u);
            cx.bezierCurveTo(10.2 * u, 5.6 * u, 11.5 * u, 6.8 * u, 12 * u, 8.2 * u);
            cx.bezierCurveTo(12.5 * u, 6.8 * u, 13.8 * u, 5.6 * u, 15.8 * u, 6.2 * u);
            cx.bezierCurveTo(20.0 * u, 7.6 * u, 19.8 * u, 14.2 * u, 12 * u, 19.2 * u);
            cx.closePath();
            cx.fill();
            break;
          case "sparkle":
            cx.beginPath();
            cx.moveTo(12 * u, 4 * u);
            cx.quadraticCurveTo(12 * u, 12 * u, 20 * u, 12 * u);
            cx.quadraticCurveTo(12 * u, 12 * u, 12 * u, 20 * u);
            cx.quadraticCurveTo(12 * u, 12 * u, 4 * u, 12 * u);
            cx.quadraticCurveTo(12 * u, 12 * u, 12 * u, 4 * u);
            cx.closePath();
            cx.stroke();
            break;
          case "visibilityOff":
            cx.beginPath();
            cx.moveTo(4 * u, 4 * u);
            cx.lineTo(20 * u, 20 * u);
            cx.moveTo(3.5 * u, 12 * u);
            cx.quadraticCurveTo(12 * u, 5.5 * u, 20.5 * u, 12 * u);
            cx.quadraticCurveTo(12 * u, 18.5 * u, 3.5 * u, 12 * u);
            cx.stroke();
            break;
          case "hd":
            cx.strokeRect(3.5 * u, 6 * u, 17 * u, 12 * u);
            cx.beginPath();
            cx.moveTo(7 * u, 9 * u);
            cx.lineTo(7 * u, 15 * u);
            cx.moveTo(10.5 * u, 9 * u);
            cx.lineTo(10.5 * u, 15 * u);
            cx.moveTo(7 * u, 12 * u);
            cx.lineTo(10.5 * u, 12 * u);
            cx.moveTo(13.5 * u, 9 * u);
            cx.lineTo(13.5 * u, 15 * u);
            cx.quadraticCurveTo(17.5 * u, 15 * u, 17.5 * u, 12 * u);
            cx.quadraticCurveTo(17.5 * u, 9 * u, 13.5 * u, 9 * u);
            cx.stroke();
            break;
          case "speed":
            cx.beginPath();
            cx.arc(12 * u, 14.5 * u, 8 * u, Math.PI, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(12 * u, 14.5 * u);
            cx.lineTo(16.5 * u, 9.5 * u);
            cx.stroke();
            break;
          case "public":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8.5 * u, 0, Math.PI * 2);
            cx.moveTo(3.5 * u, 12 * u);
            cx.lineTo(20.5 * u, 12 * u);
            cx.moveTo(12 * u, 3.5 * u);
            cx.quadraticCurveTo(16 * u, 12 * u, 12 * u, 20.5 * u);
            cx.moveTo(12 * u, 3.5 * u);
            cx.quadraticCurveTo(8 * u, 12 * u, 12 * u, 20.5 * u);
            cx.stroke();
            break;
          case "lock":
            cx.strokeRect(5.5 * u, 10.5 * u, 13 * u, 9 * u);
            cx.beginPath();
            cx.arc(12 * u, 10.5 * u, 4 * u, Math.PI, Math.PI * 2);
            cx.stroke();
            break;
          case "gridView":
            cx.strokeRect(4 * u, 4 * u, 6.5 * u, 6.5 * u);
            cx.strokeRect(13.5 * u, 4 * u, 6.5 * u, 6.5 * u);
            cx.strokeRect(4 * u, 13.5 * u, 6.5 * u, 6.5 * u);
            cx.strokeRect(13.5 * u, 13.5 * u, 6.5 * u, 6.5 * u);
            break;
          case "viewDay":
            cx.strokeRect(4 * u, 8 * u, 16 * u, 8 * u);
            cx.beginPath();
            cx.moveTo(4 * u, 5 * u);
            cx.lineTo(20 * u, 5 * u);
            cx.moveTo(4 * u, 19 * u);
            cx.lineTo(20 * u, 19 * u);
            cx.stroke();
            break;
          case "palette":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8.5 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.arc(9 * u, 9.5 * u, 1.3 * u, 0, Math.PI * 2);
            cx.arc(14 * u, 8.5 * u, 1.3 * u, 0, Math.PI * 2);
            cx.arc(15.5 * u, 13.5 * u, 1.3 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          case "menuBook":
            cx.strokeRect(4 * u, 5.5 * u, 16 * u, 13 * u);
            cx.beginPath();
            cx.moveTo(12 * u, 5.5 * u);
            cx.lineTo(12 * u, 18.5 * u);
            cx.stroke();
            break;
          case "bookmark":
            cx.beginPath();
            cx.moveTo(6.5 * u, 4.5 * u);
            cx.lineTo(17.5 * u, 4.5 * u);
            cx.lineTo(17.5 * u, 19.5 * u);
            cx.lineTo(12 * u, 15.8 * u);
            cx.lineTo(6.5 * u, 19.5 * u);
            cx.closePath();
            cx.stroke();
            break;
          case "backup":
            cx.beginPath();
            cx.moveTo(12 * u, 16.5 * u);
            cx.lineTo(12 * u, 7.5 * u);
            cx.moveTo(8.5 * u, 11 * u);
            cx.lineTo(12 * u, 7.5 * u);
            cx.lineTo(15.5 * u, 11 * u);
            cx.moveTo(5 * u, 18.5 * u);
            cx.lineTo(19 * u, 18.5 * u);
            cx.stroke();
            break;
          case "restore":
            cx.beginPath();
            cx.arc(12.5 * u, 12 * u, 7 * u, -Math.PI * 0.75, Math.PI * 0.85);
            cx.moveTo(6 * u, 6.5 * u);
            cx.lineTo(6 * u, 10.5 * u);
            cx.lineTo(10 * u, 10.5 * u);
            cx.stroke();
            break;
          case "dataObject":
            cx.beginPath();
            cx.moveTo(9 * u, 5 * u);
            cx.lineTo(6.5 * u, 5 * u);
            cx.lineTo(6.5 * u, 19 * u);
            cx.lineTo(9 * u, 19 * u);
            cx.moveTo(15 * u, 5 * u);
            cx.lineTo(17.5 * u, 5 * u);
            cx.lineTo(17.5 * u, 19 * u);
            cx.lineTo(15 * u, 19 * u);
            cx.stroke();
            break;
          case "cropPortrait":
            cx.strokeRect(6 * u, 4 * u, 12 * u, 16 * u);
            cx.beginPath();
            cx.moveTo(6 * u, 8 * u);
            cx.lineTo(18 * u, 8 * u);
            cx.stroke();
            break;
          case "gradient":
            cx.strokeRect(4.5 * u, 4.5 * u, 15 * u, 15 * u);
            cx.beginPath();
            cx.moveTo(4.5 * u, 11.5 * u);
            cx.lineTo(19.5 * u, 11.5 * u);
            cx.moveTo(4.5 * u, 15.5 * u);
            cx.lineTo(19.5 * u, 15.5 * u);
            cx.stroke();
            break;
          case "viewAgenda":
            cx.strokeRect(4 * u, 4.5 * u, 16 * u, 6 * u);
            cx.strokeRect(4 * u, 13.5 * u, 16 * u, 6 * u);
            break;
          case "eco":
            cx.beginPath();
            cx.moveTo(6 * u, 18 * u);
            cx.quadraticCurveTo(6 * u, 6 * u, 19 * u, 5 * u);
            cx.quadraticCurveTo(18 * u, 18 * u, 6 * u, 18 * u);
            cx.moveTo(6 * u, 18 * u);
            cx.lineTo(14 * u, 10 * u);
            cx.stroke();
            break;
          case "motionPhotos":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8.2 * u, 0, Math.PI * 1.45);
            cx.stroke();
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 3.8 * u, 0, Math.PI * 2);
            cx.fill();
            break;
          case "tune":
          default:
            cx.beginPath();
            cx.moveTo(4 * u, 8 * u);
            cx.lineTo(20 * u, 8 * u);
            cx.moveTo(4 * u, 16 * u);
            cx.lineTo(20 * u, 16 * u);
            cx.stroke();
            cx.beginPath();
            cx.arc(9 * u, 8 * u, 2.2 * u, 0, Math.PI * 2);
            cx.arc(15 * u, 16 * u, 2.2 * u, 0, Math.PI * 2);
            cx.fill();
            break;
        }
      }}
    />
  );
}
