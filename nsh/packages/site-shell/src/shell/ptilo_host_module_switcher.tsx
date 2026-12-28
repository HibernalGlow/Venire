// Rewritten NSH TSX implementation of vendor/ptilo/flutter/lib/shell/ptilo_host_module_switcher.dart
import { Text, View } from "nsh";
import { Badge, Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export const PTILO_HOST_MODULE_TARGET_PREFIX = "module:";

export interface PtiloHostModuleDescriptor {
  readonly id: string;
  readonly displayName: string;
  readonly summary?: string;
  readonly iconLabel?: string;
  readonly accentColor?: string;
}

export interface PtiloHostModuleSwitcherItem {
  readonly id: string;
  readonly moduleId: string;
  readonly name: string;
  readonly iconText: string;
  readonly subtitle: string;
  readonly badgeText: string;
  readonly accentColor?: string;
  readonly pinned: boolean;
  readonly openInNewWindowTooltip: string;
}

export function ptiloHostModuleTargetId(moduleId: string): string {
  return `${PTILO_HOST_MODULE_TARGET_PREFIX}${moduleId}`;
}

export function ptiloHostModuleIdFromTarget(targetId: string): string | null {
  if (!targetId.startsWith(PTILO_HOST_MODULE_TARGET_PREFIX)) return null;
  const moduleId = targetId.slice(PTILO_HOST_MODULE_TARGET_PREFIX.length).trim();
  return moduleId.length === 0 ? null : moduleId;
}

export function isPtiloHostModuleTarget(targetId: string): boolean {
  return ptiloHostModuleIdFromTarget(targetId) !== null;
}

function hostModuleInitials(name: string, id: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, "");
  if (cleaned.length >= 2) return cleaned.slice(0, 2).toUpperCase();
  if (cleaned.length > 0) return cleaned.toUpperCase();
  const idClean = id.replace(/[^A-Za-z0-9]/g, "");
  if (idClean.length >= 2) return idClean.slice(0, 2).toUpperCase();
  return "MD";
}

export function buildPtiloHostModuleSwitcherItems(
  modules: readonly PtiloHostModuleDescriptor[],
): PtiloHostModuleSwitcherItem[] {
  return modules
    .filter((m) => m.id !== "ptilo")
    .map((module) => ({
      id: ptiloHostModuleTargetId(module.id),
      moduleId: module.id,
      name: module.displayName,
      iconText: module.iconLabel ?? hostModuleInitials(module.displayName, module.id),
      subtitle: module.summary ?? "",
      badgeText: module.id === "rossi" ? "阅读器" : "工作区",
      accentColor: module.accentColor,
      pinned: true,
      openInNewWindowTooltip: `在新窗口打开 ${module.displayName}`,
    }));
}

export interface TreeHostModuleSwitcherProps {
  readonly modules?: readonly PtiloHostModuleDescriptor[];
  readonly onSwitchModule?: (moduleId: string) => void;
  readonly onOpenInNewWindow?: (moduleId: string) => void;
}

export function Tree_buildPtiloHostModuleSwitcherItems(props: TreeHostModuleSwitcherProps = {}) {
  const themeState = useVenireExpressiveTheme();
  const items = () => buildPtiloHostModuleSwitcherItems(props.modules ?? []);

  return (
    <View testID="ptilo-host-module-switcher" class="flex-col" style={{ gap: 6 }}>
      {items().map((item) => (
        <Card variant="outlined" shape="large" containerColor="surfaceContainerLow">
          <View
            role="button"
            accessibilityLabel={`切换模块：${item.name}`}
            onPress={() => props.onSwitchModule?.(item.moduleId)}
            class="flex-row items-center justify-between"
            style={{ paddingHorizontal: 12, paddingVertical: 10, gap: 10, cursor: "pointer" }}
          >
            <View class="flex-row items-center" style={{ gap: 10, flex: 1, minWidth: 0 }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 10,
                  backgroundColor: item.accentColor ?? themeState().colors.secondaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "800",
                    color: themeState().colors.onSecondaryContainer,
                  }}
                >
                  {item.iconText}
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: themeState().colors.onSurface,
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.name}
                </Text>
                {item.subtitle ? (
                  <Text
                    style={{
                      fontSize: 11,
                      color: themeState().colors.onSurfaceVariant,
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.subtitle}
                  </Text>
                ) : null}
              </View>
            </View>
            <Badge
              inline={true}
              label={item.badgeText}
              containerColor="surfaceContainerHighest"
              contentColor="onSurfaceVariant"
            />
          </View>
        </Card>
      ))}
    </View>
  );
}
