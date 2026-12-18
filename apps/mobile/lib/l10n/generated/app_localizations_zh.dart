// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Chinese (`zh`).
class AppLocalizationsZh extends AppLocalizations {
  AppLocalizationsZh([String locale = 'zh']) : super(locale);

  @override
  String get appName => 'EnvoyDev';

  @override
  String get commonAdd => '添加';

  @override
  String get commonCancel => '取消';

  @override
  String get commonClear => '清除';

  @override
  String get commonConfirm => '确认';

  @override
  String get commonContinue => '继续';

  @override
  String get commonNone => '无';

  @override
  String get commonNotSet => '未设置';

  @override
  String get commonOk => '确定';

  @override
  String get commonRemove => '移除';

  @override
  String get commonRename => '重命名';

  @override
  String get commonSave => '保存';

  @override
  String get commonSaving => '正在保存…';

  @override
  String get connectionStateConnected => '已连接';

  @override
  String get connectionStateConnecting => '正在连接';

  @override
  String get connectionStateReconnecting => '正在重新连接——你的任务仍在运行';

  @override
  String get connectionStateFailed => '不可达';

  @override
  String get connectionStateIdle => '尚未连接';

  @override
  String get connectionsTitle => '连接';

  @override
  String connectionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count 台电脑',
      one: '1 台电脑',
    );
    return '$_temp0';
  }

  @override
  String get connectionsAddHost => '添加主机';

  @override
  String get connectionsAddHostSubtitle => '扫描二维码，或输入地址';

  @override
  String get connectionsEmpty => '还没有配对电脑。';

  @override
  String get connectionsPairingRefused => '这台电脑拒绝了此手机的配对';

  @override
  String connectionsPairingRefusedDetail(Object name) {
    return '请与 $name 重新配对。这台电脑不再接受此手机的配对。';
  }

  @override
  String get connectionsPairingRePair => '重新配对';

  @override
  String connectionsCurrent(String name) {
    return '$name · 当前';
  }

  @override
  String connectionsRowDetail(String endpoint, String state) {
    return '$endpoint（$state）';
  }

  @override
  String connectionsRowDetailVia(String endpoint, String state, String route) {
    return '$endpoint（$state）· 经 $route';
  }

  @override
  String get connectionsRenameTitle => '重命名连接';

  @override
  String get connectionsRenameField => '连接名称';

  @override
  String get connectionsRenameEmpty => '请输入这个连接的名称。';

  @override
  String connectionsForgetTitle(String name) {
    return '忘掉 $name？';
  }

  @override
  String get connectionsForgetMessage =>
      '这台手机会停止连接那台电脑，并忘掉它的配对。那里已在运行的任务会继续运行。';

  @override
  String get connectionsForgetConfirm => '删除';

  @override
  String connectionsMenuAria(String name) {
    return '$name 的操作';
  }

  @override
  String get connectionsMenuForget => '忘掉主机';

  @override
  String get connectionsShareLink => '分享配对链接';

  @override
  String get connectionsShareDirect => '分享主机:端口与令牌';

  @override
  String get connectionsShareSsh => '分享 SSH 连接';

  @override
  String get connectionsShareSubtitle => '供无法在家中电脑上生成配对码的笔记本使用';

  @override
  String get connectionsShareCopied => '已复制连接信息 — 在笔记本的「配对主机」中粘贴';

  @override
  String get hostScanQr => '扫描二维码';

  @override
  String get hostScanQrSubtitle => '用电脑上的配对码配对';

  @override
  String get hostPasteLink => '粘贴链接';

  @override
  String get hostPasteLinkSubtitle => '粘贴 EnvoyDev 的配对链接';

  @override
  String get hostPasteLinkTitle => '粘贴配对链接';

  @override
  String get hostPasteLinkHint => 'envoy://pair?…';

  @override
  String get hostDirectTcp => '直连 TCP';

  @override
  String get hostDirectTcpSubtitle => '主机、端口和可选令牌';

  @override
  String get hostRemoteSsh => '远程 SSH';

  @override
  String get hostRemoteSshSubtitle => '通过 SSH 跳板访问服务';

  @override
  String get hostFieldHostPort => '主机:端口';

  @override
  String get hostFieldToken => '令牌（已配对时可留空）';

  @override
  String get hostFieldTokenHelper => '只保留在这台手机上——不会显示在列表中。';

  @override
  String get hostFieldLabel => '标签（可选）';

  @override
  String get hostFieldSshHost => 'SSH 主机';

  @override
  String get hostFieldUser => '用户';

  @override
  String get hostFieldSshPort => 'SSH 端口';

  @override
  String get hostFieldPassword => '密码';

  @override
  String get hostFieldDaemon => '远端服务（host:port）';

  @override
  String get hostFieldDaemonHelper => '该机器上通常是 127.0.0.1:4770';

  @override
  String get hostFieldPairingToken => '配对令牌（SSH 下可留空）';

  @override
  String get hostFieldPairingTokenHelper => '隧道以该机器自身的身份到达，因此受信任';

  @override
  String get hostRefusedTitle => '未能添加机器';

  @override
  String get hostScanTitle => '扫描配对码';

  @override
  String get hostScanHint => '把摄像头对准电脑上的二维码。';

  @override
  String get hostNoHostsTitle => '还没有配对电脑';

  @override
  String get hostNoHostsBody =>
      '在电脑上打开 EnvoyDev，选择“配对手机”，然后扫描配对码。无论手机是否连接，你的智能体都会继续运行。';

  @override
  String get errorPairingEmpty => '那个配对码是空的。';

  @override
  String get errorPairingMalformed => '这看起来不是配对码。';

  @override
  String get errorPairingUnreadable => '无法读取那个配对码。请在电脑上重新显示一次。';

  @override
  String get errorPairingAddress => '那个配对码里有本应用读不了的地址。';

  @override
  String get errorPairingOtherApp => '那个码属于另一个应用。';

  @override
  String get errorAddHostNotHostPort =>
      '这不是主机和端口。请写成“machine:4770”——地址，加上服务监听的端口。';

  @override
  String get errorAddHostNeedsToken =>
      'EnvoyDev 会拒绝不在这台机器本身上的人，所以这条路径需要配对链接里的令牌。请用“扫描二维码”或“粘贴链接”，或者把令牌也粘贴到这里。';

  @override
  String get errorAddHostSshHost => '隧道要经过哪台机器？请输入它的 SSH 主机。';

  @override
  String get errorAddHostSshPort => 'SSH 端口必须是 1 到 65535 之间的数字。默认是 22。';

  @override
  String get errorAddHostDaemon =>
      '那台机器上的服务写作“host:port”。请写成“127.0.0.1:4770”——几乎所有机器都是这个，而且它是从该机器自身看到的地址。';

  @override
  String get pairingNameTitle => '给这个连接命名';

  @override
  String get pairingNameField => '连接名称';

  @override
  String get pairingNameHelper => '显示在连接列表中——地址也会保留。';

  @override
  String nameTooLong(int count) {
    return '请控制在 $count 个字符以内。';
  }

  @override
  String get settingsTitle => '设置';

  @override
  String get settingsLoadFailed => '无法加载设置。';

  @override
  String get settingsSaveFailed => '无法保存设置。';

  @override
  String get settingsSaveNoModel => '设置已保存。要保存 LLM 设置，请输入模型。';

  @override
  String get settingsSavedOnComputer => '设置已保存在电脑上。';

  @override
  String get settingsSavedLlmFailed => '设置已保存，但 LLM 设置没有保存。';

  @override
  String get settingsComputerHeading => '在这台电脑上';

  @override
  String get settingsComputerDetail => '这些设置保存在已配对的机器上，手机只负责修改。';

  @override
  String get settingsPairingHeading => '配对';

  @override
  String settingsPairingPairedWith(Object name) {
    return '此手机已与 $name 配对。';
  }

  @override
  String get settingsPairingNotPaired => '此手机没有与那台电脑的配对。扫描电脑上的代码以重新配对。';

  @override
  String get settingsPairingUnavailable => '此手机无法读取已保存的配对。';

  @override
  String get settingsPairingNotReached => '此手机尚未连接。';

  @override
  String get settingsPairingJustNow => '刚刚连接';

  @override
  String get settingsPairingPhoneClock => '记录在此手机上，使用此手机的时钟。';

  @override
  String get settingsPairingLastSeenRecent => '刚刚连接。记录在此手机上，使用此手机的时钟。';

  @override
  String settingsPairingLastSeenOn(Object date) {
    return '上次连接：$date。记录在此手机上，使用此手机的时钟。';
  }

  @override
  String get settingsApprovals => '执行有风险的步骤前先询问';

  @override
  String get settingsApprovalsDetail => '开：有风险的步骤先问。关：本机不再询问。';

  @override
  String settingsApprovalsReaches(String agent) {
    return '每次运行都会作为 $agent 自己的策略交给它，因此询问发生在真正干活的地方。';
  }

  @override
  String settingsApprovalsReachesMode(String agent, String mode) {
    return '关闭时，$agent 会以「$mode」启动，从而不再停下询问。开启时保留你为任务选择的模式。';
  }

  @override
  String settingsApprovalsReachesLaunch(String agent) {
    return '关闭时，$agent 会以强制允许启动，从而不再停下询问。开启时保留其通常的权限提示。进行中的运行会在本轮内自动放行；下一轮起使用强制允许。';
  }

  @override
  String settingsApprovalsReachesSession(String agent) {
    return '关闭时，EnvoyDev 会在本轮运行中自动放行 $agent 的权限询问（允许一次 / 始终允许）。开启时保留其通常询问。$agent 没有可单独设置的 YOLO 模式。';
  }

  @override
  String settingsApprovalsReachesApproval(String agent, String mode) {
    return '关闭时，$agent 会以「$mode」启动，从而不再停下询问。开启时保留其通常审批模式。进行中的运行会在本轮内自动放行；下一轮起使用 yolo。';
  }

  @override
  String settingsApprovalsUnsupported(String agent) {
    return 'EnvoyDev 无法为 $agent 更改这一项：它没有办法接收这项设置，会按自己的方式询问。请选择一个 EnvoyDev 能把策略或无人值守模式交给它的智能体，或者直接回答 $agent 自己的询问。';
  }

  @override
  String settingsApprovalsUnknown(String agent) {
    return 'EnvoyDev 还不知道 $agent 接受什么，因此这一项保持关闭，而不是存下一个没人读取的选择。';
  }

  @override
  String get settingsTranscripts => '任务结束后保留对话记录';

  @override
  String get settingsSendWhileRunning => 'Send while the agent is working';

  @override
  String get settingsSendWhileRunningDetail =>
      'Queue waits for the current reply. Steer stops it and sends yours instead.';

  @override
  String get settingsSendWhileRunningQueue => 'Queue';

  @override
  String get settingsSendWhileRunningSteer => 'Steer';

  @override
  String get settingsGuardian => 'Permission reviewer';

  @override
  String get settingsGuardianDetail =>
      'Guardian auto-allows clear read/search permission cards. Edits and commands still ask you.';

  @override
  String get settingsGuardianUser => 'Always ask me';

  @override
  String get settingsGuardianGuardian => 'Guardian';

  @override
  String get runVoiceStart => '开始听写';

  @override
  String get runVoiceStop => '停止听写';

  @override
  String get runVoiceUnavailable => '无法使用听写。请检查系统设置中 EnvoyDev 的麦克风与语音识别权限。';

  @override
  String get settingsLanguage => '语言';

  @override
  String get settingsLanguageSystem => '跟随本机';

  @override
  String get settingsDefaultAgent => '新任务默认使用的智能体';

  @override
  String get settingsLlmHeading => 'LLM';

  @override
  String get settingsLlmDetail => 'Envoy Harness 的基址、模型和 API 密钥。';

  @override
  String get settingsBaseUrl => '基址 URL';

  @override
  String get settingsBaseUrlHint => '可选——留空则使用提供商的默认地址';

  @override
  String get settingsModel => '模型';

  @override
  String get settingsModelHint => 'gpt-4o or anthropic/claude-sonnet-4-5';

  @override
  String get settingsApiKeySaved => 'API 密钥已保存在本机。';

  @override
  String get settingsApiKey => 'API 密钥';

  @override
  String get settingsApiKeyHint => '粘贴新密钥以替换已保存的密钥';

  @override
  String get settingsLanguageDaemonFailed => '手机已改用这种语言，但无法更新电脑。';

  @override
  String get networkTitle => '网络状态';

  @override
  String get networkCheckAgain => '重新检查';

  @override
  String get networkCopyReport => '复制报告';

  @override
  String get networkCopied => '网络报告已复制——把它粘贴到问题报告里。';

  @override
  String get networkTokenNote => '配对令牌不会显示在这里——它是凭据。';

  @override
  String get networkComputer => '电脑';

  @override
  String get networkActiveRoute => '当前路径';

  @override
  String get networkApp => '应用';

  @override
  String get networkPairingHeading => '配对带来的信息';

  @override
  String get networkDesktopPeerId => '电脑对等节点 ID';

  @override
  String get networkDialablePeers => '可拨号的对等节点地址';

  @override
  String get networkPairingMissing =>
      '点对点路径两者都需要，所以这台主机一项也没有。在电脑开始携带这些字段之前完成的配对两者都没有——手机只剩直连地址和中继。';

  @override
  String get networkLadderHeading => '这台电脑是如何被尝试的';

  @override
  String get networkLadderNoCandidatesYet => '还没有候选——尚未为这台电脑拨过号。';

  @override
  String get networkLadderNoCandidates => '这一轮没有产生候选：拨号压力下遍历被暂缓，或者配对里根本没有地址。';

  @override
  String networkLadderLimit(int limit, int waiting, int total) {
    return '这一轮最多拨号 $limit 个：$total 个中有 $waiting 个留到下一轮。';
  }

  @override
  String get networkAttemptConnected => '已连接';

  @override
  String get networkAttemptFailed => '失败';

  @override
  String get networkAttemptNoAnswer => '无应答';

  @override
  String get networkAttemptDialling => '正在拨号';

  @override
  String get networkAttemptNotTried => '未尝试';

  @override
  String get networkAttemptPlanned => '已计划';

  @override
  String get networkLastRequestHeading => '最后一次发往电脑的请求';

  @override
  String get networkNothingAsked => '应用启动以来还没有发起过任何请求。';

  @override
  String get networkMethod => '方法';

  @override
  String get networkOutcome => '结果';

  @override
  String get networkAnswered => '已应答';

  @override
  String get networkTook => '耗时';

  @override
  String get networkLastWalk => '上次遍历';

  @override
  String get networkPhoneNodeHeading => '这台手机的 libp2p 节点';

  @override
  String get networkNodeNotStarted =>
      '未启动——本次启动还没有拨号过任何点对点路径。它会在第一次这样的拨号时启动，而查看此界面并不会启动它。';

  @override
  String get networkPeerId => '对等节点 ID';

  @override
  String get networkStarting => '正在启动';

  @override
  String get networkRelayDialling => '中继拨号';

  @override
  String get networkEnabled => '已启用';

  @override
  String get networkDisabled => '已禁用';

  @override
  String get networkRelayReservation => '中继预留';

  @override
  String get networkConnectedPeers => '已连接的对等节点';

  @override
  String get networkConnectedPeersUnavailable => '不可用——共享节点没有提供连接视图';

  @override
  String get networkLanPeers => '看到的局域网对等节点';

  @override
  String get networkMdns => 'mDNS';

  @override
  String get networkActive => '活跃';

  @override
  String get networkInactive => '不活跃';

  @override
  String get networkRegisteredProtocols => '已注册的协议';

  @override
  String get networkHostGeneration => '主机代次';

  @override
  String get networkDesktopMeshHeading => '电脑对自己的说明';

  @override
  String get networkNotAsked =>
      '尚未询问。点“重新检查”会向电脑询问它自己的 mesh 状态——这正是“这台手机连不上”与“它没有任何可连的东西”之间的区别。';

  @override
  String networkNoUsableAnswer(String reason) {
    return '没有可用的答复：$reason';
  }

  @override
  String get networkUnreadable => '无法读取';

  @override
  String get networkState => '状态';

  @override
  String get networkItsPeerId => '它的对等节点 ID';

  @override
  String get networkItsDialable => '它的可拨号地址';

  @override
  String get networkItsRelayHints => '它的中继提示';

  @override
  String get networkPeersConnected => '它已连接的对等节点';

  @override
  String get networkItsReason => '它的原因';

  @override
  String get explorerTitle => '资源管理器';

  @override
  String get explorerFiles => '文件';

  @override
  String get explorerChanges => '更改';

  @override
  String get explorerFolderEmpty => '这个文件夹是空的。';

  @override
  String get explorerCouldNotList => '无法列出这个文件夹。';

  @override
  String get explorerNotRepo => '这个文件夹不是 Git 仓库。';

  @override
  String get explorerNoChanges => '这个文件夹没有更改。';

  @override
  String get explorerCommitMessage => '提交说明';

  @override
  String get explorerCommitCta => '提交';

  @override
  String get explorerCommitStageAll => '全部暂存';

  @override
  String explorerCommitDone(String sha) {
    return '已提交 $sha。';
  }

  @override
  String explorerStage(String path) {
    return '暂存 $path';
  }

  @override
  String explorerUnstage(String path) {
    return '取消暂存 $path';
  }

  @override
  String get explorerCouldNotRead => '无法读取更改。';

  @override
  String get explorerKindAdded => '新增';

  @override
  String get explorerKindModified => '已修改';

  @override
  String get explorerKindDeleted => '已删除';

  @override
  String get explorerKindRenamed => '已重命名';

  @override
  String get explorerKindNew => '新文件';

  @override
  String get explorerKindConflict => '冲突';

  @override
  String get folderTitle => '选择项目文件夹';

  @override
  String get folderUseThisFolder => '使用这个文件夹';

  @override
  String get folderComputer => '电脑';

  @override
  String get folderDrives => '驱动器';

  @override
  String get folderHome => '主目录';

  @override
  String get folderParent => '上级文件夹';

  @override
  String get folderEmpty => '这里没有子文件夹';

  @override
  String get runStop => '停止';

  @override
  String get runStopping => '正在停止…';

  @override
  String get runLive => '运行中';

  @override
  String get runToggleExplorer => '切换资源管理器侧栏';

  @override
  String get runCouldNotAnswer => '无法发送那个答复。请重试。';

  @override
  String get runCouldNotUpdateTask => '无法更新电脑上的任务。';

  @override
  String get runCouldNotSend => '无法发送。请重试。';

  @override
  String get runCouldNotStop => '无法停止这次运行。请重试。';

  @override
  String get runNoFolder => '这个任务还没有文件夹。';

  @override
  String get runCouldNotOpen => '无法打开这次运行。';

  @override
  String get runEarlierNotHere => '更早的对话不在这台电脑上。新消息仍可以从这里开始。';

  @override
  String get runHistoryGap => '这个任务的部分历史没有到达。这里的内容顺序正确。';

  @override
  String get runQueue => '排队';

  @override
  String get runSteer => '介入';

  @override
  String get runJoinsTurn => '立即加入本轮';

  @override
  String get runWaitsTurn => '等待本轮结束';

  @override
  String get runPlaceholderAnswer => '请先回答上面的请求';

  @override
  String get runPlaceholderFollowUp => '发送一条后续消息…';

  @override
  String get runPlaceholderContinue => '发送消息以继续';

  @override
  String get runYou => '你';

  @override
  String get runYouSteered => '已立即发送';

  @override
  String get runYouQueued => '已排队';

  @override
  String get runThoughtTitle => '它是如何思考的';

  @override
  String get runStepsSummary => '步骤';

  @override
  String get runStepsWorking => '进行中…';

  @override
  String get runToolsEditedOne => '编辑了 1 个文件';

  @override
  String runToolsEditedMany(int count) {
    return '编辑了 $count 个文件';
  }

  @override
  String get runToolsRanOne => '运行了 1 条命令';

  @override
  String runToolsRanMany(int count) {
    return '运行了 $count 条命令';
  }

  @override
  String get runToolsSearchedOne => '搜索了 1 次';

  @override
  String runToolsSearchedMany(int count) {
    return '搜索了 $count 次';
  }

  @override
  String get runToolsOtherOne => '使用了 1 个工具';

  @override
  String runToolsOtherMany(int count) {
    return '使用了 $count 个工具';
  }

  @override
  String get runToolsSummaryEmpty => '工具';

  @override
  String runToolsSummaryTwo(String a, String b) {
    return '$a和$b';
  }

  @override
  String runToolsSummaryMany(String head, String last) {
    return '$head，以及$last';
  }

  @override
  String get runToolsSummaryComma => '，';

  @override
  String get runEmptyTitle => '还没有内容';

  @override
  String runEmptyBody(String cwd) {
    return '提出请求后，智能体就在 $cwd 中工作。工具调用、批准和差异会在此实时出现。';
  }

  @override
  String get runEmptySuggestionOne => '说明这个项目是做什么的';

  @override
  String get runEmptySuggestionTwo => '找出并修复失败的测试';

  @override
  String get runEmptySuggestionThree => '为最近的改动补充测试';

  @override
  String get runTranscriptLoading => '正在加载本轮…';

  @override
  String get runComposerQueueStatus => '智能体完成本次回复后发送';

  @override
  String get taskComposerSessionWorking => '进行中…';

  @override
  String get taskComposerSessionReady => '就绪 — 可随时发送；会话保持打开';

  @override
  String get runPlanReviewImplement => '按计划实现';

  @override
  String get runPlanReviewRevise => '继续规划';

  @override
  String get runPlanReviewQuestion => '按此计划实现吗？';

  @override
  String get runToolDetails => '详情';

  @override
  String get runAnswered => '已答复';

  @override
  String runAnsweredWith(String option) {
    return '已答复：$option';
  }

  @override
  String get runNeedsAnswer => '智能体需要你的答复';

  @override
  String get runApprovalStopAsking => '不再询问';

  @override
  String get runApprovalStopAskingSession => '本次运行不再询问';

  @override
  String get runApprovalStopAskingMachine => '本机不再询问';

  @override
  String get runApprovalStopAskingHint =>
      '本次运行：直到结束前继续允许后续步骤。本机：设置 →「执行有风险的步骤前先询问」关闭。';

  @override
  String get runApprovalAnswerBelow => '请在下方输入区回答';

  @override
  String get runPlanTitle => '计划';

  @override
  String runPlanProgress(int done, int total) {
    return '计划 · $done/$total';
  }

  @override
  String get runPlanPriorityHigh => '高';

  @override
  String approvalQuestionTool(String tool) {
    return '允许智能体运行“$tool”吗？';
  }

  @override
  String approvalQuestionStep(String step) {
    return '允许“$step”吗？';
  }

  @override
  String get approvalQuestionGeneric => '允许智能体继续吗？';

  @override
  String get approvalQuestionAsk => '智能体提了一个问题。';

  @override
  String get approvalDetail => '它已在此步骤前停下，在你答复之前不会继续。允许之后，同样的操作在这个项目里不会再询问。';

  @override
  String get approvalDetailRemember => '允许这一步后，同样的操作在这个项目里不会再询问。';

  @override
  String get approvalDetailPick => '请选一个。这个回答只针对这个问题。';

  @override
  String get approvalDetailMultiple => '勾选所有适用的选项，然后确认。这个回答只针对这个问题。';

  @override
  String get approvalDetailText => '请输入你的回答。在你发送之前，智能体不会继续。';

  @override
  String get approvalAllow => '允许';

  @override
  String get approvalDeny => '不允许';

  @override
  String get runApprovalNeedsDecision => '智能体需要你做个决定。';

  @override
  String get runNoLongerWaiting => '不再等待。';

  @override
  String get runYourAnswer => '你的答复';

  @override
  String get runToolFallback => '工具';

  @override
  String runNoteDiff(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count 个文件已更改。',
      one: '1 个文件已更改。',
    );
    return '$_temp0';
  }

  @override
  String runNoteContext(int percent) {
    return '上下文已用 $percent%。';
  }

  @override
  String get runNoteFinished => '已完成。';

  @override
  String get runNoteStopped => '已停止。';

  @override
  String get runNoteStoppedBefore => '在完成前停止。未记录更多详情。';

  @override
  String get runNoteEnded => '已结束。';

  @override
  String get runStopRefusal => '智能体拒绝继续处理此请求。';

  @override
  String get runStopMaxIterations => '智能体已用尽迭代次数仍未完成。';

  @override
  String get runStopUnknown => '智能体因错误停止。';

  @override
  String get runAuthWaiting => '正在登录智能体…即使您已经登录，这也可能需要大约一分钟。';

  @override
  String get runIdleWaiting => '回复已完成。准备好后可再发送消息 — 会话保持打开，以便下一次回复更快。';

  @override
  String get runRetriableLeakRetrying => '智能体连接在回复中断开。正在重试…';

  @override
  String get runRetriableLeakAfterTools =>
      '智能体连接在工具运行后断开。请发送后续消息以继续 — 不会重新运行工具。';

  @override
  String get runToolRunnerRetrying => '工具短暂失败。正在重试…';

  @override
  String get runToolRunnerFailed =>
      '工具遇到临时中断。请再发送一次以重试 — 或切换智能体以避免 Cursor 的工具运行器。';

  @override
  String get runToolRunnerFailedQueued =>
      '工具遇到临时中断。有 1 条排队的后续消息未发送。请再发送一次以重试 — 或切换智能体。';

  @override
  String runToolRunnerFailedQueuedMany(int count) {
    return '工具遇到临时中断。有 $count 条排队的后续消息未发送。请再发送一次以重试 — 或切换智能体。';
  }

  @override
  String get runRetriableLeakFailed => '智能体连接在回复中断开。请再发送一次以重试。';

  @override
  String get runRetriableLeakFailedQueued =>
      '智能体连接在回复中断开。有 1 条排队的后续消息未发送。请再发送一次以重试。';

  @override
  String runRetriableLeakFailedQueuedMany(int count) {
    return '智能体连接在回复中断开。有 $count 条排队的后续消息未发送。请再发送一次以重试。';
  }

  @override
  String get attachAdd => '添加图片';

  @override
  String get attachTooltip => '附件';

  @override
  String get attachPaste => '粘贴图片';

  @override
  String get attachFile => '添加文件';

  @override
  String attachRemove(String name) {
    return '移除 $name';
  }

  @override
  String get attachTooBig => '这个文件太大，无法添加。';

  @override
  String get attachBinary => '只能添加图片和文本文件。';

  @override
  String get attachUnreadable => '无法读取这个文件。';

  @override
  String get attachEmpty => '这个文件是空的。';

  @override
  String attachLimit(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '最多可以添加 $count 个文件。',
      one: '只能添加 1 个文件。',
    );
    return '$_temp0';
  }

  @override
  String get attachClipboardMissing => '剪贴板中没有图片。';

  @override
  String get attachFailed => '无法添加该文件。';

  @override
  String get attachImagesOnly => '请看这张图片。';

  @override
  String get attachImagesOnlyMany => '请看这些图片。';

  @override
  String attachNamed(String names) {
    return '附件：$names';
  }

  @override
  String get addProjectTitle => '添加项目';

  @override
  String get addProjectDetail => '在这台电脑上选择一个文件夹。智能体将在其中运行。';

  @override
  String get addProjectFolder => '文件夹';

  @override
  String get addProjectFolderHint => '/Users/you/work/repo';

  @override
  String get addProjectBrowse => '选择…';

  @override
  String get addProjectDefaultAgent => '默认智能体';

  @override
  String get addProjectChooseFolder => '请在这台电脑上选择一个文件夹。';

  @override
  String get addProjectSubmit => '添加项目';

  @override
  String get markdownMermaid => 'Mermaid 图表——这里显示源码；图表由电脑上的桌面应用绘制。';

  @override
  String get markdownCopy => '复制';

  @override
  String get markdownCopied => '已复制';

  @override
  String projectListAttention(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count 个任务需要你',
      one: '1 个任务需要你',
    );
    return '$_temp0';
  }

  @override
  String get projectListNoProjects => '还没有项目——在这台电脑上添加一个文件夹。';

  @override
  String get projectListNoMatch => '没有匹配的内容。';

  @override
  String projectListCouldNotLoad(String detail) {
    return '无法从这台电脑加载任务。$detail';
  }

  @override
  String get commonConnectionFailed => '连接失败。';

  @override
  String get projectListCouldNotChangeAgent => '无法更改项目的智能体。';

  @override
  String projectListRemoveTitle(String project) {
    return '移除“$project”？';
  }

  @override
  String get projectListRemoveMessage =>
      '项目会离开 EnvoyDev，它的任务也会离开列表——它们被归档，而不是被删除，那个文件夹里的内容不受影响。移除项目后无法撤销。';

  @override
  String projectListRemoveFailed(String project) {
    return '无法移除“$project”。它仍在列表中。';
  }

  @override
  String projectListRemoved(String project) {
    return '已移除“$project”。';
  }

  @override
  String projectListRemovedArchived(String project, int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count 个任务已归档。',
      one: '1 个任务已归档。',
    );
    return '已移除“$project”。$_temp0';
  }

  @override
  String taskRemoveTitle(String title) {
    return '移除“$title”？';
  }

  @override
  String get taskRemoveMessage => '它会离开任务列表。文件夹、里面的文件和对话记录都留在这台电脑上——归档不是删除。';

  @override
  String projectListRemoveTaskFailed(String title) {
    return '无法移除“$title”。它仍在列表中。';
  }

  @override
  String get runCouldNotRemove => '无法移除这个任务。它仍在这里。';

  @override
  String get projectListRenameTaskTitle => '重命名任务';

  @override
  String get projectListRenameTaskField => '任务名称';

  @override
  String get projectListRenameTaskEmpty => '请输入这个任务的名称。';

  @override
  String projectListRenameTaskFailed(String title) {
    return '无法重命名“$title”。名称未更改。';
  }

  @override
  String projectListNetworkStatusFor(String host, String state) {
    return '$host 的网络状态——$state';
  }

  @override
  String projectListSwitchConnection(String host) {
    return '切换连接——当前：$host';
  }

  @override
  String get projectListNoTasks => '这个项目里还没有任务';

  @override
  String projectListAgentFor(String project) {
    return '$project 的智能体';
  }

  @override
  String get projectListChangeAgent => '更改智能体';

  @override
  String gitBranchesAria(String project) {
    return '$project 的分支';
  }

  @override
  String get gitBranchesTitle => '分支';

  @override
  String gitBranchesChip(String branch) {
    return '分支：$branch';
  }

  @override
  String get gitBranchesDetachedChip => '无分支';

  @override
  String get gitBranchesDetached => '这个仓库的 HEAD 处于分离状态，因此没有当前分支。';

  @override
  String get gitBranchesEmpty => '这个仓库还没有分支。';

  @override
  String get gitBranchesNew => '新建分支';

  @override
  String get gitBranchesName => '分支名';

  @override
  String get gitBranchesCreate => '创建并切换';

  @override
  String gitBranchesSwitched(String branch) {
    return '已切换到 $branch。';
  }

  @override
  String gitBranchesCreated(String branch) {
    return '已创建 $branch 并切换过去。';
  }

  @override
  String gitMergeInto(String branch, String current) {
    return '把 $branch 合并到 $current';
  }

  @override
  String get gitMergeCta => '合并';

  @override
  String gitMergeDone(String branch, String into) {
    return '已把 $branch 合并到 $into。';
  }

  @override
  String get gitFetchCta => '获取';

  @override
  String gitFetchDone(String summary) {
    return '已获取。$summary';
  }

  @override
  String get gitFetchNothing => '已获取。没有新内容。';

  @override
  String get gitPullCta => '拉取';

  @override
  String gitPullDone(String summary) {
    return '已拉取。$summary';
  }

  @override
  String get gitPullNothing => '已拉取。已经是最新。';

  @override
  String errorGitMergeConflict(String branch, String files) {
    return '$branch 无法自动合并。这些文件有冲突：$files。没有做任何改动——你的分支和工作区保持原样。';
  }

  @override
  String get errorGitPullDiverged =>
      '电脑上的分支和远程的分支都变了，pull 无法把它们合到一起。请合并它们，或者推送你的分支。';

  @override
  String get gitStashTitle => '放到一边的工作';

  @override
  String get gitStashCta => '放到一边';

  @override
  String get gitStashDone => '已放到一边。';

  @override
  String get gitStashPop => '放回来';

  @override
  String get gitStashDrop => '丢弃';

  @override
  String get gitStashConfirm => '丢弃这份放到一边的工作？';

  @override
  String get errorGitNothingToStash => '没有可以把放到一边的内容——这个文件夹里没有文件有未提交的改动。';

  @override
  String get errorGitStashDirty => '把放到一边的工作放回来，工作区必须是干净的。请先提交或暂存这个文件夹里的改动。';

  @override
  String errorGitStashConflict(String files) {
    return '这份放到一边的工作无法干净地放回来。这些文件有冲突：$files。没有任何改动发生，放到一边的工作还在。';
  }

  @override
  String errorGitMergeUnresolved(String files) {
    return '有一个合并还没有完成：$files 仍有冲突。请解决冲突并完成合并，或者放弃它。';
  }

  @override
  String get errorGitMergeNone => '当前没有进行中的合并，因此没有可完成或放弃的操作。';

  @override
  String errorGitConflicted(String files) {
    return '这个仓库里有未解决的冲突：$files，来自一个不是 EnvoyDev 启动的操作。请到那里完成或撤销它，然后再在这里做别的事。';
  }

  @override
  String errorGitMergeResolveFailed(String detail) {
    return '无法启动 agent，因此这次合并已被撤回，什么也没有改变：$detail';
  }

  @override
  String get gitMergeStopped => '有一个合并因冲突停住了。';

  @override
  String gitMergeStoppedFrom(String branch) {
    return '合并 $branch 因冲突停住了。';
  }

  @override
  String get gitMergeResolved => '冲突都解决了。完成合并即可把它记下来。';

  @override
  String get gitMergeResolve => '让 agent 解决';

  @override
  String get gitMergeFinish => '完成合并';

  @override
  String get gitMergeAbort => '放弃合并';

  @override
  String gitMergeResolving(String task) {
    return '有 agent 正在解决这次合并：$task。';
  }

  @override
  String get gitMergeAborted => '合并已放弃，没有任何内容被合并。';

  @override
  String get gitMergeRecorded => '合并已被记录。';

  @override
  String get gitBranchesConflictsChip => '冲突';

  @override
  String get newTaskNoProjects => '请先在电脑上添加项目，然后重试。';

  @override
  String get newTaskProjectLabel => '项目';

  @override
  String get newTaskPromptHint => '描述这个任务';

  @override
  String newTaskCouldNotStart(String detail) {
    return '无法启动那个任务。$detail';
  }

  @override
  String get composerAgentDefault => '智能体自己的默认值';

  @override
  String get composerUse => '使用';

  @override
  String get composerAgentBare => '智能体';

  @override
  String composerModelValue(String value) {
    return '模型：$value';
  }

  @override
  String composerModeValue(String value) {
    return '模式：$value';
  }

  @override
  String composerAgentValue(String value) {
    return '智能体：$value';
  }

  @override
  String get composerAgentTooltip => '更改此任务的编码智能体';

  @override
  String composerThinkingValue(String value) {
    return '思考：$value';
  }

  @override
  String get projectListSearchHint => '搜索任务、仓库、路径';

  @override
  String get projectListRemoveConfirm => '移除项目';

  @override
  String projectListNewTaskIn(Object project) {
    return '$project 中的新任务';
  }

  @override
  String get newTaskTitle => '新建任务';

  @override
  String get newTaskSubmitting => '正在添加…';

  @override
  String get runRemoveTask => '移除任务';

  @override
  String get composerDefault => '默认';

  @override
  String get composerModeSheet => '模式';

  @override
  String get composerModeTooltip => '智能体在此任务中允许做什么';

  @override
  String get composerModelSheet => '模型';

  @override
  String get composerModelTooltip => '智能体在此任务中使用哪个模型';

  @override
  String get composerModelHint => '提供商/模型';

  @override
  String get composerModelCustom => 'Custom…';

  @override
  String get composerThinkingSheet => '思考';

  @override
  String get composerThinkingTooltip => '智能体在回答前思考多少';

  @override
  String composerModelAskFirst(String agent) {
    return 'Ask $agent what it offers — EnvoyDev has not learned which models it lists yet.';
  }

  @override
  String composerModeAskFirst(String agent) {
    return 'Ask $agent what it offers — EnvoyDev has not learned its modes yet.';
  }

  @override
  String composerThinkingAskFirst(String agent) {
    return 'Ask $agent what it offers — EnvoyDev has not learned its thinking levels yet.';
  }

  @override
  String composerProbeAsk(String agent) {
    return 'Ask $agent what it offers';
  }

  @override
  String composerProbeAskAgain(String agent) {
    return 'Ask $agent again';
  }

  @override
  String composerProbeAsking(String agent) {
    return 'Asking $agent…';
  }

  @override
  String get runComposerQueueStatusSteer =>
      'Will send when the agent finishes this reply · Settings Steer interrupts when this agent allows it';

  @override
  String get composerPlanOn => '计划';

  @override
  String get composerPlanOff => '智能体';

  @override
  String get composerPlanTooltip => '计划仅查看并提出建议；智能体执行工作';

  @override
  String get composerAutonomyAskingOn => '询问开启';

  @override
  String get composerAutonomyAskingOff => '询问关闭';

  @override
  String get composerAutonomyFullAccess => '完全访问';

  @override
  String get composerAutonomyReadOnly => '只读';

  @override
  String get composerAutonomyDefault => '默认';

  @override
  String get composerAutonomyConfirmTitle => '启用完全访问？';

  @override
  String get composerAutonomyConfirmBody =>
      '完全访问会在本机关闭询问，并允许此智能体在未经批准的情况下编辑文件与运行工具。这会提高意外修改、数据丢失或异常行为的风险。可在设置中重新打开询问。';

  @override
  String get composerAutonomyConfirm => '是，仍然继续';

  @override
  String get composerAutonomySheet => '自主性';

  @override
  String get composerAutonomyUnavailable =>
      '此智能体仍会自行请求权限。这里无法使用完全访问 — 请在提示上选始终允许，或改用 Envoy / Claude / Codex 以关闭本机询问。';

  @override
  String get composerDomainOff => '工具关闭';

  @override
  String get composerDomainMobile => '手机与模拟器';

  @override
  String get composerDomainWebdev => '浏览器';

  @override
  String get composerDomainSheet => '工具';

  @override
  String get composerDomainTooltip => '为 Envoy Harness 解锁手机/模拟器或浏览器工具';

  @override
  String get composerAutonomyTooltip => '此智能体询问的频率 — 只读、默认或完全访问';

  @override
  String get taskPostureAria => '此任务的自主姿态';

  @override
  String get taskUntitled => '无标题任务';

  @override
  String get projectUnknown => '未知项目';

  @override
  String get statusQueued => '排队中';

  @override
  String get statusDone => '已完成';

  @override
  String get statusFailed => '失败';

  @override
  String get statusUnknown => '未知';

  @override
  String get statusNeedsAnswer => '需要你的回答';

  @override
  String get statusWorking => '运行中';

  @override
  String get statusIdle => '就绪';

  @override
  String get statusStopped => '已停止';

  @override
  String get teamJobCreateTitle => '团队任务';

  @override
  String teamJobCreateBlurb(String project) {
    return '一起处理 $project。';
  }

  @override
  String get teamJobCreateTeam => '团队';

  @override
  String get teamJobCreateJobTitle => '标题';

  @override
  String get teamJobCreateJobGoal => '目标';

  @override
  String get teamJobCreateSubmit => '创建草稿';

  @override
  String get teamJobCreateDraftHint => '船员在线后再开始。';

  @override
  String get teamJobCrewNoJoiners => '邀请另一台机器。仍可先创建草稿。';

  @override
  String teamJobCrewAllOffline(String machines) {
    return '等待 $machines 上线。';
  }

  @override
  String get jobPaneCrewNoSteps => '开始前请先添加步骤（可使用步骤模板）。';

  @override
  String get jobPaneCrewNoMembers => '此团队还没有机器。请从「团队」邀请他人。';

  @override
  String jobPaneCrewAllOffline(String machines) {
    return '没有在线机器。等待中：$machines。';
  }

  @override
  String jobPaneCrewMissingRoles(String roles) {
    return '没有在线机器提供这些角色：$roles。请在「团队」中修正角色，或等待合适的对等机。';
  }

  @override
  String get jobPaneStart => '开始任务';

  @override
  String get teamJobStartBlocked => '开始前请先配齐成员。';

  @override
  String get teamJobGitOk => 'Git 就绪 — 带远程的仓库。';

  @override
  String get teamJobGitPathMissing => '项目文件夹缺失。';

  @override
  String get teamJobGitNotARepo => '此项目不是 Git 仓库。团队任务需要 Git 来共享文件。';

  @override
  String get teamJobGitNoRemote => '开始团队任务前请添加 Git 远程（例如 origin）。';

  @override
  String get teamJobGitMissing => '本机不可用 Git。';

  @override
  String get teamJobGitChecking => '正在检查 Git…';

  @override
  String get errorJobNotDrafting => '只有起草中的任务可以开始。';

  @override
  String get errorOriginClientOnly => '这需要本机上的 EnvoyDev，或已与之配对的手机。';

  @override
  String get projectListTeamJob => '团队任务';

  @override
  String get teamJobCrewNoTeamDesktop => '请在桌面版 EnvoyDev 上创建团队，然后下拉刷新。';

  @override
  String get teamJobNeedsDesktopHint => '踢出、轮换令牌与重新分配仍在桌面端的任务面板中操作。';

  @override
  String get teamJobReadyToStart => '成员与 Git 已就绪 — 可以开始。';

  @override
  String get teamJobWatchTitle => '团队任务';

  @override
  String get teamJobStepsHeading => '步骤';

  @override
  String get teamJobLedgerHeading => '最近记录';

  @override
  String get teamJobStatusDrafting => '草稿';

  @override
  String get teamJobStatusPaused => '已暂停';

  @override
  String get teamJobStepPending => '待处理';

  @override
  String get teamJobStepOffered => '已邀约';

  @override
  String get commonRefresh => '刷新';

  @override
  String get jobPaneApprove => '允许';

  @override
  String get jobPaneDeny => '不允许';

  @override
  String get jobPaneNeedsApproval => '此步骤等待批准';

  @override
  String get teamJobExistingHeading => '此项目上的团队任务';

  @override
  String get teamJobNewCta => '新建团队任务';

  @override
  String get teamJobBackToList => '返回任务列表';

  @override
  String get teamJobBackToEdit => '返回编辑';

  @override
  String get teamJobPeersHeading => '机器';

  @override
  String get teamJobPeerOnline => '在线';

  @override
  String get teamJobPeerDegraded => '不稳定';

  @override
  String get teamJobPeerOffline => '离线';

  @override
  String get errorJobGitNotARepo =>
      '该文件夹不是 Git 仓库。团队任务通过 Git 共享工作 — 请初始化或克隆仓库。';

  @override
  String get errorJobGitNoRemote => '此 Git 仓库没有远程。请添加 origin（或其他远程），以便队友拉取与推送。';

  @override
  String get errorJobGitMissingInstall =>
      '本机未安装 Git（或不在 PATH 中）。接受团队任务步骤前请先安装 Git。';

  @override
  String get errorJobGitSyncDirty => '此文件夹有未提交的更改。接受团队任务步骤前请先提交或暂存。';

  @override
  String get errorJobGitSyncDiverged => '本地与远程分支都有更改，无法快进拉取。';

  @override
  String get errorJobGitSyncPullFailed => 'Git 拉取失败。请检查远程与凭据后重试。';

  @override
  String get errorJobGitSyncBranchInvalid => '该分支名对 Git 无效。';

  @override
  String get errorJobGitSyncBranchFailed => '无法检出或创建步骤分支。';

  @override
  String get errorJobGitSyncPushFailed => 'Git 推送失败。请检查远程与凭据后重试。';

  @override
  String get errorTeamMembersMayNotStart => '此团队不允许成员启动作业。请让主机在「设置 → 团队」中启用。';

  @override
  String get teamJobStepWaitingPeer => '等待某台机器上线';

  @override
  String teamJobStepWaitingPeerDetail(String machine) {
    return '$machine 恢复在线后会重试';
  }

  @override
  String get errorJobMissing => '没有该 id 的任务。';

  @override
  String get errorJobStepMissing => '没有该 id 的步骤。';

  @override
  String get errorJobStepsLocked => '仅在任务起草或运行时可编辑步骤。';

  @override
  String errorJobWriterLock(String key) {
    return '两个实现步骤共享工作区键 “$key”。';
  }

  @override
  String get errorJobNotRunning => '任务当前状态不允许此操作。';

  @override
  String get errorJobDeps => '步骤依赖尚未满足。';

  @override
  String get errorJobNoSteps => '开始前请至少添加一个步骤。';

  @override
  String errorJobNoCandidate(String role) {
    return '没有在线机器提供角色 “$role”。请修正团队后再次尝试开始。';
  }

  @override
  String get errorJobStepsInFlight => '无法替换已在进行中的步骤。请先暂停任务，或仅编辑待处理步骤。';

  @override
  String get errorJobOfferMissing => '没有该 id 的邀约。';

  @override
  String get errorJobOfferClosed => '该邀约已不再待处理。';

  @override
  String get errorJobExhausted => '步骤已用尽重试与改派次数。';

  @override
  String get errorJobPathMissing => '本机缺少该文件夹。请克隆项目并打开，然后重试。';

  @override
  String get errorJobFailed => '此任务已失败。';

  @override
  String get jobPaneHasGap => '事件缺口 — 部分进度可能缺失';

  @override
  String get workAttentionAria => '需要你处理的工作项';

  @override
  String get workAttentionHeading => '工作项';

  @override
  String get workAttentionStageDelivery => '输入未送达';

  @override
  String get workAttentionStageAnswer => '等待回答';

  @override
  String get workAttentionStageReview => '等待审阅';

  @override
  String get workAttentionStageBlocked => '已阻塞';

  @override
  String get workAttentionOpenTask => '打开任务';

  @override
  String get workAttentionRetry => '重试';

  @override
  String get workAttentionStop => '停止';

  @override
  String get workAttentionAnswerPlaceholder => '你的回答';

  @override
  String get workAttentionAnswerSend => '发送';

  @override
  String get teamJobPause => '暂停';

  @override
  String get teamJobStop => '停止';

  @override
  String get teamJobResume => '继续';

  @override
  String get teamJobTemplate => '步骤模板';

  @override
  String get teamJobOpenRun => '打开运行';

  @override
  String teamJobStepPhase(String phase) {
    return '$phase';
  }

  @override
  String get teamJobRecentHeading => '最近的团队任务';

  @override
  String get welcomeSkip => '跳过';

  @override
  String get welcomeNext => '下一步';

  @override
  String get welcomeSlide1Title => '欢迎使用 EnvoyDev';

  @override
  String get welcomeSlide1Body =>
      'EnvoyDev 是电脑上编程智能体的手机伴侣。随时查看任务、批准工具调用，并保持同步。';

  @override
  String get welcomeSlide2Title => '工作在电脑上完成';

  @override
  String get welcomeSlide2Body =>
      '在 Mac 或 Windows 电脑上安装 EnvoyDev。智能体、项目与设置都留在那台电脑上——手机只是远程窗口。';

  @override
  String get welcomeSlide3Title => '用二维码配对';

  @override
  String get welcomeSlide3Body =>
      '在电脑上打开 EnvoyDev 并显示配对二维码。在本手机上点「立即配对」（或稍后点「添加主机」）并扫描，也可粘贴配对链接。';

  @override
  String get welcomeSlideRequiredTitle => '先完成配对';

  @override
  String get welcomeSlideRequiredBody =>
      'EnvoyDev 需要一台运行桌面版的电脑。智能体在那台电脑上运行——请先将本手机与该电脑配对后再继续。';

  @override
  String get setupGuideTitle => 'EnvoyDev 使用说明';

  @override
  String get setupGuideIntro =>
      '手机上的 EnvoyDev 连接电脑上的 EnvoyDev。安装桌面版、配对一次后，即可随时查看智能体。';

  @override
  String get setupGuidePairRequiredTitle => '配对后继续';

  @override
  String get setupGuidePairRequiredBody =>
      'EnvoyDev 是电脑的随身端。没有配对的电脑时，这里还无法显示任何内容。';

  @override
  String get setupGuideStep1Title => '准备一台电脑';

  @override
  String get setupGuideStep1Body =>
      '需要一台 Mac 或 Windows 电脑。它将成为你的 EnvoyDev 主机——智能体在那里运行。';

  @override
  String get setupGuideStep2Title => '下载并安装 EnvoyDev';

  @override
  String get setupGuideStep2Body => '打开下载页，在那台电脑上安装 EnvoyDev，启动并保持运行。';

  @override
  String get setupGuideDownloadCta => '打开 EnvoyDev 下载页';

  @override
  String get setupGuideStep3Title => '显示配对二维码';

  @override
  String get setupGuideStep3Body => '在桌面版 EnvoyDev 中打开「配对手机」，保持二维码显示在屏幕上。';

  @override
  String get setupGuideStep4Title => '用本手机扫描';

  @override
  String get setupGuideStep4Body =>
      '点下方「立即配对」（或稍后点「添加主机」）。允许相机权限后扫描二维码，也可粘贴 envoy:// 配对链接。';

  @override
  String get setupGuideStep5Title => '连接完成';

  @override
  String get setupGuideStep5Body =>
      '配对成功后，本手机会显示那台电脑上的项目与任务。无论手机是否连接，智能体都会继续运行。';

  @override
  String get setupGuideNoHomeTitle => '稍后配对也可以';

  @override
  String get setupGuideNoHomeBody =>
      '现在可以先继续，随时通过「添加主机」完成配对。没有配对的电脑时，这里还无法显示内容。';

  @override
  String get setupGuidePairCta => '立即配对';

  @override
  String get setupGuidePairLaterCta => '暂不配对';

  @override
  String get setupGuideSkipCta => '先看看';

  @override
  String get setupGuideDoneCta => '知道了';

  @override
  String get settingsSetupGuideSubtitle => '如何安装桌面版并与本手机配对。';
}
