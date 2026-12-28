import { mount } from "nsh";
import { PtiloLibraryPage } from "../../../../workbench/pages/PtiloLibraryPage";
import { LIBRARY_ITEMS } from "../fixtures";

export default function Entry() {
  return (
    <PtiloLibraryPage
      viewportWidth={585}
      isCompact={true}
      isDark={true}
      themePreset="ptiloSage"
      bookmarks={LIBRARY_ITEMS}
      keepItems={LIBRARY_ITEMS.slice(0, 3)}
      safeAreaBottom={34}
    />
  );
}

mount(Entry);
