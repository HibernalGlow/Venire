import { cleanup, Overlay, Scroll, signal, Text, View } from "nsh";
import { Button, LinearProgressIndicator } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { fetchArtworkDetail, fetchReaderSeries, type LivePtiloArtwork } from "./ptiloBackend";
import { artworkReaderLaunch, type ReaderLaunch } from "./ptilo/readerLaunch";
import { PtiloReaderHost } from "./PtiloReaderHost";

/** Chapters already arrive in reading order from Ptilo's Rust series service. */
export function ReaderSeriesOverlay(props: {id: number; onClose: () => void}) {
  const theme = useVenireExpressiveTheme();
  const works = signal<LivePtiloArtwork[]>([]);
  const launch = signal<ReaderLaunch | null>(null);
  const pending = signal(false);
  const failed = signal(false);
  let generation = 0;
  let retryWork: LivePtiloArtwork | undefined;
  cleanup(() => { generation++; });
  const load = async (work?: LivePtiloArtwork) => {
    const attempt = ++generation;
    retryWork = work;
    pending.set(true);
    failed.set(false);
    try {
      if (work) {
        const next = artworkReaderLaunch(work) ??
          artworkReaderLaunch(work, (await fetchArtworkDetail(work)).data);
        if (generation !== attempt) return;
        if (next) launch.set(next);
        else failed.set(true);
      } else {
        const items = await fetchReaderSeries(props.id);
        if (generation !== attempt) return;
        works.set(items);
        failed.set(items.length === 0);
      }
    } catch {
      if (generation === attempt) failed.set(true);
    } finally {
      if (generation === attempt) pending.set(false);
    }
  };
  void load();
  return (
    <Overlay onCancel={props.onClose} style={{top: 0, bottom: 0, right: 0, left: 0}}>
      <View class="flex-1" style={{backgroundColor: theme().colors.surface}}>
        <Button variant="text" label={tr("common.close")} onPress={props.onClose} />
        {pending() ? <LinearProgressIndicator /> : null}
        {failed() ? (
          <View>
            <Text style={{color: theme().colors.error}}>{tr("detail.original_unavailable")}</Text>
            <Button variant="tonal" label={tr("common.retry")} onPress={() => void load(retryWork)} />
          </View>
        ) : null}
        <Scroll class="flex-1">
          {works().map(work => (
            <Button variant="text" label={work.title} onPress={() => void load(work)} />
          ))}
        </Scroll>
        {launch() ? <PtiloReaderHost launch={launch()!} onClose={() => launch.set(null)} /> : null}
      </View>
    </Overlay>
  );
}
