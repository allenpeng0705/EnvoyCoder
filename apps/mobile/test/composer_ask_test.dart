/// Ask-first composer chips: an unobserved provider must not look configurable.
///
/// The window refuses to invent a model list. The phone follows: disabled chips whose tooltip
/// says Ask, a Mode chip deferred while discover modes are still `session`, and one Ask button
/// that calls `coder.probeSessionOptions` through the sheet / run screen.
library;

import 'package:envoydev_mobile/models/harness.dart';
import 'package:envoydev_mobile/theme/tokens.dart';
import 'package:envoydev_mobile/widgets/composer_controls.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

final _unobserved = HarnessInfo.fromJson(const {
  'id': 'my-gemini',
  'label': 'My Gemini',
  'thinking': {
    'kind': 'session',
    'options': [],
    'source': 'No session observed yet',
  },
  'availability': {'state': 'ready'},
});

final _discover = HarnessInfo.fromJson(const {
  'id': 'kiro',
  'label': 'Kiro',
  'modes': {
    'kind': 'session',
    'options': [],
    'source': 'Discover-at-session modes',
  },
  'thinking': {
    'kind': 'session',
    'options': [],
    'source': 'No session observed yet',
  },
  'availability': {'state': 'ready'},
});

Future<void> _pump(
  WidgetTester tester, {
  required HarnessInfo harness,
  VoidCallback? onProbeAgent,
  bool probeAskedOnce = false,
  bool probeBusy = false,
}) async {
  await tester.pumpWidget(
    MaterialApp(
      theme: const CoderTheme(CoderColors.light).toThemeData(),
      home: Scaffold(
        body: ComposerControls(
          harnesses: [harness],
          selection: ComposerSelection(harnessId: harness.id),
          onChanged: (_) {},
          onProbeAgent: onProbeAgent,
          probeAskedOnce: probeAskedOnce,
          probeBusy: probeBusy,
        ),
      ),
    ),
  );
}

void main() {
  testWidgets('an unobserved provider disables model and thinking, and offers Ask', (tester) async {
    var asked = 0;
    await _pump(tester, harness: _unobserved, onProbeAgent: () => asked += 1);

    expect(find.text('Ask My Gemini what it offers'), findsOneWidget);
    expect(find.byIcon(Icons.memory), findsOneWidget);
    expect(find.byIcon(Icons.lightbulb_outline), findsOneWidget);

    final model = tester.widget<ActionChip>(
      find.ancestor(of: find.byIcon(Icons.memory), matching: find.byType(ActionChip)),
    );
    expect(model.onPressed, isNull);
    expect(
      model.tooltip,
      'Ask My Gemini what it offers — EnvoyDev has not learned which models it lists yet.',
    );

    final thinking = tester.widget<ActionChip>(
      find.ancestor(of: find.byIcon(Icons.lightbulb_outline), matching: find.byType(ActionChip)),
    );
    expect(thinking.onPressed, isNull);
    expect(
      thinking.tooltip,
      'Ask My Gemini what it offers — EnvoyDev has not learned its thinking levels yet.',
    );

    await tester.tap(find.text('Ask My Gemini what it offers'));
    await tester.pump();
    expect(asked, 1);
  });

  testWidgets('discover modes defer the Mode chip to Ask rather than a disabled Not set',
      (tester) async {
    await _pump(tester, harness: _discover, onProbeAgent: () {});

    expect(find.byIcon(Icons.tune), findsNothing);
    expect(find.text('Ask Kiro what it offers'), findsOneWidget);
  });

  testWidgets('Ask again after the first probe, and the button stays off while asking',
      (tester) async {
    await _pump(
      tester,
      harness: _unobserved,
      onProbeAgent: () {},
      probeAskedOnce: true,
    );
    expect(find.text('Ask My Gemini again'), findsOneWidget);

    await _pump(
      tester,
      harness: _unobserved,
      onProbeAgent: () {},
      probeBusy: true,
    );
    expect(find.text('Asking My Gemini…'), findsOneWidget);
    expect(tester.widget<TextButton>(find.byType(TextButton)).onPressed, isNull);
  });
}
