// Flutter ptilo_detail_download_feedback.dart. The core supplies determinate
// progress only above the original threshold and below completion.
import {Text, View} from "nsh";
import {Button, CircularProgressIndicator, LinearProgressIndicator} from "nsh-m3";
import {useVenireExpressiveTheme} from "../expressive/expressive_theme";
import {tr} from "../../i18n/nsh_i18n";
import {DetailGlyph} from "./DetailGlyph";
import {detailHexAlpha} from "./detail_tokens";

export type DownloadTaskStatus = "idle"|"queued"|"running"|"downloading"|"completed"|"failed"|"cancelled";
export interface PtiloDownloadTaskInfo {
  readonly taskId:string;
  readonly status:DownloadTaskStatus;
  readonly progress?:number;
  readonly outputPath?:string;
  readonly errorMessage?:string;
}
export interface DownloadSnapshot {
  readonly taskId:string;
  readonly state:"pending"|"ready"|"failed";
  readonly progress?: number|null;
  readonly outputPath?:string|null;
  readonly error?:string|null;
}
export interface DownloadFeedback {
  readonly task:()=>DownloadSnapshot|null;
  readonly state:()=>DownloadSnapshot["state"]|"idle";
  readonly reveal:(path:string)=>void;
}
export function isPtiloDownloadTaskActive(task?:PtiloDownloadTaskInfo|null) {
  return task?.status === "downloading" || task?.status === "queued" || task?.status === "running";
}
export interface PtiloDetailDownloadButtonIconProps {
  readonly task?:PtiloDownloadTaskInfo|null;
  readonly size?:number;
  readonly state?:DownloadFeedback["state"];
  readonly progress?:number|null;
}
export function PtiloDetailDownloadButtonIcon(props:PtiloDetailDownloadButtonIconProps) {
  const theme = useVenireExpressiveTheme();
  const pending = () => props.state ? props.state()==="pending" : isPtiloDownloadTaskActive(props.task);
  const ready = () => props.state ? props.state()==="ready" : props.task?.status==="completed";
  const failed = () => props.state ? props.state()==="failed" : props.task?.status==="failed" || props.task?.status==="cancelled";
  return <>{pending() ? <CircularProgressIndicator size={props.size ?? 18} thickness={2.2}
    value={props.progress ?? props.task?.progress ?? undefined} accessibilityLabel={tr("detail.downloading")}/> :
    <DetailGlyph name={ready() ? "check" : failed() ? "refresh" : "download"} size={props.size ?? 18}
      color={()=>failed() ? theme().colors.error : ready() ? theme().colors.primary : theme().colors.onSurfaceVariant}/>}</>;
}

export function DetailDownloadFeedback(props:{
  state:DownloadFeedback["state"]; task:()=>DownloadSnapshot|null;
  onRetry?:()=>void; onOpenFile?:(path:string)=>void;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const pending = () => props.state()==="pending";
  const failed = () => props.state()==="failed";
  const path = () => props.task()?.outputPath;
  const progress = () => props.task()?.progress;
  const label = () => {
    if (pending()) return progress() == null ? tr("detail.downloading_original") :
      tr("detail.downloading")+" · "+Math.round(progress()!*100)+"%";
    if (!failed()) return tr("detail.saved");
    return props.task()?.error ? tr("detail.save_failed")+" · "+props.task()?.error : tr("detail.save_failed");
  };
  return <>{props.state()!=="idle" ? (
    <View testID="detail-download-feedback" class="mt-[10px] rounded-[14px] px-[12px] py-[8px] gap-[5px]"
      style={{backgroundColor:failed() ? detailHexAlpha(colors().error,0.12) :
        pending() ? detailHexAlpha(colors().primaryContainer,0.62) : detailHexAlpha(colors().secondaryContainer,0.68)}}>
      <View class="flex-row items-center gap-[8px]">
        <PtiloDetailDownloadButtonIcon size={16} state={props.state} progress={progress()}/>
        <Text class="flex-1 text-[12px] font-bold line-clamp-1" accessibilityLiveRegion="polite"
          style={{color:failed()? colors().error : pending()? colors().onPrimaryContainer : colors().onSecondaryContainer}}>
          {label()}
        </Text>
        {props.state()==="ready" && path() && props.onOpenFile ?
          <Button variant="text" size="extraSmall" label={tr("downloads.reveal")} onPress={()=>props.onOpenFile?.(path()!)}/> :
          failed() && props.onRetry ? <Button variant="text" size="extraSmall" label={tr("common.retry")} onPress={props.onRetry}/> : null}
      </View>
      {pending() ? <LinearProgressIndicator value={progress() ?? undefined} accessibilityLabel={label()}/> : null}
    </View>
  ) : null}</>;
}

// Keep existing standalone previews and AST entry points compatible.
export interface PtiloDetailDownloadProgressBannerProps {
  readonly task?:PtiloDownloadTaskInfo|null;
  readonly onOpenFile?:(outputPath:string)=>void;
  readonly onRetry?:(taskId:string)=>void;
}
export interface PtiloDetailDownloadProgressCardProps extends PtiloDetailDownloadProgressBannerProps {
  readonly task:PtiloDownloadTaskInfo;
}
export function PtiloDetailDownloadProgressCard(props:PtiloDetailDownloadProgressCardProps) {
  const state = () => isPtiloDownloadTaskActive(props.task) ? "pending" as const :
    props.task.status==="completed" ? "ready" as const : "failed" as const;
  return <DetailDownloadFeedback state={state} task={()=>({...props.task,state:state(),error:props.task.errorMessage})}
    onOpenFile={props.onOpenFile} onRetry={props.onRetry ? ()=>props.onRetry?.(props.task.taskId) : undefined}/>;
}
export function PtiloDetailDownloadProgressBanner(props:PtiloDetailDownloadProgressBannerProps) {
  return <>{props.task ? <PtiloDetailDownloadProgressCard {...props} task={props.task}/> : null}</>;
}
export const Tree_PtiloDetailDownloadButtonIcon_build = PtiloDetailDownloadButtonIcon;
export const Tree_PtiloDetailDownloadProgressBanner_build = PtiloDetailDownloadProgressBanner;
export const Tree__ProgressCard_build = PtiloDetailDownloadProgressCard;
