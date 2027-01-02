import { expect, test } from "nsh/test";
import {
  createIdleBackgroundSession,
  createPlatformServicesClient,
  parseEnvelope,
  requiresForegroundService,
  type NativeFreyaPlatformFacade,
} from "./src/platformServicesContract";

function makeFakeNative(): NativeFreyaPlatformFacade {
  return {
    gallery_plan_save(localPath, mediaKind, appName, unifiedDownloads, platform) {
      if (!localPath.trim()) {
        return JSON.stringify({ ok: false, error: { message: "INVALID_PATH: empty" } });
      }
      const kind = mediaKind.trim().toLowerCase();
      const collection = unifiedDownloads
        ? "Download"
        : kind === "video"
          ? "Movies"
          : kind === "image" || kind === "animation" || kind === "ugoira"
            ? "Pictures"
            : "Download";
      const usesMediaStore = platform === "android";
      const relativePath =
        platform === "macos"
          ? `Downloads/Freya/${appName}`
          : `${collection}/Freya/${appName}`;
      return JSON.stringify({
        ok: true,
        data: { platform, collection, relativePath, usesMediaStore },
      });
    },
    gallery_export_desktop(_localPath, exportDir, fileName) {
      if (fileName.includes("/") || fileName.includes("..")) {
        return JSON.stringify({ ok: false, error: { message: "INVALID_PATH: escape" } });
      }
      return JSON.stringify({
        ok: true,
        data: { ok: true, uriOrPath: `${exportDir}/${fileName}`, fileName },
      });
    },
    background_session_transition(stateJson, eventJson) {
      const state = JSON.parse(stateJson);
      const event = JSON.parse(eventJson);
      if (event.type === "start") {
        const next = {
          revision: state.revision + 1,
          phase: event.active_count > 0 ? "running" : "idle",
          sessionId: event.session_id,
          activeCount: event.active_count,
          completedCount: 0,
          downloadedBytes: 0,
          totalBytes: event.total_bytes,
        };
        return JSON.stringify({
          ok: true,
          data: {
            snapshot: next,
            requiresForegroundService: next.phase === "running" && next.activeCount > 0,
          },
        });
      }
      if (event.type === "cancel") {
        const next = { ...state, revision: state.revision + 1, phase: "cancelled", activeCount: 0 };
        return JSON.stringify({
          ok: true,
          data: { snapshot: next, requiresForegroundService: false },
        });
      }
      return JSON.stringify({
        ok: true,
        data: {
          snapshot: state,
          requiresForegroundService: state.phase === "running" && state.activeCount > 0,
        },
      });
    },
    proxy_validate(rawUrl) {
      if (rawUrl.startsWith("socks5h://u:p@")) {
        return JSON.stringify({
          ok: true,
          data: {
            valid: true,
            scheme: "socks5h",
            host: "127.0.0.1",
            port: 7890,
            hasCredentials: true,
            redactedEndpoint: "socks5h://***@127.0.0.1:7890",
          },
        });
      }
      return JSON.stringify({
        ok: true,
        data: { valid: false, hasCredentials: false, errorCode: "INVALID_PORT" },
      });
    },
    proxy_evaluate_config(configJson) {
      const cfg = JSON.parse(configJson);
      if (cfg.forceDirect) {
        return JSON.stringify({
          ok: true,
          data: {
            effectiveMode: "direct_forced",
            proxyType: "none",
            hasExplicitProxy: Boolean(cfg.explicitProxyUrl),
            forceDirect: true,
            bypassSystemProxy: Boolean(cfg.bypassSystemProxy),
            redactedEndpoint: null,
            validationError: null,
          },
        });
      }
      return JSON.stringify({
        ok: true,
        data: {
          effectiveMode: "system_default",
          proxyType: "system",
          hasExplicitProxy: false,
          forceDirect: false,
          bypassSystemProxy: Boolean(cfg.bypassSystemProxy),
          redactedEndpoint: null,
          validationError: null,
        },
      });
    },
    device_evaluate_download_policy(snapshotJson, allowMetered, threshold) {
      const snap = JSON.parse(snapshotJson);
      let throttle: Record<string, unknown> = { decision: "allow" };
      if (snap.networkType === "none") {
        throttle = { decision: "pause_offline" };
      } else if ((snap.isMetered ?? snap.networkType === "cellular") && !allowMetered) {
        throttle = { decision: "pause_metered" };
      } else if (
        typeof snap.batteryLevel === "number" &&
        snap.batteryLevel <= threshold &&
        snap.isCharging !== true
      ) {
        throttle = {
          decision: "pause_low_battery",
          batteryLevel: snap.batteryLevel,
          threshold,
        };
      }
      return JSON.stringify({
        ok: true,
        data: {
          platform: snap.platform,
          osVersion: snap.osVersion ?? null,
          batteryLevel: snap.batteryLevel ?? null,
          isCharging: snap.isCharging ?? null,
          throttle,
        },
      });
    },
  };
}

test("parseEnvelope handles valid, error, and malformed JSON safely", () => {
  expect(parseEnvelope<{ n: number }>('{"ok":true,"data":{"n":1}}')).toEqual({
    ok: true,
    data: { n: 1 },
  });
  expect(parseEnvelope('{"ok":false,"error":{"message":"boom"}}')).toEqual({
    ok: false,
    error: { message: "boom" },
  });
  const bad = parseEnvelope("not-json");
  expect(bad.ok).toBe(false);
});

test("gallery save plan and desktop export enforce platform rules and path safety", () => {
  const client = createPlatformServicesClient(makeFakeNative());
  const androidImg = client.planGallerySave({
    localPath: "/tmp/a.jpg",
    mediaKind: "image",
    appName: "ptilo",
    platform: "android",
  });
  expect(androidImg.ok).toBe(true);
  if (androidImg.ok) {
    expect(androidImg.data.usesMediaStore).toBe(true);
    expect(androidImg.data.relativePath).toBe("Pictures/Freya/ptilo");
  }

  const macImg = client.planGallerySave({
    localPath: "/tmp/a.jpg",
    mediaKind: "image",
    appName: "ptilo",
    platform: "macos",
  });
  expect(macImg.ok).toBe(true);
  if (macImg.ok) {
    expect(macImg.data.usesMediaStore).toBe(false);
    expect(macImg.data.relativePath).toBe("Downloads/Freya/ptilo");
  }

  const escape = client.exportGalleryDesktop({
    localPath: "/tmp/a.jpg",
    exportDir: "/tmp/out",
    fileName: "../evil.jpg",
  });
  expect(escape.ok).toBe(false);
});

test("background session helper tracks foreground-service requirement and revision", () => {
  const client = createPlatformServicesClient(makeFakeNative());
  const idle = createIdleBackgroundSession();
  expect(requiresForegroundService(idle)).toBe(false);

  const started = client.transitionBackgroundSession(idle, {
    type: "start",
    session_id: "batch-75",
    active_count: 3,
    total_bytes: 2048,
  });
  expect(started.ok).toBe(true);
  if (started.ok) {
    expect(started.data.snapshot.revision).toBe(1);
    expect(started.data.requiresForegroundService).toBe(true);
    const cancelled = client.transitionBackgroundSession(started.data.snapshot, {
      type: "cancel",
    });
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) {
      expect(cancelled.data.snapshot.revision).toBe(2);
      expect(cancelled.data.requiresForegroundService).toBe(false);
    }
  }
});

test("proxy contract redacts credentials and preserves forceDirect precedence", () => {
  const client = createPlatformServicesClient(makeFakeNative());
  const validated = client.validateProxy("socks5h://u:p@127.0.0.1:7890");
  expect(validated.ok).toBe(true);
  if (validated.ok) {
    expect(validated.data.hasCredentials).toBe(true);
    expect(validated.data.redactedEndpoint).toBe("socks5h://***@127.0.0.1:7890");
  }

  const forced = client.evaluateProxyConfig({
    forceDirect: true,
    explicitProxyUrl: "socks5h://127.0.0.1:7890",
  });
  expect(forced.ok).toBe(true);
  if (forced.ok) {
    expect(forced.data.effectiveMode).toBe("direct_forced");
    expect(forced.data.redactedEndpoint).toBeNull();
  }
});

test("device download policy keeps desktop battery null and enforces android limits", () => {
  const client = createPlatformServicesClient(makeFakeNative());
  const mac = client.evaluateDownloadPolicy({
    platform: "macos",
    networkType: "ethernet",
    isMetered: false,
    batteryLevel: null,
    isCharging: null,
  });
  expect(mac.ok).toBe(true);
  if (mac.ok) {
    expect(mac.data.batteryLevel).toBeNull();
    expect(mac.data.throttle.decision).toBe("allow");
  }

  const cellular = client.evaluateDownloadPolicy(
    { platform: "android", networkType: "cellular", batteryLevel: 70, isCharging: false },
    false,
  );
  expect(cellular.ok).toBe(true);
  if (cellular.ok) {
    expect(cellular.data.throttle.decision).toBe("pause_metered");
  }

  const lowBat = client.evaluateDownloadPolicy(
    { platform: "android", networkType: "wifi", batteryLevel: 10, isCharging: false },
    false,
    15,
  );
  expect(lowBat.ok).toBe(true);
  if (lowBat.ok) {
    expect(lowBat.data.throttle.decision).toBe("pause_low_battery");
  }
});
