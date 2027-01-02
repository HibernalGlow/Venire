import { signal, View } from "nsh";
import type { PtiloTopBarZoneConfig } from "../../packages/site-shell/src/shell/ptilo_top_bar_config";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import { PtiloArtistWorkspaceHeader, type ArtistLayoutMode } from "../../packages/venire-ui/src/components/detail/ptilo_artist_workspace_header";
import { artistWorkspaceTabs } from "../../packages/venire-ui/src/components/detail/ptilo_artist_workspace";
import { VenireGlyph, type VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";
import { useVenireExpressiveTheme } from "../../packages/venire-ui/src/components/expressive/expressive_theme";
import { TopBarConfiguredActions, TopBarInlineSearchSlot } from "./topBarZoneAdapter";
import { artistActions, availableArtistActions, type ArtistAction } from "./artistHeaderConfig";

export const artistEditorMetas = () => artistActions.map(({key, ...meta}) => ({...meta, label: tr(key)}));

interface Props {
  zone: () => PtiloTopBarZoneConfig;
  tab: string;
  hasWorks: boolean;
  pixiv: boolean;
  layout?: ArtistLayoutMode;
  selected?: Partial<Record<ArtistAction, boolean>>;
  filterCount?: number;
  handlers?: Record<ArtistAction, () => void>;
  customize: () => void;
  onDensity?: () => void;
}

export function ArtistHeaderActions(props: Props) {
  const theme = useVenireExpressiveTheme();
  const specs = () => availableArtistActions(props.tab, props.hasWorks, props.pixiv).map((item) => {
    const { id, defaultPlacement } = item;
    const selected = props.selected?.[id] ?? false;
    const label = id === "follow" && selected ? tr("detail.unfollow_artist")
      : id === "filter" && props.filterCount ? tr(item.key) + " (" + props.filterCount + ")" : tr(item.key);
    const icon: VenireGlyphName = id === "layout"
      ? props.layout === "grid" ? "gridView" : props.layout === "stream" ? "layers" : "dashboard"
      : id === "follow" && selected ? "check" : item.icon;
    return {
      id, defaultPlacement, label, selected,
      testID: "ptilo_artist_" + (id === "filter" ? "collection_filter" : id) + "_btn",
      onPress: props.handlers?.[id] ?? props.customize,
      onLongPress: id === "layout" ? props.onDensity : undefined,
      renderIcon: (active: boolean) => <VenireGlyph name={icon} size={17}
        color={() => active ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant} />,
    };
  });
  return <View class="flex-row items-center gap-[6px]">
    <TopBarInlineSearchSlot zoneConfig={props.zone} hint={tr("artist.search")} onOpenSearch={props.handlers?.scoped_search ?? props.customize} />
    <TopBarConfiguredActions testID={props.handlers ? "artist-topbar-actions" : "artist-topbar-preview"}
      zoneConfig={props.zone} ruleSource="pageActions" respectShape size={() => 32} spacing={2}
      onOpenCustomize={props.customize} actions={specs()} />
  </View>;
}

// Preview tab changes stay local. Never invoke account, navigation or follow actions here.
export function ArtistHeaderPreview(props: {
  zone: () => PtiloTopBarZoneConfig;
  desktop: () => boolean;
  onEditActions: () => void;
}) {
  const tab = signal("all");
  return <PtiloArtistWorkspaceHeader
    artistName={tr("detail.scope_artist")} wide={props.desktop()}
    tabs={artistWorkspaceTabs()} activeTabId={tab()} onSelectTab={id => tab.set(id)}
    mergeHeaderRows={props.zone().mergeHeaderRows} tabDisplayMode={props.zone().tabDisplayMode}
    actionsSlot={() => <ArtistHeaderActions zone={props.zone} tab={tab()} hasWorks pixiv customize={props.onEditActions} />}
  />;
}
