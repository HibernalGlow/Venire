import { mount, setColorScheme, View } from "nsh";
import { Tree__PtiloDownloadThumbnailState_build } from "../../../../packages/venire-ui/src/components/downloads/ptilo_download_thumbnail.gen";
import { Tree_PtiloSaveWhileReadingSettingsSection_build } from "../../../../packages/venire-ui/src/components/downloads/ptilo_save_while_reading.gen";
import { Tree__PtiloDownloadCompactStatsBarState_build_metricPill } from "../../../../packages/venire-ui/src/components/downloads/ptilo_download_center_tools.gen";
import { Tree__BrowserUnavailableState_build } from "../../../../packages/venire-ui/src/components/web_media/ptilo_web_media_browser.gen";
import { Tree_showPtiloWebMediaRejectionDialog } from "../../../../packages/venire-ui/src/components/web_media/ptilo_web_media_models.gen";
import { Tree_PtiloGestureCommandLayer_build } from "../../../../packages/venire-ui/src/components/gesture/ptilo_gesture_commands.gen";
import { Tree__QuickReviewExpressiveHeader_build } from "../../../../packages/venire-ui/src/components/quick_review/ptilo_quick_review_chrome.gen";

// Read-only baseline audit mounting unmodified .gen.tsx structural trees
// to document exact AST gaps before building Lane G adapters.
function BaselineAuditApp() {
  setColorScheme("dark");
  return (
    <View style={{ flex: 1, padding: 12, rowGap: 8, backgroundColor: "#11140E" }}>
      <View testID="gen-thumbnail">
        <Tree__PtiloDownloadThumbnailState_build />
      </View>
      <View testID="gen-save-while-reading">
        <Tree_PtiloSaveWhileReadingSettingsSection_build />
      </View>
      <View testID="gen-stats-pill">
        <Tree__PtiloDownloadCompactStatsBarState_build_metricPill />
      </View>
      <View testID="gen-browser-unavailable">
        <Tree__BrowserUnavailableState_build />
      </View>
      <View testID="gen-web-media-rejection">
        <Tree_showPtiloWebMediaRejectionDialog />
      </View>
      <View testID="gen-gesture-layer">
        <Tree_PtiloGestureCommandLayer_build />
      </View>
      <View testID="gen-quick-review-header">
        <Tree__QuickReviewExpressiveHeader_build />
      </View>
    </View>
  );
}

mount(BaselineAuditApp);
