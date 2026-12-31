// Pure Bun. Exercise the actual Freya nested snapshot and KV write paths.
import { expect, mock, test } from "bun:test";
import { createRossiDetailLayouts } from "../../nsh/workbench/src/rossiDetailLayouts";
import { ROSSI_DETAIL_DEFAULTS, rossiPreviewHeight } from "../../nsh/packages/venire-ui/src/components/detail/rossi_detail_layout";
import * as codec from "../../nsh/workbench/src/ptiloBackendCodec";
mock.module("../../nsh/workbench/src/ptiloBackend", () => codec);
mock.module("../../nsh/packages/venire-ui/src/components/expressive", () => ({}));
mock.module("../../nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid", () => ({}));
mock.module("../../nsh/packages/venire-ui/src/i18n/nsh_i18n", () => ({
  isFreyaLanguageKey: () => false, readFreyaLanguagePreference: () => "",
}));
const {createFreyaKvReaders,createFreyaStorePersistence} = await import("../../nsh/workbench/src/freyaSharedStorePersistence");
const {writeNested} = await import("../../nsh/workbench/src/freyaSharedStoreHelpers");

function signal<T>(value:T) {
  return Object.assign(()=>value, {set(next:T){value=next;},update(fn:(v:T)=>T){value=fn(value);}});
}

test("Freya export and hydration isolate site defaults, source overrides and global preferences",async()=>{
  let disk:Record<string,unknown>={detail:{moduleOrder:["identity","tags"]},navigation:{singleBubbleWindowMode:"FLOATING"}};
  const open=()=>{
    const snapshot=signal<Record<string,unknown>>({});
    const kvCache=signal<Record<string,string>>({});
    const readers=createFreyaKvReaders(snapshot,kvCache);
    const persistence=createFreyaStorePersistence({
      async saveSetting(key:string,value:unknown){
        expect(key.startsWith("detail.rossi.")).toBeTrue();
        disk=writeNested(disk,key,JSON.parse(codec.encodeSettingValue(value)));
      },
    } as never,{snapshot,kvCache,...readers} as never);
    persistence.applySnapshot(structuredClone(disk));
    return createRossiDetailLayouts({...readers,...persistence});
  };
  const shared=open();
  expect(shared.read("a")).toEqual(ROSSI_DETAIL_DEFAULTS);
  await shared.update("a",{previewPercent:32,tagsFirst:true});
  await shared.setIndependent("a.b",true);
  await shared.update("a.b",{previewPercent:22,fullscreen:true});
  await shared.update("a",{previewPercent:42});
  const restored=open();
  expect(restored.read("a.b")).toMatchObject({previewPercent:22,tagsFirst:true,fullscreen:true});
  for(const id of ["a","a%2Eb","other"]) {
    expect(restored.independent(id)).toBeFalse();
    expect(restored.read(id)).toMatchObject({previewPercent:42,fullscreen:false});
  }
  await restored.setIndependent("a.b",false);
  expect(open().read("a.b").previewPercent).toBe(42);
  await restored.setIndependent("a.b",true);
  expect(open().read("a.b").previewPercent).toBe(22);
  expect(disk).toMatchObject({detail:{moduleOrder:["identity","tags"]},navigation:{singleBubbleWindowMode:"FLOATING"}});
});

test("malformed settings fall back and short viewports keep content reachable",()=>{
  const read=(raw:string)=>createRossiDetailLayouts({stringValue:()=>raw, async setSettingValue(){}}).read("a");
  expect(read("oops")).toEqual(ROSSI_DETAIL_DEFAULTS);
  expect(read('{"previewPercent":"60","fullscreen":"false"}')).toMatchObject(ROSSI_DETAIL_DEFAULTS);
  expect(read('{"previewPercent":-1}').previewPercent).toBe(15);
  expect(read('{"previewPercent":999}').previewPercent).toBe(60);
  for(const height of [320,460,640,760,1024]) for(const strip of [0,66]) {
    let previous=0;
    for(let percent=15;percent<=60;percent++) {
      const frame=rossiPreviewHeight(height,strip,percent);
      expect(frame).toBeGreaterThanOrEqual(Math.max(60,previous));
      expect(height-frame-strip).toBeGreaterThanOrEqual(145);
      previous=frame;
    }
  }
  expect(rossiPreviewHeight(640,66,28)+66).toBe(179);
  expect(rossiPreviewHeight(640,0,28)).toBe(179);
});
