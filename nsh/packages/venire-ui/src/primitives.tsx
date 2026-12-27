/**
 * `@venire/ui` standardized high-reuse components (Wave 1 — NSH 0.11).
 *
 * NSH 0.11 JSX Compiler Rule:
 * Pass reactive expressions directly inside JSX attributes (`class={`... ${props.palette().bg}`}`)
 * and children (`{props.expanded() ? ... : null}`) — NEVER double-wrap them in `() => ...`,
 * because NSH's JSX transform compiles attribute/child expressions into fine-grained reactive
 * effects automatically.
 */

import { Text, View } from "nsh";

export type VenireThemeMode = "energy_dark" | "energy_light";

export type VenireEnergyAccent = "blue" | "yellow" | "red" | "cyan" | "violet" | "green";

export interface VenirePalette {
  readonly mode: VenireThemeMode;
  readonly shellBg: string;
  readonly panelBg: string;
  readonly sectionBg: string;
  readonly sectionBorder: string;
  readonly surfaceHigh: string;
  readonly surfaceSoft: string;
  readonly border: string;
  readonly divider: string;
  readonly text: string;
  readonly muted: string;
  readonly subtle: string;
  readonly primaryText: string;
  readonly workspaceCardBg: string;
  readonly workspaceCardBorder: string;
  readonly activeNavBg: string;
  readonly activeNavBorder: string;
  readonly activeNavText: string;
  readonly activeNavIcon: string;
  readonly bubbleBg: string;
  readonly pillBg: string;
  readonly pillText: string;
}

export function resolveVenirePalette(mode: VenireThemeMode): VenirePalette {
  if (mode === "energy_light") {
    return {
      mode,
      shellBg: "bg-[#F2F4F8]",
      panelBg: "bg-[#FFFFFF]",
      sectionBg: "bg-[#F7F8FB]",
      sectionBorder: "border-[#E3E7EF]",
      surfaceHigh: "bg-[#E9ECF2]",
      surfaceSoft: "bg-[#EFF2F7]",
      border: "border-[#DCE2EC]",
      divider: "bg-[#E2E6EE]",
      text: "text-[#14171F]",
      muted: "text-[#5C6475]",
      subtle: "text-[#7B8394]",
      primaryText: "text-[#1B66E2]",
      workspaceCardBg: "bg-[#E4ECFA]",
      workspaceCardBorder: "border-[#B5CBF2]",
      activeNavBg: "bg-[#E8F0FE]",
      activeNavBorder: "border-[#A9C5F8]",
      activeNavText: "text-[#1758C9]",
      activeNavIcon: "text-[#1B66E2]",
      bubbleBg: "bg-[#E8EBF1]",
      pillBg: "bg-[#E9ECF2]",
      pillText: "text-[#222733]",
    };
  }
  return {
    mode,
    shellBg: "bg-[#090A0D]",
    panelBg: "bg-[#000000]",
    sectionBg: "bg-[#0D0E12]",
    sectionBorder: "border-[#1F222A]",
    surfaceHigh: "bg-[#1A1C22]",
    surfaceSoft: "bg-[#14161B]",
    border: "border-[#252932]",
    divider: "bg-[#1C1F26]",
    text: "text-[#F3F5F8]",
    muted: "text-[#8E95A3]",
    subtle: "text-[#6D7482]",
    primaryText: "text-[#4D8DF6]",
    workspaceCardBg: "bg-[#141B26]",
    workspaceCardBorder: "border-[#28426B]",
    activeNavBg: "bg-[#101C30]",
    activeNavBorder: "border-[#264A82]",
    activeNavText: "text-[#F3F6FC]",
    activeNavIcon: "text-[#4D8DF6]",
    bubbleBg: "bg-[#16181E]",
    pillBg: "bg-[#1A1C22]",
    pillText: "text-[#E6E9F0]",
  };
}

const ACCENT_BADGE_CLASSES: Record<VenireEnergyAccent, { bg: string; ring: string; fg: string }> = {
  blue: { bg: "bg-[#2C72F5]", ring: "border-[#5D98FF]", fg: "text-[#FFFFFF]" },
  yellow: { bg: "bg-[#F4B41A]", ring: "border-[#FFD25A]", fg: "text-[#1A1405]" },
  red: { bg: "bg-[#F2416C]", ring: "border-[#FF7696]", fg: "text-[#FFFFFF]" },
  cyan: { bg: "bg-[#18B8C8]", ring: "border-[#57DCE8]", fg: "text-[#061C20]" },
  violet: { bg: "bg-[#8A5CF5]", ring: "border-[#B291FF]", fg: "text-[#FFFFFF]" },
  green: { bg: "bg-[#24B47E]", ring: "border-[#57D9A6]", fg: "text-[#062116]" },
};

export function VenireEnergyBadge(props: {
  glyph: string;
  accent: VenireEnergyAccent;
  size?: "sm" | "md";
}) {
  const tone = ACCENT_BADGE_CLASSES[props.accent];
  const dims = props.size === "sm" ? "w-7 h-7 rounded-[10px]" : "w-8 h-8 rounded-[11px]";
  return (
    <View class={`${dims} ${tone.bg} border ${tone.ring} items-center justify-center`}>
      <Text class={`text-xs font-bold ${tone.fg}`}>{props.glyph}</Text>
    </View>
  );
}

/**
 * Signature EnergyUI rainbow hairline divider directly beneath Ptilo's top bar.
 */
export function VenireEnergyRainbowHairline() {
  return (
    <View class="flex-row h-[2px] w-full px-4">
      <View class="flex-1 bg-[#142038]" />
      <View class="flex-1 bg-[#2A6CF6]" />
      <View class="flex-1 bg-[#22C3D8]" />
      <View class="flex-1 bg-[#F4C430]" />
      <View class="flex-1 bg-[#F25C3B]" />
      <View class="flex-1 bg-[#4B1D34]" />
      <View class="flex-1 bg-[#121318]" />
    </View>
  );
}

export function VenireSurfaceCard(props: {
  palette: () => VenirePalette;
  class?: string;
  children?: unknown;
}) {
  return (
    <View
      class={`rounded-[24px] border ${props.palette().sectionBorder} ${props.palette().sectionBg} ${props.class ?? ""}`}
    >
      {props.children as never}
    </View>
  );
}

export function VenireSectionHeader(props: {
  title: string;
  subtitle?: string;
  glyph: string;
  accent: VenireEnergyAccent;
  palette: () => VenirePalette;
  onAction?: () => void;
}) {
  return (
    <View class="flex-row items-center justify-between gap-2">
      <View class="flex-row items-center gap-2.5">
        <VenireEnergyBadge glyph={props.glyph} accent={props.accent} />
        <View class="gap-0.5">
          <Text class={`text-[13px] font-bold ${props.palette().text}`}>{props.title}</Text>
          {props.subtitle ? (
            <Text class={`text-[11px] ${props.palette().muted}`}>{props.subtitle}</Text>
          ) : null}
        </View>
      </View>
      {props.onAction ? (
        <View
          role="button"
          onPress={props.onAction}
          class={`w-7 h-7 rounded-full items-center justify-center ${props.palette().surfaceHigh}`}
        >
          <Text class={`text-xs font-semibold ${props.palette().muted}`}>›</Text>
        </View>
      ) : null}
    </View>
  );
}

export function VenireSidebarItem(props: {
  glyph: string;
  label: string;
  active: () => boolean;
  expanded: () => boolean;
  palette: () => VenirePalette;
  onPress: () => void;
}) {
  return (
    <View
      role="button"
      onPress={props.onPress}
      class={`${
        props.expanded()
          ? "flex-row items-center gap-3 px-3 h-10 rounded-[12px] border"
          : "flex-row items-center justify-center h-10 w-11 rounded-[12px] border self-center"
      } ${
        props.active()
          ? `${props.palette().activeNavBg} ${props.palette().activeNavBorder}`
          : "border-transparent"
      }`}
    >
      <Text
        class={`text-sm font-semibold ${
          props.active() ? props.palette().activeNavIcon : props.palette().muted
        }`}
      >
        {props.glyph}
      </Text>
      {props.expanded() ? (
        <Text
          class={`text-[13px] font-semibold ${
            props.active() ? props.palette().activeNavText : props.palette().text
          }`}
        >
          {props.label}
        </Text>
      ) : null}
    </View>
  );
}

export function VenireIconActionButton(props: {
  glyph: string;
  label?: string;
  active?: () => boolean;
  palette: () => VenirePalette;
  onPress: () => void;
}) {
  return (
    <View
      role="button"
      onPress={props.onPress}
      class={`flex-row items-center justify-center gap-1.5 ${
        props.label ? "px-3.5 h-9 rounded-full" : "w-9 h-9 rounded-[12px]"
      } ${props.active && props.active() ? "bg-[#2C72F5]" : props.palette().pillBg}`}
    >
      <Text
        class={`text-xs font-semibold ${
          props.active && props.active() ? "text-[#FFFFFF]" : props.palette().pillText
        }`}
      >
        {props.glyph}
      </Text>
      {props.label ? (
        <Text
          class={`text-xs font-semibold ${
            props.active && props.active() ? "text-[#FFFFFF]" : props.palette().pillText
          }`}
        >
          {props.label}
        </Text>
      ) : null}
    </View>
  );
}

export function VenirePillButton(props: {
  label: string;
  active?: () => boolean;
  palette: () => VenirePalette;
  onPress: () => void;
}) {
  return (
    <View
      role="button"
      onPress={props.onPress}
      class={`px-3 py-1.5 rounded-full border ${
        props.active && props.active()
          ? "bg-[#2C72F5] border-[#5D98FF]"
          : `${props.palette().pillBg} ${props.palette().border}`
      }`}
    >
      <Text
        class={`text-xs font-medium ${
          props.active && props.active() ? "text-[#FFFFFF]" : props.palette().pillText
        }`}
      >
        {props.label}
      </Text>
    </View>
  );
}

export function VenirePopover(props: {
  title: string;
  closeLabel?: string;
  palette: () => VenirePalette;
  onClose: () => void;
  children?: unknown;
}) {
  return (
    <VenireSurfaceCard palette={props.palette} class="p-3.5 gap-2.5">
      <View class="flex-row items-center justify-between gap-2">
        <Text class={`text-xs font-bold ${props.palette().text}`}>{props.title}</Text>
        <VenirePillButton
          label={props.closeLabel ?? "关闭"}
          palette={props.palette}
          onPress={props.onClose}
        />
      </View>
      {props.children}
    </VenireSurfaceCard>
  );
}
