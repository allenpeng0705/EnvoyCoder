/// Composer dictation: start on a mic tap, paint live words, keep the draft.
///
/// Opening a task must not initialize speech — that prompts for the microphone
/// before the user asked. Failure leaves the mic on screen so a later tap can
/// retry after the user grants access in Settings.
library;

import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:speech_to_text/speech_recognition_error.dart';

import '../models/composer_dictation.dart';
import 'composer_speech.dart';

enum DictationStart { started, unavailable, failed }

class ComposerDictation extends ChangeNotifier {
  ComposerDictation({
    SpeechPort? speech,
    DateTime Function()? clock,
    this.restartDelay = const Duration(milliseconds: 250),
    this.sessionLimit = const Duration(seconds: 60),
  })  : _speech = speech ?? PluginSpeechPort(),
        _clock = clock ?? DateTime.now;

  final SpeechPort _speech;
  final DateTime Function() _clock;

  /// Pause after the platform ends a phrase, before listening again.
  final Duration restartDelay;

  /// How long one mic tap may keep restarting after each phrase.
  final Duration sessionLimit;

  bool _ready = false;
  bool _listening = false;
  bool _busy = false;
  bool _wantListen = false;
  bool _acceptWords = false;
  bool _restarting = false;
  bool _disposed = false;
  String _base = '';
  String _original = '';
  String? _localeId;
  void Function(String text)? _onDraft;
  DateTime? _deadline;

  bool get listening => _listening;
  bool get busy => _busy;

  Future<DictationStart> start({
    required String draft,
    required String languageCode,
    String? countryCode,
    required void Function(String text) onDraft,
  }) async {
    if (_busy) {
      return _listening ? DictationStart.started : DictationStart.failed;
    }
    if (_listening) return DictationStart.started;
    _busy = true;
    _notify();
    try {
      if (!await _ensureReady()) {
        return DictationStart.unavailable;
      }
      _original = draft;
      _base = draft;
      _onDraft = onDraft;
      _wantListen = true;
      _acceptWords = true;
      _deadline = _clock().add(sessionLimit);
      _localeId = await _localeFor(languageCode, countryCode);
      final started = await _listenOnce();
      if (!started) {
        _endSession();
        return DictationStart.failed;
      }
      return DictationStart.started;
    } catch (_) {
      _endSession();
      return DictationStart.failed;
    } finally {
      _busy = false;
      _notify();
    }
  }

  /// Stop and keep whatever was recognized, including a still-partial phrase.
  Future<void> stop() async {
    _wantListen = false;
    try {
      await _speech.stop();
    } catch (_) {}
    _acceptWords = false;
    _listening = false;
    _notify();
  }

  /// Stop and put the field back to the text from before this dictation.
  Future<void> cancel() async {
    _wantListen = false;
    _acceptWords = false;
    try {
      await _speech.cancel();
    } catch (_) {}
    _listening = false;
    _onDraft?.call(_original);
    _notify();
  }

  Future<bool> _ensureReady() async {
    if (_ready) return true;
    try {
      final ok =
          await _speech.initialize(onError: _onError, onStatus: _onStatus);
      _ready = ok;
      return ok;
    } catch (_) {
      _ready = false;
      return false;
    }
  }

  /// A locale list that fails must not block dictation: listen() then uses the
  /// system default, which is what the plugin does when localeId is omitted.
  Future<String?> _localeFor(String languageCode, String? countryCode) async {
    try {
      return matchSpeechLocale(
          languageCode, countryCode, await _speech.localeIds());
    } catch (_) {
      return null;
    }
  }

  Future<bool> _listenOnce() async {
    await _speech.listen(onResult: _onWords, localeId: _localeId);
    // speech_to_text 7's listen() returns nothing; isListening is the signal.
    final started = _speech.isListening;
    _listening = started;
    _notify();
    return started;
  }

  void _onWords(String words, {required bool isFinal}) {
    if (_disposed || !_acceptWords) return;
    final next = joinDictation(_base, words);
    _onDraft?.call(next);
    if (isFinal) _base = next;
    // The send button reads the draft on rebuild. Partial words have to
    // notify, or a previously empty composer keeps Send disabled.
    _notify();
  }

  void _onStatus(String status) {
    if (_disposed) return;
    if (status == 'listening') {
      _listening = true;
      _notify();
      return;
    }
    if (status != 'notListening' && status != 'done') return;
    if (!_wantListen) {
      _listening = false;
      _notify();
      return;
    }
    final deadline = _deadline;
    if (deadline != null && !_clock().isBefore(deadline)) {
      _endSession();
      _notify();
      return;
    }
    unawaited(_restart());
  }

  Future<void> _restart() async {
    if (_restarting || !_wantListen || _disposed) return;
    _restarting = true;
    try {
      // Android drops the recognizer for a beat after a phrase; listening
      // immediately again is how a missed restart looks like "dictation died".
      if (restartDelay > Duration.zero) {
        await Future<void>.delayed(restartDelay);
      }
      if (!_wantListen || _disposed) return;
      final started = await _listenOnce();
      if (!started) {
        _endSession();
        _notify();
      }
    } catch (_) {
      _endSession();
      _notify();
    } finally {
      _restarting = false;
    }
  }

  void _onError(SpeechRecognitionError error) {
    if (_disposed) return;
    if (!error.permanent) return;
    _endSession();
    _notify();
  }

  void _endSession() {
    _wantListen = false;
    _acceptWords = false;
    _listening = false;
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _wantListen = false;
    _acceptWords = false;
    unawaited(() async {
      try {
        await _speech.cancel();
      } catch (_) {}
    }());
    super.dispose();
  }
}
