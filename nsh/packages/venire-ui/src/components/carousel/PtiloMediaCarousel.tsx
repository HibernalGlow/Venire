import { Image, signal, View, type ImageAsset, type JSX } from "nsh";
import { Carousel, CarouselContent, CarouselItem } from "nsh/base";
import { tr } from "../../i18n/nsh_i18n";

// Native snapping, wheel and keyboard navigation. The insets belong to the
// track inside the card, so a preview never widens its masonry column.
export function PtiloMediaCarousel(props: {
  testID?: string;
  count: number;
  active: () => number;
  select: (index: number) => void;
  layout: "centered" | "leading" | "full";
  peekWidth?: number;
  renderPage: (index: number) => JSX.Element;
}) {
  const width = signal(0);
  const centered = () => props.layout === "centered";
  const inset = () => {
    if (centered()) return width() * 0.1;
    if (props.layout === "full" || width() < 112) return 0;
    return Math.min(props.peekWidth ?? width() * 0.2, width() * 0.4);
  };
  const label = (i: number) => tr("detail.page_of_total_a11y", { page: i + 1, total: props.count });
  return (
    <View class="flex-1 w-full overflow-hidden" onLayout={e => width.set(e.bounds.size.width)}>
      <Carousel testID={props.testID} class="flex-1" index={props.active()}
        accessibilityLabel={label(props.active())} onChange={e => props.select(e.index)}>
        <CarouselContent class="flex-1"
          style={{ paddingLeft: centered() ? inset() : 0, paddingRight: inset() }}>
          {Array.from({ length: props.count }, (_, i) => (
            <CarouselItem class="w-full h-full" accessibilityLabel={label(i)}
              style={{ paddingLeft: centered() ? 5 : 0, paddingRight: centered() ? 5 : inset() ? 4 : 0 }}>
              {props.renderPage(i)}
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </View>
  );
}

type Cover = string | ImageAsset;
export type PreviewResolver = (url: string, source?: string) => Promise<string | null>;

function PreviewImage(props: {
  src: Cover;
  resolve?: PreviewResolver;
  source?: string;
  contain?: boolean;
}) {
  const src = props.src;
  const remote = typeof src === "string" && /^https?:/.test(src) && props.resolve;
  const image = signal<Cover | null>(remote ? null : src);
  if (remote && typeof src === "string") {
    void remote(src, props.source).then(uri => image.set(uri ?? src), () => image.set(src));
  }
  return <View class="flex-1 w-full overflow-hidden" style={{ borderRadius: 14, borderCurve: "continuous" }}>
    {image() ? <Image src={image()!} class="w-full h-full" style={{ objectFit: props.contain ? "contain" : "cover" }} /> : null}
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
  contain?: boolean;
}) {
  return (
    <PtiloMediaCarousel testID={props.testID} count={props.covers.length} layout="leading"
      peekWidth={props.peekWidth} active={props.active} select={props.select}
      renderPage={i => (
        <View class="flex-1 w-full" role="button"
          testID={props.testID ? `${props.testID}-page-${i}` : undefined}
          accessibilityState={{ selected: i === props.active() }}
          onPress={() => i === props.active() ? props.open(i) : props.select(i)}
          onLongPress={props.read ? () => props.read?.(i) : undefined}>
          {Math.abs(i - props.active()) <= 1 ? (
            <PreviewImage src={props.covers[i]} resolve={props.resolve} source={props.source} contain={props.contain} />
          ) : null}
        </View>
      )} />
  );
}
