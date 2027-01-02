/**
 * Lightweight modal overlays for `PtiloSearchBoardView` (`SearchFilterDialog` +
 * `SearchSourceVisibilityDialog`), keeping `PtiloSearchBoardView.tsx` strictly <= 1000 lines.
 */

import type { SearchFilterState } from "./searchBackend";
import { SearchFilterDialog } from "./SearchFilterDialog";
import {
  SearchSourceVisibilityDialog,
  type CanonicalVisibilitySourceId,
  type SourceVisibilityMap,
  type SourceVisibilityMode,
} from "./SearchSourceVisibilityDialog";

export interface SearchBoardOverlaysProps {
  compact: boolean;
  filterOpen: boolean;
  visibilityOpen: boolean;
  filters: SearchFilterState;
  sourceVisibility: SourceVisibilityMap;
  textPrimary: string;
  textSecondary: string;
  onFiltersChange: (next: SearchFilterState) => void;
  onCloseFilter: () => void;
  onApplyFilter: () => void;
  onChangeVisibility: (
    sourceId: CanonicalVisibilitySourceId,
    mode: SourceVisibilityMode,
  ) => void;
  onCloseVisibility: () => void;
}

export function SearchBoardOverlays(props: SearchBoardOverlaysProps) {
  return (
    <>
      {props.filterOpen ? (
        <SearchFilterDialog
          open={props.filterOpen}
          compact={props.compact}
          filters={props.filters}
          onChange={props.onFiltersChange}
          onClose={props.onCloseFilter}
          onApply={props.onApplyFilter}
          textPrimary={props.textPrimary}
          textSecondary={props.textSecondary}
        />
      ) : null}
      {props.visibilityOpen ? (
        <SearchSourceVisibilityDialog
          open={props.visibilityOpen}
          values={props.sourceVisibility}
          onChange={props.onChangeVisibility}
          onClose={props.onCloseVisibility}
        />
      ) : null}
    </>
  );
}
