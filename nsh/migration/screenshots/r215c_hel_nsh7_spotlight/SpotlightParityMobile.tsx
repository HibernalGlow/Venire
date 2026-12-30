import { mount, signal, Text, View } from "nsh";
import {
  useVenireExpressiveTheme,
  VenireExpressiveThemeProvider,
} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  PtiloSpotlightArticleCard,
  type PtiloSpotlightArticleData,
} from "../../../packages/venire-ui/src/components/tag_article_cards";

import work1 from "./assets/work_1.png";
import coverMain from "./assets/cover_main.png";

const ARTICLE_PRIMARY: PtiloSpotlightArticleData = {
  id: "art-pixivision-1",
  title: "轻盈飘落的纯白——雪之插画特辑——",
  categoryLabel: "插画",
  publishDate: "2026-12-27T10:00:00Z",
  thumbnail: work1,
};

const ARTICLE_SECONDARY: PtiloSpotlightArticleData = {
  id: "art-pixivision-2",
  title: "满满的可爱元素♡ -粉色主题插画特辑-",
  categoryLabel: "插画",
  publishDate: "2026-12-27T08:30:00Z",
  thumbnail: coverMain,
};

function SpotlightMobileStage(props: {
  readonly isDark: () => boolean;
  readonly onToggleTheme: () => void;
}) {
  const theme = useVenireExpressiveTheme();

  return (
    <View
      testID="spotlight-mobile-root"
      style={{
        width: 585,
        height: 1209,
        padding: 16,
        backgroundColor: theme().colors.surface,
        flexDirection: "column",
        rowGap: 16,
      }}
    >
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0.001,
        }}
      >
        <View
          role="button"
          testID="toggle-theme"
          accessibilityLabel={props.isDark() ? "theme:dark" : "theme:light"}
          onPress={props.onToggleTheme}
        >
          <Text>{props.isDark() ? "theme:dark" : "theme:light"}</Text>
        </View>
      </View>

      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: theme().colors.onSurface,
        }}
      >
        PIXIVISION 特辑
      </Text>

      <View
        style={{
          padding: 14,
          borderRadius: 24,
          backgroundColor: theme().colors.surfaceContainerLow,
          flexDirection: "row",
          columnGap: 12,
        }}
      >
        <PtiloSpotlightArticleCard
          testID="spotlight-mobile-primary"
          article={ARTICLE_PRIMARY}
          width={248}
          isDark={props.isDark}
        />
        <PtiloSpotlightArticleCard
          testID="spotlight-mobile-secondary"
          article={ARTICLE_SECONDARY}
          width={248}
          isDark={props.isDark}
        />
      </View>
    </View>
  );
}

export function SpotlightParityMobile() {
  const isDark = signal(true);

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <SpotlightMobileStage
        isDark={isDark}
        onToggleTheme={() => isDark.update((v) => !v)}
      />
    </VenireExpressiveThemeProvider>
  );
}

mount(SpotlightParityMobile);
