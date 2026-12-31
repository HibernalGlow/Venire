import { cleanup, effect, Image, nativeComponent, signal, Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { BROKEN_IMAGE, HOURGLASS_EMPTY } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";
import { detailHexAlpha } from "../../../venire-ui/src/components/detail/detail_tokens";
import { readerLabel } from "./rossi_reader_i18n";
import type { PreviewRequests } from "./rossi_preview_requests";

const PreviewFrame = nativeComponent<
  { request: { src: string; contain: boolean } },
  { settled: { src: string; width: number; height: number } }
>("dev.venire/reader-thumbnail", {props: ["request"], events: ["settled"]});

export interface PageThumbnailProps {
  session?: number;
  request?: PreviewRequests;
  sourcePage: number;
  fallback?: string;
  contain?: boolean;
  onRatio?: (value: number) => void;
  delay?: number;
}

export function RossiPageThumbnail(props: PageThumbnailProps) {
  const src = signal<string | null>(null);
  let retry: ((uri: string) => void) | undefined;
  effect(() => {
    const session = props.session;
    const page = props.sourcePage;
    const request = props.request;
    const delay = props.delay;
    src.set(null);
    if (!request || !session) {
      src.set(props.fallback ?? "");
      return;
    }
    let unsubscribe: (() => void) | undefined;
    const start = (failedUri = "") => {
      unsubscribe?.();
      unsubscribe = request(session, page, uri => src.set(uri), failedUri);
    };
    retry = uri => {
      retry = undefined;
      src.set(null);
      start(uri);
    };
    const timer = delay ? setTimeout(() => start(), delay) : undefined;
    if (!delay) start();
    cleanup(() => {
      retry = undefined;
      if (timer !== undefined) clearTimeout(timer);
      unsubscribe?.();
    });
  });
  function settled(uri: string, width: number, height: number) {
    if (src() !== uri) return;
    if (width > 0 && height > 0) props.onRatio?.(width / height);
    else if (retry) retry(uri);
    else src.set("");
  }
  function picture(uri: string) {
    if (uri.startsWith("venire-thumb://")) {
      return <PreviewFrame testID={`rossi-preview-frame-${props.sourcePage}`} class="absolute inset-0"
        request={{src: uri, contain: !!props.contain}}
        onSettled={e => settled(e.src, e.width, e.height)} />;
    }
    return <Image testID={`rossi-preview-image-${props.sourcePage}`} src={uri}
      class="absolute inset-0" fadeDuration={0}
      style={{ objectFit: props.contain ? "contain" : "cover" }}
      onLoad={({size}) => settled(uri, size.width, size.height)}
      onError={() => settled(uri, 0, 0)} />;
  }
  return <View class="absolute inset-0 items-center justify-center" style={{pointerEvents:"none"}}>
    {src() ? picture(src()!) :
      <Icon source={src() === null ? HOURGLASS_EMPTY : BROKEN_IMAGE} color="onSurfaceVariant" size={20} />}
  </View>;
}

export function RossiPageBadge(props: {active: boolean; number: number; overview?: boolean}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const inset = () => props.overview ? 6 : 4;
  return (
    <View class="absolute items-center"
      style={{left: inset(), right: inset(), bottom: inset(), pointerEvents: "none"}}>
      <View class="rounded-full" style={{
        paddingHorizontal: props.overview ? 8 : 6, paddingVertical: props.overview ? 2 : 1.5,
        backgroundColor: props.active ? colors().primary : detailHexAlpha(colors().scrim, 0.65),
      }}>
        <Text style={{
          fontSize: 10, lineHeight: 12, fontWeight: props.active ? "700" : "500",
          color: props.active ? colors().onPrimary : theme().isDark ? colors().onSurface : colors().inverseOnSurface,
        }}>
          {props.active && props.overview ? readerLabel("previewActive", {page:props.number}) : String(props.number)}
        </Text>
      </View>
    </View>
  );
}
