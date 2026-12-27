import { mount, signal, Text, View } from "nsh";
import { PtiloSearchBar } from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchBar";
import { PtiloSearchSourceScopeStrip } from "../../../../packages/venire-ui/src/components/search_workspace/PtiloSearchSourceScopeStrip";
import type {
  PtiloMediaLensId,
  PtiloSearchSourceId,
  PtiloSearchTypeId,
} from "../../../../packages/venire-ui/src/components/search_workspace/search_tokens";

function BaselineAuditApp() {
  const query = signal("123456");
  const searchType = signal<PtiloSearchTypeId>("illustId");
  const sourceId = signal<PtiloSearchSourceId>("pixiv");
  const mediaLens = signal<PtiloMediaLensId>("all");
  const submitCount = signal(0);
  const draftChanges = signal("");

  return (
    <View style={{ flex: 1, padding: 16, rowGap: 12, backgroundColor: "#11140E" }}>
      <Text testID="audit-submit-count">{String(submitCount())}</Text>
      <Text testID="audit-draft-changes">{draftChanges()}</Text>
      <View testID="audit-search-bar">
        <PtiloSearchBar
          query={query}
          onQueryChange={(v) => {
            draftChanges.set(v);
            query.set(v);
          }}
          onClear={() => query.set("")}
          onSubmit={() => submitCount.set(submitCount() + 1)}
          searchType={searchType}
          onSelectSearchType={(t) => searchType.set(t)}
          isDark={() => true}
          themeMode={() => "calm_m3e"}
          isLoading={() => true}
          chips={() => ["星空"]}
          compact={true}
        />
      </View>
      <View testID="audit-scope-strip">
        <PtiloSearchSourceScopeStrip
          activeSourceId={sourceId}
          onSelectSource={(s) => sourceId.set(s)}
          activeMediaLens={mediaLens}
          onSelectMediaLens={(m) => mediaLens.set(m)}
          isDark={() => true}
          themeMode={() => "calm_m3e"}
        />
      </View>
    </View>
  );
}

mount(BaselineAuditApp);
