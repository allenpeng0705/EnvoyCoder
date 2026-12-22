/// Draft math and locale matching for composer dictation.
///
/// The phone's speech engine is a one-shot recognizer: it emits partial words,
/// then a final phrase, then stops. The composer keeps whatever the user had
/// already typed, paints the live phrase after it, and commits each final phrase
/// so a second utterance appends instead of replacing the first.
library;

/// Append [words] to [base], with a space when both sides need one.
///
/// Chinese, Japanese, and Korean do not put a space between two neighbouring
/// characters, so a Chinese draft plus a Chinese phrase stays unspaced.
String joinDictation(String base, String words) {
  final piece = words.trim();
  if (piece.isEmpty) return base;
  if (base.isEmpty) return piece;
  if (base.endsWith(' ') || base.endsWith('\n')) return '$base$piece';
  if (_cjkBoundary(base, piece)) return '$base$piece';
  return '$base $piece';
}

bool _cjkBoundary(String base, String piece) {
  final left = base.runes.last;
  final right = piece.runes.first;
  return _isCjk(left) && _isCjk(right);
}

bool _isCjk(int rune) {
  return (rune >= 0x3040 && rune <= 0x30FF) || // Hiragana, Katakana
      (rune >= 0x3400 && rune <= 0x4DBF) || // CJK Extension A
      (rune >= 0x4E00 && rune <= 0x9FFF) || // CJK Unified
      (rune >= 0xAC00 && rune <= 0xD7AF) || // Hangul
      (rune >= 0xF900 && rune <= 0xFAFF); // CJK Compatibility
}

/// Pick a recognizer locale for [locale] from the ids the device actually has.
///
/// `speech_to_text` wants `en_US` / `zh_CN`; the engine may also publish
/// `en-US`. A miss returns null so listen() keeps the system default rather
/// than failing on a language the phone cannot hear.
String? matchSpeechLocale(
    String languageCode, String? countryCode, Iterable<String> localeIds) {
  final lang = languageCode.toLowerCase();
  if (lang.isEmpty) return null;
  final country = countryCode?.toUpperCase();
  final wanted = <String>[
    if (country != null && country.isNotEmpty) '${lang}_$country',
    if (country != null && country.isNotEmpty) '$lang-$country',
    lang,
  ];
  final ids = localeIds.toList();
  String norm(String id) => id.toLowerCase().replaceAll('-', '_');

  for (final candidate in wanted) {
    final needle = norm(candidate);
    for (final id in ids) {
      if (norm(id) == needle) return id;
    }
  }
  for (final id in ids) {
    if (norm(id).startsWith('${lang}_') || norm(id) == lang) return id;
  }
  return null;
}
