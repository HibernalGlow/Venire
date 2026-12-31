import { cleanup, signal, Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Slider, Switch } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import type { VenireDetailScheme } from "./detail_tokens";
import {
  previewPercent, ROSSI_DETAIL_DEFAULTS, ROSSI_PREVIEW_MAX, ROSSI_PREVIEW_MIN,
  type RossiDetailLayout, type RossiDetailLayouts,
} from "./rossi_detail_layout";

export function RossiDetailSettings(props: {
  layouts: RossiDetailLayouts;
  pluginId: string;
  source: string;
  scheme: () => VenireDetailScheme;
  preview: (value: number | undefined) => void;
  percent: () => number;
  detached: boolean;
}) {
  const {layouts, pluginId} = props;
  const independent = () => layouts.independent(pluginId);
  const layout = () => layouts.read(pluginId);
  // A cancelled drag must not leave an unsaved preview on the page.
  cleanup(() => props.preview(undefined));
  const failed = signal(false);
  const save = (write: Promise<void>) => {
    failed.set(false);
    void write.catch(() => failed.set(true));
  };
  const update = (patch: Partial<RossiDetailLayout>) => save(layouts.update(pluginId, patch));
  const color = () => props.scheme().onSurface;
  return (
    <View testID="rossi-detail-settings" class="gap-3">
      <Text class="text-sm font-bold" style={{color: color()}}>
        {independent() ? tr("rossi.layout_source", {source: props.source}) : tr("rossi.layout_site")}
      </Text>
      <Switch testID="rossi-independent" label={tr("rossi.layout_independent")} checked={independent()}
        onChange={e => save(layouts.setIndependent(pluginId, e.checked))} />
      {!props.detached ? (
        <Switch testID="rossi-fullscreen" label={tr("rossi.layout_fullscreen")} checked={layout().fullscreen}
          onChange={e => update({fullscreen: e.checked})} />
      ) : null}
      <View class="gap-1">
        <Text class="text-sm font-semibold" style={{color: color()}}>
          {tr("rossi.layout_height", {percent: props.percent()})}
        </Text>
        <Slider testID="rossi-preview-height" min={ROSSI_PREVIEW_MIN} max={ROSSI_PREVIEW_MAX} step={1}
          value={props.percent()} accessibilityLabel={tr("rossi.layout_height", {percent: props.percent()})}
          onChange={e => { if (typeof e.value === "number") props.preview(previewPercent(e.value)); }}
          onChangeEnd={e => {
            if (typeof e.value === "number") update({previewPercent: previewPercent(e.value)});
            props.preview(undefined);
          }} />
        <Text class="text-xs" style={{color: props.scheme().onSurfaceVariant}}>{tr("rossi.layout_hint")}</Text>
      </View>
      <ButtonGroup variant="connected" size="small">
        <ButtonGroupItem testID="rossi-read-first" label={tr("rossi.read_first")}
          selected={!layout().tagsFirst} onPress={() => update({tagsFirst: false})} />
        <ButtonGroupItem testID="rossi-tags-first" label={tr("rossi.tags_first")}
          selected={layout().tagsFirst} onPress={() => update({tagsFirst: true})} />
      </ButtonGroup>
      <Button testID="rossi-reset-layout" size="small" variant="text" label={tr("detail.reset_default")}
        onPress={() => update(props.detached
          ? {tagsFirst: ROSSI_DETAIL_DEFAULTS.tagsFirst, previewPercent: ROSSI_DETAIL_DEFAULTS.previewPercent}
          : ROSSI_DETAIL_DEFAULTS)} />
      {failed() ? <Text role="alert" style={{color: props.scheme().error}}>{tr("rossi.layout_failed")}</Text> : null}
    </View>
  );
}
