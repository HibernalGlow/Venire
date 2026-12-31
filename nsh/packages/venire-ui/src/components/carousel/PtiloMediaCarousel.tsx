import { Image, signal, View, type ImageAsset } from "nsh";
import { VenireExpressiveCarousel } from "./VenireExpressiveCarousel";
import { tr } from "../../i18n/nsh_i18n";

type Cover = string | ImageAsset;
export type PreviewResolver = (url: string, source?: string) => Promise<string | null>;

function PreviewImage(props: {
  src: Cover;
  resolve?: PreviewResolver;
  source?: string;
}) {
  const src = props.src;
  const remote = typeof src === "string" && /^https?:/.test(src) && props.resolve;
  const image = signal<Cover | null>(remote ? null : src);
  if (remote && typeof src === "string") {
    void remote(src, props.source).then(uri => image.set(uri ?? src), () => image.set(src));
  }
  return <View class="flex-1 w-full">
    {image() ? <Image src={image()!} class="w-full h-full" style={{ objectFit: "cover" }} /> : null}
  </View>;
}

export function PtiloArtworkCarousel(props: {
  testID?: string;
  covers: readonly Cover[];
  source?: string;
  resolve?: PreviewResolver;
  active: () => number;
  select: (index: number) => void;
  open: (index: number) => void;
  read?: (index: number) => void;
  peekWidth?: number;
}) {
  return (
    <VenireExpressiveCarousel testID={props.testID} count={props.covers.length} layout="hero" embedded gap={4} radius={14}
      peekWidth={props.peekWidth} active={props.active} select={props.select}
      label={i => tr("detail.page_of_total_a11y", {page: i + 1, total: props.covers.length})}
      onItemPress={i => i === props.active() ? props.open(i) : props.select(i)}
      onItemLongPress={props.read}
      renderPage={i => (
        <View class="flex-1 w-full" testID={props.testID ? `${props.testID}-image-${i}` : undefined}>
          <PreviewImage src={props.covers[i]} resolve={props.resolve} source={props.source} />
        </View>
      )} />
  );
}
