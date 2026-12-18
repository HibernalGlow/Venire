import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'venire_shell_controller.dart';

/// macOS has one application menu. Keep its owner mounted across window changes.
class VenireDesktopMenu extends StatelessWidget {
  const VenireDesktopMenu({
    super.key,
    required this.title,
    required this.shellController,
    required this.child,
    this.windowItems = const [],
  });

  final String title;
  final VenireShellController shellController;
  final Widget child;
  final List<PlatformMenuItem> windowItems;

  @override
  Widget build(BuildContext context) {
    LogicalKeyboardKey digitKey(int index) {
      const keys = [
        LogicalKeyboardKey.digit1,
        LogicalKeyboardKey.digit2,
        LogicalKeyboardKey.digit3,
        LogicalKeyboardKey.digit4,
        LogicalKeyboardKey.digit5,
        LogicalKeyboardKey.digit6,
        LogicalKeyboardKey.digit7,
        LogicalKeyboardKey.digit8,
        LogicalKeyboardKey.digit9,
      ];
      return keys[index];
    }

    final windowService = shellController.windowService;
    return PlatformMenuBar(
      menus: [
        PlatformMenu(
          label: title,
          menus: [
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.about,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.about,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.hide,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.hide,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.quit,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.quit,
              ),
          ],
        ),
        PlatformMenu(
          label: '工作区',
          menus: [
            PlatformMenuItemGroup(
              members: [
                for (var i = 0; i < shellController.modules.length; i++)
                  PlatformMenuItem(
                    label:
                        '${windowService?.isWindowOpen(shellController.modules[i].descriptor.id) == true ? '✓ ' : '  '}'
                        '${shellController.modules[i].descriptor.displayName}'
                        '${windowService?.isWindowOpen(shellController.modules[i].descriptor.id) == true ? '' : '（新窗口）'}',
                    shortcut: i < 9
                        ? SingleActivator(digitKey(i), meta: true)
                        : null,
                    onSelected: () => shellController.switchToModule(
                      shellController.modules[i].descriptor.id,
                    ),
                  ),
              ],
            ),
            if (shellController.modules.length > 1)
              PlatformMenuItem(
                label: '切换 / 打开下一个工作区窗口',
                shortcut: const SingleActivator(
                  LogicalKeyboardKey.backquote,
                  meta: true,
                ),
                onSelected: shellController.switchToNextModule,
              ),
          ],
        ),
        PlatformMenu(
          label: '窗口',
          menus: [
            if (windowItems.isNotEmpty)
              PlatformMenuItemGroup(members: windowItems),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.minimizeWindow,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.minimizeWindow,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.zoomWindow,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.zoomWindow,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.toggleFullScreen,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.toggleFullScreen,
              ),
            if (PlatformProvidedMenuItem.hasMenu(
              PlatformProvidedMenuItemType.arrangeWindowsInFront,
            ))
              const PlatformProvidedMenuItem(
                type: PlatformProvidedMenuItemType.arrangeWindowsInFront,
              ),
          ],
        ),
      ],
      child: child,
    );
  }
}
