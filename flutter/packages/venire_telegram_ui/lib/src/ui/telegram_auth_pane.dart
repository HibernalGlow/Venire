import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

import '../telegram_ui_models.dart';
import '../telegram_ui_strings.dart';

/// Pingogram-inspired Welcome & Authentication step pane.
class TelegramAuthPane extends StatelessWidget {
  const TelegramAuthPane({
    super.key,
    required this.stage,
    required this.phoneController,
    required this.codeController,
    required this.passwordController,
    required this.busy,
    required this.error,
    required this.onRequestCode,
    required this.onSubmitCode,
    required this.onSubmitPassword,
    required this.onBackToPhone,
    this.strings,
  });

  final TelegramAuthStage stage;
  final TextEditingController phoneController;
  final TextEditingController codeController;
  final TextEditingController passwordController;
  final bool busy;
  final String? error;
  final VoidCallback onRequestCode;
  final VoidCallback onSubmitCode;
  final VoidCallback onSubmitPassword;
  final VoidCallback onBackToPhone;
  final TelegramUiStrings? strings;

  @override
  Widget build(BuildContext context) {
    final s = strings ?? TelegramUiStrings.of(context);
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    if (stage == TelegramAuthStage.checking) {
      return const Center(child: CircularProgressIndicator());
    }

    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: VenireSurfaceCard(
            variant: VenireSurfaceVariant.elevated,
            borderRadius: BorderRadius.circular(
              VenireShapeTokens.extraLargeIncreased,
            ),
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: VenireShapedBox(
                    overrideKind: M3EShapeKind.clover4Leaf,
                    width: 76,
                    height: 76,
                    color: scheme.primaryContainer,
                    child: Icon(
                      Icons.send_rounded,
                      size: 34,
                      color: scheme.onPrimaryContainer,
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  s.title,
                  textAlign: TextAlign.center,
                  style: textTheme.headlineMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  s.welcomeSubtitle,
                  textAlign: TextAlign.center,
                  style: textTheme.bodyMedium?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 22),
                if (stage == TelegramAuthStage.signedOut) ...[
                  TextField(
                    controller: phoneController,
                    enabled: !busy,
                    keyboardType: TextInputType.phone,
                    decoration: venireInputDecoration(
                      context,
                      hintText: s.phoneLabel,
                    ),
                    onSubmitted: (_) => onRequestCode(),
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    onPressed: busy ? null : onRequestCode,
                    style: FilledButton.styleFrom(
                      minimumSize: const Size.fromHeight(48),
                      shape: VenireShapeTokens.pillShape,
                    ),
                    child: Text(s.requestCode),
                  ),
                ] else if (stage == TelegramAuthStage.codeRequired) ...[
                  TextField(
                    controller: codeController,
                    enabled: !busy,
                    keyboardType: TextInputType.number,
                    decoration: venireInputDecoration(
                      context,
                      hintText: s.codeLabel,
                    ),
                    onSubmitted: (_) => onSubmitCode(),
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    onPressed: busy ? null : onSubmitCode,
                    style: FilledButton.styleFrom(
                      minimumSize: const Size.fromHeight(48),
                      shape: VenireShapeTokens.pillShape,
                    ),
                    child: Text(s.verifyCode),
                  ),
                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: busy ? null : onBackToPhone,
                    child: Text(s.backToPhone),
                  ),
                ] else if (stage == TelegramAuthStage.passwordRequired) ...[
                  TextField(
                    controller: passwordController,
                    enabled: !busy,
                    obscureText: true,
                    decoration: venireInputDecoration(
                      context,
                      hintText: s.passwordLabel,
                    ),
                    onSubmitted: (_) => onSubmitPassword(),
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    onPressed: busy ? null : onSubmitPassword,
                    style: FilledButton.styleFrom(
                      minimumSize: const Size.fromHeight(48),
                      shape: VenireShapeTokens.pillShape,
                    ),
                    child: Text(s.submitPassword),
                  ),
                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: busy ? null : onBackToPhone,
                    child: Text(s.backToPhone),
                  ),
                ],
                if (busy) ...[
                  const SizedBox(height: 14),
                  const LinearProgressIndicator(),
                ],
                if (error != null && error!.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Text(
                    error!,
                    textAlign: TextAlign.center,
                    style: textTheme.bodySmall?.copyWith(color: scheme.error),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
