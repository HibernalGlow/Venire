// Run separately with Bun. Exercise actual Reader callbacks without an NSH host.
import { expect, mock, test } from "bun:test";
import type { RossiReaderPreferences } from "../../nsh/packages/reader-kit/src/rossi/rossi_native_session";

function signal<T>(value:T) {
  return Object.assign(() => value, {
    set(next:T) { value = next; },
    update(f:(old:T) => T) { value = f(value); },
  });
}
const jsx = (type:unknown, props:unknown) => ({type, props});
for (const runtime of ["react/jsx-dev-runtime","nsh/jsx-dev-runtime","nsh/jsx-runtime"]) {
  mock.module(runtime, () => ({jsxDEV:jsx, jsx, jsxs:jsx, Fragment:"Fragment"}));
}
Object.assign(globalThis, {If:"If", Each:"Each"});
const keys = new Map<string, () => void>();
mock.module("nsh", () => ({
  signal, cleanup(){}, effect(){}, untracked:(fn:Function) => fn(), createAnimatedValue:signal,
  Animated:{add:()=>0}, reduceMotion:()=>true, pixelRatio:()=>2, Image:"Image", Text:"Text", View:"View",
  gpuView:()=>"Viewport", nativeComponent:()=>"Archive", keymap:{bind:(k:string, f:()=>void)=>keys.set(k,f)},
}));
mock.module("nsh-m3", () => ({Card:"Card", Button:"Button", Chip:"Chip"}));
mock.module("nsh/i18n", () => ({addTranslations(){}, t:(s:string)=>s}));
mock.module("../../nsh/packages/venire-ui/src/components/expressive/expressive_motion", () => ({
  useVenireMotionRole:()=>()=>({durationMs:0}),
}));
for (const name of ["RossiReaderTopBar","RossiReaderBottomBar","RossiRadialMenuOverlay","RossiPageOverview","RossiReaderSettingsPopover"]) {
  mock.module("../../nsh/packages/reader-kit/src/rossi/"+name, () => ({[name]:name}));
}
mock.module("../../nsh/packages/reader-kit/src/rossi/RossiReaderOverlayHud", () => ({
  RossiReaderEdgeProgressBar:"Edge", RossiReaderPageInfoBadge:"Badge",
  RossiReaderPreTranslateProgress:"Translate", RossiReaderSlideshowProgress:"Slides",
}));
let id = 0;
let ready!: () => void;
const calls: string[] = [];
const Reader = {
  open:()=>++id, close(){}, next:()=>calls.push("next"),
  getViewModel:()=>JSON.stringify({data:{}}),
  prepareLocal:()=>new Promise<boolean>(resolve => { ready = () => resolve(true); }),
  setFit:(s:string)=>calls.push(s), zoomTo:(z:number)=>calls.push("zoom"+z),
  setMode:(s:string)=>calls.push(s), setDirection:(s:string)=>calls.push(s),
  setSort:(s:string)=>calls.push(s), rotate:()=>calls.push("rotate"),
  setSlideshow:(ms:number)=>calls.push("play"+ms),
};
mock.module("venire-reader",()=>({Reader, ReaderPreview:{}, OperationBinding:null}));
const {RossiNativeReader} = await import("../../nsh/packages/reader-kit/src/rossi/RossiNativeReader");

function find(tree:any, name:string):any {
  if (!tree || typeof tree !== "object") return;
  if (tree.type === name) return tree.props;
  for (const child of Array.isArray(tree) ? tree : [tree.props?.children]) {
    const result = find(child, name);
    if (result) return result;
  }
}

test("archive controls persist explicit choices, defer sorting and ignore obsolete preparation", async () => {
  let saved:RossiReaderPreferences = {readMode:0};
  let writes = 0;
  function mount() {
    const tree = RossiNativeReader({
      sourceDescriptor:{kind:"local",path:"/fixture.cbz"}, onClose(){}, rossiPreferences:saved,
      onSavePreferences:patch => { saved = {...saved, ...patch}; writes++; return true; },
    });
    return {top:find(tree,"RossiReaderTopBar"), bottom:find(tree,"RossiReaderBottomBar"), viewport:find(tree,"Viewport")};
  }
  const first = mount();
  expect(calls).toEqual(["ltr","vertical","original","zoom1"]);
  expect(writes).toBe(0);
  expect(first.top.layoutMode).toBe("vertical");
  first.top.onFitModeChange("contain");
  expect(calls.slice(-3)).toEqual(["paged","contain","zoom1"]);
  expect(saved).toMatchObject({readMode:1, doublePageMode:false, readerFitMode:"contain"});
  first.viewport.onSettingsChanged({session:id, mode:"paged", direction:"ltr", zoom:1, fit:"contain"});
  first.top.onToggleRtl();
  first.viewport.onSettingsChanged({session:id, mode:"paged", direction:"rtl", zoom:1, fit:"contain"});
  first.top.onToggleDoublePage();
  first.top.onSetSort("name_desc");
  first.top.onTogglePinTop();
  first.bottom.onTogglePinBottom();
  first.bottom.onToggleThumbnailStrip();
  first.top.onSetSlideshow(5000);
  expect(writes).toBe(8);
  first.top.onSetSlideshow(0);
  first.top.onZoomTo(4);
  first.top.onRotateStep();
  first.bottom.onNext();
  expect(writes).toBe(8);
  const stale = ready;
  calls.length = 0;
  const second = mount();
  stale();
  await Promise.resolve();
  expect(calls).toEqual(["rtl","double","contain","zoom1"]);
  expect(second.top.rtl).toBe(true);
  expect(second.top.doublePage).toBe(true);
  expect(second.top.fitMode).toBe("contain");
  expect(second.top.topPinned).toBe(true);
  expect(second.bottom.bottomPinned).toBe(true);
  expect(second.top.slideshowIntervalMs).toBe(5000);
  expect(saved.showThumbnailStrip).toBe(false);
  ready();
  await Promise.resolve();
  expect(calls.at(-1)).toBe("name_desc");
  expect(writes).toBe(8);
  keys.get("mod+0")!();
  expect(saved.readerFitMode).toBe("original");
  expect(writes).toBe(9);
  second.top.onBack();
});
