import { addTranslations, t } from "nsh/i18n";

const labels = {
  back: ["返回", "Back"],
  layout: ["版式与双页", "Page layout"],
  zoom: ["缩放与适应", "Zoom and fit"],
  rotate: ["旋转", "Rotate"],
  sort: ["排序", "Sort"],
  slideshow: ["幻灯片", "Slideshow"],
  originalTrack: ["当前原图轨（点击启用增强）", "Enable enhancement"],
  enhanced: ["增强轨已启用", "Show original"],
  more: ["更多选项", "More options"],
  paged: ["翻页", "Paged"],
  vertical: ["条漫", "Vertical"],
  singlePage: ["单页", "Single"],
  double: ["双页", "Two pages"],
  ltrDir: ["右开", "LTR"],
  rtlDir: ["左开", "RTL"],
  contain: ["适应", "Fit"],
  width: ["等宽", "Fit width"],
  height: ["等高", "Fit height"],
  original: ["原像素 1:1", "Actual pixels 1:1"],
  clockwise: ["旋转+90°", "Rotate 90°"],
  reset: ["复位", "Reset"],
  natural: ["自然序", "Natural"],
  sourceOrder: ["原始顺序", "Original order"],
  reverse: ["反转原序", "Reverse order"],
  pause: ["暂停", "Pause"],
  resume: ["继续", "Resume"],
  stop: ["停止", "Stop"],
  interval: ["%{seconds} 秒", "%{seconds} s"],
  historyBack: ["上次跳转位置", "Back to previous location"],
  historyForward: ["前进到下次跳转位置", "Forward to next location"],
  done: ["完成", "Done"],
  ascending: ["名称升序", "Name A–Z"],
  descending: ["名称降序", "Name Z–A"],
  closePanel: ["关闭面板", "Close panel"],
  settings: ["设置", "Settings"],
  prev: ["上一页", "Previous page"],
  next: ["下一页", "Next page"],
  overview: ["总览", "Overview"],
  hideThumbs: ["隐藏缩略图", "Hide thumbnails"],
  thumbs: ["缩略图", "Thumbnails"],
  backToCurrentPage: ["回当前页", "Current page"],
  removeMark: ["取消书签", "Remove bookmark"],
  mark: ["添加书签", "Add bookmark"],
  detail: ["查看当前图片详情", "Image details"],
  readerSettings: ["阅读器设置", "Reader settings"],
  loading: ["正在载入…", "Loading…"],
  failed: ["无法载入图片，请重试。", "Could not load this image. Try again."],
  retry: ["重试", "Retry"],
  loupe: ["放大镜", "Magnifier"],
  hide: ["隐藏工具栏", "Hide controls"],
  show: ["显示工具栏", "Show controls"],
  jump: ["跳转到页", "Go to page"],
  progress: ["第%{page}页，共%{total}页", "Page %{page} of %{total}"],
  reading: ["阅读器", "Reader"],
  confirm: ["跳转", "Go"],
  cancel: ["取消", "Cancel"],
  pinTop: ["固定顶栏", "Pin top bar"],
  pinBottom: ["固定底栏", "Pin bottom bar"],
  upscale: ["超分", "Upscale"],
  upscaleBusy: ["处理中", "Processing"],
  upscaleFailed: ["增强失败", "Failed"],
  upscaleMissing: ["模型未安装，已保留原图。请切换模型。", "Model missing. Showing the original. Choose another model."],
  upscaleFallback: ["已保留原图，请稍后重试。", "Showing the original. Try again later."],
  upscaleApplied: ["已超分", "Upscaled"],
  upscaleBook: ["本书超分", "Book upscale"],
  upscaleForce: ["临时强制", "Force"],
  denoiseApplied: ["已降噪", "Denoised"],
  upscaleDenoise: ["降噪", "Denoise"],
  upscaleCompare: ["原图对比", "Original"],
  upscaleSkipped: ["已跳过", "Skipped"],
  translate: ["翻译", "Translate"],
  translatePage: ["翻译当前页", "Translate page"],
  translateOverlay: ["叠层", "Overlay"],
  translateBaked: ["烘焙", "Baked"],
  translateBilingual: ["双语对照", "Bilingual"],
  translateChapter: ["整章预译", "Pre-translate"],
  translateComparing: ["原图对比", "Original"],
} as const;

let registered = false;
export function registerReaderLabels() {
  if (registered) return;
  const zh: Record<string, string> = {};
  const en: Record<string, string> = {};
  for (const [name, [chinese, english]] of Object.entries(labels)) {
    zh["rossi.reader." + name] = chinese;
    en["rossi.reader." + name] = english;
  }
  addTranslations({ en, zh, "zh-CN": zh });
  registered = true;
}

export function readerLabel(key: keyof typeof labels, args?: Record<string, number>) {
  return t("rossi.reader." + key, args);
}
