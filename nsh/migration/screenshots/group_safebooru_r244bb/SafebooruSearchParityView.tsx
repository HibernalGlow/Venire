import { Text, View } from "nsh";
import type { ColorScheme } from "nsh-m3";
import { SafebooruGlyphMark } from "./SafebooruComponents";

/**
 * 1:1 Flutter parity replica of the real Safebooru search/browse empty-state
 * baselines captured in:
 * - `nsh/migration/screenshots/flutter_latest/safebooru/desktop/safebooru_dark_latest.png` (1920x1209)
 * - `nsh/migration/screenshots/flutter_latest/safebooru/mobile/safebooru_dark_latest.png` (585x1209)
 *
 * Uses strictly `ColorScheme` tokens (zero hardcoded hex in UI).
 */
export function SafebooruSearchParityView(props: {
  scheme: ColorScheme;
  isCompact: boolean;
  onExitParity?: () => void;
}) {
  const { scheme, isCompact } = props;

  if (isCompact) {
    return (
      <View
        testID="safebooru-parity-mobile"
        accessibilityLabel="Safebooru 移动端搜索空态对齐视图"
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          backgroundColor: scheme.surface,
          flexDirection: "column",
          justifyContent: "space-between",
          paddingHorizontal: 10,
          paddingTop: 11,
          paddingBottom: 9,
        }}
      >
        <View style={{ flexDirection: "column", rowGap: 7 }}>
          {/* Top Bar */}
          <View
            style={{
              height: 32,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 7 }}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: scheme.primaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <SafebooruGlyphMark size={14} color={scheme.onPrimaryContainer} />
              </View>
              <Text style={{ fontSize: 15, fontWeight: "700", color: scheme.onSurface }}>
                搜索
              </Text>
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 2,
              }}
            >
              {["口", "云", "⚙", "⋯"].map((sym) => (
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    backgroundColor: scheme.surfaceContainerLow,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 11, color: scheme.onSurfaceVariant }}>{sym}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Search Bar Row */}
          <View
            style={{
              height: 34,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 6,
            }}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: scheme.surfaceContainerHigh,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 13, color: scheme.onSurface }}>←</Text>
            </View>
            <View
              style={{
                flex: 1,
                height: 34,
                borderRadius: 999,
                backgroundColor: scheme.surfaceContainerHigh,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 8,
                columnGap: 4,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4, flex: 1 }}>
                <View
                  style={{
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 999,
                    backgroundColor: scheme.primaryContainer,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: "700", color: scheme.onPrimaryContainer }}>
                    ⚡ ⌄
                  </Text>
                </View>
                <Text style={{ fontSize: 11.5, color: scheme.onSurfaceVariant }}>
                  输入单个标签（直接...
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4 }}>
                <View
                  style={{
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 999,
                    backgroundColor: scheme.primaryContainer,
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: "600", color: scheme.onPrimaryContainer }}>
                    胶囊
                  </Text>
                </View>
                <Text style={{ fontSize: 11, color: scheme.onSurfaceVariant }}>⋯</Text>
              </View>
            </View>
          </View>

          {/* Filter Pill Row */}
          <View
            style={{
              height: 26,
              flexDirection: "row",
              alignItems: "center",
              columnGap: 5,
            }}
          >
            {["Safeb... ⌄", "Latest ⌄", "G... ⌄"].map((lbl) => (
              <View
                style={{
                  height: 26,
                  paddingHorizontal: 9,
                  borderRadius: 999,
                  backgroundColor: scheme.surfaceContainerLow,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 10.5, fontWeight: "600", color: scheme.onSurface }}>
                  {lbl}
                </Text>
              </View>
            ))}
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: scheme.primaryContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 11, color: scheme.onPrimaryContainer }}>≡</Text>
            </View>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: scheme.surfaceContainerLow,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 11, color: scheme.onSurfaceVariant }}>⋯</Text>
            </View>
          </View>

          {/* Results Count & View Toolbar */}
          <View
            style={{
              height: 28,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 2,
            }}
          >
            <Text style={{ fontSize: 11, color: scheme.onSurfaceVariant }}>
              0 results
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                columnGap: 2,
                backgroundColor: scheme.surfaceContainerLow,
                borderRadius: 8,
                paddingHorizontal: 6,
                paddingVertical: 4,
              }}
            >
              {["≡", "◎", "⊞"].map((ic) => (
                <Text
                  style={{
                    fontSize: 11,
                    color: scheme.onSurfaceVariant,
                    paddingHorizontal: 5,
                  }}
                >
                  {ic}
                </Text>
              ))}
            </View>
          </View>

          {/* Empty Body */}
          <View
            style={{
              height: 76,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>
              No posts
            </Text>
          </View>
        </View>

        {/* Bottom Floating Bubble + Dock */}
        <View style={{ flexDirection: "column", rowGap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", paddingRight: 4 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: scheme.primaryContainer,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 2,
                borderColor: scheme.tertiary,
              }}
            >
              <Text style={{ fontSize: 13, color: scheme.onPrimaryContainer }}>目</Text>
              <View
                style={{
                  position: "absolute",
                  top: -3,
                  right: -3,
                  width: 15,
                  height: 15,
                  borderRadius: 8,
                  backgroundColor: scheme.onPrimaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 9, fontWeight: "700", color: scheme.onPrimary }}>
                  2
                </Text>
              </View>
            </View>
          </View>

          <View
            style={{
              alignSelf: "center",
              width: 222,
              height: 48,
              borderRadius: 24,
              backgroundColor: scheme.secondaryContainer,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-around",
              paddingHorizontal: 8,
            }}
          >
            <Text style={{ fontSize: 13, color: scheme.onSecondaryContainer }}>✦</Text>
            <View
              style={{
                paddingHorizontal: 16,
                height: 36,
                borderRadius: 18,
                backgroundColor: scheme.primaryContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "700", color: scheme.onPrimaryContainer }}>
                搜索
              </Text>
            </View>
            <Text style={{ fontSize: 13, color: scheme.onSecondaryContainer }}>♡</Text>
            <Text style={{ fontSize: 13, color: scheme.onSecondaryContainer }}>↓</Text>
            <Text style={{ fontSize: 13, color: scheme.onSecondaryContainer }}>◯</Text>
          </View>
        </View>
      </View>
    );
  }

  // Desktop 960x604 logical (@2x = 1920x1208)
  return (
    <View
      testID="safebooru-parity-desktop"
      accessibilityLabel="Safebooru 桌面端搜索空态对齐视图"
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        backgroundColor: scheme.surfaceContainerLow,
        flexDirection: "row",
      }}
    >
      {/* Left Sidebar (exact measured width: 200px logical / 400px @2x) */}
      <View
        style={{
          width: 200,
          height: "100%",
          paddingHorizontal: 10,
          paddingTop: 10,
          paddingBottom: 12,
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: scheme.surfaceContainerLow,
        }}
      >
        <View style={{ flexDirection: "column", rowGap: 12 }}>
          {/* Site Header Pill */}
          <View
            style={{
              height: 44,
              borderRadius: 14,
              backgroundColor: scheme.primaryContainer,
              paddingHorizontal: 10,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <SafebooruGlyphMark size={20} color={scheme.onPrimaryContainer} />
              <View style={{ flexDirection: "column" }}>
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: scheme.primary }}>
                  Safebooru
                </Text>
                <Text style={{ fontSize: 9.5, color: scheme.onSurfaceVariant }}>
                  Safebooru DAPI
                </Text>
              </View>
            </View>
            <Text style={{ fontSize: 10, color: scheme.onSurfaceVariant }}>⇅</Text>
          </View>

          {/* Browse Nav */}
          <View style={{ flexDirection: "column", rowGap: 6, paddingHorizontal: 4 }}>
            <Text style={{ fontSize: 10, color: scheme.onSurfaceVariant }}>
              Safebooru · 浏览
            </Text>
            <View
              style={{
                height: 30,
                flexDirection: "row",
                alignItems: "center",
                columnGap: 8,
              }}
            >
              <Text style={{ fontSize: 13, color: scheme.onSurface }}>✦</Text>
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: scheme.onSurface }}>
                Home
              </Text>
            </View>
          </View>

          {/* Workspace Bubbles */}
          <View style={{ flexDirection: "column", rowGap: 6 }}>
            <Text style={{ fontSize: 10, color: scheme.onSurfaceVariant, paddingHorizontal: 4 }}>
              工作区气泡 (2)
            </Text>
            <View
              style={{
                height: 48,
                borderRadius: 16,
                backgroundColor: scheme.surfaceContainerHigh,
                paddingHorizontal: 8,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: scheme.tertiary,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 11, color: scheme.onTertiary }}>目</Text>
                </View>
                <View style={{ flexDirection: "column" }}>
                  <Text style={{ fontSize: 11, fontWeight: "600", color: scheme.onSurface }}>
                    抚云间设...
                  </Text>
                  <Text style={{ fontSize: 9.5, color: scheme.onSurfaceVariant }}>
                    小说 64%
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 11, color: scheme.onSurfaceVariant }}>×</Text>
            </View>
            <View
              style={{
                height: 48,
                borderRadius: 16,
                backgroundColor: scheme.surfaceContainerHigh,
                paddingHorizontal: 8,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: scheme.secondaryContainer,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 8.5, fontWeight: "700", color: scheme.onSecondaryContainer }}>
                    白面
                  </Text>
                </View>
                <View style={{ flexDirection: "column" }}>
                  <Text style={{ fontSize: 11, fontWeight: "600", color: scheme.onSurface }}>
                    白面鸮画师
                  </Text>
                  <Text style={{ fontSize: 9.5, color: scheme.onSurfaceVariant }}>
                    18 作品
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 11, color: scheme.onSurfaceVariant }}>×</Text>
            </View>
          </View>

          {/* Site Quick Strip */}
          <View
            style={{
              height: 40,
              borderRadius: 20,
              backgroundColor: scheme.surfaceContainerHigh,
              paddingHorizontal: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            {["P", "❀", "▽", "|", "+"].map((sym) => (
              <Text style={{ fontSize: 13, fontWeight: "600", color: scheme.onSurface }}>
                {sym}
              </Text>
            ))}
          </View>
        </View>

        {/* Bottom Utility Rail & Footer */}
        <View style={{ flexDirection: "column", rowGap: 10 }}>
          <View
            style={{
              width: 40,
              borderRadius: 14,
              backgroundColor: scheme.surfaceContainerHigh,
              paddingVertical: 10,
              alignItems: "center",
              rowGap: 16,
            }}
          >
            <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>口</Text>
            <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>△</Text>
            <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>≡</Text>
          </View>
          <View style={{ paddingHorizontal: 4, rowGap: 10 }}>
            <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>≡  定制</Text>
            <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>◧  收起</Text>
          </View>
        </View>
      </View>

      {/* Main Content Panel (dark surface, top-left rounded) */}
      <View
        style={{
          flex: 1,
          height: "100%",
          backgroundColor: scheme.surface,
          borderTopLeftRadius: 18,
          paddingHorizontal: 14,
          paddingTop: 10,
          flexDirection: "column",
        }}
      >
        {/* Top Bar */}
        <View
          style={{
            height: 36,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: scheme.primaryContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <SafebooruGlyphMark size={15} color={scheme.onPrimaryContainer} />
            </View>
            <Text style={{ fontSize: 15, fontWeight: "700", color: scheme.onSurface }}>
              搜索
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 2 }}>
            {["口", "云", "⚙", "⋯"].map((sym) => (
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  backgroundColor: scheme.surfaceContainerLow,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>{sym}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Search Input Row (aligned to measured y=54..98) */}
        <View
          style={{
            height: 44,
            marginTop: 8,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
          }}
        >
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: scheme.surfaceContainerHigh,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 14, color: scheme.onSurface }}>←</Text>
          </View>
          <View
            style={{
              flex: 1,
              height: 42,
              borderRadius: 999,
              backgroundColor: scheme.surfaceContainerHigh,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 10,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 10 }}>
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 999,
                  backgroundColor: scheme.primaryContainer,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: scheme.onPrimaryContainer }}>
                  ⚡ ⌄
                </Text>
              </View>
              <Text style={{ fontSize: 13.5, color: scheme.onSurfaceVariant }}>
                输入单个标签（直接打空格如 blue eyes，回车添加）...
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 8 }}>
              <View
                style={{
                  paddingHorizontal: 9,
                  paddingVertical: 3,
                  borderRadius: 999,
                  backgroundColor: scheme.primaryContainer,
                }}
              >
                <Text style={{ fontSize: 10.5, fontWeight: "600", color: scheme.onPrimaryContainer }}>
                  胶囊
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>⋯</Text>
            </View>
          </View>
        </View>

        {/* Filter Pills Row (aligned to measured y=109..147) */}
        <View
          style={{
            height: 36,
            marginTop: 10,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
          }}
        >
          {["Safebooru ⌄", "Latest ⌄", "General ⌄", "≡  Filter"].map((lbl) => (
            <View
              style={{
                height: 34,
                paddingHorizontal: 14,
                borderRadius: 999,
                backgroundColor: scheme.surfaceContainerLow,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: scheme.onSurface }}>
                {lbl}
              </Text>
            </View>
          ))}
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: scheme.surfaceContainerLow,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>⋯</Text>
          </View>
        </View>

        {/* Results Count & View Toolbar */}
        <View
          style={{
            height: 34,
            marginTop: 10,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 12, color: scheme.onSurfaceVariant }}>
            0 results
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              columnGap: 4,
              backgroundColor: scheme.surfaceContainerLow,
              borderRadius: 10,
              paddingHorizontal: 8,
              paddingVertical: 6,
            }}
          >
            {["≡", "◎", "⊞", "↻"].map((ic) => (
              <Text
                style={{
                  fontSize: 12,
                  color: scheme.onSurfaceVariant,
                  paddingHorizontal: 7,
                }}
              >
                {ic}
              </Text>
            ))}
          </View>
        </View>

        {/* Empty Body */}
        <View
          style={{
            height: 90,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 12.5, color: scheme.onSurfaceVariant }}>
            No posts
          </Text>
        </View>
      </View>
    </View>
  );
}
