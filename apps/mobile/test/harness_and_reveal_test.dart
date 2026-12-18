import 'package:envoydev_mobile/models/harness.dart';
import 'package:envoydev_mobile/models/text_reveal.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('HarnessInfo', () {
    test('parses listed models and modes from listHarnesses JSON', () {
      final harness = HarnessInfo.fromJson({
        'id': 'envoy-harness',
        'label': 'Envoy Harness',
        'modes': {
          'kind': 'listed',
          'options': [
            {'id': 'default', 'label': 'Default'},
          ],
          'source': 'test',
        },
        'models': {
          'kind': 'listed',
          'options': [
            {'id': 'anthropic/claude', 'label': 'Claude'},
          ],
        },
        'thinking': {'kind': 'none', 'options': []},
        'capabilities': {
          'agentMode': true,
          'model': true,
          'thinking': false,
        },
        'availability': {'state': 'ready'},
      });
      expect(harness.ready, isTrue);
      expect(harness.modesKind, 'listed');
      expect(harness.modes.single.id, 'default');
      expect(harness.modelsKind, 'listed');
      expect(harness.modelOptions.single.id, 'anthropic/claude');
      expect(harness.agentModeApplicable, isTrue);
      expect(harness.approvalsKnown, isFalse);
      expect(harness.approvals, isTrue);
    });

    test('honours an explicit approvals: false capability', () {
      final harness = HarnessInfo.fromJson({
        'id': 'other',
        'label': 'Other',
        'capabilities': {'approvals': false},
        'availability': {'state': 'ready'},
      });
      expect(harness.approvalsKnown, isTrue);
      expect(harness.approvals, isFalse);
    });

    test('parses catalogue-provider modes from top-level agentMode', () {
      final harness = HarnessInfo.fromJson({
        'id': 'gemini',
        'label': 'Gemini CLI',
        'modes': {
          'kind': 'listed',
          'options': [
            {'id': 'default', 'label': 'Default'},
            {'id': 'yolo', 'label': 'YOLO'},
          ],
          'source': 'test',
        },
        'agentMode': true,
        'transport': 'acp',
        'availability': {'state': 'ready'},
      });
      expect(harness.ready, isTrue);
      expect(harness.agentModeApplicable, isTrue);
      expect(harness.modesKind, 'listed');
      expect(harness.modes.map((m) => m.id).toList(), ['default', 'yolo']);
    });

    test('honours provider canSetModel / canSetThinking after a session observation', () {
      final harness = HarnessInfo.fromJson({
        'id': 'gemini',
        'label': 'Gemini CLI',
        'models': {
          'kind': 'listed',
          'options': [
            {'id': 'gemini-2.5-flash', 'label': 'Flash'},
          ],
        },
        'thinking': {
          'kind': 'listed',
          'options': [
            {'value': 'high', 'label': 'High'},
          ],
        },
        'canSetModel': true,
        'canSetThinking': true,
        'availability': {'state': 'ready'},
      });
      expect(harness.modelApplicable, isTrue);
      expect(harness.thinkingApplicable, isTrue);
      expect(harness.modelsKind, 'listed');
      expect(harness.modelOptions.single.id, 'gemini-2.5-flash');
      expect(harness.thinkingOptions.single.value, 'high');
      expect(harness.needsSessionProbe, isFalse);
    });

    test('needsSessionProbe for unobserved and session-discover agents', () {
      final unobserved = HarnessInfo.fromJson({
        'id': 'my-agent',
        'label': 'My Agent',
        'availability': {'state': 'ready'},
      });
      expect(unobserved.needsSessionProbe, isTrue);
      final discover = HarnessInfo.fromJson({
        'id': 'kiro',
        'label': 'Kiro',
        'modes': {'kind': 'session', 'options': [], 'source': 'discover'},
        'availability': {'state': 'ready'},
      });
      expect(discover.needsSessionProbe, isTrue);
    });

    test('keeps discover modes as session with an empty list', () {
      final harness = HarnessInfo.fromJson({
        'id': 'kiro',
        'label': 'Kiro',
        'modes': {
          'kind': 'session',
          'options': [],
          'source': 'discover',
        },
        'agentMode': false,
        'availability': {'state': 'ready'},
      });
      expect(harness.modesKind, 'session');
      expect(harness.modes, isEmpty);
      expect(harness.agentModeApplicable, isFalse);
    });
  });

  group('text reveal', () {
    test('first paint is complete; growth is paced', () {
      final started = beginTextReveal('hi');
      expect(visibleRevealedText(started), 'hi');
      final grown = retargetTextReveal(started, 'hi there');
      expect(visibleRevealedText(grown), 'hi');
      final advanced = advanceTextReveal(grown, 150);
      expect(visibleRevealedText(advanced), 'hi there');
    });
  });
}
