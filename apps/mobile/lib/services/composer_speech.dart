/// Device speech recognition, behind a port the composer can fake in tests.
///
/// `speech_to_text` 7's `listen()` completes with no value — the old composer
/// assigned that result to a `bool` and crashed the listening state. Callers
/// read [isListening] after [listen] instead.
library;

import 'package:speech_to_text/speech_recognition_result.dart';
import 'package:speech_to_text/speech_to_text.dart';

typedef SpeechWordsListener = void Function(String words,
    {required bool isFinal});

/// What the dictation controller needs from a recognizer.
abstract class SpeechPort {
  Future<bool> initialize({
    SpeechErrorListener? onError,
    SpeechStatusListener? onStatus,
  });

  Future<void> listen({
    required SpeechWordsListener onResult,
    String? localeId,
  });

  Future<void> stop();

  Future<void> cancel();

  bool get isListening;

  Future<List<String>> localeIds();
}

/// The real plugin. One instance per run screen; initialize is asked only on
/// the first mic tap so opening a task does not prompt for the microphone.
class PluginSpeechPort implements SpeechPort {
  PluginSpeechPort([SpeechToText? speech]) : _speech = speech ?? SpeechToText();

  final SpeechToText _speech;
  SpeechWordsListener? _onResult;

  @override
  Future<bool> initialize({
    SpeechErrorListener? onError,
    SpeechStatusListener? onStatus,
  }) {
    return _speech.initialize(onError: onError, onStatus: onStatus);
  }

  @override
  Future<void> listen({
    required SpeechWordsListener onResult,
    String? localeId,
  }) async {
    _onResult = onResult;
    await _speech.listen(
      onResult: _forward,
      listenOptions: SpeechListenOptions(
        partialResults: true,
        listenMode: ListenMode.dictation,
        cancelOnError: true,
        autoPunctuation: true,
        pauseFor: const Duration(seconds: 3),
        listenFor: const Duration(seconds: 60),
        localeId: localeId,
      ),
    );
  }

  void _forward(SpeechRecognitionResult result) {
    _onResult?.call(result.recognizedWords, isFinal: result.finalResult);
  }

  @override
  Future<void> stop() => _speech.stop();

  @override
  Future<void> cancel() => _speech.cancel();

  @override
  bool get isListening => _speech.isListening;

  @override
  Future<List<String>> localeIds() async {
    final locales = await _speech.locales();
    return [for (final locale in locales) locale.localeId];
  }
}
