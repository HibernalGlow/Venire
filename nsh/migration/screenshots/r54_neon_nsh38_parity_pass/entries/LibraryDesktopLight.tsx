import { mount } from "nsh";
import { PtiloLibraryPage } from "../../../../workbench/pages/PtiloLibraryPage";
import { LIBRARY_ITEMS } from "../fixtures";

export default function Entry() {
  return (
    <PtiloLibraryPage
      viewportWidth={1920}
      isCompact={false}
      isDark={false}
      themePreset="ptiloSage"
      bookmarks={LIBRARY_ITEMS}
      keepItems={LIBRARY_ITEMS.slice(0, 3)}
      safeAreaBottom={0}
    />
  );
}

mount(Entry);
