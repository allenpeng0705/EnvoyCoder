/// Listening chrome for the run composer: a live banner, cancel, and the mic.
library;

import 'package:flutter/material.dart';

import '../l10n/l10n.dart';
import '../theme/tokens.dart';

class ComposerVoiceBanner extends StatelessWidget {
  const ComposerVoiceBanner({
    super.key,
    required this.onCancel,
  });

  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final colors = CoderTheme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Semantics(
        liveRegion: true,
        label: l10n.runVoiceListening,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: colors.surface2,
            borderRadius: BorderRadius.circular(CoderRadius.md),
            border: Border.all(color: colors.border),
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 4, 8),
            child: Row(
              children: [
                Icon(Icons.mic, size: 18, color: colors.statusDanger),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    l10n.runVoiceListening,
                    style: TextStyle(
                        color: colors.foreground, fontSize: 13, height: 1.3),
                  ),
                ),
                TextButton(
                  onPressed: onCancel,
                  child: Text(l10n.commonCancel),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class ComposerVoiceButton extends StatelessWidget {
  const ComposerVoiceButton({
    super.key,
    required this.listening,
    required this.enabled,
    required this.onPressed,
  });

  final bool listening;
  final bool enabled;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final colors = CoderTheme.of(context);
    final label = listening ? l10n.runVoiceStop : l10n.runVoiceStart;
    if (listening) {
      return IconButton.filled(
        tooltip: label,
        onPressed: enabled ? onPressed : null,
        style: IconButton.styleFrom(
          backgroundColor: colors.statusDanger,
          foregroundColor: colors.accentForeground,
        ),
        icon: const Icon(Icons.mic),
      );
    }
    return IconButton(
      tooltip: label,
      onPressed: enabled ? onPressed : null,
      icon: const Icon(Icons.mic_none),
    );
  }
}
