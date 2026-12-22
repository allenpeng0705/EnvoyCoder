/// Composer dictation: live words, append, cancel, restart, and the platform
/// setup the phone needs before a recognizer can start.
library;

import 'dart:io';

import 'package:envoydev_mobile/models/composer_dictation.dart';
import 'package:envoydev_mobile/models/host.dart';
import 'package:envoydev_mobile/screens/run_screen.dart';
import 'package:envoydev_mobile/services/composer_dictation.dart';
import 'package:envoydev_mobile/services/composer_speech.dart';
import 'package:envoydev_mobile/services/host_client.dart';
import 'package:envoydev_mobile/widgets/composer_voice.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:speech_to_text/speech_recognition_error.dart';
import 'package:speech_to_text/speech_to_text.dart';

class FakeSpeechPort implements SpeechPort {
  bool available = true;
  bool startListen = true;
  bool listening = false;
  bool throwOnInitialize = false;
  bool throwOnListen = false;
  bool throwOnLocales = false;
  String? lastLocaleId;
  int initializeCount = 0;
  int listenCount = 0;
  SpeechErrorListener? onError;
  SpeechStatusListener? onStatus;
  SpeechWordsListener? onResult;

  @override
  Future<bool> initialize({
    SpeechErrorListener? onError,
    SpeechStatusListener? onStatus,
  }) async {
    initializeCount += 1;
    this.onError = onError;
    this.onStatus = onStatus;
    if (throwOnInitialize) {
      throw StateError('recognizer missing');
    }
    return available;
  }

  @override
  Future<void> listen({
    required SpeechWordsListener onResult,
    String? localeId,
  }) async {
    listenCount += 1;
    lastLocaleId = localeId;
    this.onResult = onResult;
    if (throwOnListen) {
      throw StateError('listen failed');
    }
    listening = startListen;
    if (listening) onStatus?.call('listening');
  }

  @override
  Future<void> stop() async {
    listening = false;
    onStatus?.call('notListening');
  }

  @override
  Future<void> cancel() async {
    listening = false;
    onResult = null;
    onStatus?.call('notListening');
  }

  @override
  bool get isListening => listening;

  @override
  Future<List<String>> localeIds() async {
    if (throwOnLocales) throw StateError('locales unavailable');
    return ['en_US', 'zh_CN', 'de_DE'];
  }

  void emit(String words, {required bool isFinal}) {
    onResult?.call(words, isFinal: isFinal);
  }

  /// The platform finished a phrase on its own, the way Android does after a pause.
  void finishPhrase() {
    listening = false;
    onStatus?.call('notListening');
  }
}

ComposerDictation _dictation(
  FakeSpeechPort speech, {
  DateTime Function()? clock,
  Duration sessionLimit = const Duration(seconds: 60),
}) {
  return ComposerDictation(
    speech: speech,
    clock: clock,
    restartDelay: Duration.zero,
    sessionLimit: sessionLimit,
  );
}

Future<void> _flushRestart() async {
  await Future<void>.delayed(Duration.zero);
  await Future<void>.delayed(Duration.zero);
}

void main() {
  test('joinDictation keeps the typed draft and spaces the spoken words', () {
    expect(joinDictation('', 'hello'), 'hello');
    expect(joinDictation('Please', 'fix the tests'), 'Please fix the tests');
    expect(joinDictation('Please ', 'fix'), 'Please fix');
    expect(joinDictation('Please\n', 'fix'), 'Please\nfix');
    expect(joinDictation('Please', '  '), 'Please');
    expect(joinDictation('请', '修复测试'), '请修复测试');
    expect(joinDictation('修正', 'してください'), '修正してください');
    expect(joinDictation('고쳐', '주세요'), '고쳐주세요');
    expect(joinDictation('Please', '修复'), 'Please 修复');
  });

  test('matchSpeechLocale prefers the app language the device can hear', () {
    expect(matchSpeechLocale('zh', 'CN', ['en_US', 'zh_CN']), 'zh_CN');
    expect(matchSpeechLocale('en', 'GB', ['en-US', 'en-GB']), 'en-GB');
    expect(matchSpeechLocale('fr', null, ['en_US', 'fr_FR']), 'fr_FR');
    expect(matchSpeechLocale('ja', 'JP', ['en_US']), isNull);
    expect(matchSpeechLocale('', 'US', ['en_US']), isNull);
  });

  test(
      'partial words paint the draft; a final phrase stays for the next utterance',
      () async {
    final speech = FakeSpeechPort();
    final dictation = _dictation(speech);
    var draft = 'Please';
    final started = await dictation.start(
      draft: draft,
      languageCode: 'en',
      countryCode: 'US',
      onDraft: (text) => draft = text,
    );
    expect(started, DictationStart.started);
    expect(dictation.listening, isTrue);
    expect(speech.lastLocaleId, 'en_US');
    expect(speech.initializeCount, 1);

    speech.emit('fix', isFinal: false);
    expect(draft, 'Please fix');

    speech.emit('fix the tests', isFinal: true);
    expect(draft, 'Please fix the tests');

    speech.emit('today', isFinal: false);
    expect(draft, 'Please fix the tests today');

    await dictation.stop();
    expect(dictation.listening, isFalse);
    expect(draft, 'Please fix the tests today');
    dictation.dispose();
  });

  test('stop keeps a still-partial phrase in the draft', () async {
    final speech = FakeSpeechPort();
    final dictation = _dictation(speech);
    var draft = '';
    await dictation.start(
      draft: draft,
      languageCode: 'en',
      onDraft: (text) => draft = text,
    );
    speech.emit('keep this', isFinal: false);
    await dictation.stop();
    expect(draft, 'keep this');
    expect(dictation.listening, isFalse);
    dictation.dispose();
  });

  test('cancel restores the draft from before dictation', () async {
    final speech = FakeSpeechPort();
    final dictation = _dictation(speech);
    var draft = 'Keep me';
    await dictation.start(
      draft: draft,
      languageCode: 'en',
      onDraft: (text) => draft = text,
    );
    speech.emit('ignore this', isFinal: false);
    expect(draft, 'Keep me ignore this');
    await dictation.cancel();
    expect(draft, 'Keep me');
    expect(dictation.listening, isFalse);
    dictation.dispose();
  });

  test('a denied permission leaves dictation retryable', () async {
    final speech = FakeSpeechPort()..available = false;
    final dictation = _dictation(speech);
    final first = await dictation.start(
      draft: '',
      languageCode: 'en',
      onDraft: (_) {},
    );
    expect(first, DictationStart.unavailable);
    expect(dictation.listening, isFalse);

    speech.available = true;
    final second = await dictation.start(
      draft: '',
      languageCode: 'en',
      onDraft: (_) {},
    );
    expect(second, DictationStart.started);
    expect(speech.initializeCount, 2);
    dictation.dispose();
  });

  test('initialize that throws is unavailable and can be retried', () async {
    final speech = FakeSpeechPort()..throwOnInitialize = true;
    final dictation = _dictation(speech);
    expect(
      await dictation.start(draft: '', languageCode: 'en', onDraft: (_) {}),
      DictationStart.unavailable,
    );
    speech.throwOnInitialize = false;
    expect(
      await dictation.start(draft: '', languageCode: 'en', onDraft: (_) {}),
      DictationStart.started,
    );
    dictation.dispose();
  });

  test('listen that never starts is a failure, not a stuck mic', () async {
    final speech = FakeSpeechPort()..startListen = false;
    final dictation = _dictation(speech);
    final started = await dictation.start(
      draft: '',
      languageCode: 'en',
      onDraft: (_) {},
    );
    expect(started, DictationStart.failed);
    expect(dictation.listening, isFalse);
    dictation.dispose();
  });

  test('a locale list failure still starts with the system default', () async {
    final speech = FakeSpeechPort()..throwOnLocales = true;
    final dictation = _dictation(speech);
    final started = await dictation.start(
      draft: '',
      languageCode: 'zh',
      countryCode: 'CN',
      onDraft: (_) {},
    );
    expect(started, DictationStart.started);
    expect(speech.lastLocaleId, isNull);
    dictation.dispose();
  });

  test('a finished phrase restarts listening until the user stops', () async {
    final speech = FakeSpeechPort();
    final dictation = _dictation(speech);
    var draft = '';
    await dictation.start(
      draft: draft,
      languageCode: 'en',
      onDraft: (text) => draft = text,
    );
    speech.emit('first sentence', isFinal: true);
    expect(draft, 'first sentence');

    speech.finishPhrase();
    await _flushRestart();
    expect(speech.listenCount, 2);
    expect(dictation.listening, isTrue);

    speech.emit('second sentence', isFinal: true);
    expect(draft, 'first sentence second sentence');

    await dictation.stop();
    speech.finishPhrase();
    await _flushRestart();
    expect(speech.listenCount, 2);
    expect(dictation.listening, isFalse);
    dictation.dispose();
  });

  test('a failed restart ends the session instead of leaving the mic armed',
      () async {
    final speech = FakeSpeechPort();
    final dictation = _dictation(speech);
    await dictation.start(draft: '', languageCode: 'en', onDraft: (_) {});
    speech.startListen = false;
    speech.finishPhrase();
    await _flushRestart();
    expect(dictation.listening, isFalse);
    dictation.dispose();
  });

  test('the session limit stops automatic restarts', () async {
    var now = DateTime.utc(2026, 1, 1, 12);
    final speech = FakeSpeechPort();
    final dictation = _dictation(
      speech,
      clock: () => now,
      sessionLimit: const Duration(seconds: 60),
    );
    await dictation.start(draft: '', languageCode: 'en', onDraft: (_) {});
    now = now.add(const Duration(seconds: 60));
    speech.finishPhrase();
    await _flushRestart();
    expect(speech.listenCount, 1);
    expect(dictation.listening, isFalse);
    dictation.dispose();
  });

  test('a permanent speech error ends listening; a transient one does not',
      () async {
    final speech = FakeSpeechPort();
    final dictation = _dictation(speech);
    await dictation.start(draft: '', languageCode: 'en', onDraft: (_) {});

    speech.onError?.call(SpeechRecognitionError('error_no_match', false));
    expect(dictation.listening, isTrue);

    speech.onError?.call(SpeechRecognitionError('error_permission', true));
    expect(dictation.listening, isFalse);
    dictation.dispose();
  });

  test('Android can see the speech recognizer, and iOS asks for mic and speech',
      () {
    final android =
        File('android/app/src/main/AndroidManifest.xml').readAsStringSync();
    expect(android, contains('android.permission.RECORD_AUDIO'));
    expect(android, contains('android.speech.RecognitionService'));
    expect(android, contains('android.hardware.microphone'));

    final ios = File('ios/Runner/Info.plist').readAsStringSync();
    expect(ios, contains('NSMicrophoneUsageDescription'));
    expect(ios, contains('NSSpeechRecognitionUsageDescription'));
    expect(
      ios,
      contains(
          'EnvoyDev uses the microphone so you can dictate a message into the composer.'),
    );
    expect(
      ios,
      contains(
          'EnvoyDev uses speech recognition to turn what you say into text in the composer.'),
    );
  });

  testWidgets('the listening banner offers cancel', (tester) async {
    var cancelled = false;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ComposerVoiceBanner(onCancel: () => cancelled = true),
        ),
      ),
    );
    expect(
        find.text('Listening. Speak now, then tap the mic when you are done.'),
        findsOneWidget);
    await tester.tap(find.text('Cancel'));
    expect(cancelled, isTrue);
  });

  testWidgets('the mic button names start and stop, and can be disabled',
      (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ComposerVoiceButton(
            listening: false,
            enabled: true,
            onPressed: () => taps += 1,
          ),
        ),
      ),
    );
    expect(find.byTooltip('Start dictation'), findsOneWidget);
    await tester.tap(find.byTooltip('Start dictation'));
    expect(taps, 1);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ComposerVoiceButton(
            listening: true,
            enabled: false,
            onPressed: () => taps += 1,
          ),
        ),
      ),
    );
    expect(find.byTooltip('Stop dictation'), findsOneWidget);
    await tester.tap(find.byTooltip('Stop dictation'));
    expect(taps, 1);
  });

  testWidgets('opening a run does not ask for the microphone', (tester) async {
    final client = _StubClient();
    final speech = FakeSpeechPort();
    await _pumpRun(tester, client, speech);
    expect(speech.initializeCount, 0);
    expect(find.byTooltip('Start dictation'), findsOneWidget);
    await client.dispose();
  });

  testWidgets('the run composer dictation paints live words and can cancel',
      (tester) async {
    final client = _StubClient();
    final speech = FakeSpeechPort();
    await _pumpRun(tester, client, speech);

    await tester.enterText(find.byType(TextField), 'Please');
    await tester.pump();
    await tester.tap(find.byTooltip('Start dictation'));
    await tester.pump();
    expect(
        find.text('Listening. Speak now, then tap the mic when you are done.'),
        findsOneWidget);
    expect(find.byTooltip('Stop dictation'), findsOneWidget);
    expect(tester.widget<TextField>(find.byType(TextField)).enabled, isFalse);

    speech.emit('fix the tests', isFinal: false);
    await tester.pump();
    expect(find.text('Please fix the tests'), findsOneWidget);

    await tester.tap(find.text('Cancel'));
    await tester.pump();
    expect(find.text('Please'), findsOneWidget);
    expect(
        find.text('Listening. Speak now, then tap the mic when you are done.'),
        findsNothing);

    await client.dispose();
  });

  testWidgets('stopping dictation keeps the spoken words in the composer',
      (tester) async {
    final client = _StubClient();
    final speech = FakeSpeechPort();
    await _pumpRun(tester, client, speech);

    await tester.tap(find.byTooltip('Start dictation'));
    await tester.pump();
    speech.emit('ship the fix', isFinal: true);
    await tester.pump();
    await tester.tap(find.byTooltip('Stop dictation'));
    await tester.pump();

    expect(find.text('ship the fix'), findsOneWidget);
    expect(find.byTooltip('Start dictation'), findsOneWidget);
    expect(tester.widget<TextField>(find.byType(TextField)).enabled, isTrue);
    await client.dispose();
  });

  testWidgets('a denied mic shows the permission sentence and stays tappable',
      (tester) async {
    final client = _StubClient();
    final speech = FakeSpeechPort()..available = false;
    await _pumpRun(tester, client, speech);

    await tester.tap(find.byTooltip('Start dictation'));
    await tester.pump();
    expect(
      find.text(
        'Dictation needs the microphone and speech recognition. Allow them for EnvoyDev in Settings, then try again.',
      ),
      findsOneWidget,
    );
    expect(find.byTooltip('Start dictation'), findsOneWidget);

    speech.available = true;
    await tester.tap(find.byTooltip('Start dictation'));
    await tester.pump();
    expect(find.byTooltip('Stop dictation'), findsOneWidget);
    await client.dispose();
  });

  testWidgets('a listen failure shows the retry sentence', (tester) async {
    final client = _StubClient();
    final speech = FakeSpeechPort()..startListen = false;
    await _pumpRun(tester, client, speech);

    await tester.tap(find.byTooltip('Start dictation'));
    await tester.pump();
    expect(
      find.text('Could not start dictation. Tap the mic and try again.'),
      findsOneWidget,
    );
    expect(find.byTooltip('Start dictation'), findsOneWidget);
    await client.dispose();
  });

  testWidgets('sending while dictating stops listening and sends the draft',
      (tester) async {
    final client = _StubClient();
    final speech = FakeSpeechPort();
    await _pumpRun(tester, client, speech);

    await tester.tap(find.byTooltip('Start dictation'));
    await tester.pump();
    speech.emit('send this now', isFinal: false);
    await tester.pump();
    expect(find.text('send this now'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.send));
    await tester.pumpAndSettle();

    expect(client.sent, ['send this now']);
    expect(
        find.text('Listening. Speak now, then tap the mic when you are done.'),
        findsNothing);
    await client.dispose();
  });

  testWidgets('the mic stays disabled when the composer cannot send',
      (tester) async {
    final client = _StubClient()..live = false;
    final speech = FakeSpeechPort();
    await tester.pumpWidget(
      MaterialApp(
        home: RunScreen(
          client: client,
          runId: 'r-1',
          title: 'Fix the tests',
          speech: speech,
        ),
      ),
    );
    await tester.pumpAndSettle();
    final mic = tester.widget<IconButton>(
      find.byWidgetPredicate(
        (widget) => widget is IconButton && widget.tooltip == 'Start dictation',
      ),
    );
    expect(mic.onPressed, isNull);
    await client.dispose();
  });
}

Future<void> _pumpRun(
  WidgetTester tester,
  _StubClient client,
  FakeSpeechPort speech,
) async {
  await tester.pumpWidget(
    MaterialApp(
      home: RunScreen(
        client: client,
        runId: 'r-1',
        title: 'Fix the tests',
        taskId: 't-1',
        speech: speech,
      ),
    ),
  );
  await tester.pumpAndSettle();
}

class _StubClient extends HostClient {
  _StubClient()
      : super(
          const CoderHost(
            id: 'h',
            label: 'Desk machine',
            endpoint: '192.168.1.9:4770',
            ownerId: 'o',
            app: 'EnvoyDev',
            token: 'tok',
          ),
        );

  bool live = true;
  final List<String> sent = [];

  @override
  HostConnectionState get state => HostConnectionState.connected;

  @override
  Stream<HostConnectionState> get states =>
      const Stream<HostConnectionState>.empty();

  @override
  Stream<Map<String, dynamic>> get events =>
      const Stream<Map<String, dynamic>>.empty();

  @override
  Future<void> connectBest() async {}

  @override
  Future<Map<String, dynamic>> call(
    String method, [
    Map<String, dynamic> params = const {},
    Duration timeout = const Duration(seconds: 15),
  ]) async {
    switch (method) {
      case 'coder.listHarnesses':
        return {'harnesses': <Map<String, dynamic>>[]};
      case 'coder.listTasks':
        return {'tasks': <Map<String, dynamic>>[]};
      case 'coder.listRuns':
        return {
          'runs': live
              ? [
                  {'id': 'r-1'}
                ]
              : <Map<String, dynamic>>[],
        };
      case 'coder.tailRun':
        return {'events': <Map<String, dynamic>>[], 'live': live};
      case 'coder.sendToRun':
        sent.add(params['text'] as String? ?? '');
        return <String, dynamic>{};
      default:
        throw StateError(
            'the screen called $method, which this test does not expect');
    }
  }
}
