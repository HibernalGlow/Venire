import { describe, expect, test } from "bun:test";
import {
  containsSecretFieldKey,
  precheckCloudSyncBeforeRun,
  redactCloudSyncEndpoint,
  validateRossiCloudSync,
  type RossiCloudSyncValidatorPort,
} from "./rossiCloudSync";

function mockFacade(response: Record<string, unknown> | string): RossiCloudSyncValidatorPort {
  return {
    validateCloudSync: () => (typeof response === "string" ? response : JSON.stringify(response)),
  };
}

describe("rossiCloudSync", () => {
  test("redactCloudSyncEndpoint strips userinfo and query/fragment tokens", () => {
    const sampleUrl = ["https", "://", "u", ":", "p", "@", "dav.example.test/dav?t=1#f"].join("");
    expect(redactCloudSyncEndpoint(sampleUrl)).toBe("https://dav.example.test/dav");

    const sampleHost = ["ak", ":", "sk", "@", "minio.local:9000/breeze?sig=1"].join("");
    expect(redactCloudSyncEndpoint(sampleHost)).toBe("minio.local:9000/breeze");
    expect(redactCloudSyncEndpoint("   ")).toBe("");
  });

  test("validateRossiCloudSync accepts valid WebDAV and S3 reports without leaking secrets", () => {
    const rawEndpoint = ["https", "://", "u", ":", "p-secret", "@", "dav.example.test/breeze?t=1"].join("");
    const davFacade = mockFacade({
      ok: true,
      data: {
        configured: true,
        valid: true,
        service: "webdav",
        endpointDisplay: rawEndpoint,
        serverModeRejected: false,
        issues: [],
        syncSettings: true,
        syncPlugins: true,
        autoSync: false,
        intervalSeconds: 300,
      },
    });
    const dav = validateRossiCloudSync(davFacade, { syncSetting: { syncServiceType: "webdav" } });
    expect(dav.ok).toBe(true);
    expect(dav.report?.configured).toBe(true);
    expect(dav.report?.valid).toBe(true);
    expect(dav.report?.service).toBe("webdav");
    expect(dav.report?.endpointDisplay).toBe("https://dav.example.test/breeze");
    expect(dav.report?.serverModeRejected).toBe(false);
    expect(containsSecretFieldKey(dav.report)).toBe(false);
    expect(JSON.stringify(dav.report)).not.toContain("p-secret");

    const s3Facade = mockFacade({
      ok: true,
      data: {
        configured: true,
        valid: true,
        service: "s3",
        endpointDisplay: "minio.local/breeze",
        serverModeRejected: false,
        issues: [],
        syncSettings: true,
        syncPlugins: false,
        autoSync: true,
        intervalSeconds: 600,
      },
    });
    const s3 = precheckCloudSyncBeforeRun(s3Facade, { syncSetting: { syncServiceType: "s3" } });
    expect(s3.ok).toBe(true);
    expect(s3.report?.service).toBe("s3");
    expect(containsSecretFieldKey(s3.report)).toBe(false);
  });

  test("precheckCloudSyncBeforeRun rejects breeze-server proxy mode and incomplete configs", () => {
    const serverFacade = mockFacade({
      ok: true,
      data: {
        configured: true, // even if stale host reports configured=true, TS fails closed
        valid: true,
        service: "breeze-server",
        endpointDisplay: "proxy.example.test",
        serverModeRejected: true,
        issues: ["breeze-server remote proxy mode is excluded in trimmed NSH kernel"],
      },
    });
    const server = precheckCloudSyncBeforeRun(serverFacade, {});
    expect(server.ok).toBe(false);
    expect(server.report?.configured).toBe(false);
    expect(server.report?.valid).toBe(false);
    expect(server.report?.serverModeRejected).toBe(true);

    const missingKeyFacade = mockFacade({
      ok: true,
      data: {
        configured: false,
        valid: false,
        service: "s3",
        endpointDisplay: "minio.local",
        serverModeRejected: false,
        issues: ["s3Setting.secretKey is required"],
      },
    });
    const missing = precheckCloudSyncBeforeRun(missingKeyFacade, {});
    expect(missing.ok).toBe(false);
    expect(missing.error).toBe("s3Setting.secretKey is required");
  });

  test("validateRossiCloudSync fails closed on missing bridge, errors, or malformed JSON", () => {
    expect(validateRossiCloudSync(null, {}).ok).toBe(false);
    expect(validateRossiCloudSync(mockFacade("not-json"), {}).ok).toBe(false);
    expect(
      validateRossiCloudSync(mockFacade({ ok: false, error: "invalid sync config" }), {}).error,
    ).toBe("invalid sync config");
    expect(
      validateRossiCloudSync(
        {
          validateCloudSync() {
            throw new Error("ffi_down");
          },
        },
        {},
      ).error,
    ).toBe("ffi_down");
  });
});
