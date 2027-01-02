import type { PtiloTopBarEditorActionMeta } from "../../packages/site-shell/src/shell/ptilo_top_bar_editor";
import type { VenireGlyphName } from "../../packages/venire-ui/src/components/icons/VenireGlyph";

// Keep Flutter's page action IDs so saved per-page rules survive the UI migration.
export const artistActions = [
  { id: "layout", key: "detail.toggle_layout", glyph: "apps", icon: "dashboard", defaultPlacement: "visible" },
  { id: "filter", key: "artist.filter", glyph: "layers", icon: "filter", defaultPlacement: "visible" },
  { id: "quick_review", key: "bubble.quickReview", glyph: "play", icon: "play", defaultPlacement: "visible" },
  { id: "select", key: "detail.multi_select", glyph: "list", icon: "checklist", defaultPlacement: "visible" },
  { id: "scoped_search", key: "artist.search", glyph: "search", icon: "search", defaultPlacement: "visible" },
  { id: "open_in_browser", key: "artist.browser", glyph: "more", icon: "openExternal", defaultPlacement: "overflow" },
  { id: "related", key: "artist.related", glyph: "sparkle", icon: "people", defaultPlacement: "overflow" },
  { id: "follow", key: "detail.follow_artist", glyph: "heart", icon: "person", defaultPlacement: "visible" },
  { id: "refresh", key: "common.refresh", glyph: "refresh", icon: "refresh", defaultPlacement: "hidden" },
] as const satisfies readonly (Omit<PtiloTopBarEditorActionMeta,"label"> & {key: string; icon: VenireGlyphName})[];

export type ArtistAction = (typeof artistActions)[number]["id"];

export function availableArtistActions(tab: string, hasWorks: boolean, pixiv: boolean) {
  const artwork = tab === "all" || tab === "illustrations" || tab === "manga" || tab === "bookmarks";
  return artistActions.filter(({id}) => {
    switch (id) {
      case "layout": return artwork;
      case "quick_review": case "select": return artwork && hasWorks;
      case "filter": return artwork || tab === "novels";
      case "follow": case "open_in_browser": case "related": return pixiv;
      default: return true;
    }
  });
}
