// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Japanese (`ja`).
class AppLocalizationsJa extends AppLocalizations {
  AppLocalizationsJa([String locale = 'ja']) : super(locale);

  @override
  String get appName => 'EnvoyDev';

  @override
  String get commonAdd => '追加';

  @override
  String get commonCancel => 'キャンセル';

  @override
  String get commonClear => '消去';

  @override
  String get commonConfirm => '確認';

  @override
  String get commonContinue => '続行';

  @override
  String get commonNone => 'なし';

  @override
  String get commonNotSet => '未設定';

  @override
  String get commonOk => '了解';

  @override
  String get commonRemove => '削除';

  @override
  String get commonRename => '名前を変更';

  @override
  String get commonSave => '保存';

  @override
  String get commonSaving => '保存中…';

  @override
  String get connectionStateConnected => '接続済み';

  @override
  String get connectionStateConnecting => '接続中';

  @override
  String get connectionStateReconnecting => '再接続中 — タスクはまだ実行中です';

  @override
  String get connectionStateFailed => '到達できません';

  @override
  String get connectionStateIdle => 'まだ接続していません';

  @override
  String get connectionsTitle => '接続';

  @override
  String connectionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count 台のコンピューター',
      one: '1 台のコンピューター',
    );
    return '$_temp0';
  }

  @override
  String get connectionsAddHost => 'ホストを追加';

  @override
  String get connectionsAddHostSubtitle => 'コードを読み取るか、アドレスを入力します';

  @override
  String get connectionsEmpty => 'まだデスクトップがペアリングされていません。';

  @override
  String get connectionsPairingRefused => 'このパソコンはこのスマートフォンのペアリングを拒否しました';

  @override
  String connectionsPairingRefusedDetail(Object name) {
    return '$name と再度ペアリングしてください。このパソコンはこのスマートフォンのペアリングを受け付けなくなりました。';
  }

  @override
  String get connectionsPairingRePair => '再度ペアリング';

  @override
  String connectionsCurrent(String name) {
    return '$name · 現在';
  }

  @override
  String connectionsRowDetail(String endpoint, String state) {
    return '$endpoint・$state';
  }

  @override
  String connectionsRowDetailVia(String endpoint, String state, String route) {
    return '$endpoint・$state・$route 経由';
  }

  @override
  String get connectionsRenameTitle => '接続の名前を変更';

  @override
  String get connectionsRenameField => '接続名';

  @override
  String get connectionsRenameEmpty => 'この接続の名前を入力してください。';

  @override
  String connectionsForgetTitle(String name) {
    return '「$name」を忘れますか？';
  }

  @override
  String get connectionsForgetMessage =>
      'このスマートフォンはそのコンピューターへの接続を停止し、ペアリングを忘れます。そこで実行中のタスクはそのまま動き続けます。';

  @override
  String get connectionsForgetConfirm => '削除';

  @override
  String connectionsMenuAria(String name) {
    return '$name の操作';
  }

  @override
  String get connectionsMenuForget => 'ホストを忘れる';

  @override
  String get connectionsShareLink => 'ペアリングリンクを共有';

  @override
  String get connectionsShareDirect => 'ホスト:ポートとトークンを共有';

  @override
  String get connectionsShareSsh => 'SSH 接続を共有';

  @override
  String get connectionsShareSubtitle => 'ホームで新しいコードを発行できないノート向け';

  @override
  String get connectionsShareCopied => '接続情報をコピーしました — ノートの「ペア済みホーム」に貼り付けてください';

  @override
  String get hostScanQr => 'QR を読み取る';

  @override
  String get hostScanQrSubtitle => 'コンピューターに表示されたコードでペアリングします';

  @override
  String get hostPasteLink => 'リンクを貼り付け';

  @override
  String get hostPasteLinkSubtitle => 'EnvoyDev のペアリングリンクを貼り付けます';

  @override
  String get hostPasteLinkTitle => 'ペアリングリンクを貼り付け';

  @override
  String get hostPasteLinkHint => 'envoy://pair?…';

  @override
  String get hostDirectTcp => '直接 TCP';

  @override
  String get hostDirectTcpSubtitle => 'ホスト、ポート、任意のトークン';

  @override
  String get hostRemoteSsh => 'リモート SSH';

  @override
  String get hostRemoteSshSubtitle => 'SSH 経由でサービスに接続します';

  @override
  String get hostFieldHostPort => 'host:port';

  @override
  String get hostFieldToken => 'トークン（ペアリング済みなら任意）';

  @override
  String get hostFieldTokenHelper => 'このスマートフォンにのみ保存され、一覧には表示されません。';

  @override
  String get hostFieldLabel => 'ラベル（任意）';

  @override
  String get hostFieldSshHost => 'SSH ホスト';

  @override
  String get hostFieldUser => 'ユーザー';

  @override
  String get hostFieldSshPort => 'SSH ポート';

  @override
  String get hostFieldPassword => 'パスワード';

  @override
  String get hostFieldDaemon => 'リモートのサービス（host:port）';

  @override
  String get hostFieldDaemonHelper => '通常はそのマシンの 127.0.0.1:4770';

  @override
  String get hostFieldPairingToken => 'ペアリングトークン（SSH 経由では任意）';

  @override
  String get hostFieldPairingTokenHelper => 'トンネルはマシン自身として届くため、信頼されます';

  @override
  String get hostRefusedTitle => 'マシンを追加できませんでした';

  @override
  String get hostScanTitle => 'ペアリングコードを読み取る';

  @override
  String get hostScanHint => 'コンピューターの QR コードにカメラを向けます。';

  @override
  String get hostNoHostsTitle => 'まだデスクトップがペアリングされていません';

  @override
  String get hostNoHostsBody =>
      'コンピューターで EnvoyDev を開き、「スマートフォンをペアリング」からコードを読み取ります。スマートフォンが接続していなくても、エージェントは動き続けます。';

  @override
  String get errorPairingEmpty => 'そのペアリングコードは空です。';

  @override
  String get errorPairingMalformed => 'ペアリングコードには見えません。';

  @override
  String get errorPairingUnreadable =>
      'そのペアリングコードを読み取れませんでした。デスクトップにもう一度表示してもらってください。';

  @override
  String get errorPairingAddress => 'そのペアリングコードのアドレスをこのアプリでは読み取れません。';

  @override
  String get errorPairingOtherApp => 'そのコードは別のアプリ用です';

  @override
  String get errorAddHostNotHostPort =>
      'ホストとポートの形式ではありません。「machine:4770」のように、アドレスとサービスが待ち受けるポートを書いてください。';

  @override
  String get errorAddHostNeedsToken =>
      'EnvoyDev はそのマシン自身以外からの接続を拒否するため、この経路にはペアリングリンクのトークンが必要です。「QR を読み取る」か「リンクを貼り付け」を使うか、ここにトークンも貼り付けてください。';

  @override
  String get errorAddHostSshHost => 'トンネルはどのマシン経由にしますか？その SSH ホストを入力してください。';

  @override
  String get errorAddHostSshPort => 'SSH ポートは 1〜65535 の数値にしてください。既定は 22 です。';

  @override
  String get errorAddHostDaemon =>
      'そのマシンのサービスは「host:port」の形式で指定します。「127.0.0.1:4770」と書いてください — ほとんどのマシンではこれで、そのマシンから見たアドレスです。';

  @override
  String get pairingNameTitle => 'この接続に名前を付ける';

  @override
  String get pairingNameField => '接続名';

  @override
  String get pairingNameHelper => '接続一覧に表示されます — アドレスも保持されます';

  @override
  String nameTooLong(int count) {
    return '$count 文字以内で入力してください。';
  }

  @override
  String get settingsTitle => '設定';

  @override
  String get settingsLoadFailed => '設定を読み込めませんでした。';

  @override
  String get settingsSaveFailed => '設定を保存できませんでした。';

  @override
  String get settingsSaveNoModel => '設定を保存しました。LLM 設定を保存するにはモデルを入力してください。';

  @override
  String get settingsSavedOnComputer => 'コンピューターに設定を保存しました。';

  @override
  String get settingsSavedLlmFailed => '設定は保存されましたが、LLM 設定は保存されませんでした。';

  @override
  String get settingsComputerHeading => 'コンピューター上';

  @override
  String get settingsComputerDetail =>
      'これらの設定はペアリングしたマシン側にあります。スマートフォンはそれを変更するだけです。';

  @override
  String get settingsPairingHeading => 'ペアリング';

  @override
  String settingsPairingPairedWith(Object name) {
    return 'このスマートフォンは $name とペアリング済みです。';
  }

  @override
  String get settingsPairingNotPaired =>
      'このスマートフォンはこのコンピューターとのペアリングを保持していません。コンピューターのコードをスキャンして再度ペアリングしてください。';

  @override
  String get settingsPairingUnavailable => 'このスマートフォンは保存されたペアリングを読み取れませんでした。';

  @override
  String get settingsPairingNotReached => 'このスマートフォンではまだ接続していません。';

  @override
  String get settingsPairingJustNow => 'たった今接続';

  @override
  String get settingsPairingPhoneClock => 'このスマートフォンに、このスマートフォンの時計で記録されています。';

  @override
  String get settingsPairingLastSeenRecent =>
      'たった今接続。このスマートフォンに、このスマートフォンの時計で記録されています。';

  @override
  String settingsPairingLastSeenOn(Object date) {
    return '最終接続 $date。このスマートフォンに、このスマートフォンの時計で記録されています。';
  }

  @override
  String get settingsApprovals => 'リスクのある操作の前に確認する';

  @override
  String get settingsApprovalsDetail => 'オン：リスクのある操作の前に確認。オフ：このマシンでは確認しない。';

  @override
  String settingsApprovalsReaches(String agent) {
    return '実行のたびに $agent 自身のポリシーとして渡されるので、確認は実際に作業が行われる場所で行われます。';
  }

  @override
  String settingsApprovalsReachesMode(String agent, String mode) {
    return 'オフにすると $agent は「$mode」で始まり、確認のために止まりません。オンではタスクで選んだモードを保ちます。';
  }

  @override
  String settingsApprovalsReachesLaunch(String agent) {
    return 'オフにすると $agent は強制許可で始まり、確認のために止まりません。オンでは通常の許可プロンプトのままです。進行中の実行は終わるまで対象になり、次の実行から強制許可を使います。';
  }

  @override
  String settingsApprovalsReachesSession(String agent) {
    return 'オフにすると、EnvoyDev は実行中の $agent の許可プロンプトを自動許可します（一度 / 常に）。オンでは通常のプロンプトのままです。$agent には EnvoyDev が設定できる別の YOLO モードがありません。';
  }

  @override
  String settingsApprovalsReachesApproval(String agent, String mode) {
    return 'オフにすると $agent は「$mode」（`--approval-mode yolo`）で始まり、確認のために止まりません。オンでは通常の承認モードのままです。進行中の実行は終わるまで自動許可され、次の実行から yolo を使います。';
  }

  @override
  String settingsApprovalsUnsupported(String agent) {
    return 'EnvoyDev は $agent に対してこれを変更できません。このエージェントには設定を渡す方法がなく、独自の基準で確認します。EnvoyDev がポリシーまたは無人モードを渡せるエージェントを選ぶか、$agent 自身の確認に答えてください。';
  }

  @override
  String settingsApprovalsUnknown(String agent) {
    return 'EnvoyDev は $agent が何を受け付けるかまだ把握していないため、誰も読まない選択を保存せず、この項目はオフのままにします。';
  }

  @override
  String get settingsTranscripts => 'タスク終了後も記録を残す';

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
  String get runVoiceStart => 'Start dictation';

  @override
  String get runVoiceStop => 'Stop dictation';

  @override
  String get runVoiceUnavailable =>
      'Dictation is not available. Check microphone and speech recognition access for EnvoyDev.';

  @override
  String get settingsLanguage => '言語';

  @override
  String get settingsLanguageSystem => 'システム';

  @override
  String get settingsDefaultAgent => '新しいタスクを始めるエージェント';

  @override
  String get settingsLlmHeading => 'LLM';

  @override
  String get settingsLlmDetail => 'Envoy Harness のベース URL、モデル、API キー。';

  @override
  String get settingsBaseUrl => 'ベース URL';

  @override
  String get settingsBaseUrlHint => '任意 — 空欄ならプロバイダーの既定値を使います';

  @override
  String get settingsModel => 'モデル';

  @override
  String get settingsModelHint => 'gpt-4o or anthropic/claude-sonnet-4-5';

  @override
  String get settingsApiKeySaved => 'API キーはこのマシンに保存されています。';

  @override
  String get settingsApiKey => 'API キー';

  @override
  String get settingsApiKeyHint => '保存済みのキーを置き換えるには新しいキーを貼り付け';

  @override
  String get settingsLanguageDaemonFailed =>
      'スマートフォンはこの言語になりましたが、コンピューターを更新できませんでした。';

  @override
  String get networkTitle => 'ネットワーク状態';

  @override
  String get networkCheckAgain => '再確認';

  @override
  String get networkCopyReport => 'レポートをコピー';

  @override
  String get networkCopied => 'ネットワークレポートをコピーしました — バグ報告に貼り付けてください。';

  @override
  String get networkTokenNote => 'ペアリングトークンはここには表示されません — 認証情報です。';

  @override
  String get networkComputer => 'コンピューター';

  @override
  String get networkActiveRoute => '使用中の経路';

  @override
  String get networkApp => 'アプリ';

  @override
  String get networkPairingHeading => 'ペアリングで得たもの';

  @override
  String get networkDesktopPeerId => 'デスクトップのピア ID';

  @override
  String get networkDialablePeers => 'ダイヤル可能なピアアドレス';

  @override
  String get networkPairingMissing =>
      'どちらもピアツーピア経路に必要なので、このホストにはどちらもありません。デスクトップがこれらの項目を持つ前に作られたペアリングにはどちらもなく、スマートフォンには直接アドレスとリレーだけが残ります。';

  @override
  String get networkLadderHeading => 'このコンピューターをどう試したか';

  @override
  String get networkLadderNoCandidatesYet =>
      '候補はまだありません — このコンピューターに対して何もダイヤルしていません。';

  @override
  String get networkLadderNoCandidates =>
      '今回の試行では候補が出ませんでした: ダイヤル負荷で試行が抑えられているか、ペアリングがアドレスをまったく示していません。';

  @override
  String networkLadderLimit(int limit, int waiting, int total) {
    return '今回の試行でダイヤルするのは最大 $limit: $total 件中 $waiting 件は次回に回ります。';
  }

  @override
  String get networkAttemptConnected => '接続済み';

  @override
  String get networkAttemptFailed => '失敗';

  @override
  String get networkAttemptNoAnswer => '応答なし';

  @override
  String get networkAttemptDialling => 'ダイヤル中';

  @override
  String get networkAttemptNotTried => '未試行';

  @override
  String get networkAttemptPlanned => '予定';

  @override
  String get networkLastRequestHeading => 'デスクトップへの最後のリクエスト';

  @override
  String get networkNothingAsked => 'アプリの起動後、まだ何も問い合わせていません。';

  @override
  String get networkMethod => 'メソッド';

  @override
  String get networkOutcome => '結果';

  @override
  String get networkAnswered => '応答あり';

  @override
  String get networkTook => '所要時間';

  @override
  String get networkLastWalk => '最後の試行';

  @override
  String get networkPhoneNodeHeading => 'このスマートフォンの libp2p ノード';

  @override
  String get networkNodeNotStarted =>
      '未起動 — この起動ではピアツーピア経路をまだダイヤルしていません。最初のダイヤルで起動し、この画面を見ても起動しません。';

  @override
  String get networkPeerId => 'ピア ID';

  @override
  String get networkStarting => '起動中';

  @override
  String get networkRelayDialling => 'リレーのダイヤル';

  @override
  String get networkEnabled => '有効';

  @override
  String get networkDisabled => '無効';

  @override
  String get networkRelayReservation => 'リレー予約';

  @override
  String get networkConnectedPeers => '接続中のピア';

  @override
  String get networkConnectedPeersUnavailable =>
      '利用できません — 共有ノードは接続の情報を公開していません';

  @override
  String get networkLanPeers => '検出した LAN ピア';

  @override
  String get networkMdns => 'mDNS';

  @override
  String get networkActive => 'アクティブ';

  @override
  String get networkInactive => '非アクティブ';

  @override
  String get networkRegisteredProtocols => '登録済みプロトコル';

  @override
  String get networkHostGeneration => 'ホストの世代';

  @override
  String get networkDesktopMeshHeading => 'デスクトップが自分について報告する内容';

  @override
  String get networkNotAsked =>
      'まだ問い合わせていません。「再確認」はデスクトップ自身のメッシュ状態を尋ねます — 「このスマートフォンからは到達できない」と「到達できる先がない」の違いです。';

  @override
  String networkNoUsableAnswer(String reason) {
    return '使える回答がありません: $reason';
  }

  @override
  String get networkUnreadable => '読み取り不能';

  @override
  String get networkState => '状態';

  @override
  String get networkItsPeerId => 'そのピア ID';

  @override
  String get networkItsDialable => 'そのダイヤル可能なアドレス';

  @override
  String get networkItsRelayHints => 'そのリレーヒント';

  @override
  String get networkPeersConnected => '接続しているピア';

  @override
  String get networkItsReason => 'その理由';

  @override
  String get explorerTitle => 'エクスプローラー';

  @override
  String get explorerFiles => 'ファイル';

  @override
  String get explorerChanges => '変更';

  @override
  String get explorerFolderEmpty => 'このフォルダは空です。';

  @override
  String get explorerCouldNotList => 'このフォルダを一覧できませんでした。';

  @override
  String get explorerNotRepo => 'このフォルダは Git リポジトリではありません。';

  @override
  String get explorerNoChanges => 'このフォルダに変更はありません。';

  @override
  String get explorerCommitMessage => 'コミットメッセージ';

  @override
  String get explorerCommitCta => 'コミット';

  @override
  String get explorerCommitStageAll => 'すべてステージ';

  @override
  String explorerCommitDone(String sha) {
    return '$sha をコミットしました。';
  }

  @override
  String explorerStage(String path) {
    return '$path をステージ';
  }

  @override
  String explorerUnstage(String path) {
    return '$path のステージを解除';
  }

  @override
  String get explorerCouldNotRead => '変更を読み取れませんでした。';

  @override
  String get explorerKindAdded => '追加';

  @override
  String get explorerKindModified => '変更済み';

  @override
  String get explorerKindDeleted => '削除';

  @override
  String get explorerKindRenamed => '名前変更';

  @override
  String get explorerKindNew => '新規';

  @override
  String get explorerKindConflict => '競合';

  @override
  String get folderTitle => 'プロジェクトのフォルダーを選択';

  @override
  String get folderUseThisFolder => 'このフォルダーを使う';

  @override
  String get folderComputer => 'コンピューター';

  @override
  String get folderDrives => 'ドライブ';

  @override
  String get folderHome => 'ホーム';

  @override
  String get folderParent => '親フォルダー';

  @override
  String get folderEmpty => 'サブフォルダーはありません';

  @override
  String get runStop => '停止';

  @override
  String get runStopping => '停止中…';

  @override
  String get runLive => '実行中';

  @override
  String get runToggleExplorer => 'エクスプローラーのサイドバーを切り替え';

  @override
  String get runCouldNotAnswer => 'その回答を送信できませんでした。もう一度お試しください。';

  @override
  String get runCouldNotUpdateTask => 'コンピューター上のタスクを更新できませんでした。';

  @override
  String get runCouldNotSend => '送信できませんでした。もう一度お試しください。';

  @override
  String get runCouldNotStop => '実行を停止できませんでした。もう一度お試しください。';

  @override
  String get runNoFolder => 'このタスクにはまだフォルダーがありません。';

  @override
  String get runCouldNotOpen => 'この実行を開けませんでした。';

  @override
  String get runEarlierNotHere => '以前の会話はこのコンピューターにありません。新しいメッセージはここから始められます。';

  @override
  String get runHistoryGap => 'このタスクの履歴の一部が届いていません。ここにあるものは順序どおりです。';

  @override
  String get runQueue => 'キュー';

  @override
  String get runSteer => '割り込み';

  @override
  String get runJoinsTurn => 'すぐにターンに割り込みます';

  @override
  String get runWaitsTurn => 'このターンの終了を待ちます';

  @override
  String get runPlaceholderAnswer => '先に上の要求に答えてください';

  @override
  String get runPlaceholderFollowUp => '追加のメッセージを送信…';

  @override
  String get runPlaceholderContinue => '続けるにはメッセージを送信してください';

  @override
  String get runYou => 'あなた';

  @override
  String get runYouSteered => 'すぐに送信';

  @override
  String get runYouQueued => '待機中';

  @override
  String get runThoughtTitle => 'どのように考えたか';

  @override
  String get runStepsSummary => '手順';

  @override
  String get runStepsWorking => '作業中…';

  @override
  String get runToolsEditedOne => '1 個のファイルを編集';

  @override
  String runToolsEditedMany(int count) {
    return '$count 個のファイルを編集';
  }

  @override
  String get runToolsRanOne => 'コマンドを 1 回実行';

  @override
  String runToolsRanMany(int count) {
    return 'コマンドを $count 回実行';
  }

  @override
  String get runToolsSearchedOne => '1 回検索';

  @override
  String runToolsSearchedMany(int count) {
    return '$count 回検索';
  }

  @override
  String get runToolsOtherOne => 'ツールを 1 回使用';

  @override
  String runToolsOtherMany(int count) {
    return 'ツールを $count 回使用';
  }

  @override
  String get runToolsSummaryEmpty => 'ツール';

  @override
  String runToolsSummaryTwo(String a, String b) {
    return '$aと$b';
  }

  @override
  String runToolsSummaryMany(String head, String last) {
    return '$head、および$last';
  }

  @override
  String get runToolsSummaryComma => '、';

  @override
  String get runEmptyTitle => 'まだ何もありません';

  @override
  String runEmptyBody(String cwd) {
    return '何かを頼むと、エージェントは $cwd で作業します。ツール呼び出し、承認、差分は起きた順にここに現れます。';
  }

  @override
  String get runEmptySuggestionOne => 'このプロジェクトの内容を説明して';

  @override
  String get runEmptySuggestionTwo => '失敗しているテストを見つけて直して';

  @override
  String get runEmptySuggestionThree => '直近の変更にテストを追加して';

  @override
  String get runTranscriptLoading => 'このターンを読み込み中…';

  @override
  String get runComposerQueueStatus => 'エージェントがこの返答を終えたら送信します';

  @override
  String get taskComposerSessionWorking => '作業中…';

  @override
  String get taskComposerSessionReady => '準備完了 — いつでも送信できます；セッションは開いたままです';

  @override
  String get runPlanReviewImplement => '計画どおり実装';

  @override
  String get runPlanReviewRevise => '計画を続ける';

  @override
  String get runPlanReviewQuestion => 'この計画で実装しますか？';

  @override
  String get runToolDetails => '詳細';

  @override
  String get runAnswered => '回答済み';

  @override
  String runAnsweredWith(String option) {
    return '回答済み: $option';
  }

  @override
  String get runNeedsAnswer => 'エージェントがあなたの回答を待っています';

  @override
  String get runApprovalStopAsking => '今後確認しない';

  @override
  String get runApprovalStopAskingSession => 'この実行では再確認しない';

  @override
  String get runApprovalStopAskingMachine => 'このマシンでは再確認しない';

  @override
  String get runApprovalStopAskingHint =>
      'この実行: 終了まで以降の手順を許可します。このマシン: 設定の「リスクのある操作の前に確認する」をオフ。';

  @override
  String get runApprovalAnswerBelow => '下の入力欄で回答してください';

  @override
  String get runPlanTitle => 'プラン';

  @override
  String runPlanProgress(int done, int total) {
    return 'プラン · $done / $total';
  }

  @override
  String get runPlanPriorityHigh => '高';

  @override
  String approvalQuestionTool(String tool) {
    return 'エージェントに「$tool」の実行を許可しますか？';
  }

  @override
  String approvalQuestionStep(String step) {
    return '「$step」を許可しますか？';
  }

  @override
  String get approvalQuestionGeneric => 'エージェントの続行を許可しますか？';

  @override
  String get approvalQuestionAsk => 'エージェントが質問しました。';

  @override
  String get approvalDetail =>
      'この手順の前で止まっており、あなたが答えるまで続けません。許可すると、同じ操作はこのプロジェクトではもう尋ねません。';

  @override
  String get approvalDetailRemember => '許可すると、同じ操作はこのプロジェクトではもう尋ねません。';

  @override
  String get approvalDetailPick => '一つ選んでください。この回答はこの質問だけに対するものです。';

  @override
  String get approvalDetailMultiple =>
      '当てはまるものをすべて選んで、確認してください。この回答はこの質問だけに対するものです。';

  @override
  String get approvalDetailText => '回答を入力してください。送信するまでエージェントは続きません。';

  @override
  String get approvalAllow => '許可';

  @override
  String get approvalDeny => '許可しない';

  @override
  String get runApprovalNeedsDecision => 'エージェントが判断を待っています。';

  @override
  String get runNoLongerWaiting => 'もう待っていません。';

  @override
  String get runYourAnswer => 'あなたの回答';

  @override
  String get runToolFallback => 'ツール';

  @override
  String runNoteDiff(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count 個のファイルを変更しました。',
      one: '1 個のファイルを変更しました。',
    );
    return '$_temp0';
  }

  @override
  String runNoteContext(int percent) {
    return 'コンテキストが $percent% 埋まっています。';
  }

  @override
  String get runNoteFinished => '完了しました。';

  @override
  String get runNoteStopped => '停止しました。';

  @override
  String get runNoteStoppedBefore => '終わる前に停止しました。詳細は記録されていません。';

  @override
  String get runNoteEnded => '終了しました。';

  @override
  String get runStopRefusal => 'エージェントはこのリクエストの続行を拒否しました。';

  @override
  String get runStopMaxIterations => 'エージェントは反復回数の上限に達しても完了しませんでした。';

  @override
  String get runStopUnknown => 'エージェントがエラーで停止しました。';

  @override
  String get runAuthWaiting => 'エージェントにサインインしています…すでにログイン済みでも、約1分かかることがあります。';

  @override
  String get runIdleWaiting =>
      '返信が終わりました。準備ができたら次のメッセージを送ってください — セッションを開いたままにして、次の返信を速くします。';

  @override
  String get runRetriableLeakRetrying => 'エージェントの接続が返信の途中で切れました。再試行しています…';

  @override
  String get runRetriableLeakAfterTools =>
      'ツール実行後にエージェントの接続が切れました。続きはフォローアップを送ってください — ツールは再実行していません。';

  @override
  String get runToolRunnerRetrying => 'ツールが一時的に失敗しました。再試行しています…';

  @override
  String get runToolRunnerFailed =>
      'ツールが一時的に利用できませんでした。もう一度送信して再試行するか、エージェントを切り替えて Cursor のツール実行を避けてください。';

  @override
  String get runToolRunnerFailedQueued =>
      'ツールが一時的に利用できませんでした。キューに入った後続 1 件は送られていません。もう一度送信するか、エージェントを切り替えてください。';

  @override
  String runToolRunnerFailedQueuedMany(int count) {
    return 'ツールが一時的に利用できませんでした。キューに入った後続 $count 件は送られていません。もう一度送信するか、エージェントを切り替えてください。';
  }

  @override
  String get runRetriableLeakFailed =>
      'エージェントの接続が返信の途中で切れました。もう一度送信して再試行してください。';

  @override
  String get runRetriableLeakFailedQueued =>
      'エージェントの接続が返信の途中で切れました。キューに入った後続 1 件は送られていません。もう一度送信して再試行してください。';

  @override
  String runRetriableLeakFailedQueuedMany(int count) {
    return 'エージェントの接続が返信の途中で切れました。キューに入った後続 $count 件は送られていません。もう一度送信して再試行してください。';
  }

  @override
  String get attachAdd => '画像を追加';

  @override
  String get attachTooltip => '添付';

  @override
  String get attachPaste => '画像を貼り付け';

  @override
  String get attachFile => 'ファイルを追加';

  @override
  String attachRemove(String name) {
    return '$name を削除';
  }

  @override
  String get attachTooBig => 'このファイルは大きすぎて添付できません。';

  @override
  String get attachBinary => '添付できるのは画像とテキストファイルだけです。';

  @override
  String get attachUnreadable => 'このファイルを読み取れませんでした。';

  @override
  String get attachEmpty => 'このファイルは空です。';

  @override
  String attachLimit(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '添付は $count 件までです。',
      one: '添付は 1 件までです。',
    );
    return '$_temp0';
  }

  @override
  String get attachClipboardMissing => 'クリップボードに画像がありません。';

  @override
  String get attachFailed => 'そのファイルを添付できませんでした。';

  @override
  String get attachImagesOnly => '添付した画像を見てください。';

  @override
  String get attachImagesOnlyMany => '添付した画像を見てください。';

  @override
  String attachNamed(String names) {
    return '添付: $names';
  }

  @override
  String get addProjectTitle => 'プロジェクトを追加';

  @override
  String get addProjectDetail => 'このコンピューターのフォルダーを選びます。エージェントはその中で動きます。';

  @override
  String get addProjectFolder => 'フォルダー';

  @override
  String get addProjectFolderHint => '/Users/you/work/repo';

  @override
  String get addProjectBrowse => '選択…';

  @override
  String get addProjectDefaultAgent => '既定のエージェント';

  @override
  String get addProjectChooseFolder => 'このコンピューターのフォルダーを選んでください。';

  @override
  String get addProjectSubmit => 'プロジェクトを追加';

  @override
  String get markdownMermaid =>
      'Mermaid 図 — ここにはソースを表示します。グラフはコンピューターのデスクトップアプリが描画します。';

  @override
  String get markdownCopy => 'コピー';

  @override
  String get markdownCopied => 'コピーしました';

  @override
  String projectListAttention(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count 件のタスクがあなたを待っています',
      one: '1 件のタスクがあなたを待っています',
    );
    return '$_temp0';
  }

  @override
  String get projectListNoProjects =>
      'まだプロジェクトがありません — このコンピューターでフォルダーを追加してください。';

  @override
  String get projectListNoMatch => 'その検索に一致するものはありません。';

  @override
  String projectListCouldNotLoad(String detail) {
    return 'このコンピューターの作業を読み込めませんでした。$detail';
  }

  @override
  String get commonConnectionFailed => '接続できませんでした。';

  @override
  String get projectListCouldNotChangeAgent => 'プロジェクトのエージェントを変更できませんでした。';

  @override
  String projectListRemoveTitle(String project) {
    return '「$project」を削除しますか？';
  }

  @override
  String get projectListRemoveMessage =>
      'プロジェクトは EnvoyDev から外れ、そのタスクも一覧から外れます — 削除ではなくアーカイブで、そのフォルダーの中は何も変更されません。プロジェクトの削除は元に戻せません。';

  @override
  String projectListRemoveFailed(String project) {
    return '「$project」を削除できませんでした。一覧に残っています。';
  }

  @override
  String projectListRemoved(String project) {
    return '「$project」を削除しました。';
  }

  @override
  String projectListRemovedArchived(String project, int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count 件のタスクをアーカイブしました。',
      one: '1 件のタスクをアーカイブしました。',
    );
    return '「$project」を削除しました。$_temp0';
  }

  @override
  String taskRemoveTitle(String title) {
    return '「$title」を削除しますか？';
  }

  @override
  String get taskRemoveMessage =>
      'タスク一覧から外れます。フォルダー、そのファイル、記録はこのコンピューターに残ります — アーカイブは削除ではありません。';

  @override
  String projectListRemoveTaskFailed(String title) {
    return '「$title」を削除できませんでした。一覧に残っています。';
  }

  @override
  String get runCouldNotRemove => 'このタスクを削除できませんでした。まだここにあります。';

  @override
  String get projectListRenameTaskTitle => 'タスクの名前を変更';

  @override
  String get projectListRenameTaskField => 'タスク名';

  @override
  String get projectListRenameTaskEmpty => 'このタスクの名前を入力してください。';

  @override
  String projectListRenameTaskFailed(String title) {
    return '「$title」の名前を変更できませんでした。名前は変わっていません。';
  }

  @override
  String projectListNetworkStatusFor(String host, String state) {
    return '$host のネットワーク状態 — $state';
  }

  @override
  String projectListSwitchConnection(String host) {
    return '接続を切り替え — 現在: $host';
  }

  @override
  String get projectListNoTasks => 'このプロジェクトにはまだタスクがありません';

  @override
  String projectListAgentFor(String project) {
    return '$project のエージェント';
  }

  @override
  String get projectListChangeAgent => 'エージェントを変更';

  @override
  String gitBranchesAria(String project) {
    return '$project のブランチ';
  }

  @override
  String get gitBranchesTitle => 'ブランチ';

  @override
  String gitBranchesChip(String branch) {
    return 'ブランチ: $branch';
  }

  @override
  String get gitBranchesDetachedChip => 'ブランチなし';

  @override
  String get gitBranchesDetached => 'このリポジトリは HEAD が切り離されているため、現在のブランチはありません。';

  @override
  String get gitBranchesEmpty => 'このリポジトリにはまだブランチがありません。';

  @override
  String get gitBranchesNew => '新しいブランチ';

  @override
  String get gitBranchesName => 'ブランチ名';

  @override
  String get gitBranchesCreate => '作成して切り替え';

  @override
  String gitBranchesSwitched(String branch) {
    return '$branch に切り替えました。';
  }

  @override
  String gitBranchesCreated(String branch) {
    return '$branch を作成し、切り替えました。';
  }

  @override
  String gitMergeInto(String branch, String current) {
    return '$branch を $current にマージ';
  }

  @override
  String get gitMergeCta => 'マージ';

  @override
  String gitMergeDone(String branch, String into) {
    return '$branch を $into にマージしました。';
  }

  @override
  String get gitFetchCta => 'フェッチ';

  @override
  String gitFetchDone(String summary) {
    return '取得しました。$summary';
  }

  @override
  String get gitFetchNothing => '取得しました。新しいものはありません。';

  @override
  String get gitPullCta => 'プル';

  @override
  String gitPullDone(String summary) {
    return '取り込みました。$summary';
  }

  @override
  String get gitPullNothing => '取り込みました。すでに最新です。';

  @override
  String errorGitMergeConflict(String branch, String files) {
    return '$branch は自動でマージできません。次のファイルが競合しています: $files。何も変更していません — ブランチと作業ツリーは元のままです。';
  }

  @override
  String get errorGitPullDiverged =>
      '手元のブランチとリモートのブランチが両方変わっているため、pull では統合できません。マージするか、自分のブランチを push してください。';

  @override
  String get gitStashTitle => 'スタッシュ';

  @override
  String get gitStashCta => 'スタッシュ';

  @override
  String get gitStashDone => 'しまっておきました。';

  @override
  String get gitStashPop => '戻す';

  @override
  String get gitStashDrop => '破棄';

  @override
  String get gitStashConfirm => 'このスタッシュを破棄しますか？';

  @override
  String get errorGitNothingToStash =>
      'しまっておく変更がありません。このフォルダに未コミットの変更があるファイルはありません。';

  @override
  String get errorGitStashDirty =>
      'スタッシュを戻すには作業ツリーがきれいである必要があります。先にこのフォルダの変更をコミットするかスタッシュしてください。';

  @override
  String errorGitStashConflict(String files) {
    return 'このスタッシュはきれいに戻せません。次のファイルが競合しています: $files。何も変更されておらず、スタッシュはそのまま残っています。';
  }

  @override
  String errorGitMergeUnresolved(String files) {
    return 'マージが完了していません: $files にまだ競合があります。解決してマージを完了するか、中止してください。';
  }

  @override
  String get errorGitMergeNone => '進行中のマージがないため、完了または中止するものはありません。';

  @override
  String errorGitConflicted(String files) {
    return 'このリポジトリには未解決の競合があります: $files。EnvoyDev が開始したものではない操作によるものです。ここで別のことをする前に、そちらで完了するか取り消してください。';
  }

  @override
  String errorGitMergeResolveFailed(String detail) {
    return 'エージェントを起動できなかったため、マージは取り消され、何も変更されていません: $detail';
  }

  @override
  String get gitMergeStopped => 'マージが競合で止まりました。';

  @override
  String gitMergeStoppedFrom(String branch) {
    return '$branch のマージが競合で止まりました。';
  }

  @override
  String get gitMergeResolved => '競合はすべて解決しました。マージを完了すると記録されます。';

  @override
  String get gitMergeResolve => 'エージェントに解決させる';

  @override
  String get gitMergeFinish => 'マージを完了';

  @override
  String get gitMergeAbort => 'マージを中止';

  @override
  String gitMergeResolving(String task) {
    return 'エージェントがこのマージを解決しています: $task。';
  }

  @override
  String get gitMergeAborted => 'マージを中止しました。何もマージされていません。';

  @override
  String get gitMergeRecorded => 'マージを記録しました。';

  @override
  String get gitBranchesConflictsChip => '競合';

  @override
  String get newTaskNoProjects => '先にコンピューターでプロジェクトを追加してから、もう一度お試しください。';

  @override
  String get newTaskProjectLabel => 'プロジェクト';

  @override
  String get newTaskPromptHint => 'タスクを説明';

  @override
  String newTaskCouldNotStart(String detail) {
    return 'そのタスクを開始できませんでした。$detail';
  }

  @override
  String get composerAgentDefault => 'エージェントの既定値';

  @override
  String get composerUse => '使用';

  @override
  String get composerAgentBare => 'エージェント';

  @override
  String composerModelValue(String value) {
    return 'モデル: $value';
  }

  @override
  String composerModeValue(String value) {
    return 'モード: $value';
  }

  @override
  String composerAgentValue(String value) {
    return 'エージェント: $value';
  }

  @override
  String get composerAgentTooltip => 'このタスクのコーディングエージェントを変更';

  @override
  String composerThinkingValue(String value) {
    return '思考: $value';
  }

  @override
  String get projectListSearchHint => 'タスク、リポジトリ、パスを検索';

  @override
  String get projectListRemoveConfirm => 'プロジェクトを削除';

  @override
  String projectListNewTaskIn(Object project) {
    return '$project の新しいタスク';
  }

  @override
  String get newTaskTitle => '新しいタスク';

  @override
  String get newTaskSubmitting => '追加中…';

  @override
  String get runRemoveTask => 'タスクを削除';

  @override
  String get composerDefault => '既定';

  @override
  String get composerModeSheet => 'モード';

  @override
  String get composerModeTooltip => 'このタスクでエージェントに許可されること';

  @override
  String get composerModelSheet => 'モデル';

  @override
  String get composerModelTooltip => 'このタスクでエージェントが使うモデル';

  @override
  String get composerModelHint => 'プロバイダー/モデル';

  @override
  String get composerModelCustom => 'Custom…';

  @override
  String get composerThinkingSheet => '思考';

  @override
  String get composerThinkingTooltip => 'エージェントが答える前にどれだけ考えるか';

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
  String get composerPlanOn => 'プラン';

  @override
  String get composerPlanOff => 'エージェント';

  @override
  String get composerPlanTooltip => 'プランは確認と提案のみ。エージェントが作業します';

  @override
  String get composerAutonomyAskingOn => '確認オン';

  @override
  String get composerAutonomyAskingOff => '確認オフ';

  @override
  String get composerAutonomyFullAccess => 'フルアクセス';

  @override
  String get composerAutonomyReadOnly => '読み取り専用';

  @override
  String get composerAutonomyDefault => 'デフォルト';

  @override
  String get composerAutonomyConfirmTitle => 'フルアクセスを有効にしますか？';

  @override
  String get composerAutonomyConfirmBody =>
      'フルアクセスはこのマシンでの確認をオフにし、このエージェントが承認なしでファイル編集やツール実行をできるようにします。意図しない変更、データ損失、予期しない動作のリスクが高まります。設定から確認を再度オンにできます。';

  @override
  String get composerAutonomyConfirm => 'はい、続行する';

  @override
  String get composerAutonomySheet => '自律性';

  @override
  String get composerAutonomyUnavailable =>
      'このエージェントは引き続き自分で許可を求めます。ここではフルアクセスを使えません — プロンプトで常に許可するか、マシンの確認オフには Envoy / Claude / Codex を選んでください。';

  @override
  String get composerDomainOff => 'ツールオフ';

  @override
  String get composerDomainMobile => '電話とシミュレーター';

  @override
  String get composerDomainWebdev => 'ブラウザ';

  @override
  String get composerDomainSheet => 'ツール';

  @override
  String get composerDomainTooltip =>
      'Envoy Harness の電話・シミュレーターまたはブラウザツールを有効にする';

  @override
  String get composerAutonomyTooltip =>
      'このエージェントが確認する頻度 — 読み取り専用、デフォルト、またはフルアクセス';

  @override
  String get taskPostureAria => 'このタスクの自律性';

  @override
  String get taskUntitled => '無題のタスク';

  @override
  String get projectUnknown => '不明なプロジェクト';

  @override
  String get statusQueued => '待機中';

  @override
  String get statusDone => '完了';

  @override
  String get statusFailed => '失敗';

  @override
  String get statusUnknown => '不明';

  @override
  String get statusNeedsAnswer => 'あなたの回答待ち';

  @override
  String get statusWorking => '実行中';

  @override
  String get statusIdle => '準備完了';

  @override
  String get statusStopped => '停止';

  @override
  String get teamJobCreateTitle => 'チームジョブ';

  @override
  String teamJobCreateBlurb(String project) {
    return '$project で一緒に作業します。';
  }

  @override
  String get teamJobCreateTeam => 'チーム';

  @override
  String get teamJobCreateJobTitle => 'タイトル';

  @override
  String get teamJobCreateJobGoal => '目標';

  @override
  String get teamJobCreateSubmit => '下書きを作成';

  @override
  String get teamJobCreateDraftHint => 'クルーがオンラインになってから開始できます。';

  @override
  String get teamJobCrewNoJoiners => '別のマシンを招待してください。下書きは作成できます。';

  @override
  String teamJobCrewAllOffline(String machines) {
    return '$machines のオンラインを待っています。';
  }

  @override
  String get jobPaneCrewNoSteps => '開始前にステップを追加してください（ステップテンプレートを使用）。';

  @override
  String get jobPaneCrewNoMembers => 'このチームにはまだマシンがありません。「チーム」から招待してください。';

  @override
  String jobPaneCrewAllOffline(String machines) {
    return 'オンラインのマシンがありません。待機中：$machines。';
  }

  @override
  String jobPaneCrewMissingRoles(String roles) {
    return 'オンラインのマシンが提供していません：$roles。「チーム」で役割を直すか、適切なピアを待ってください。';
  }

  @override
  String get jobPaneStart => 'ジョブを開始';

  @override
  String get teamJobStartBlocked => '開始前にメンバー構成を直してください。';

  @override
  String get teamJobGitOk => 'Git 準備完了 — リモート付きリポジトリ。';

  @override
  String get teamJobGitPathMissing => 'プロジェクトフォルダがありません。';

  @override
  String get teamJobGitNotARepo =>
      'このプロジェクトは Git リポジトリではありません。チームジョブはファイル共有に Git が必要です。';

  @override
  String get teamJobGitNoRemote => 'チームジョブを開始する前に Git リモート（例：origin）を追加してください。';

  @override
  String get teamJobGitMissing => 'このマシンで Git を利用できません。';

  @override
  String get teamJobGitChecking => 'Git を確認中…';

  @override
  String get errorJobNotDrafting => '下書き中のジョブのみ開始できます。';

  @override
  String get errorOriginClientOnly => 'このマシン上の EnvoyDev、またはそれにペアリングした電話が必要です。';

  @override
  String get projectListTeamJob => 'チームジョブ';

  @override
  String get teamJobCrewNoTeamDesktop =>
      'デスクトップの EnvoyDev でチームを作成してから、引っ張って更新してください。';

  @override
  String get teamJobNeedsDesktopHint => 'キック、トークン更新、再割り当てはデスクトップのジョブ画面で行います。';

  @override
  String get teamJobReadyToStart => 'メンバーと Git の準備ができました — 開始できます。';

  @override
  String get teamJobWatchTitle => 'チームジョブ';

  @override
  String get teamJobStepsHeading => 'ステップ';

  @override
  String get teamJobLedgerHeading => '最近のメモ';

  @override
  String get teamJobStatusDrafting => '下書き';

  @override
  String get teamJobStatusPaused => '一時停止';

  @override
  String get teamJobStepPending => '保留';

  @override
  String get teamJobStepOffered => 'オファー済み';

  @override
  String get commonRefresh => '更新';

  @override
  String get jobPaneApprove => '許可';

  @override
  String get jobPaneDeny => '許可しない';

  @override
  String get jobPaneNeedsApproval => 'このステップの承認待ち';

  @override
  String get teamJobExistingHeading => 'このプロジェクトのチームジョブ';

  @override
  String get teamJobNewCta => '新しいチームジョブ';

  @override
  String get teamJobBackToList => 'ジョブ一覧に戻る';

  @override
  String get teamJobBackToEdit => '編集に戻る';

  @override
  String get teamJobPeersHeading => 'マシン';

  @override
  String get teamJobPeerOnline => 'オンライン';

  @override
  String get teamJobPeerDegraded => '不安定';

  @override
  String get teamJobPeerOffline => 'オフライン';

  @override
  String get errorJobGitNotARepo =>
      'そのフォルダは Git リポジトリではありません。チームジョブは Git で作業を共有します — リポジトリを初期化するかクローンしてください。';

  @override
  String get errorJobGitNoRemote =>
      'この Git リポジトリにリモートがありません。チームメイトが pull / push できるよう origin（または別のリモート）を追加してください。';

  @override
  String get errorJobGitMissingInstall =>
      'このマシンに Git がインストールされていません（または PATH にありません）。チームジョブのステップを承諾する前に Git をインストールしてください。';

  @override
  String get errorJobGitSyncDirty =>
      'このフォルダに未コミットの変更があります。チームジョブのステップを承諾する前にコミットするか stash してください。';

  @override
  String get errorJobGitSyncDiverged =>
      'ローカルとリモートのブランチが両方変わっているため、早送り pull できません。';

  @override
  String get errorJobGitSyncPullFailed =>
      'Git pull に失敗しました。リモートと認証を確認してから再試行してください。';

  @override
  String get errorJobGitSyncBranchInvalid => 'そのブランチ名は Git で無効です。';

  @override
  String get errorJobGitSyncBranchFailed => 'ステップ用ブランチをチェックアウトまたは作成できませんでした。';

  @override
  String get errorJobGitSyncPushFailed =>
      'Git push に失敗しました。リモートと認証を確認してから再試行してください。';

  @override
  String get errorTeamMembersMayNotStart =>
      'このチームではメンバーがジョブを開始できません。ホストに「設定 → チーム」で有効化してもらってください。';

  @override
  String get teamJobStepWaitingPeer => 'マシンのオンラインを待機中';

  @override
  String teamJobStepWaitingPeerDetail(String machine) {
    return '$machine が戻ったら再試行します';
  }

  @override
  String get errorJobMissing => 'その id のジョブはありません。';

  @override
  String get errorJobStepMissing => 'その id のステップはありません。';

  @override
  String get errorJobStepsLocked => 'ステップはジョブの下書きまたは実行中のみ編集できます。';

  @override
  String errorJobWriterLock(String key) {
    return '2つの実装ステップがワークツリーキー 「$key」 を共有しています。';
  }

  @override
  String get errorJobNotRunning => 'ジョブはこの操作を受け付ける状態ではありません。';

  @override
  String get errorJobDeps => 'ステップの依存関係が満たされていません。';

  @override
  String get errorJobNoSteps => '開始前に少なくとも1つのステップを追加してください。';

  @override
  String errorJobNoCandidate(String role) {
    return '役割 「$role」 を提供するオンラインマシンがありません。チームを直してから、再度開始してください。';
  }

  @override
  String get errorJobStepsInFlight =>
      '進行中のステップは置き換えられません。先にジョブを一時停止するか、保留中のステップだけを編集してください。';

  @override
  String get errorJobOfferMissing => 'その id のオファーはありません。';

  @override
  String get errorJobOfferClosed => 'そのオファーはもう保留ではありません。';

  @override
  String get errorJobExhausted => 'ステップの再試行と再割り当てを使い切りました。';

  @override
  String get errorJobPathMissing =>
      'このマシンにそのフォルダがありません。プロジェクトをクローンして開き、再試行してください。';

  @override
  String get errorJobFailed => 'このジョブは失敗しました。';

  @override
  String get jobPaneHasGap => 'イベントの欠落 — 一部の進捗が見えない可能性があります';

  @override
  String get workAttentionAria => '対応が必要な作業項目';

  @override
  String get workAttentionHeading => '作業項目';

  @override
  String get workAttentionStageDelivery => '入力が未配信';

  @override
  String get workAttentionStageAnswer => '回答待ち';

  @override
  String get workAttentionStageReview => 'レビュー待ち';

  @override
  String get workAttentionStageBlocked => 'ブロック中';

  @override
  String get workAttentionOpenTask => 'タスクを開く';

  @override
  String get workAttentionRetry => '再試行';

  @override
  String get workAttentionStop => '停止';

  @override
  String get workAttentionAnswerPlaceholder => 'あなたの回答';

  @override
  String get workAttentionAnswerSend => '送信';

  @override
  String get teamJobPause => '一時停止';

  @override
  String get teamJobStop => '停止';

  @override
  String get teamJobResume => '再開';

  @override
  String get teamJobTemplate => 'ステップテンプレート';

  @override
  String get teamJobOpenRun => '実行を開く';

  @override
  String teamJobStepPhase(String phase) {
    return '$phase';
  }

  @override
  String get teamJobRecentHeading => '最近のチームジョブ';

  @override
  String get welcomeSkip => 'スキップ';

  @override
  String get welcomeNext => '次へ';

  @override
  String get welcomeSlide1Title => 'EnvoyDev へようこそ';

  @override
  String get welcomeSlide1Body =>
      'EnvoyDev はパソコン上のコーディングエージェント向けのスマートフォンコンパニオンです。タスクの確認、ツール承認、どこからでも状況把握ができます。';

  @override
  String get welcomeSlide2Title => '作業はパソコン側で行う';

  @override
  String get welcomeSlide2Body =>
      'Mac または Windows PC に EnvoyDev をインストールします。エージェント・プロジェクト・設定はそのマシンに残り、スマートフォンはリモートの窓です。';

  @override
  String get welcomeSlide3Title => 'QR でペアリング';

  @override
  String get welcomeSlide3Body =>
      'パソコンで EnvoyDev を開き、ペアリング QR を表示します。このスマートフォンで「今すぐペアリング」（または後で「ホストを追加」）をタップしてスキャン。ペアリングリンクの貼り付けもできます。';

  @override
  String get welcomeSlideRequiredTitle => 'ペアリングして開始';

  @override
  String get welcomeSlideRequiredBody =>
      'EnvoyDev にはデスクトップアプリを実行するコンピューターが必要です。エージェントはそこで動きます。続けるにはこのスマートフォンとそのコンピューターをペアリングしてください。';

  @override
  String get setupGuideTitle => 'EnvoyDev の使い方';

  @override
  String get setupGuideIntro =>
      'スマートフォンの EnvoyDev はパソコンの EnvoyDev と通信します。デスクトップをインストールし、一度ペアリングすれば、どこからでもエージェントを確認できます。';

  @override
  String get setupGuidePairRequiredTitle => 'ペアリングして続行';

  @override
  String get setupGuidePairRequiredBody =>
      'EnvoyDev はコンピューターの携帯コンパニオンです。ペアリングされたコンピューターがないと、ここに表示できるものがありません。';

  @override
  String get setupGuideStep1Title => 'パソコンを用意する';

  @override
  String get setupGuideStep1Body =>
      'Mac または Windows PC が必要です。それが EnvoyDev ホストになり、エージェントはそこで動きます。';

  @override
  String get setupGuideStep2Title => 'EnvoyDev をダウンロードしてインストール';

  @override
  String get setupGuideStep2Body =>
      'ダウンロードページを開き、そのパソコンに EnvoyDev をインストールして起動し、起動したままにします。';

  @override
  String get setupGuideDownloadCta => 'EnvoyDev のダウンロードを開く';

  @override
  String get setupGuideStep3Title => 'ペアリング QR を表示';

  @override
  String get setupGuideStep3Body =>
      'デスクトップ版 EnvoyDev で「スマートフォンをペアリング」を開き、QR を画面に表示したままにします。';

  @override
  String get setupGuideStep4Title => 'このスマートフォンでスキャン';

  @override
  String get setupGuideStep4Body =>
      '下の「今すぐペアリング」（または後で「ホストを追加」）をタップ。カメラを許可して QR をスキャン。envoy:// リンクの貼り付けもできます。';

  @override
  String get setupGuideStep5Title => '接続できました';

  @override
  String get setupGuideStep5Body =>
      'ペアリングが終わると、このスマートフォンにそのパソコンのプロジェクトとタスクが表示されます。スマートフォンの接続の有無にかかわらずエージェントは動き続けます。';

  @override
  String get setupGuideNoHomeTitle => 'あとでペアリングしても大丈夫です';

  @override
  String get setupGuideNoHomeBody =>
      '今は続けて、あとから「ホストを追加」でいつでもペアリングできます。ペアリングされたコンピューターがないと、ここに表示できるものがありません。';

  @override
  String get setupGuidePairCta => '今すぐペアリング';

  @override
  String get setupGuidePairLaterCta => 'あとでペアリング';

  @override
  String get setupGuideSkipCta => 'まずは見る';

  @override
  String get setupGuideDoneCta => '了解';

  @override
  String get settingsSetupGuideSubtitle =>
      'デスクトップアプリのインストールとこのスマートフォンのペアリング方法。';
}
