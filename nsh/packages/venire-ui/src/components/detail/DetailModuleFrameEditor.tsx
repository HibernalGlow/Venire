import {signal, Text, View} from "nsh";
import {Button, Slider} from "nsh-m3";
import {tr} from "../../i18n/nsh_i18n";
import type {VenireDetailScheme} from "./detail_tokens";
import {VenireDetailBentoSurface, VenireDetailBentoSectionHeader} from "./VenireDetailBentoSurface";

export function DetailModuleFrameEditor(props:{
  scope: () => string;
  scheme: () => VenireDetailScheme;
  value: () => number;
  save: (percent:number) => void;
}) {
  // Only the drag preview is transient. Commit once per gesture or key step.
  const draft = signal<{scope:string;value:number}|null>(null);
  const value = () => draft()?.scope === props.scope() ? draft()!.value : props.value();
  const commit = (next:number) => {
    draft.set(null);
    if (Number.isFinite(next) && next !== props.value()) props.save(next);
  };
  return (
    <View testID="detail-frame-editor" class="gap-[6px]">
      <View class="flex-row items-center justify-between">
        <Text class="text-[13px] font-bold" style={{color:props.scheme().onSurface}}>{tr("detail.module_frame")}</Text>
        <Text class="text-[12px]" style={{color:props.scheme().primary}}>{Math.round(value())+"%"}</Text>
      </View>
      <View class="flex-row items-center">
        <Button testID="detail-frame-off" size="small" label={tr("detail.frame_off")}
          variant={value() === 0 ? "tonal" : "text"} onPress={() => commit(0)}/>
        <View style={{flex:1,minWidth:0}}>
          <Slider testID="detail-module-frame" accessibilityLabel={tr("detail.module_frame")}
            min={0} max={100} step={0} value={value()}
            onChange={e => {
              if (typeof e.value === "number" && Number.isFinite(e.value))
                draft.set({scope:draft()?.scope ?? props.scope(),value:e.value});
            }}
            onChangeEnd={e => {
              if ((draft() && draft()?.scope !== props.scope()) || typeof e.value !== "number") draft.set(null);
              else commit(e.value);
            }}/>
        </View>
        <Button testID="detail-frame-on" size="small" label={tr("detail.frame_on")}
          variant={value() === 100 ? "tonal" : "text"} onPress={() => commit(100)}/>
      </View>
      <View testID="detail-frame-preview" class="gap-[10px]" style={{backgroundColor:props.scheme().surfaceContainerLow}}>
        {(["tags","comments"] as const).map(id => (
          <VenireDetailBentoSurface variant={id} moduleFrame={value} isDark={() => props.scheme().isDark}>
            <VenireDetailBentoSectionHeader title={tr("detail."+id)} isDark={() => props.scheme().isDark}
              accentColor={id === "tags" ? props.scheme().primary : props.scheme().secondary}/>
          </VenireDetailBentoSurface>
        ))}
      </View>
    </View>
  );
}
