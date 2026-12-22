/// One run: transcript, approvals, composer with full agent controls.
library;

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

import '../l10n/l10n.dart';
import '../models/asking_control.dart';
import '../models/autonomy_presets.dart';
import '../models/composer_attachment.dart';
import '../models/harness.dart';
import '../models/plan_gate.dart';
import '../models/run_transcript_view.dart';
import '../models/text_reveal.dart';
import '../models/transcript.dart';
import '../models/transcript_steps.dart';
import '../services/attachment_pickers.dart';
import '../services/composer_dictation.dart';
import '../services/composer_speech.dart';
import '../services/host_client.dart';
import '../theme/tokens.dart';
import '../widgets/composer_attach.dart';
import '../widgets/composer_controls.dart';
import '../widgets/composer_voice.dart';
import '../widgets/confirm_dialog.dart';
import '../widgets/transcript_row.dart';
import 'explorer_screen.dart';

String _cwdBasename(String? cwd) {
  if (cwd == null || cwd.isEmpty) return '…';
  final parts = cwd.split(RegExp(r'[/\\]'));
  for (var i = parts.length - 1; i >= 0; i--) {
    if (parts[i].isNotEmpty) return parts[i];
  }
  return cwd;
}

class RunScreen extends StatefulWidget {
  const RunScreen({
    super.key,
    required this.client,
    required this.runId,
    required this.title,
    this.harnesses = const [],
    this.taskId,
    this.cwd,
    this.speech,
  });

  final HostClient client;
  final String runId;
  final String title;
  final List<HarnessInfo> harnesses;
  final String? taskId;
  final String? cwd;

  /// Test seam. Production leaves this null and uses the device recognizer.
  final SpeechPort? speech;

  @override
  State<RunScreen> createState() => _RunScreenState();
}

class _RunScreenState extends State<RunScreen>
    with SingleTickerProviderStateMixin {
  final _composer = TextEditingController();

  /// The project this task belongs to — what the git writes act on.
  String? _projectId;
  final _transcript = Transcript();
  final _scroll = ScrollController();
  List<ComposerAttachment> _attachments = [];
  String? _attachNotice;

  bool _live = false;

  /// Cursor keep-alive between turns — session live, but Working / queue chrome must hide.
  bool _sessionIdle = false;
  bool _loading = true;
  bool _cancelling = false;
  bool _archiving = false;

  /// Files/Changes pane above the composer — not a pushed route, so the field stays.
  bool _explorerOpen = false;
  String _runId = '';
  String? _error;
  String? _taskId;
  String? _cwd;
  List<HarnessInfo> _harnesses = [];
  bool _requireApproval = true;

  /// Settings → send while a turn is live (`queue` | `steer`).
  String _sendWhileRunning = 'queue';
  late final ComposerDictation _dictation;

  /// Agent on the live run (prefer over composer selection for stop-asking).
  String? _runHarnessId;
  ComposerSelection _selection = const ComposerSelection();
  bool _planMode = false;
  String? _domainPreset;
  List<_SlashCommand> _commands = const [];
  StreamSubscription<Map<String, dynamic>>? _eventSub;
  bool _probeBusy = false;
  bool _probeAskedOnce = false;
  String? _probeError;

  TextRevealState _reveal = beginTextReveal('');
  String? _revealMessageId;
  Ticker? _ticker;
  Duration? _lastTick;

  @override
  void initState() {
    super.initState();
    _taskId = widget.taskId;
    _cwd = widget.cwd;
    _runId = widget.runId;
    _harnesses = List.of(widget.harnesses);
    _eventSub = widget.client.events.listen(_onEventFrame);
    _dictation = ComposerDictation(speech: widget.speech);
    _dictation.addListener(_onDictation);
    unawaited(_bootstrap());
  }

  void _onDictation() {
    if (mounted) setState(() {});
  }

  Future<void> _bootstrap() async {
    await _loadAgents();
    await _loadApprovalSetting();
    // Do not initialize speech here — that prompts for mic/speech before the
    // user taps the mic. Init runs from [_toggleVoice] on first use.
    if (_taskId != null) {
      try {
        final tasks = await widget.client.call('coder.listTasks', {});
        final list = tasks['tasks'];
        if (list is List) {
          for (final raw in list) {
            if (raw is! Map) continue;
            if (raw['id'] != _taskId) continue;
            _projectId = raw['projectId'] as String?;
            _selection = ComposerSelection(
              harnessId: raw['harness'] as String?,
              model: raw['model'] as String?,
              agentModeId: raw['agentModeId'] as String?,
              thinkingLevel: raw['thinkingLevel'] as String?,
            );
            _planMode = raw['planMode'] == true || raw['agentModeId'] == 'plan';
            final domain = raw['domainPreset'];
            _domainPreset = domain == 'mobile' || domain == 'webdev'
                ? domain as String
                : null;
            final cwd = raw['cwd'];
            if (cwd is String && cwd.isNotEmpty) _cwd = cwd;
            break;
          }
        }
      } catch (_) {}
    }
    await _loadHistory();
  }

  /// Every run of this task, oldest first, so a restart does not hide the earlier ones.
  Future<void> _loadHistory() async {
    final taskId = _taskId;
    if (taskId != null) {
      try {
        final listed =
            await widget.client.call('coder.listRuns', {'taskId': taskId});
        final runs = listed['runs'];
        if (runs is List && runs.isNotEmpty) {
          String? lastId;
          var lastLive = false;
          for (final raw in runs) {
            if (raw is! Map) continue;
            final id = raw['id'];
            if (id is! String || id.isEmpty) continue;
            _transcript.beginRun();
            final snap =
                await widget.client.call('coder.tailRun', {'runId': id});
            final events = snap['events'];
            if (events is List) {
              for (final event in events) {
                if (event is Map) _applyEvent(Map<String, dynamic>.from(event));
              }
            }
            lastId = id;
            lastLive = snap['live'] == true;
            final run = snap['run'];
            if (run is Map &&
                run['harness'] is String &&
                (run['harness'] as String).isNotEmpty) {
              _runHarnessId = run['harness'] as String;
            }
          }
          if (!mounted) return;
          if (lastId != null) {
            final id = lastId;
            setState(() {
              _runId = id;
              _live = lastLive;
              _loading = false;
              _error = null;
            });
            _syncReveal();
            _scrollToEnd();
            return;
          }
        }
      } catch (_) {
        // Fall through: one run is still worth opening, and a missing history must not lock the composer.
      }
    }
    await _loadTail();
  }

  Future<void> _loadTail() async {
    // No run yet (empty-task hero) — nothing to tail; composer starts the first run.
    if (_runId.isEmpty) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _live = false;
        _error = null;
      });
      return;
    }
    try {
      final snap = await widget.client.call('coder.tailRun', {
        'runId': _runId,
        if (_transcript.lastSeq > 0) 'sinceSeq': _transcript.lastSeq,
      });
      final events = snap['events'];
      if (events is List) {
        for (final raw in events) {
          if (raw is Map) _applyEvent(Map<String, dynamic>.from(raw));
        }
      }
      if (!mounted) return;
      setState(() {
        _live = snap['live'] == true;
        _loading = false;
        _error = null;
        if (_taskId == null && snap['taskId'] is String) {
          _taskId = snap['taskId'] as String;
        }
        final run = snap['run'];
        if (run is Map &&
            run['harness'] is String &&
            (run['harness'] as String).isNotEmpty) {
          _runHarnessId = run['harness'] as String;
        }
      });
      _syncReveal();
      _scrollToEnd();
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = _taskId == null
            ? context.l10n.runCouldNotOpen
            : context.l10n.runEarlierNotHere;
      });
    }
  }

  void _onEventFrame(Map<String, dynamic> frame) {
    final name = frame['event'];
    // Auto-Add / settings flips: refresh agents (modes) and the ask-before-risky switch.
    if (name == 'coder:state-changed') {
      unawaited(_loadAgents());
      unawaited(_loadApprovalSetting());
      return;
    }
    if (name != 'coder:run-event') return;
    final data = frame['data'];
    if (data is! Map) return;
    final event = Map<String, dynamic>.from(data);
    if (event['runId'] != _runId) return;
    _applyEvent(event);
    if (mounted) {
      setState(() {});
      _syncReveal();
      _scrollToEnd();
    }
  }

  /// Keep stop-asking in sync with Settings / other clients.
  Future<void> _loadApprovalSetting() async {
    try {
      final settings = await widget.client.call('coder.getSettings', {});
      final body = settings['settings'];
      if (body is Map && mounted) {
        setState(() {
          _requireApproval = body['requireApprovalForDestructive'] != false;
          final send = body['sendWhileRunning'];
          _sendWhileRunning = send == 'steer' ? 'steer' : 'queue';
        });
      }
    } catch (_) {}
  }

  /// Ask the selected agent what it offers (`coder.probeSessionOptions`).
  Future<void> _probeAgent({bool force = false}) async {
    final id = _selection.harnessId;
    if (id == null || id.isEmpty || _probeBusy) return;
    setState(() {
      _probeBusy = true;
      _probeError = null;
    });
    try {
      await widget.client.call('coder.probeSessionOptions', {
        'harness': id,
        if (force || _probeAskedOnce) 'force': true,
      });
      await _loadAgents();
      if (!mounted) return;
      setState(() {
        _probeAskedOnce = true;
        _probeBusy = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _probeBusy = false;
        _probeAskedOnce = true;
        _probeError = error.toString();
      });
    }
  }

  /// Shipped harnesses + added providers + ready catalogue recipes (with documented modes).
  Future<void> _loadAgents() async {
    try {
      final result = await widget.client.call('coder.listHarnesses', {});
      final list = result['harnesses'];
      var next = <HarnessInfo>[];
      if (list is List) {
        next = list
            .whereType<Map>()
            .map((e) => HarnessInfo.fromJson(Map<String, dynamic>.from(e)))
            .toList();
      }
      try {
        final providers = await widget.client.call('coder.listProviders', {});
        final added = providers['providers'];
        if (added is List) {
          final taken = next.map((h) => h.id).toSet();
          for (final raw in added.whereType<Map>()) {
            final h = HarnessInfo.fromJson(Map<String, dynamic>.from(raw));
            if (!h.ready || !taken.add(h.id)) continue;
            next.add(h);
          }
        }
      } catch (_) {}
      try {
        final catalog = await widget.client.call('coder.listCatalog', {});
        final entries = catalog['entries'];
        if (entries is List) {
          final taken = next.map((h) => h.id).toSet();
          for (final raw in entries.whereType<Map>()) {
            if (raw['builtIn'] == true) continue;
            final id = raw['id'] as String?;
            if (id == null || id.isEmpty || taken.contains(id)) continue;
            final mapped = Map<String, dynamic>.from(raw);
            mapped['label'] = raw['title'] ?? id;
            final h = HarnessInfo.fromJson(mapped);
            if (!h.ready) continue;
            taken.add(id);
            next.add(h);
          }
        }
      } catch (_) {}
      if (mounted) setState(() => _harnesses = next);
    } catch (_) {}
  }

  void _applyEvent(Map<String, dynamic> event) {
    if (event['kind'] == 'run.commands') {
      final raw = event['commands'];
      _commands = raw is List
          ? [
              for (final item in raw)
                if (item is Map && item['name'] is String)
                  _SlashCommand(
                    name: item['name'] as String,
                    description: (item['description'] as String?) ?? '',
                    argumentHint: item['argumentHint'] as String?,
                  ),
            ]
          : const [];
    }
    _transcript.apply(event);
    if (event['kind'] == 'run.status' && event['status'] == 'idle') {
      _sessionIdle = true;
    } else if (event['kind'] == 'run.status' &&
        (event['status'] == 'running' ||
            event['status'] == 'needs-attention')) {
      _sessionIdle = false;
    } else if (event['kind'] == 'run.tool' ||
        event['kind'] == 'run.output' ||
        event['kind'] == 'run.thought' ||
        event['kind'] == 'run.message') {
      _sessionIdle = false;
    }
    if (event['kind'] == 'run.ended') {
      _live = false;
      _sessionIdle = false;
      _stopTicker();
    }
  }

  List<_SlashCommand> get _commandMatches {
    final text = _composer.text;
    if (!text.startsWith('/') || text.contains(' ')) return const [];
    final query = text.substring(1).toLowerCase();
    return [
      for (final command in _commands)
        if (query.isEmpty || command.name.toLowerCase().startsWith(query))
          command,
    ];
  }

  void _syncReveal() {
    TranscriptEntry? lastAssistant;
    for (var i = _transcript.entries.length - 1; i >= 0; i--) {
      if (_transcript.entries[i].kind == 'assistant') {
        lastAssistant = _transcript.entries[i];
        break;
      }
    }
    if (lastAssistant == null || !_live) {
      _stopTicker();
      if (lastAssistant != null) {
        _reveal = beginTextReveal(lastAssistant.text);
        _revealMessageId = lastAssistant.id;
      }
      return;
    }
    if (_revealMessageId != lastAssistant.id) {
      _reveal = beginTextReveal(lastAssistant.text);
      _revealMessageId = lastAssistant.id;
    } else {
      _reveal = retargetTextReveal(_reveal, lastAssistant.text);
    }
    if (!isTextRevealSettled(_reveal)) {
      _startTicker();
    } else {
      _stopTicker();
    }
  }

  void _startTicker() {
    _ticker ??= createTicker((elapsed) {
      final previous = _lastTick;
      _lastTick = elapsed;
      final delta = previous == null
          ? textRevealFrameIntervalMs
          : (elapsed - previous).inMilliseconds.toDouble();
      if (delta < textRevealFrameIntervalMs) return;
      final next = advanceTextReveal(_reveal, delta);
      if (next.revealed != _reveal.revealed || next.target != _reveal.target) {
        setState(() => _reveal = next);
      }
      if (isTextRevealSettled(_reveal)) _stopTicker();
    })
      ..start();
  }

  void _stopTicker() {
    _ticker?.stop();
    _ticker?.dispose();
    _ticker = null;
    _lastTick = null;
    _reveal = completeTextReveal(_reveal);
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scroll.hasClients) return;
      // The list is reversed, so the latest row is offset 0. Follow only when the reader is
      // already there — a jump to maxScrollExtent would land on the oldest message.
      if (_scroll.offset > 80) return;
      _scroll.jumpTo(0);
    });
  }

  Future<void> _answer(
    String requestId, {
    String? optionId,
    List<String>? optionIds,
    String? text,
    bool stopAsking = false,
    String? stopAskingScope,
  }) async {
    final pending = _transcript.pendingApproval;
    final choiceId =
        optionIds != null && optionIds.isNotEmpty ? optionIds.first : optionId;
    if (pending != null &&
        choiceId != null &&
        isPlanReviewAsk(pending.question, pending.detail) &&
        isPlanReviewApproveChoice(
          choiceId,
          [
            for (final o in pending.options) (id: o.id, label: o.label),
          ],
        )) {
      // Clear Plan before the agent hears “implement”, so the next send is work.
      await _setPlanMode(false);
    }
    final params = <String, Object>{
      'runId': _runId,
      'requestId': requestId,
    };
    if (optionIds != null && optionIds.isNotEmpty) {
      params['optionId'] = optionIds.first;
      params['optionIds'] = optionIds;
    } else if (text != null && text.trim().isNotEmpty) {
      params['text'] = text.trim();
    } else if (optionId != null && optionId.isNotEmpty) {
      params['optionId'] = optionId;
    } else {
      return;
    }
    if (stopAsking) {
      params['stopAsking'] = true;
      params['stopAskingScope'] = stopAskingScope ?? 'machine';
    }
    try {
      await widget.client.call('coder.answerApproval', params);
      if (stopAsking &&
          (stopAskingScope ?? 'machine') == 'machine' &&
          mounted) {
        setState(() => _requireApproval = false);
      }
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.runCouldNotAnswer)),
      );
    }
  }

  Future<void> _applyAutonomyPreset(AutonomyPresetId preset) async {
    final harness = harnessById(_harnesses, _selection.harnessId);
    final deliverable = askingIsDeliverable(
      harnessId: harness?.id ?? _selection.harnessId,
    );
    if (preset == AutonomyPresetId.fullAccess && !deliverable) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.composerAutonomyUnavailable)),
      );
      return;
    }
    final requireApproval = preset != AutonomyPresetId.fullAccess;
    final previous = _requireApproval;
    setState(() => _requireApproval = requireApproval);
    try {
      await widget.client.call('coder.updateSettings', {
        'settings': {'requireApprovalForDestructive': requireApproval},
      });
    } catch (_) {
      if (mounted) setState(() => _requireApproval = previous);
      return;
    }
    final modes = [
      for (final mode in harness?.modes ?? const <AgentModeOption>[])
        (id: mode.id, unattended: mode.unattended),
    ];
    final modeId = modeIdForPreset(preset, modes);
    if (modeId != null) {
      final next = _selection.copyWith(agentModeId: modeId);
      setState(() => _selection = next);
      await _persistSelection(next);
      return;
    }
    if (preset == AutonomyPresetId.readOnly) {
      await _setPlanMode(true);
    } else if (preset == AutonomyPresetId.default_ && _planMode) {
      await _setPlanMode(false);
    }
  }

  String get _postureLabel {
    final l10n = context.l10n;
    final harness = harnessById(_harnesses, _selection.harnessId);
    var modeUnattended = false;
    final modeId = _selection.agentModeId;
    if (harness != null && modeId != null) {
      for (final mode in harness.modes) {
        if (mode.id == modeId && mode.unattended) modeUnattended = true;
      }
    }
    final deliverable = askingIsDeliverable(
      harnessId: harness?.id ?? _selection.harnessId,
    );
    final preset = activeAutonomyPreset(
      requireApproval: _requireApproval,
      modeUnattended: modeUnattended,
      modeReadOnly: modeLooksReadOnly(modeId) || _planMode,
      askingDeliverable: deliverable,
    );
    switch (preset) {
      case AutonomyPresetId.readOnly:
        return l10n.composerAutonomyReadOnly;
      case AutonomyPresetId.fullAccess:
        return l10n.composerAutonomyFullAccess;
      case AutonomyPresetId.default_:
        return l10n.composerAutonomyDefault;
    }
  }

  /// Returns false when the write failed — caller must not start a plan-first run.
  Future<bool> _setPlanMode(bool value) async {
    final taskId = _taskId;
    if (taskId == null) return false;
    final previous = _planMode;
    setState(() => _planMode = value);
    try {
      await widget.client.call('coder.updateTask', {
        'id': taskId,
        'planMode': value,
      });
      return true;
    } catch (_) {
      if (mounted) setState(() => _planMode = previous);
      return false;
    }
  }

  Future<void> _setDomainPreset(String? value) async {
    final taskId = _taskId;
    if (taskId == null) return;
    final previous = _domainPreset;
    setState(() => _domainPreset = value);
    try {
      await widget.client.call('coder.updateTask', {
        'id': taskId,
        'domainPreset': value ?? '',
      });
    } catch (_) {
      if (mounted) setState(() => _domainPreset = previous);
    }
  }

  TranscriptApproval _displayApproval(
      TranscriptApproval approval, AppLocalizations l10n) {
    if (!isPlanReviewAsk(approval.question, approval.detail)) return approval;
    final remapped = TranscriptApproval(
      requestId: approval.requestId,
      question: l10n.runPlanReviewQuestion,
      detail: approval.detail,
      selection: approval.selection,
      options: [
        for (var i = 0; i < approval.options.length; i++)
          TranscriptOption(
            id: approval.options[i].id,
            label: planReviewOptionLabel(
              approval.options[i].label,
              i,
              implement: l10n.runPlanReviewImplement,
              revise: l10n.runPlanReviewRevise,
            ),
            destructive: approval.options[i].destructive,
          ),
      ],
    );
    remapped.resolvedWith = approval.resolvedWith;
    remapped.resolvedWithIds = approval.resolvedWithIds;
    remapped.closed = approval.closed;
    return remapped;
  }

  bool get _canStopAsking {
    final id = _runHarnessId ?? _selection.harnessId;
    final harness = harnessById(_harnesses, id);
    // Desktop twin: policy, unattended-mode, or catalogue YOLO.
    return canStopAskingApprovals(
      harnessId: id,
      requireApproval: _requireApproval,
      catalogEntryId: harness?.catalogEntryId,
    );
  }

  /// Composer takeover when pending and the agent supports approvals — or when
  /// the catalogue has not answered yet. Explicit `approvals: false` keeps
  /// choices on the transcript card (desktop twin).
  bool get _takeoverActive {
    if (_transcript.pendingApproval == null) return false;
    final id = _runHarnessId ?? _selection.harnessId;
    final harness = harnessById(_harnesses, id);
    if (harness == null) return true;
    return harness.approvals;
  }

  Future<void> _persistSelection(ComposerSelection next) async {
    final leftEnvoy = _selection.harnessId == 'envoy-harness' &&
        next.harnessId != 'envoy-harness';
    setState(() {
      _selection = next;
      if (leftEnvoy) _domainPreset = null;
    });
    final taskId = _taskId;
    if (taskId == null) return;
    try {
      await widget.client.call('coder.updateTask', {
        'id': taskId,
        if (next.harnessId != null && next.harnessId!.isNotEmpty)
          'harness': next.harnessId,
        if (next.model != null) 'model': next.model,
        if (next.agentModeId != null) 'agentModeId': next.agentModeId,
        if (next.thinkingLevel != null)
          'thinkingLevel': next.thinkingLevel ?? '',
        // Daemon clears domainPreset on harness switch; send Off when leaving Envoy so the
        // phone state matches even if the switch patch path is skipped.
        if (leftEnvoy) 'domainPreset': '',
      });
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.runCouldNotUpdateTask)),
      );
    }
  }

  /// Any open approval blocks send — including when choices stay on the
  /// transcript card (`approvals: false`). Desktop: `disabled={approvalOpen}`.
  bool get _approvalOpen => _transcript.pendingApproval != null;

  bool get _canSend => composerSendable(
        approvalOpen: _approvalOpen,
        live: _live,
        hasTask: _taskId != null,
      );

  Future<void> _send() async {
    // Stop first so a still-partial phrase lands in the field before we read it.
    if (_dictation.listening) await _dictation.stop();
    if (!mounted) return;
    final turn = composeTurn(_composer.text, _attachments, context.l10n);
    if (turn.prompt.isEmpty || !_canSend) return;
    if (!_live &&
        shouldAutoPlanFirst(
          prompt: turn.prompt,
          attachmentCount: _attachments.length,
          planMode: _planMode,
          planCapable: planCapableHarness(_selection.harnessId),
          running: false,
        )) {
      // Large change → plan first automatically; ask only when the plan is ready.
      final ok = await _setPlanMode(true);
      if (!ok) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(context.l10n.runCouldNotUpdateTask)),
        );
        return;
      }
      await _dispatchSend(
        withPlanFirstFraming(turn.prompt),
        turn.images,
        echoText: turn.prompt,
      );
      return;
    }
    await _dispatchSend(turn.prompt, turn.images, echoText: turn.prompt);
  }

  Future<void> _dispatchSend(
    String prompt,
    List<Map<String, String>> images, {
    required String echoText,
  }) async {
    final previousText = _composer.text;
    final previousAttachments = List<ComposerAttachment>.of(_attachments);
    // Echo into the transcript before the wire answers — otherwise the composer
    // clears and the bubble only appears if/when `run.message` arrives.
    // Only Envoy / DeepSeek may steer; everyone else queues (desktop twin:
    // `followUpMustQueue`). Settings “steer” cannot bypass — daemon also gates.
    final harnessId = _runHarnessId ?? _selection.harnessId;
    final mode = !_live
        ? 'steer'
        : (followUpMustQueue(harnessId) ? 'queue' : _sendWhileRunning);
    _transcript.echoUser(echoText,
        delivered: mode == 'steer' ? 'steered' : 'queued');
    _composer.clear();
    setState(() {
      _attachments = [];
      _attachNotice = null;
    });
    _scrollToEnd();
    try {
      if (_live) {
        await widget.client.call(
          'coder.sendToRun',
          {
            'runId': _runId,
            'text': prompt,
            'mode': mode,
            if (images.isNotEmpty) 'images': images,
          },
          images.isEmpty
              ? const Duration(seconds: 15)
              : const Duration(seconds: 60),
        );
        return;
      }
      final taskId = _taskId;
      if (taskId == null) {
        _transcript.dropLocalEcho(echoText);
        if (mounted) setState(() {});
        return;
      }
      // Do **not** force `resume: true`. Desktop only resumes when the user
      // chooses Resume; mobile used to always ask, which calls `session/resume`
      // against envoy-harness. That method was missing on shipped builds, so
      // every follow-up from the phone failed immediately while a fresh start
      // from the desktop window worked. A later idle send opens a new session
      // (same as desktop without Resume). Live turns still use `coder.sendToRun`.
      final started = await widget.client.call(
        'coder.startRun',
        {
          'taskId': taskId,
          'prompt': prompt,
          if (echoText != prompt) 'displayPrompt': echoText,
          if (_selection.agentModeId != null)
            'agentModeId': _selection.agentModeId,
          if (_selection.model != null && _selection.model!.isNotEmpty)
            'model': _selection.model,
          if (_selection.thinkingLevel != null &&
              _selection.thinkingLevel!.isNotEmpty)
            'thinkingLevel': _selection.thinkingLevel,
          if (images.isNotEmpty) 'images': images,
        },
        images.isEmpty
            ? const Duration(seconds: 15)
            : const Duration(seconds: 60),
      );
      final run = started['run'];
      final id = run is Map ? run['id'] as String? : null;
      if (id == null || id.isEmpty) {
        throw StateError('The computer did not start a run.');
      }
      _transcript.beginRun();
      if (!mounted) return;
      final harness = run is Map ? run['harness'] as String? : null;
      setState(() {
        _runId = id;
        _live = true;
        _error = null;
        // Prefer the live run's harness immediately — don't wait for _loadTail.
        if (harness != null && harness.isNotEmpty) _runHarnessId = harness;
      });
      await _loadTail();
    } catch (_) {
      if (!mounted) return;
      _transcript.dropLocalEcho(echoText);
      _composer.text = previousText;
      setState(() => _attachments = previousAttachments);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.runCouldNotSend)),
      );
    }
  }

  Future<void> _attach(Future<List<IncomingFile>?> Function() pick) {
    return takeAttachments(
      current: _attachments,
      pick: pick,
      stillMounted: () => mounted,
      l10n: context.l10n,
      apply: (attachments, notice) {
        setState(() {
          _attachments = attachments;
          _attachNotice = notice;
        });
      },
    );
  }

  void _toggleExplorer() {
    final cwd = _cwd;
    if (!_explorerOpen && (cwd == null || cwd.isEmpty)) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.runNoFolder)),
      );
      return;
    }
    setState(() => _explorerOpen = !_explorerOpen);
  }

  Future<void> _cancel() async {
    if (!_live || _cancelling) return;
    setState(() => _cancelling = true);
    try {
      await widget.client.call('coder.cancelRun', {'runId': _runId});
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(context.l10n.runCouldNotStop)),
      );
    } finally {
      if (mounted) setState(() => _cancelling = false);
    }
  }

  /// Archive the task this screen is showing, then leave it.
  ///
  /// The screen has to own this rather than the list behind it: a task open here is still in the
  /// list, and taking it out from under the user's own screen is the "removing the task you are
  /// currently viewing" case. Archiving from here pops `true`, which is what tells the project list
  /// to drop the row — the user is never left reading a transcript for a task that is no longer
  /// listed. On a refusal the screen stays put with the reason, because navigating away from work
  /// that still exists would be the lie.
  ///
  /// "Archive", not "Remove"/"Delete": the only task operation the protocol has is
  /// `coder.archiveTask` (`packages/protocol/src/rpc.ts:2086`), which leaves the folder, the files
  /// and the transcript on the computer (`apps/desktop/src/daemon/store.ts:582-594`). See
  /// `project_list_screen.dart` for the full archive-vs-delete note.
  Future<void> _archiveTask() async {
    final taskId = _taskId;
    if (taskId == null || taskId.isEmpty || _archiving) return;

    final l10n = context.l10n;
    final confirmed = await showConfirmDialog(
      context,
      title: l10n.taskRemoveTitle(widget.title),
      message: l10n.taskRemoveMessage,
      confirmLabel: l10n.commonRemove,
      destructive: false,
    );
    if (!confirmed || !mounted) return;

    setState(() => _archiving = true);
    try {
      await widget.client
          .call('coder.archiveTask', {'id': taskId, 'archived': true});
    } catch (_) {
      if (!mounted) return;
      setState(() => _archiving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l10n.runCouldNotRemove)),
      );
      return;
    }
    if (!mounted) return;
    Navigator.of(context).pop(true);
  }

  Future<void> _toggleVoice() async {
    if (_dictation.busy || !_canSend) return;
    if (_dictation.listening) {
      await _dictation.stop();
      return;
    }
    final locale = Localizations.localeOf(context);
    final started = await _dictation.start(
      draft: _composer.text,
      languageCode: locale.languageCode,
      countryCode: locale.countryCode,
      onDraft: (text) {
        _composer.value = TextEditingValue(
          text: text,
          selection: TextSelection.collapsed(offset: text.length),
        );
      },
    );
    if (!mounted) return;
    if (started == DictationStart.started) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          started == DictationStart.unavailable
              ? context.l10n.runVoiceUnavailable
              : context.l10n.runVoiceFailed,
        ),
      ),
    );
  }

  @override
  void dispose() {
    unawaited(_eventSub?.cancel() ?? Future<void>.value());
    _dictation.removeListener(_onDictation);
    _dictation.dispose();
    _stopTicker();
    _composer.dispose();
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final colors = CoderTheme.of(context);
    final pendingApproval = _transcript.pendingApproval;
    final approvalOpen = _approvalOpen;
    final takeover = _takeoverActive;
    if (!_canSend && _dictation.listening) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && !_canSend && _dictation.listening) {
          unawaited(_dictation.stop());
        }
      });
    }
    final displayEntries = groupConsecutiveTools(_transcript.entries);
    final emptyChrome = emptyTranscriptChrome(
      bootstrapLoading: _loading,
      transcriptEmpty: displayEntries.isEmpty,
      runId: _runId,
    );
    final showEmptyHero = emptyChrome.showHero;
    final showTranscriptLoading = emptyChrome.showLoading;

    return PopScope(
      canPop: !_explorerOpen,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && _explorerOpen) setState(() => _explorerOpen = false);
      },
      child: Scaffold(
        appBar: AppBar(
          title: _explorerOpen
              ? Text(l10n.explorerTitle)
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(widget.title, overflow: TextOverflow.ellipsis),
                    Text(
                      _postureLabel,
                      key: const ValueKey('task-posture'),
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: colors.foreground,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
          leading: _explorerOpen
              ? IconButton(
                  tooltip: MaterialLocalizations.of(context).backButtonTooltip,
                  onPressed: () => setState(() => _explorerOpen = false),
                  icon: const Icon(Icons.arrow_back),
                )
              : null,
          actions: [
            if (_live && !_explorerOpen)
              TextButton(
                onPressed: _cancelling ? null : () => unawaited(_cancel()),
                child: Text(_cancelling ? l10n.runStopping : l10n.runStop),
              ),
            if (_live && !_explorerOpen)
              Padding(
                padding: const EdgeInsets.only(right: 12),
                child: Center(
                  child: Text(l10n.runLive,
                      style: TextStyle(
                          color: colors.statusDotRunning, fontSize: 12)),
                ),
              ),
            IconButton(
              tooltip: l10n.runToggleExplorer,
              onPressed: _toggleExplorer,
              isSelected: _explorerOpen,
              icon: Icon(_explorerOpen
                  ? Icons.view_sidebar
                  : Icons.view_sidebar_outlined),
            ),
            // Only when this run belongs to a task that exists in the list. A run opened without a
            // task id (an older daemon's snapshot) has nothing to archive, and showing the button
            // would offer an action that cannot be carried out.
            if (_taskId != null && _taskId!.isNotEmpty && !_explorerOpen)
              Semantics(
                label: l10n.runRemoveTask,
                button: true,
                child: IconButton(
                  tooltip: l10n.runRemoveTask,
                  onPressed:
                      _archiving ? null : () => unawaited(_archiveTask()),
                  icon: const Icon(Icons.archive_outlined),
                ),
              ),
          ],
        ),
        body: Column(
          children: [
            if (_error != null)
              Padding(
                padding: const EdgeInsets.all(16),
                child:
                    Text(_error!, style: TextStyle(color: colors.statusDanger)),
              ),
            if (_transcript.hasGap && !_explorerOpen)
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
                child: Text(
                  l10n.runHistoryGap,
                  style: TextStyle(color: colors.foregroundMuted, fontSize: 12),
                ),
              ),
            Expanded(
              child: _explorerOpen
                  ? ExplorerScreen(
                      rpc: (method, [params = const {}]) =>
                          widget.client.call(method, params),
                      root: _cwd!,
                      projectId: _projectId,
                      embedded: true,
                    )
                  : _loading
                      ? const Center(child: CircularProgressIndicator())
                      : showEmptyHero
                          ? _EmptyTaskHero(
                              colors: colors,
                              cwdLabel: _cwdBasename(_cwd),
                              onSuggestion: (text) {
                                _composer.value = TextEditingValue(
                                  text: text,
                                  selection: TextSelection.collapsed(
                                      offset: text.length),
                                );
                                setState(() {});
                              },
                            )
                          : showTranscriptLoading
                              ? Center(
                                  child: Text(
                                    l10n.runTranscriptLoading,
                                    style: TextStyle(
                                        color: colors.foregroundMuted),
                                  ),
                                )
                              : Builder(
                                  builder: (context) {
                                    final items = segmentTranscriptSteps(
                                      displayEntries,
                                      runLive: _live,
                                    );
                                    return ListView.builder(
                                      controller: _scroll,
                                      reverse: true,
                                      padding: const EdgeInsets.fromLTRB(
                                          12, 12, 12, 24),
                                      itemCount: items.length,
                                      itemBuilder: (context, index) {
                                        final item =
                                            items[items.length - 1 - index];
                                        if (item is TranscriptStepsItem) {
                                          return Padding(
                                            key: ValueKey(item.segment.id),
                                            padding: const EdgeInsets.only(
                                                bottom: 12),
                                            child: TranscriptStepsBlock(
                                              storageId: item.segment.id,
                                              entries: item.segment.entries,
                                              live: item.segment.live,
                                              colors: colors,
                                              counts: item.segment.counts,
                                              thoughtCount:
                                                  item.segment.thoughtCount,
                                            ),
                                          );
                                        }
                                        final entry =
                                            (item as TranscriptEntryItem).entry;
                                        final entryIndex =
                                            displayEntries.indexWhere(
                                          (e) =>
                                              identical(e, entry) ||
                                              e.id == entry.id,
                                        );
                                        final streaming = isStreamingAssistant(
                                          runLive: _live,
                                          displayEntries: displayEntries,
                                          entry: entry,
                                          entryIndex: entryIndex,
                                        );
                                        final display = streaming
                                            ? TranscriptEntry(
                                                kind: entry.kind,
                                                id: entry.id,
                                                text: visibleRevealedText(
                                                    _reveal),
                                                tone: entry.tone,
                                                callId: entry.callId,
                                                status: entry.status,
                                                delivered: entry.delivered,
                                                toolInput: entry.toolInput,
                                                toolOutput: entry.toolOutput,
                                                tools: entry.tools,
                                                toolKind: entry.toolKind,
                                                approval: entry.approval,
                                              )
                                            : entry;
                                        return Padding(
                                          key: ValueKey(
                                              '${entry.kind}-${entry.id}'),
                                          padding:
                                              const EdgeInsets.only(bottom: 12),
                                          child: TranscriptRow(
                                            entry: display,
                                            colors: colors,
                                            onAnswer: _answer,
                                            streaming: streaming,
                                            canStopAsking: _canStopAsking,
                                            actionsDeferred: takeover &&
                                                entry.kind == 'approval' &&
                                                entry.approval?.requestId ==
                                                    pendingApproval?.requestId,
                                          ),
                                        );
                                      },
                                    );
                                  },
                                ),
            ),
            // Composer stays mounted under takeover so a draft survives the pause
            // (desktop polish §1). Sticky approval body sits above the inert field.
            SafeArea(
              top: false,
              child: Material(
                color: colors.surface0,
                elevation: takeover ? 2 : 0,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (takeover && pendingApproval != null) ...[
                        ApprovalCard(
                          approval: _displayApproval(pendingApproval, l10n),
                          colors: colors,
                          onAnswer: _answer,
                          canStopAsking: _canStopAsking,
                        ),
                        const SizedBox(height: 8),
                      ],
                      if (!takeover && _harnesses.isNotEmpty) ...[
                        ComposerControls(
                          harnesses: _harnesses,
                          selection: _selection,
                          enabled: true,
                          onChanged: (next) =>
                              unawaited(_persistSelection(next)),
                          planMode: _planMode,
                          onTogglePlan: (value) =>
                              unawaited(_setPlanMode(value)),
                          domainPreset: _domainPreset,
                          onChooseDomainPreset: (value) =>
                              unawaited(_setDomainPreset(value)),
                          requireApproval: _requireApproval,
                          onChooseAutonomyPreset: (preset) =>
                              unawaited(_applyAutonomyPreset(preset)),
                          onProbeAgent: () => unawaited(_probeAgent()),
                          probeBusy: _probeBusy,
                          probeAskedOnce: _probeAskedOnce,
                        ),
                        if (_probeError != null) ...[
                          const SizedBox(height: 4),
                          Text(
                            _probeError!,
                            style: TextStyle(
                                color: colors.statusDanger, fontSize: 12),
                          ),
                        ],
                        const SizedBox(height: 8),
                      ],
                      if (_live && !_sessionIdle && !approvalOpen) ...[
                        Builder(
                          builder: (context) {
                            final items = segmentTranscriptSteps(
                              displayEntries,
                              runLive: true,
                            );
                            TranscriptStepsSegment? liveSteps;
                            for (final item in items.reversed) {
                              if (item is TranscriptStepsItem &&
                                  item.segment.live) {
                                liveSteps = item.segment;
                                break;
                              }
                            }
                            final stream = liveSteps == null
                                ? ''
                                : stepsLiveStreamText(liveSteps.entries);
                            final parts = workingPeekParts(stream);
                            final summary = parts.summary;
                            final peek = parts.tail;
                            final detail =
                                (summary != null && summary.isNotEmpty)
                                    ? summary
                                    : null;
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: Column(
                                key: const ValueKey(
                                  'composer-session-status-working',
                                ),
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    detail == null
                                        ? l10n.taskComposerSessionWorking
                                        : '${l10n.taskComposerSessionWorking} $detail',
                                    key: const ValueKey(
                                      'composer-working-peek-summary',
                                    ),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      color: colors.foreground,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  if (peek.isNotEmpty) ...[
                                    const SizedBox(height: 2),
                                    Text(
                                      peek,
                                      maxLines: 3,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        color: colors.foregroundMuted,
                                        fontSize: 12,
                                      ),
                                    ),
                                  ],
                                  const SizedBox(height: 4),
                                  Text(
                                    followUpMustQueue(
                                      _runHarnessId ?? _selection.harnessId,
                                    )
                                        ? l10n.runComposerQueueStatus
                                        : l10n.runComposerQueueStatusSteer,
                                    style: TextStyle(
                                      color: colors.foregroundMuted,
                                      fontSize: 11,
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                      ],
                      if (_live && _sessionIdle && !approvalOpen)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Semantics(
                            liveRegion: true,
                            label: l10n.taskComposerSessionReady,
                            child: Text(
                              l10n.taskComposerSessionReady,
                              key: const ValueKey(
                                'composer-session-status-ready',
                              ),
                              style: TextStyle(
                                color: colors.foregroundMuted,
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      if (_dictation.listening)
                        ComposerVoiceBanner(
                          onCancel: () => unawaited(_dictation.cancel()),
                        ),
                      if (!takeover &&
                          !approvalOpen &&
                          _commandMatches.isNotEmpty)
                        ..._commandMatches.map(
                          (command) => ListTile(
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            title: Text(
                              '/${command.name}${command.argumentHint == null ? '' : ' ${command.argumentHint}'}',
                            ),
                            subtitle: command.description.isEmpty
                                ? null
                                : Text(command.description),
                            onTap: () {
                              final next = '/${command.name} ';
                              _composer.value = TextEditingValue(
                                text: next,
                                selection: TextSelection.collapsed(
                                    offset: next.length),
                              );
                              setState(() {});
                            },
                          ),
                        ),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          AttachMenuButton(
                            enabled: _canSend,
                            onImage: () =>
                                unawaited(_attach(pickGalleryImages)),
                            onPaste: () =>
                                unawaited(_attach(pasteClipboardImage)),
                            onFile: () => unawaited(_attach(pickDocuments)),
                          ),
                          ComposerVoiceButton(
                            listening: _dictation.listening,
                            enabled: _canSend && !_dictation.busy,
                            onPressed: () => unawaited(_toggleVoice()),
                          ),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                if (!approvalOpen)
                                  AttachmentTray(
                                    attachments: _attachments,
                                    notice: _attachNotice,
                                    onRemove: (id) => setState(() {
                                      _attachments = [
                                        for (final attachment in _attachments)
                                          if (attachment.id != id) attachment,
                                      ];
                                      _attachNotice = null;
                                    }),
                                  ),
                                TextField(
                                  controller: _composer,
                                  enabled: _canSend && !_dictation.listening,
                                  minLines: 1,
                                  maxLines: 4,
                                  decoration: InputDecoration(
                                    hintText: approvalOpen
                                        ? l10n.runPlaceholderAnswer
                                        : _live
                                            ? l10n.runPlaceholderFollowUp
                                            : l10n.runPlaceholderContinue,
                                    border: const OutlineInputBorder(),
                                    isDense: true,
                                  ),
                                  onChanged: (_) => setState(() {}),
                                  onSubmitted: (_) => unawaited(_send()),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          IconButton.filled(
                            onPressed: _canSend &&
                                    canSendComposer(
                                        _composer.text, _attachments)
                                ? () => unawaited(_send())
                                : null,
                            icon: const Icon(Icons.send),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EmptyTaskHero extends StatelessWidget {
  const _EmptyTaskHero({
    required this.colors,
    required this.cwdLabel,
    required this.onSuggestion,
  });

  final CoderColors colors;
  final String cwdLabel;
  final void Function(String text) onSuggestion;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final suggestions = [
      l10n.runEmptySuggestionOne,
      l10n.runEmptySuggestionTwo,
      l10n.runEmptySuggestionThree,
    ];
    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 48, 24, 24),
      children: [
        Text(
          l10n.runEmptyTitle,
          style: Theme.of(context)
              .textTheme
              .titleLarge
              ?.copyWith(color: colors.foreground),
        ),
        const SizedBox(height: 8),
        Text(
          l10n.runEmptyBody(cwdLabel),
          style: TextStyle(color: colors.foregroundMuted, height: 1.4),
        ),
        const SizedBox(height: 24),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final suggestion in suggestions)
              ActionChip(
                label: Text(suggestion),
                onPressed: () => onSuggestion(suggestion),
              ),
          ],
        ),
      ],
    );
  }
}

class _SlashCommand {
  const _SlashCommand(
      {required this.name, required this.description, this.argumentHint});

  final String name;
  final String description;
  final String? argumentHint;
}
