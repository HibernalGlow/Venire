import { skwirMediaLaunch } from "./skwirMedia";
import type { RossiImageDetailPayload } from "../../packages/reader-kit/src/rossi";
import type { SkwirReaderLaunchRequest } from "./skwirReaderBridge";
import type { SkwirDisplayTag, WulfperlSourceInfo } from "./wulfperlBackend";
import { PtiloReaderHost } from "./PtiloReaderHost";

export interface WulfperlSkwirReaderPaneProps {
  readonly compact?: boolean;
  readonly request: SkwirReaderLaunchRequest;
  readonly siblings?: readonly import("./wulfperlBackend").WulfperlFileEntry[];
  readonly source: () => WulfperlSourceInfo | null;
  readonly newTagDraft: string;
  readonly tagEditFeedback: string | null;
  readonly colors: {
    readonly cardBg: string;
    readonly borderColor: string;
    readonly surfaceHigh: string;
    readonly textPrimary: string;
    readonly textMuted: string;
    readonly accent: string;
    readonly accentSoft: string;
  };
  readonly onClose: () => void;
  readonly onPageChange: (nextIndex: number, pageCount?: number) => void;
  readonly onStepBook: (delta: -1 | 1) => void;
  readonly onTagDraftChange: (value: string) => void;
  readonly onAddTag: () => void;
  readonly onRemoveTag: (tag: SkwirDisplayTag) => void;
  readonly onImageTapDetail?: (payload: RossiImageDetailPayload) => void;
}

export function WulfperlSkwirReaderPane(props: WulfperlSkwirReaderPaneProps) {
  const { request } = props;
  const path = request.initialPageName ?
    request.source.replace(/\/$/,"")+"/"+request.initialPageName : request.source;
  const media = request.matchedOnly
    ? null
    : skwirMediaLaunch(path, request.mediaPaths?.map(path=>({
        path, isImage:true, isVideo:false, isDir:false,
      })) ?? props.siblings ?? []);
  return (
    <PtiloReaderHost
      launch={media ?? {
        title: request.source.split("/").pop() ?? request.source,
        source: {
          kind: "local",
          path: request.source,
          initialPageName: request.initialPageName,
          ...(request.matchedOnly && request.matchedPages?.length
            ? { matchedPages: request.matchedPages }
            : {}),
        },
      }}
      onPageChange={props.onPageChange}
      onClose={props.onClose}
    />
  );
}
