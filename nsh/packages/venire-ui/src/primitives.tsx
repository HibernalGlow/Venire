/**
 * `@venire/ui` standardized high-reuse components (Wave 1 — NSH 0.11).
 *
 * NSH 0.11 JSX Compiler Rule:
 * Pass reactive expressions directly inside JSX attributes (`class={`... ${props.palette().bg}`}`)
 * and children (`{props.expanded() ? ... : null}`) — NEVER double-wrap them in `() => ...`,
 * because NSH's JSX transform compiles attribute/child expressions into fine-grained reactive
 * effects automatically.
 */

import { Text, View, type JSX } from "nsh";
import {
  Button,
  Card,
  Dialog,
  Icon,
  IconButton,
  SidebarItem,
} from "nsh-m3";
import { CHEVRON_RIGHT } from "nsh-m3/icons/rounded";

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
    <Card
      variant="outlined"
      radius={24}
      containerColor="surfaceContainerLow"
      class={props.class ?? ""}
    >
      {props.children as JSX.Element}
    </Card>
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
        <IconButton
          accessibilityLabel={props.title}
          variant="tonal"
          size={28}
          shape="round"
          onPress={props.onAction}
        >
          <Icon source={CHEVRON_RIGHT} size={16} color="onSurfaceVariant" />
        </IconButton>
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
  return props.expanded() ? (
    <SidebarItem
      label={props.label}
      icon={
        <Text
          class={`text-sm font-semibold ${
            props.active() ? props.palette().activeNavIcon : props.palette().muted
          }`}
        >
          {props.glyph}
        </Text>
      }
      selected={props.active()}
      onPress={props.onPress}
    />
  ) : (
    <IconButton
      accessibilityLabel={props.label}
      variant={props.active() ? "tonal" : "text"}
      selected={props.active()}
      size={40}
      shape="square"
      radius={12}
      onPress={props.onPress}
      class="self-center"
    >
      <Text
        class={`text-sm font-semibold ${
          props.active() ? props.palette().activeNavIcon : props.palette().muted
        }`}
      >
        {props.glyph}
      </Text>
    </IconButton>
  );
}

export function VenireIconActionButton(props: {
  glyph: string;
  label?: string;
  active?: () => boolean;
  palette: () => VenirePalette;
  onPress: () => void;
}) {
  const isActive = () => Boolean(props.active && props.active());
  return props.label ? (
    <Button
      label={props.label}
      variant={isActive() ? "filled" : "tonal"}
      size={36}
      shape="round"
      selected={isActive()}
      leadingIcon={
        <Text
          class={`text-xs font-semibold ${
            isActive() ? "text-[#FFFFFF]" : props.palette().pillText
          }`}
        >
          {props.glyph}
        </Text>
      }
      onPress={props.onPress}
    />
  ) : (
    <IconButton
      accessibilityLabel={props.glyph}
      variant={isActive() ? "filled" : "tonal"}
      size={36}
      shape="square"
      radius={12}
      selected={isActive()}
      onPress={props.onPress}
    >
      <Text
        class={`text-xs font-semibold ${
          isActive() ? "text-[#FFFFFF]" : props.palette().pillText
        }`}
      >
        {props.glyph}
      </Text>
    </IconButton>
  );
}

export function VenirePillButton(props: {
  label: string;
  active?: () => boolean;
  palette: () => VenirePalette;
  onPress: () => void;
}) {
  const isActive = () => Boolean(props.active && props.active());
  return (
    <Button
      label={props.label}
      variant={isActive() ? "filled" : "tonal"}
      size={28}
      shape="round"
      selected={isActive()}
      onPress={props.onPress}
    />
  );
}

export function VenirePopover(props: {
  title: string;
  closeLabel?: string;
  open?: boolean;
  palette: () => VenirePalette;
  onClose: () => void;
  children?: unknown;
}) {
  return (
    <Dialog
      variant="basic"
      open={props.open !== false}
      title={props.title}
      accessibilityLabel={props.title}
      closeOnBackdrop={true}
      onDismiss={props.onClose}
      actions={
        <Button
          variant="text"
          size="small"
          label={props.closeLabel ?? "关闭"}
          onPress={props.onClose}
        />
      }
    >
      {props.children as JSX.Element}
    </Dialog>
  );
}
