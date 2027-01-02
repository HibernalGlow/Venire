import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const REPO_ROOT = join(import.meta.dir, "../../..");
const SPEC_PATH = join(
  REPO_ROOT,
  "vendor/rossi/openspec/changes/retain-embedded-file-panel/specs/embedded-file-panel/spec.md",
);
const SESSION_RS_PATH = join(
  REPO_ROOT,
  "core/venire_state_core/src/domain/skwir_session.rs",
);
const NATIVE_RS_PATH = join(
  REPO_ROOT,
  "nsh/workbench/ext/venire-skwir-native/src/lib.rs",
);
const TAB_VIEW_PATH = join(
  REPO_ROOT,
  "nsh/workbench/WulfperlSkwirTabView.tsx",
);

const specSource = readFileSync(SPEC_PATH, "utf8");
const sessionSource = readFileSync(SESSION_RS_PATH, "utf8");
const nativeSource = readFileSync(NATIVE_RS_PATH, "utf8");
const tabViewSource = readFileSync(TAB_VIEW_PATH, "utf8");

describe("OpenSpec embedded-file-panel (retain-embedded-file-panel) contract", () => {
  test("covers both OpenSpec scenarios in pure Rust Core Crux slice", () => {
    expect(specSource).toContain("暂时离屏");
    expect(specSource).toContain("权限或生命周期结束");

    expect(sessionSource).toContain("pub file_operations_enabled: bool,");
    expect(sessionSource).toContain("pub native_session_mounted: bool,");
    expect(sessionSource).toContain("pub tab_opener_attached: bool,");
    expect(sessionSource).toContain("SetFileOperationsEnabled");
    expect(sessionSource).toContain("SetTabOpenerAvailable");
    expect(sessionSource).toContain("ReleaseNativeSession");
    expect(sessionSource).toContain("SetTabBridgeAttached");
    expect(sessionSource).toContain("SetNativeFocusExcluded");
    expect(sessionSource).toContain("fn reconcile_tab_bridge(");
  });

  test("excludes native focus and hides view when suspended offscreen", () => {
    expect(nativeSource).toContain("self.view.setHidden(suspended);");
    expect(nativeSource).toContain("if suspended {\n                        self.blur();\n                    }");
    expect(nativeSource).toContain('self.run_command("setSuspended"');
    expect(nativeSource).toContain("resignFirstResponder");
  });

  test("lazily mounts a single session and preserves it while hidden in NSH TSX", () => {
    expect(tabViewSource).toContain("export function createSkwirMount(");
    expect(tabViewSource).toContain("routes.skwirEnabled() && (previous || active())");
    expect(tabViewSource).toContain("suspended={suspended()}");
    expect(tabViewSource).toContain('display: active() ? undefined : "none"');
    expect(tabViewSource).toContain('pointerEvents: active() ? "auto" : "none"');
    expect(tabViewSource).toContain("resolveSkwirPauseCacheAction");
  });

  test("releases native handle and event registrations on Drop", () => {
    expect(nativeSource).toContain("impl Drop for SkwirNativeView");
    expect(nativeSource).toContain("(lib.drop_view)(self.handle);");
    expect(nativeSource).toContain("map.remove(&self.id);");
  });
});
