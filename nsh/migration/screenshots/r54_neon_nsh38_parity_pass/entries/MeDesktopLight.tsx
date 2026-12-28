import { mount } from "nsh";
import { PtiloMePage } from "../../../../workbench/pages/PtiloMePage";
import { WORKS } from "../fixtures";

export default function Entry() {
  return (
    <PtiloMePage
      isPhone={() => false}
      isDark={() => false}
      palette={() => "ptilo_sage"}
      themePreset="ptiloSage"
      bookmarkItems={WORKS}
      watchLaterItems={WORKS.slice(0, 3)}
      historyItems={WORKS.slice(0, 4)}
      bookmarkCount={1284}
      keepCount={86}
      watchLaterCount={24}
      historyCount={312}
      downloadCount={418}
      followingArtistCount={156}
      safeAreaBottom={0}
    />
  );
}

mount(Entry);
