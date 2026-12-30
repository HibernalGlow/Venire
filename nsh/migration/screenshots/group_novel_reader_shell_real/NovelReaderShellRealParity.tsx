import { mount, signal, Text, View } from "nsh";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {
  NovelPageTurnSpeed,
  NovelPaperPreset,
  NovelReaderView,
  NovelReadingMode,
} from "../../../workbench/src/flutter_parity/venire_novel_reader/controller_and_view";
import { setShimAppearance } from "./nsh-m3.shim";

const SAMPLE_NOVEL_TEXT = [
  "[chapter:序章 · 晨雾中的旧车站]",
  "凌晨五点十分，海风穿过生锈的雨棚，把铁轨尽头的雾气吹成细碎的银丝。[[rb:明澈>あきと]]收起折扇，抬头望了一眼渐渐泛白的东方天际。",
  "站台尽头的长椅上放着一只磨损的牛皮信箱，里面夹着一张未盖邮戳的车票，背面用铅笔写着一行小字：下一班列车停靠在星辰与旧钟楼之间。",
  "[uploadedimage:img_station_01]",
  "远处的信号灯从暗红转成柔和的苔青色，石子路在湿润的晨光里泛出微光。他把书签轻轻夹进随身携带的笔记本，转身走向候车室。",
  "[newpage]",
  "[chapter:第一章 · 苔青色的回廊]",
  "穿过拱形玻璃门后，空气里浮着淡淡的松烟与旧纸张的气息。高大的书架沿弧形墙壁一路延伸到穹顶，阳光从天窗斜落下来，在木地板上切成整齐的几何色块。",
  "“你比预定时间早到了十二分钟。”柜台后的守书人推了推眼镜，递来一杯温热的焙茶，“这一卷的手稿刚整理完，目录和检索索引都在右侧栏里。”",
  "[chapter:第二章 · 夜航与灯塔]",
  "夜幕降临时，回廊两侧的壁灯逐一亮起。阅读器切换到深色纸面后，窗外的潮声仿佛退远了半步，只剩下行间安静而均匀的呼吸。",
  "他在页脚记下一句批注：如果灯塔的光束能丈量时间，那么每一页翻过的声音，就是驶向黎明的航标。",
].join("\n\n");

export function NovelReaderShellRealParity() {
  const isDark = signal(true);

  const toggleTheme = () => {
    const next = !isDark();
    setShimAppearance(next ? "dark" : "light");
    isDark.set(next);
  };

  return (
    <VenireExpressiveThemeProvider
      preset="ptiloSage"
      appearanceOverride={isDark() ? "dark" : "light"}
    >
      <View style={{ width: 1280, height: 800, position: "relative" }}>
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            opacity: 0.001,
            zIndex: 99,
          }}
        >
          <View
            role="button"
            testID="toggle-theme"
            accessibilityLabel="toggle-theme"
            onPress={toggleTheme}
          >
            <Text>{`toggle-theme-${isDark() ? "dark" : "light"}`}</Text>
          </View>
        </View>

        <NovelReaderView
          request={{
            title: "晨雾与旧车站",
            authorName: "明澈",
            seriesTitle: "苔青手札",
            contentText: SAMPLE_NOVEL_TEXT,
            initialPage: 0,
            reserveTopTrailingSpace: false,
            onOpenPrevChapter: () => {},
            onOpenNextChapter: () => {},
          }}
          preferences={{
            readingMode: NovelReadingMode.scroll,
            themePreset: NovelPaperPreset.system,
            pageTurnSpeed: NovelPageTurnSpeed.normal,
            dimLevel: 0,
            ttsSpeed: 1.0,
            eyeCareMinutes: 0,
          }}
          onExit={() => {}}
        />
      </View>
    </VenireExpressiveThemeProvider>
  );
}

mount(NovelReaderShellRealParity);
