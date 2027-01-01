import { cleanup, signal, Text, View } from "nsh";
import { Button, Divider, Slider, Switch } from "nsh-m3";
import { MATERIAL_ZONES, type MaterialZone } from "../../packages/venire-ui/src/components/chrome/system_material";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { MaterialPreferences, type Brightness, type SliderTarget } from "../src/systemMaterial";
import type { SettingsSectionRenderCtx } from "./ptilo_settings_page_shared";

const label = (id: string) => tr("settings.material_" + id);
const presets = ["classic", "native", "clear", "immersive", "custom"] as const;
const modes = ["follow", "independent", "opaque"] as const;
const percent = (value: number | readonly number[]) => Math.round(typeof value === "number" ? value : value[0]);

export function SystemMaterialSettings(props: { ctx: SettingsSectionRenderCtx }) {
  const material = MaterialPreferences();
  if (!material) return null;
  const { Card, Pill, Chip, scheme, writeSetting } = props.ctx;
  const brightness = signal<Brightness>(material.current());
  const selected = signal<MaterialZone>("canvas");
  const view = () => material.view(brightness());
  const edit = (event: Parameters<typeof material.edit>[1]) => material.edit(brightness(), event, writeSetting);
  const mode = () => view().zones[selected()].mode;
  cleanup(() => material.preview(null));

  const Opacity = (p: { target: SliderTarget }) => {
    const value = () => p.target === "global" ? view().global : view().effective[p.target];
    return <View style={{ gap: 3 }}>
      <View class="flex-row items-center justify-between">
        <Text style={{ fontSize: 12, color: scheme().onSurface }}>{label(p.target)}</Text>
        <Text testID={`material-value-${p.target}`} style={{ fontSize: 12, fontWeight: "600", color: scheme().primary }}>
          {`${value()}%`}
        </Text>
      </View>
      <Slider testID={`material-slider-${p.target}`} min={0} max={100} step={1} size="extraSmall"
        accessibilityLabel={label(p.target) + " · " + label("opacity")} value={value()} valueIndicator
        onChange={e => material.preview({ brightness: brightness(), target: p.target, opacity: percent(e.value) })}
        onChangeEnd={e => edit(p.target === "global" ? { op: "global", opacity: percent(e.value) }
          : { op: "opacity", zone: p.target, opacity: percent(e.value) })} />
    </View>;
  };

  return (
    <Card glyph="windowMaximize" title={label("title")} subtitle={label("hint")}>
      <View testID="settings-system-material" style={{ gap: 10 }}>
        <View class="flex-row flex-wrap items-center justify-between" style={{ gap: 8 }}>
          <View class="flex-row items-center" style={{ gap: 6 }}>
            {(["light", "dark"] as const).map(id => (
              <Pill testID={`material-theme-${id}`} label={label(id)} active={brightness() === id}
                onPress={() => { material.preview(null); brightness.set(id); }} />
            ))}
          </View>
          <Switch testID="material-enabled" label={label("enable")} accessibilityLabel={label("enable")}
            checked={view().profile.enabled} onChange={e => edit({ op: "enable", enabled: e.checked })} />
        </View>
        {brightness() !== material.current() ? (
          <Text style={{ fontSize: 12, color: scheme().onSurfaceVariant }}>{label("inactive")}</Text>
        ) : null}
        {view().profile.enabled ? <>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            {presets.map(preset => (
              <Pill testID={`material-preset-${preset}`} label={label(preset)} active={view().profile.preset === preset}
                onPress={() => edit({ op: "choose", preset })} />
            ))}
          </View>
          <Opacity target="global" />
          <Divider />
          <View class="flex-row flex-wrap items-center justify-between">
            <Text style={{ fontSize: 12, fontWeight: "600", color: scheme().onSurface }}>{label("zones")}</Text>
            <Button testID="material-follow-all" label={label("all")} variant="text" size="extraSmall"
              onPress={() => edit({ op: "followAll" })} />
          </View>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            {MATERIAL_ZONES.map(zone => (
              <Chip testID={`material-zone-${zone}`} active={selected() === zone}
                label={`${label(zone)} · ${view().effective[zone]}%`}
                onPress={() => { material.preview(null); selected.set(zone); }} />
            ))}
          </View>
          <View class="flex-row flex-wrap" style={{ gap: 6 }}>
            {modes.map(id => (
              <Pill testID={`material-mode-${id}`} label={label(id)} active={mode() === id}
                onPress={() => edit({ op: "mode", zone: selected(), mode: id })} />
            ))}
          </View>
          {mode() === "independent" ? <Opacity target={selected()} /> : null}
          {selected() === "overlay" || selected() === "window" ? (
            <Text style={{ fontSize: 11, color: scheme().onSurfaceVariant }}>
              {label(selected() + "_hint")}
            </Text>
          ) : null}
        </> : null}
      </View>
    </Card>
  );
}
