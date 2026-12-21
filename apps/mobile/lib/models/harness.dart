/// Agents as `coder.listHarnesses` returns them — enough for pickers on the phone.
library;

class HarnessInfo {
  const HarnessInfo({
    required this.id,
    required this.label,
    required this.modesKind,
    required this.modes,
    required this.modelsKind,
    required this.modelOptions,
    required this.thinkingKind,
    required this.thinkingOptions,
    required this.agentModeApplicable,
    required this.modelApplicable,
    required this.thinkingApplicable,
    required this.approvalPolicy,
    required this.approvals,
    required this.approvalsKnown,
    required this.ready,
    this.catalogEntryId,
  });

  final String id;
  final String label;
  /// `listed` | `session` | `none` | `unknown` — same honesty as thinking.
  final String modesKind;
  /// Non-empty only when [modesKind] is `listed`.
  final List<AgentModeOption> modes;
  /// `listed` | `free-text` | `none` | `unknown`
  final String modelsKind;
  final List<AgentModelOption> modelOptions;
  /// `listed` | `session` | `none` | `unknown`
  final String thinkingKind;
  final List<AgentThinkingOption> thinkingOptions;
  final bool agentModeApplicable;
  final bool modelApplicable;
  final bool thinkingApplicable;
  /// Can EnvoyDev flip "Ask before risky steps" for this agent?
  final bool approvalPolicy;
  /// Agent publishes `capabilities.approvals` (composer takeover).
  final bool approvals;
  /// True when the catalogue included an `approvals` capability bit.
  final bool approvalsKnown;
  final bool ready;
  /// Catalogue recipe this provider was added from (Gemini, Qwen, …).
  final String? catalogEntryId;

  factory HarnessInfo.fromJson(Map<String, dynamic> json) {
    final caps = json['capabilities'];
    final modesRaw = json['modes'];
    final models = json['models'];
    final thinking = json['thinking'];
    final availability = json['availability'];

    var modesKind = 'unknown';
    final modes = <AgentModeOption>[];
    // Current wire: `AgentModes` `{ kind, options, source }`. Legacy daemon: a bare array.
    List<dynamic> modeRows = const <dynamic>[];
    if (modesRaw is Map) {
      modesKind = (modesRaw['kind'] as String?) ?? 'unknown';
      final options = modesRaw['options'];
      if (options is List) modeRows = options;
    } else if (modesRaw is List) {
      modesKind = modesRaw.isEmpty ? 'none' : 'listed';
      modeRows = modesRaw;
    }
    if (modesKind == 'listed') {
      for (final raw in modeRows) {
        if (raw is! Map) continue;
        final id = raw['id'] as String?;
        if (id == null || id.isEmpty) continue;
        modes.add(AgentModeOption(
          id: id,
          label: (raw['label'] as String?) ?? id,
          description: raw['description'] as String?,
          unattended: raw['unattended'] == true,
        ));
      }
    }

    var modelsKind = 'unknown';
    final modelOptions = <AgentModelOption>[];
    if (models is Map) {
      modelsKind = (models['kind'] as String?) ?? 'unknown';
      final options = models['options'];
      if (options is List) {
        for (final raw in options) {
          if (raw is! Map) continue;
          final id = raw['id'] as String?;
          if (id == null || id.isEmpty) continue;
          modelOptions.add(AgentModelOption(
            id: id,
            label: (raw['label'] as String?) ?? id,
          ));
        }
      }
    }

    var thinkingKind = 'unknown';
    final thinkingOptions = <AgentThinkingOption>[];
    if (thinking is Map) {
      thinkingKind = (thinking['kind'] as String?) ?? 'unknown';
      final options = thinking['options'];
      if (options is List) {
        for (final raw in options) {
          if (raw is! Map) continue;
          final value = (raw['value'] as String?) ?? (raw['id'] as String?);
          if (value == null || value.isEmpty) continue;
          thinkingOptions.add(AgentThinkingOption(
            value: value,
            label: (raw['label'] as String?) ?? value,
          ));
        }
      }
    }

    final ready = availability is Map
        ? availability['state'] == 'ready'
        : json['available'] == true;

    final approvalsKnown = caps is Map && caps.containsKey('approvals');
    final catalogEntryId = json['catalogEntryId'] as String?;
    return HarnessInfo(
      id: (json['id'] as String?) ?? '',
      label: (json['label'] as String?) ?? (json['id'] as String?) ?? 'agent',
      modesKind: modesKind,
      modes: modes,
      modelsKind: modelsKind,
      modelOptions: modelOptions,
      thinkingKind: thinkingKind,
      thinkingOptions: thinkingOptions,
      // Shipped harnesses nest flags under `capabilities`; catalogue providers put
      // `agentMode` / `canSetModel` / `canSetThinking` at the top level after Ask / a run.
      agentModeApplicable:
          (caps is Map && caps['agentMode'] == true) || json['agentMode'] == true,
      modelApplicable:
          (caps is Map && caps['model'] == true) || json['canSetModel'] == true,
      thinkingApplicable:
          (caps is Map && caps['thinking'] == true) || json['canSetThinking'] == true,
      approvalPolicy: caps is Map && caps['approvalPolicy'] == true,
      // Unknown → treat as true so a pending event can still take over (desktop twin).
      // `approvalsKnown` is only true when `caps` is a map, so the second operand is already a map.
      approvals: !approvalsKnown || caps['approvals'] == true,
      approvalsKnown: approvalsKnown,
      ready: ready,
      catalogEntryId: catalogEntryId != null && catalogEntryId.isNotEmpty
          ? catalogEntryId
          : null,
    );
  }

  String get badge {
    if (label.length <= 12) return label;
    final parts = id.split('-');
    if (parts.isNotEmpty && parts.first.isNotEmpty) {
      return parts.first[0].toUpperCase() + parts.first.substring(1);
    }
    return label;
  }

  /// Desktop twin of `publishesOnlyInSession`: Ask can learn modes / models / thinking.
  bool get needsSessionProbe {
    if (!ready) return false;
    if (modesKind == 'session') return true;
    if (thinkingKind == 'session') return true;
    if (modelsKind == 'free-text') return true;
    // Unobserved provider: neither fact arrived yet (wire omits both until Ask / a run).
    if (modelsKind == 'unknown' && thinkingKind == 'unknown') return true;
    return false;
  }
}

class AgentModeOption {
  const AgentModeOption({
    required this.id,
    required this.label,
    this.description,
    this.unattended = false,
  });
  final String id;
  final String label;
  final String? description;
  final bool unattended;
}

class AgentModelOption {
  const AgentModelOption({required this.id, required this.label});
  final String id;
  final String label;
}

class AgentThinkingOption {
  const AgentThinkingOption({required this.value, required this.label});
  final String value;
  final String label;
}

/// Agents a user may pick on the phone: installed, added, and ready. Nothing else.
List<HarnessInfo> offeredHarnesses(List<HarnessInfo> all) {
  return all.where((h) => h.ready && h.id.isNotEmpty).toList();
}

HarnessInfo? harnessById(List<HarnessInfo> all, String? id) {
  if (id == null || id.isEmpty) return null;
  for (final h in all) {
    if (h.id == id) return h;
  }
  return null;
}
