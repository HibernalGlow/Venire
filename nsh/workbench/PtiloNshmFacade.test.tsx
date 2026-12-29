import { expect, test } from "nsh/test";
import {
  PtiloArtworkFacade,
  PtiloDownloadFacade,
  PtiloSearchFacade,
  PtiloSystemFacade,
} from "venire-ptilo-native";
import { decodeReply } from "./src/ptiloBackend";
import { fetchLiveDownloadQueue } from "./src/ptiloDownloadQueue";

interface RpcEnvelope<T = Record<string, unknown>> {
  ok?: boolean;
  data?: T;
  error?: { code?: string; message?: string };
}

function parseEnvelope<T = Record<string, unknown>>(raw: string): RpcEnvelope<T> {
  return JSON.parse(raw) as RpcEnvelope<T>;
}

test("NSH-60 R65: PtiloSearchFacade.parseSmartRoute routes numeric IDs and keywords via live Rust backend", async () => {
  const idReply = parseEnvelope<{ matched?: boolean; kind?: string; id?: string }>(
    await PtiloSearchFacade.parseSmartRoute("12345678"),
  );
  expect(idReply.ok).toBe(true);
  expect(idReply.data?.matched).toBe(true);
  expect(idReply.data?.id).toBe("12345678");

  const kwReply = parseEnvelope<{ matched?: boolean }>(
    await PtiloSearchFacade.parseSmartRoute("sunset sky"),
  );
  expect(kwReply.ok).toBe(true);
  expect(kwReply.data?.matched).toBe(false);
});

test("NSH-60 R65: PtiloSystemFacade exposes capabilities and dictionary presets via nshm", async () => {
  const capsRaw = await PtiloSystemFacade.systemCapabilities();
  const caps = parseEnvelope<{
    protocolVersion?: string;
    backendEngine?: string;
    supportedMethods?: string[];
    mcpToolCount?: number;
    gestureTemplateCount?: number;
  }>(capsRaw);
  expect(caps.ok).toBe(true);
  expect(typeof caps.data?.protocolVersion).toBe("string");
  expect(caps.data?.backendEngine).toBe("venire-single-rust");
  expect(Array.isArray(caps.data?.supportedMethods)).toBe(true);
  expect(caps.data?.supportedMethods?.includes("system.ping")).toBe(true);
  expect(caps.data?.supportedMethods?.includes("system.capabilities")).toBe(true);
  expect(caps.data?.supportedMethods?.includes("booru_download.list")).toBe(true);
  expect(caps.data?.supportedMethods?.includes("illustration.detail")).toBe(true);

  const decodedCaps = decodeReply<{ backendEngine?: string; supportedMethods?: string[] }>(
    "system.capabilities",
    capsRaw,
  );
  expect(decodedCaps.backendEngine).toBe("venire-single-rust");
  expect(Array.isArray(decodedCaps.supportedMethods)).toBe(true);

  const presets = parseEnvelope<{ count?: number; items?: Array<{ id?: string; title?: string }> }>(
    await PtiloSystemFacade.dictionaryPresets(),
  );
  expect(presets.ok).toBe(true);
  expect(Array.isArray(presets.data?.items)).toBe(true);
  expect((presets.data?.items?.length ?? 0) > 0).toBe(true);
});

test("NSH-60 R71: decodeReply aligns enveloped, bare, and error facade payloads", () => {
  const fromEnvelope = decodeReply<{ backendEngine: string; supportedMethods: string[] }>(
    "system.capabilities",
    JSON.stringify({
      ok: true,
      data: { backendEngine: "venire-single-rust", supportedMethods: ["system.ping"] },
    }),
  );
  expect(fromEnvelope.backendEngine).toBe("venire-single-rust");
  expect(fromEnvelope.supportedMethods.includes("system.ping")).toBe(true);

  const fromBare = decodeReply<{ backendEngine: string; protocolVersion: string }>(
    "system.capabilities",
    JSON.stringify({
      protocolVersion: "1.1",
      backendEngine: "venire-single-rust",
    }),
  );
  expect(fromBare.backendEngine).toBe("venire-single-rust");
  expect(fromBare.protocolVersion).toBe("1.1");

  expect(() =>
    decodeReply(
      "system.capabilities",
      JSON.stringify({ ok: false, error: { code: "BACKEND_UNAVAILABLE", message: "missing dylib" } }),
    ),
  ).toThrow("missing dylib");

  // R74: bare media.fetch_image object & bare gesture.templates array & OK_ONLY payload
  const fromBareMedia = decodeReply<{ url: string; path: string; cached: boolean }>(
    "media.fetch_image",
    JSON.stringify({
      url: "file:///tmp/sample.jpg",
      path: "/tmp/sample.jpg",
      sizeBytes: 123,
      cached: true,
    }),
  );
  expect(fromBareMedia.path).toBe("/tmp/sample.jpg");
  expect(fromBareMedia.cached).toBe(true);

  const fromBareArray = decodeReply<Array<{ id: string }>>(
    "gesture.templates",
    JSON.stringify([{ id: "swipe_left" }]),
  );
  expect(Array.isArray(fromBareArray)).toBe(true);
  expect(fromBareArray[0]?.id).toBe("swipe_left");

  const fromOkOnly = decodeReply<{ ok: boolean }>("mute.tag.add", JSON.stringify({ ok: true }));
  expect(fromOkOnly.ok).toBe(true);
});

test("NSH-60 R65: PtiloDownloadFacade lists queue and validates canonicalKey on resume", async () => {
  const listRaw = await PtiloDownloadFacade.booruDownloadList();
  const listReply = parseEnvelope(listRaw);
  expect(listReply.ok).toBe(true);

  const snapshot = await fetchLiveDownloadQueue();
  expect(snapshot.connected).toBe(true);
  expect(snapshot.error).toBeNull();

  const invalidResume = parseEnvelope(await PtiloDownloadFacade.booruDownloadResume("   "));
  expect(invalidResume.ok).toBe(false);
  expect(invalidResume.error?.code).toBe("INVALID_ARGUMENT");
});

test("NSH-60 R65: PtiloArtworkFacade enforces Rust-side parameter validation before FFI dispatch", async () => {
  const emptyUrl = parseEnvelope(await PtiloArtworkFacade.mediaFetchImage("  "));
  expect(emptyUrl.ok).toBe(false);
  expect(emptyUrl.error?.code).toBe("INVALID_ARGUMENT");

  const badDetail = parseEnvelope(await PtiloArtworkFacade.illustrationDetail(0));
  expect(badDetail.ok).toBe(false);
  expect(badDetail.error?.code).toBe("INVALID_ARGUMENT");

  const badComments = parseEnvelope(await PtiloArtworkFacade.illustrationComments(-5));
  expect(badComments.ok).toBe(false);
  expect(badComments.error?.code).toBe("INVALID_ARGUMENT");

  const badBookmarkAdd = parseEnvelope(await PtiloArtworkFacade.bookmarkAdd(0, "public"));
  expect(badBookmarkAdd.ok).toBe(false);
  expect(badBookmarkAdd.error?.code).toBe("INVALID_ARGUMENT");

  const badBookmarkRemove = parseEnvelope(await PtiloArtworkFacade.bookmarkRemove(-1));
  expect(badBookmarkRemove.ok).toBe(false);
  expect(badBookmarkRemove.error?.code).toBe("INVALID_ARGUMENT");

  const badKeepAccount = parseEnvelope(await PtiloArtworkFacade.keepToggle(-1, "pixiv", 100));
  expect(badKeepAccount.ok).toBe(false);
  expect(badKeepAccount.error?.code).toBe("INVALID_ARGUMENT");

  const badKeepSource = parseEnvelope(await PtiloArtworkFacade.keepToggle(0, " ", 100));
  expect(badKeepSource.ok).toBe(false);
  expect(badKeepSource.error?.code).toBe("INVALID_ARGUMENT");

  const badFollow = parseEnvelope(await PtiloArtworkFacade.userFollow(0, "public"));
  expect(badFollow.ok).toBe(false);
  expect(badFollow.error?.code).toBe("INVALID_ARGUMENT");

  const badUnfollow = parseEnvelope(await PtiloArtworkFacade.userUnfollow(0));
  expect(badUnfollow.ok).toBe(false);
  expect(badUnfollow.error?.code).toBe("INVALID_ARGUMENT");
});
