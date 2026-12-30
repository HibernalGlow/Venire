import { mount, View } from "nsh";
import { PtiloArtistSelectionBar } from "../../../packages/venire-ui/src/components/detail/ptilo_artist_selection_bar";
import { PtiloArtistWorkspace } from "../../../packages/venire-ui/src/components/detail/ptilo_artist_workspace";
import { PtiloRelatedArtistsSheet } from "../../../packages/venire-ui/src/components/detail/ptilo_artist_related_sheet";
import { PtiloArtistPlatformIdentitiesCard } from "../../../packages/venire-ui/src/components/detail/ptilo_artist_platform_identities";

export function ArtistCleanASmoke() {
  return (
    <View style={{ width: 960, height: 720, backgroundColor: "#11140e", padding: 16, gap: 12 }}>
      <PtiloArtistSelectionBar selectedCount={2} totalCount={8} />
      <PtiloArtistWorkspace
        artistName="成田大进"
        artistId="user_xast8588"
        activeTab="all"
        loading={false}
        failed={false}
      />
      <PtiloRelatedArtistsSheet open={false} items={[]} />
      <PtiloArtistPlatformIdentitiesCard identities={[]} />
    </View>
  );
}

mount(ArtistCleanASmoke);
export default ArtistCleanASmoke;
