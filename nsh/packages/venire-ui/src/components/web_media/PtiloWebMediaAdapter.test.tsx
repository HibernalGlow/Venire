import { expect, test } from "nsh/test";
import {
  DEFAULT_OTOBAN_HOST_PROBE,
  probeOtobanWebViewCapability,
  processPtiloWebMediaSelection,
  PtiloBrowserTabViewAdapter,
  PtiloBrowserUnavailableStateAdapter,
  PtiloWebMediaRejectionDialogAdapter,
  resolveOtobanUnavailableCopy,
  type OtobanWebViewCapability,
} from "./PtiloWebMediaAdapter";
import {
  isValidPtiloBrowserInitialUrl,
  PtiloWebMediaItemModel,
  PtiloWebMediaScanResultModel,
} from "./ptilo_web_media_models";

test("DEFAULT_OTOBAN_HOST_PROBE reports safe extension_not_integrated fallback", () => {
  const cap = DEFAULT_OTOBAN_HOST_PROBE.probe();
  expect(cap.available).toBe(false);
  expect(cap.hostPlatform).toBe("unknown");
  expect(cap.reason).toBe("extension_not_integrated");
  expect(cap.supportsExternalOpen).toBe(true);
  expect(typeof cap.detail).toBe("string");
  expect((cap.detail ?? "").length).toBeGreaterThan(0);
});

test("probeOtobanWebViewCapability handles object, function, available, and throwing probes", () => {
  const defaultCap = probeOtobanWebViewCapability();
  expect(defaultCap.available).toBe(false);
  expect(defaultCap.reason).toBe("extension_not_integrated");

  const availableCap = probeOtobanWebViewCapability({
    probe: () => ({
      available: true,
      hostPlatform: "macos",
      runtimeVersion: "1.4.0",
      reason: "extension_not_integrated",
    }),
  });
  expect(availableCap.available).toBe(true);
  expect(availableCap.hostPlatform).toBe("macos");
  expect(availableCap.runtimeVersion).toBe("1.4.0");
  expect(availableCap.reason).toBeNull();
  expect(availableCap.supportsExternalOpen).toBe(true);

  const fnCap = probeOtobanWebViewCapability(() => ({
    available: false,
    hostPlatform: "android",
    reason: "platform_unsupported",
    supportsExternalOpen: false,
  }));
  expect(fnCap.available).toBe(false);
  expect(fnCap.hostPlatform).toBe("android");
  expect(fnCap.reason).toBe("platform_unsupported");
  expect(fnCap.supportsExternalOpen).toBe(false);

  const errorCap = probeOtobanWebViewCapability(() => {
    throw new Error("IPC bridge offline");
  });
  expect(errorCap.available).toBe(false);
  expect(errorCap.reason).toBe("probe_error");
  expect(errorCap.detail).toContain("IPC bridge offline");
  expect(errorCap.supportsExternalOpen).toBe(true);
});

test("resolveOtobanUnavailableCopy maps all unavailable reasons and preserves custom detail", () => {
  const reasons: Array<NonNullable<OtobanWebViewCapability["reason"]>> = [
    "extension_not_integrated",
    "platform_unsupported",
    "runtime_disabled",
    "probe_error",
  ];
  const badges = new Set<string>();
  for (const reason of reasons) {
    const copy = resolveOtobanUnavailableCopy({
      available: false,
      hostPlatform: "macos",
      reason,
    });
    expect(copy.badge.length).toBeGreaterThan(0);
    expect(copy.title.length).toBeGreaterThan(0);
    expect(copy.detail.length).toBeGreaterThan(0);
    badges.add(copy.badge);
  }
  expect(badges.size).toBe(4);

  const custom = resolveOtobanUnavailableCopy({
    available: false,
    hostPlatform: "linux",
    reason: "runtime_disabled",
    detail: "管理员策略已关闭内置 WebView。",
  });
  expect(custom.badge).toBe("运行时已停用");
  expect(custom.detail).toBe("管理员策略已关闭内置 WebView。");
});

test("isValidPtiloBrowserInitialUrl enforces safe http/https URL guard", () => {
  expect(isValidPtiloBrowserInitialUrl(null)).toBe(true);
  expect(isValidPtiloBrowserInitialUrl(undefined)).toBe(true);
  expect(isValidPtiloBrowserInitialUrl("")).toBe(false);
  expect(isValidPtiloBrowserInitialUrl("   ")).toBe(false);
  expect(isValidPtiloBrowserInitialUrl("not-a-url")).toBe(false);
  expect(isValidPtiloBrowserInitialUrl("about:blank")).toBe(false);
});

test("processPtiloWebMediaSelection guards re-entry and always releases transient headers", () => {
  let sourceReleased = 0;
  const goodItem = new PtiloWebMediaItemModel({
    url: "media-item-ok",
    kind: "image",
    pageUrl: "page-1",
    pageTitle: "Gallery",
    rejection: null,
    headers: { "X-Session": "temp" },
  });
  const drmItem = new PtiloWebMediaItemModel({
    url: "media-item-drm",
    kind: "video",
    pageUrl: "page-1",
    pageTitle: "Gallery",
    drmProtected: true,
    headers: { "X-Auth": "temp" },
  });
  const scan = new PtiloWebMediaScanResultModel({
    items: [goodItem, drmItem],
    releaseTransientHeaders: () => {
      sourceReleased += 1;
    },
  });

  const accepted: string[] = [];
  const rejected: string[] = [];
  const ignored = processPtiloWebMediaSelection({
    active: false,
    sending: false,
    selection: scan,
    onOpenTransferable: (items) => accepted.push(...items.map((i) => i.url)),
    onShowRejections: (items) => rejected.push(...items.map((i) => i.url)),
  });
  expect(ignored).toEqual({ accepted: 0, rejected: 0, ignored: true });
  expect(accepted).toEqual([]);
  expect(rejected).toEqual([]);
  expect(sourceReleased).toBe(1);
  expect(goodItem.headersReleased).toBe(true);
  expect(drmItem.headersReleased).toBe(true);

  let sourceReleased2 = 0;
  const scan2 = new PtiloWebMediaScanResultModel({
    items: [
      new PtiloWebMediaItemModel({
        url: "mse-only-item",
        kind: "video",
        pageUrl: "page-2",
        pageTitle: "Gallery 2",
        mseOnly: true,
      }),
      new PtiloWebMediaItemModel({
        url: "",
        kind: "image",
        pageUrl: "page-2",
        pageTitle: "Gallery 2",
      }),
    ],
    releaseTransientHeaders: () => {
      sourceReleased2 += 1;
    },
  });
  const res = processPtiloWebMediaSelection({
    active: true,
    sending: false,
    selection: scan2,
    onOpenTransferable: (items) => accepted.push(...items.map((i) => i.url)),
    onShowRejections: (items) => rejected.push(...items.map((i) => i.url)),
  });
  expect(res).toEqual({ accepted: 0, rejected: 2, ignored: false });
  expect(rejected).toEqual(["mse-only-item", ""]);
  expect(sourceReleased2).toBe(1);
});

test("web_media adapter components are exported functions", () => {
  expect(typeof PtiloBrowserUnavailableStateAdapter).toBe("function");
  expect(typeof PtiloWebMediaRejectionDialogAdapter).toBe("function");
  expect(typeof PtiloBrowserTabViewAdapter).toBe("function");
});
