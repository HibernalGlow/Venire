import {
  pickerCapability,
  protocolVersion,
  uiCapability,
  type Ticket,
} from "./wire";
export * from "./wire";

export const readerCapability = "reader.canvas";

export type ImageRef = {
  id: string;
  name: string;
  location?: string;
  sizeLabel?: string;
};
export type PermissionState = {
  denied: boolean;
  reason?: string;
};
export type Theme = {
  pack: "material_3_expressive" | "venire_energy";
  surface: string; ink: string; container: string; accent: string;
  radius: number; scale: number; locale: string; rtl: boolean;
  title: string; cancel: string; revision: number;
};

export type ReaderMode =
  | "webtoon"
  | "ltr"
  | "rtl"
  | "vertical"
  | "double_ltr"
  | "double_rtl";

export type ReaderFit = "contain" | "width" | "height";

export type ReaderPageRef = {
  id: string;
  label: string;
  width?: number;
  height?: number;
};

export type ReaderPreferences = {
  mode: ReaderMode;
  fit: ReaderFit;
  doublePageCoverSingle: boolean;
  showPageNumber: boolean;
  keepScreenOn: boolean;
};

export type ReaderSession = {
  sessionId: string;
  sourceId: string;
  title: string;
  pages: ReaderPageRef[];
  initialPage: number;
  preferences: ReaderPreferences;
};

export type Panel = {
  protocolVersion: number; capabilities: string[]; ticket: Ticket;
  images: ImageRef[]; theme: Theme;
  // Optional per-mount extensions. A v1 host without them sees only panel events.
  checkAccess?: boolean;
  probe?: boolean;
  // Optional Task 4.1 NSH Reader session payload (when capabilities includes reader.canvas).
  reader?: ReaderSession;
  // Generic shared UI component mount (capabilities includes ui.panel).
  component?: string;
  payload?: Record<string, unknown>;
};

export function compatible(input: Panel) {
  return input.protocolVersion === protocolVersion &&
    input.capabilities.includes(pickerCapability) &&
    input.images.length > 0;
}

export function compatibleReader(input: Panel) {
  return input.protocolVersion === protocolVersion &&
    input.capabilities.includes(readerCapability) &&
    !!input.reader &&
    input.reader.sessionId.trim().length > 0 &&
    input.reader.pages.length > 0;
}

export function compatibleUiPanel(input: Panel, expectedComponent?: string) {
  return input.protocolVersion === protocolVersion &&
    input.capabilities.includes(uiCapability) &&
    typeof input.component === "string" &&
    input.component.length > 0 &&
    (expectedComponent === undefined || input.component === expectedComponent) &&
    !!input.payload &&
    typeof input.payload === "object" &&
    !Array.isArray(input.payload);
}
