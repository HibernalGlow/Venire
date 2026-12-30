import { View } from "nsh";
import { Chip } from "nsh-m3";
import { tr } from "../../packages/venire-ui/src/i18n/nsh_i18n";
import type { FreyaSharedStore } from "./freyaSharedStore";

// One editor for the settings scene and the native presentation of a pinned entry.
const fields = {
  "cards.title": [
    ["cardShowTitle", "title"], ["cardShowBookmarks", "bookmarks"],
    ["cardCompactBookmarkCount", "compactCount"],
  ],
  "cards.author": [
    ["cardShowAuthor", "author"], ["cardShowAuthorAvatar", "avatar"],
    ["followCheck", "followCheck"], ["followTint", "followTint"],
  ],
  "cards.badges": [
    ["cardShowBadges", "ALL"], ["cardShowPageBadge", "", "3P"], ["cardShowAiBadge", "", "AI"],
    ["masonryMultiImageCarousel", "carousel"], ["cardShowRankBadge", "", "#1"], ["cardShowR18Badge", "", "R-18"],
  ],
} satisfies Record<string, [string, string, string?][]>;

type FieldGroup = keyof typeof fields;
export function hasCardFields(id: string): id is FieldGroup {
  return Object.prototype.hasOwnProperty.call(fields, id);
}

export function CardFieldControls(props: {
  group: FieldGroup;
  store: FreyaSharedStore;
  onError: (message: string | null) => void;
}) {
  return <View class="flex-row flex-wrap gap-[6px]">
    {fields[props.group].map(([field, token, literal]) => {
      const key = "cards." + field;
      const checked = () => props.store.boolValue(key, true);
      const label = literal ?? tr("board." + token);
      return <Chip testID={"card-field-" + field} variant="filter" label={label}
        accessibilityLabel={tr("board.setting:" + props.group) + " · " + label}
        selected={checked()} onPress={() => {
          props.onError(null);
          void props.store.setSettingValue(key, !checked()).catch(err => props.onError(String(err)));
        }} />;
    })}
  </View>;
}
