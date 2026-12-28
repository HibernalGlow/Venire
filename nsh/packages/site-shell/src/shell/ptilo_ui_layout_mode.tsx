// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_ui_layout_mode.dart
import { context, type Accessor, type JSX } from "nsh";

export const PTILO_UI_LAYOUT_MODE_KEY = "navigation.uiLayoutMode";

export type PtiloUiLayoutMode = "auto" | "mobile" | "desktop";
export type PtiloViewportClass = "compact" | "medium" | "expanded";

export function parsePtiloUiLayoutMode(raw: string | null | undefined): PtiloUiLayoutMode {
  const normalized = (raw ?? "").trim().toLowerCase();
  if (normalized === "mobile") return "mobile";
  if (normalized === "desktop") return "desktop";
  return "auto";
}

export function toPtiloUiLayoutModeStorage(mode: PtiloUiLayoutMode): "AUTO" | "MOBILE" | "DESKTOP" {
  if (mode === "mobile") return "MOBILE";
  if (mode === "desktop") return "DESKTOP";
  return "AUTO";
}

export function resolvePtiloIsPhone(mode: PtiloUiLayoutMode, actualWidth: number): boolean {
  if (mode === "mobile") return true;
  if (mode === "desktop") return false;
  return actualWidth < 600;
}

export function resolvePtiloViewportClassOverride(
  mode: PtiloUiLayoutMode,
  actualWidth: number,
): PtiloViewportClass | null {
  if (mode === "auto") return null;
  if (mode === "mobile") return "compact";
  return actualWidth >= 1024 ? "expanded" : "medium";
}

export function quickTogglePtiloUiLayoutMode(
  mode: PtiloUiLayoutMode,
  actualWidth: number,
): PtiloUiLayoutMode {
  const naturalIsPhone = actualWidth < 600;
  const effectiveIsPhone = resolvePtiloIsPhone(mode, actualWidth);
  const targetIsPhone = !effectiveIsPhone;
  if (targetIsPhone === naturalIsPhone) return "auto";
  return targetIsPhone ? "mobile" : "desktop";
}

export interface PtiloUiModeScopeValue {
  readonly mode: Accessor<PtiloUiLayoutMode>;
  readonly isMobileUi: Accessor<boolean>;
  readonly onQuickToggle: () => void;
  readonly onSelectMode: (mode: PtiloUiLayoutMode) => void;
}

export const PtiloUiModeContext = context<PtiloUiModeScopeValue | null>(null);

export interface PtiloUiModeScopeProps {
  readonly value: PtiloUiModeScopeValue;
  readonly children?: JSX.Element;
}

export function PtiloUiModeScope(props: PtiloUiModeScopeProps) {
  return (
    <PtiloUiModeContext.Provider value={props.value}>
      {props.children}
    </PtiloUiModeContext.Provider>
  );
}

export function usePtiloUiModeScope(): PtiloUiModeScopeValue | null {
  return PtiloUiModeContext();
}

export interface TreeUiModeScopeProps {
  readonly value?: PtiloUiModeScopeValue | null;
  readonly children?: JSX.Element;
}

export function Tree_PtiloUiModeScope_maybeOf(props: TreeUiModeScopeProps = {}) {
  const resolved = props.value !== undefined ? props.value : usePtiloUiModeScope();
  if (!resolved) return <>{props.children}</>;
  return <PtiloUiModeScope value={resolved}>{props.children}</PtiloUiModeScope>;
}
