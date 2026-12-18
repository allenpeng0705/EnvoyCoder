// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Korean (`ko`).
class AppLocalizationsKo extends AppLocalizations {
  AppLocalizationsKo([String locale = 'ko']) : super(locale);

  @override
  String get appName => 'EnvoyDev';

  @override
  String get commonAdd => '추가';

  @override
  String get commonCancel => '취소';

  @override
  String get commonClear => '지우기';

  @override
  String get commonConfirm => '확인';

  @override
  String get commonContinue => '계속';

  @override
  String get commonNone => '없음';

  @override
  String get commonNotSet => '설정되지 않음';

  @override
  String get commonOk => '확인';

  @override
  String get commonRemove => '제거';

  @override
  String get commonRename => '이름 바꾸기';

  @override
  String get commonSave => '저장';

  @override
  String get commonSaving => '저장 중…';

  @override
  String get connectionStateConnected => '연결됨';

  @override
  String get connectionStateConnecting => '연결 중';

  @override
  String get connectionStateReconnecting => '다시 연결 중 — 작업은 계속 실행됩니다';

  @override
  String get connectionStateFailed => '연결할 수 없음';

  @override
  String get connectionStateIdle => '아직 연결되지 않음';

  @override
  String get connectionsTitle => '연결';

  @override
  String connectionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '컴퓨터 $count대',
      one: '컴퓨터 1대',
    );
    return '$_temp0';
  }

  @override
  String get connectionsAddHost => '호스트 추가';

  @override
  String get connectionsAddHostSubtitle => '코드를 스캔하거나 주소를 입력하세요';

  @override
  String get connectionsEmpty => '아직 페어링된 컴퓨터가 없습니다.';

  @override
  String get connectionsPairingRefused => '이 컴퓨터가 이 휴대폰의 페어링을 거부했습니다';

  @override
  String connectionsPairingRefusedDetail(Object name) {
    return '$name와(과) 다시 페어링하세요. 이 컴퓨터는 이 휴대폰의 페어링을 더 이상 받지 않습니다.';
  }

  @override
  String get connectionsPairingRePair => '다시 페어링';

  @override
  String connectionsCurrent(String name) {
    return '$name · 현재';
  }

  @override
  String connectionsRowDetail(String endpoint, String state) {
    return '$endpoint · $state';
  }

  @override
  String connectionsRowDetailVia(String endpoint, String state, String route) {
    return '$endpoint · $state · $route 경유';
  }

  @override
  String get connectionsRenameTitle => '연결 이름 바꾸기';

  @override
  String get connectionsRenameField => '연결 이름';

  @override
  String get connectionsRenameEmpty => '이 연결의 이름을 입력하세요.';

  @override
  String connectionsForgetTitle(String name) {
    return '$name을(를) 잊을까요?';
  }

  @override
  String get connectionsForgetMessage =>
      '이 휴대폰은 그 컴퓨터에 더 이상 연결하지 않고 페어링을 잊습니다. 그곳에서 이미 실행 중인 작업은 계속 실행됩니다.';

  @override
  String get connectionsForgetConfirm => '삭제';

  @override
  String connectionsMenuAria(String name) {
    return '$name 추가 작업';
  }

  @override
  String get connectionsMenuForget => '호스트 잊기';

  @override
  String get connectionsShareLink => '페어링 링크 공유';

  @override
  String get connectionsShareDirect => '호스트:포트 + 토큰 공유';

  @override
  String get connectionsShareSsh => 'SSH 연결 공유';

  @override
  String get connectionsShareSubtitle => '홈에서 새 코드를 만들 수 없는 노트북용';

  @override
  String get connectionsShareCopied => '연결 정보를 복사했습니다 — 노트북의 페어링된 홈에 붙여넣으세요';

  @override
  String get hostScanQr => 'QR 스캔';

  @override
  String get hostScanQrSubtitle => '컴퓨터의 코드로 페어링하세요';

  @override
  String get hostPasteLink => '링크 붙여넣기';

  @override
  String get hostPasteLinkSubtitle => 'EnvoyDev의 페어링 링크를 붙여넣으세요';

  @override
  String get hostPasteLinkTitle => '페어링 링크 붙여넣기';

  @override
  String get hostPasteLinkHint => 'envoy://pair?…';

  @override
  String get hostDirectTcp => '직접 TCP';

  @override
  String get hostDirectTcpSubtitle => '호스트, 포트, 선택적 토큰';

  @override
  String get hostRemoteSsh => '원격 SSH';

  @override
  String get hostRemoteSshSubtitle => 'SSH 홉을 거쳐 서비스에 접속';

  @override
  String get hostFieldHostPort => '호스트:포트';

  @override
  String get hostFieldToken => '토큰(이미 페어링했다면 선택)';

  @override
  String get hostFieldTokenHelper => '이 휴대폰에만 보관되며 목록에 표시되지 않습니다.';

  @override
  String get hostFieldLabel => '라벨(선택)';

  @override
  String get hostFieldSshHost => 'SSH 호스트';

  @override
  String get hostFieldUser => '사용자';

  @override
  String get hostFieldSshPort => 'SSH 포트';

  @override
  String get hostFieldPassword => '비밀번호';

  @override
  String get hostFieldDaemon => '원격 서비스(host:port)';

  @override
  String get hostFieldDaemonHelper => '그 컴퓨터에서는 보통 127.0.0.1:4770입니다';

  @override
  String get hostFieldPairingToken => '페어링 토큰(SSH에서는 선택)';

  @override
  String get hostFieldPairingTokenHelper => '터널이 컴퓨터 자체로 들어오므로 신뢰합니다';

  @override
  String get hostRefusedTitle => '컴퓨터를 추가하지 못했습니다';

  @override
  String get hostScanTitle => '페어링 코드 스캔';

  @override
  String get hostScanHint => '컴퓨터의 QR 코드에 카메라를 맞추세요.';

  @override
  String get hostNoHostsTitle => '아직 페어링된 컴퓨터가 없습니다.';

  @override
  String get hostNoHostsBody =>
      '컴퓨터에서 EnvoyDev를 열고 휴대폰 페어링을 선택한 뒤 코드를 스캔하세요. 휴대폰이 연결되어 있지 않아도 에이전트는 계속 실행됩니다.';

  @override
  String get errorPairingEmpty => '페어링 코드가 비어 있습니다.';

  @override
  String get errorPairingMalformed => '페어링 코드로 보이지 않습니다.';

  @override
  String get errorPairingUnreadable =>
      '페어링 코드를 읽을 수 없습니다. 컴퓨터에서 다시 표시해 달라고 하세요.';

  @override
  String get errorPairingAddress => '페어링 코드에 이 앱이 읽을 수 없는 주소가 있습니다.';

  @override
  String get errorPairingOtherApp => '다른 앱의 코드입니다';

  @override
  String get errorAddHostNotHostPort =>
      '호스트와 포트가 아닙니다. “machine:4770”처럼 쓰세요 — 주소와 서비스가 대기하는 포트입니다.';

  @override
  String get errorAddHostNeedsToken =>
      'EnvoyDev는 컴퓨터 자체가 아닌 곳의 접속을 거부하므로 이 경로에는 페어링 링크의 토큰이 필요합니다. QR 스캔이나 링크 붙여넣기를 쓰거나, 여기에 토큰도 붙여넣으세요.';

  @override
  String get errorAddHostSshHost => '터널이 어느 컴퓨터를 거쳐야 합니까? 그 SSH 호스트를 입력하세요.';

  @override
  String get errorAddHostSshPort =>
      'SSH 포트는 1과 65535 사이의 숫자여야 합니다. 기본값은 22입니다.';

  @override
  String get errorAddHostDaemon =>
      '그 컴퓨터의 서비스는 “host:port”로 씁니다. “127.0.0.1:4770”처럼 쓰세요 — 거의 모든 컴퓨터에서 이 값이고, 그 컴퓨터에서 본 주소입니다.';

  @override
  String get pairingNameTitle => '이 연결의 이름 지정';

  @override
  String get pairingNameField => '연결 이름';

  @override
  String get pairingNameHelper => '연결 목록에 표시됩니다 — 주소도 함께 보관됩니다.';

  @override
  String nameTooLong(int count) {
    return '$count자 이내로 입력하세요.';
  }

  @override
  String get settingsTitle => '설정';

  @override
  String get settingsLoadFailed => '설정을 불러오지 못했습니다.';

  @override
  String get settingsSaveFailed => '설정을 저장하지 못했습니다.';

  @override
  String get settingsSaveNoModel => '설정을 저장했습니다. LLM 설정을 저장하려면 모델을 입력하세요.';

  @override
  String get settingsSavedOnComputer => '컴퓨터에 설정을 저장했습니다.';

  @override
  String get settingsSavedLlmFailed => '설정을 저장했지만 LLM 설정은 저장하지 못했습니다.';

  @override
  String get settingsComputerHeading => '컴퓨터에서';

  @override
  String get settingsComputerDetail => '이 설정은 페어링된 컴퓨터에 있습니다. 휴대폰은 값을 바꿀 뿐입니다.';

  @override
  String get settingsPairingHeading => '페어링';

  @override
  String settingsPairingPairedWith(Object name) {
    return '이 휴대폰은 $name와(과) 페어링되어 있습니다.';
  }

  @override
  String get settingsPairingNotPaired =>
      '이 휴대폰에는 해당 컴퓨터와의 페어링이 없습니다. 컴퓨터의 코드를 스캔해 다시 페어링하세요.';

  @override
  String get settingsPairingUnavailable => '이 휴대폰은 저장된 페어링을 읽을 수 없습니다.';

  @override
  String get settingsPairingNotReached => '이 휴대폰에서는 아직 연결되지 않았습니다.';

  @override
  String get settingsPairingJustNow => '방금 연결됨';

  @override
  String get settingsPairingPhoneClock => '이 휴대폰에 이 휴대폰의 시계로 기록되었습니다.';

  @override
  String get settingsPairingLastSeenRecent =>
      '방금 연결됨. 이 휴대폰에 이 휴대폰의 시계로 기록되었습니다.';

  @override
  String settingsPairingLastSeenOn(Object date) {
    return '마지막 연결 $date. 이 휴대폰에 이 휴대폰의 시계로 기록되었습니다.';
  }

  @override
  String get settingsApprovals => '위험한 단계 전에 확인';

  @override
  String get settingsApprovalsDetail => '켜기: 위험한 단계 전에 묻기. 끄기: 이 기기에서는 묻지 않음.';

  @override
  String settingsApprovalsReaches(String agent) {
    return '실행할 때마다 $agent의 자체 정책으로 전달되므로, 확인은 실제 작업이 일어나는 곳에서 이루어집니다.';
  }

  @override
  String settingsApprovalsReachesMode(String agent, String mode) {
    return '끄면 $agent가 “$mode”로 시작하여 묻기 위해 멈추지 않습니다. 켜면 작업에서 고른 모드를 유지합니다.';
  }

  @override
  String settingsApprovalsReachesLaunch(String agent) {
    return '끄면 $agent가 강제 허용으로 시작하여 묻기 위해 멈추지 않습니다. 켜면 평소 권한 프롬프트를 유지합니다. 진행 중인 실행은 끝날 때까지 적용되고, 다음 실행부터 강제 허용을 씁니다.';
  }

  @override
  String settingsApprovalsReachesSession(String agent) {
    return '끄면 EnvoyDev가 실행 중 $agent의 권한 프롬프트를 자동 허용합니다(한 번 / 항상). 켜면 평소 프롬프트를 유지합니다. $agent에는 EnvoyDev가 설정할 별도 YOLO 모드가 없습니다.';
  }

  @override
  String settingsApprovalsReachesApproval(String agent, String mode) {
    return '끄면 $agent가 “$mode”(`--approval-mode yolo`)로 시작하여 묻기 위해 멈추지 않습니다. 켜면 평소 승인 모드를 유지합니다. 진행 중인 실행은 끝날 까지 자동 허용되고, 다음 실행부터 yolo를 씁니다.';
  }

  @override
  String settingsApprovalsUnsupported(String agent) {
    return 'EnvoyDev는 $agent에 대해 이 항목을 바꿀 수 없습니다. 이 에이전트는 설정을 받을 방법이 없고 자체 기준으로 확인합니다. EnvoyDev가 정책이나 무인 모드를 전달할 수 있는 에이전트를 고르거나, $agent 자체의 확인에 답하세요.';
  }

  @override
  String settingsApprovalsUnknown(String agent) {
    return 'EnvoyDev는 $agent가 무엇을 받아들이는지 아직 알지 못하므로, 아무도 읽지 않는 선택을 저장하는 대신 이 항목을 꺼 둡니다.';
  }

  @override
  String get settingsTranscripts => '작업이 끝난 뒤에도 기록 유지';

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
  String get settingsLanguage => '언어';

  @override
  String get settingsLanguageSystem => '휴대폰 설정을 따름';

  @override
  String get settingsDefaultAgent => '새 작업이 시작하는 에이전트';

  @override
  String get settingsLlmHeading => 'LLM';

  @override
  String get settingsLlmDetail => 'Envoy Harness의 기본 URL, 모델, API 키.';

  @override
  String get settingsBaseUrl => '기본 URL';

  @override
  String get settingsBaseUrlHint => '선택 — 비워 두면 제공자 기본값';

  @override
  String get settingsModel => '모델';

  @override
  String get settingsModelHint => 'gpt-4o or anthropic/claude-sonnet-4-5';

  @override
  String get settingsApiKeySaved => 'API 키가 이 기기에 저장되어 있습니다.';

  @override
  String get settingsApiKey => 'API 키';

  @override
  String get settingsApiKeyHint => '저장된 키를 바꾸려면 새 키를 붙여넣으세요';

  @override
  String get settingsLanguageDaemonFailed => '휴대폰은 이 언어로 바뀌었지만 컴퓨터는 바꾸지 못했습니다.';

  @override
  String get networkTitle => '네트워크 상태';

  @override
  String get networkCheckAgain => '다시 확인';

  @override
  String get networkCopyReport => '보고서 복사';

  @override
  String get networkCopied => '네트워크 보고서를 복사했습니다 — 버그 보고서에 붙여넣으세요.';

  @override
  String get networkTokenNote => '페어링 토큰은 자격 증명이라 여기에 표시하지 않습니다.';

  @override
  String get networkComputer => '컴퓨터';

  @override
  String get networkActiveRoute => '사용 중인 경로';

  @override
  String get networkApp => '앱';

  @override
  String get networkPairingHeading => '페어링으로 받은 정보';

  @override
  String get networkDesktopPeerId => '컴퓨터 피어 ID';

  @override
  String get networkDialablePeers => '연결 가능한 피어 주소';

  @override
  String get networkPairingMissing =>
      '둘 다 있어야 피어 투 피어 경로를 쓸 수 있어 이 호스트에는 그 경로가 없습니다. 컴퓨터가 이 필드를 갖기 전에 만든 페어링에는 둘 다 없어서, 휴대폰에는 직접 주소와 릴레이만 남습니다.';

  @override
  String get networkLadderHeading => '이 컴퓨터를 시도한 방식';

  @override
  String get networkLadderNoCandidatesYet =>
      '아직 후보가 없습니다 — 이 컴퓨터로 시도한 것이 없습니다.';

  @override
  String get networkLadderNoCandidates =>
      '이번 순회에서 후보가 나오지 않았습니다: 연결 시도가 몰려 순회를 미뤘거나, 페어링에 주소가 전혀 없습니다.';

  @override
  String networkLadderLimit(int limit, int waiting, int total) {
    return '이번 순회는 최대 $limit개를 시도합니다: $total개 중 $waiting개가 다음 순회를 기다립니다.';
  }

  @override
  String get networkAttemptConnected => '연결됨';

  @override
  String get networkAttemptFailed => '실패';

  @override
  String get networkAttemptNoAnswer => '응답 없음';

  @override
  String get networkAttemptDialling => '연결 중';

  @override
  String get networkAttemptNotTried => '시도 안 함';

  @override
  String get networkAttemptPlanned => '예정';

  @override
  String get networkLastRequestHeading => '컴퓨터로 보낸 마지막 요청';

  @override
  String get networkNothingAsked => '앱을 시작한 뒤로 아직 아무것도 요청하지 않았습니다.';

  @override
  String get networkMethod => '메서드';

  @override
  String get networkOutcome => '결과';

  @override
  String get networkAnswered => '응답함';

  @override
  String get networkTook => '걸린 시간';

  @override
  String get networkLastWalk => '마지막 순회';

  @override
  String get networkPhoneNodeHeading => '이 휴대폰의 libp2p 노드';

  @override
  String get networkNodeNotStarted =>
      '시작되지 않음 — 이번 실행에서는 피어 투 피어 경로를 한 번도 시도하지 않았습니다. 그런 연결을 처음 시도할 때 시작되며, 이 화면을 보는 것으로는 시작되지 않습니다.';

  @override
  String get networkPeerId => '피어 ID';

  @override
  String get networkStarting => '시작 중';

  @override
  String get networkRelayDialling => '릴레이 연결';

  @override
  String get networkEnabled => '사용';

  @override
  String get networkDisabled => '사용 안 함';

  @override
  String get networkRelayReservation => '릴레이 예약';

  @override
  String get networkConnectedPeers => '연결된 피어';

  @override
  String get networkConnectedPeersUnavailable =>
      '알 수 없음 — 공유 노드가 연결 목록을 제공하지 않습니다';

  @override
  String get networkLanPeers => '발견한 LAN 피어';

  @override
  String get networkMdns => 'mDNS';

  @override
  String get networkActive => '활성';

  @override
  String get networkInactive => '비활성';

  @override
  String get networkRegisteredProtocols => '등록된 프로토콜';

  @override
  String get networkHostGeneration => '호스트 세대';

  @override
  String get networkDesktopMeshHeading => '컴퓨터가 자신에 대해 밝히는 내용';

  @override
  String get networkNotAsked =>
      '아직 묻지 않았습니다. “다시 확인”은 컴퓨터에 자신의 mesh 상태를 묻습니다 — “이 휴대폰이 닿지 못한다”와 “닿을 것이 없다”의 차이입니다.';

  @override
  String networkNoUsableAnswer(String reason) {
    return '쓸 수 있는 답이 없습니다: $reason';
  }

  @override
  String get networkUnreadable => '읽을 수 없음';

  @override
  String get networkState => '상태';

  @override
  String get networkItsPeerId => '컴퓨터의 피어 ID';

  @override
  String get networkItsDialable => '컴퓨터의 연결 가능 주소';

  @override
  String get networkItsRelayHints => '컴퓨터의 릴레이 힌트';

  @override
  String get networkPeersConnected => '연결된 피어 수';

  @override
  String get networkItsReason => '컴퓨터의 이유';

  @override
  String get explorerTitle => '탐색기';

  @override
  String get explorerFiles => '파일';

  @override
  String get explorerChanges => '변경';

  @override
  String get explorerFolderEmpty => '이 폴더는 비어 있습니다.';

  @override
  String get explorerCouldNotList => '이 폴더를 나열할 수 없습니다.';

  @override
  String get explorerNotRepo => '이 폴더는 Git 저장소가 아닙니다.';

  @override
  String get explorerNoChanges => '이 폴더에 변경 사항이 없습니다.';

  @override
  String get explorerCommitMessage => '커밋 메시지';

  @override
  String get explorerCommitCta => '커밋';

  @override
  String get explorerCommitStageAll => '모두 스테이지';

  @override
  String explorerCommitDone(String sha) {
    return '$sha을(를) 커밋했습니다.';
  }

  @override
  String explorerStage(String path) {
    return '$path 스테이지';
  }

  @override
  String explorerUnstage(String path) {
    return '$path 스테이지 해제';
  }

  @override
  String get explorerCouldNotRead => '변경 사항을 읽지 못했습니다.';

  @override
  String get explorerKindAdded => '추가됨';

  @override
  String get explorerKindModified => '수정됨';

  @override
  String get explorerKindDeleted => '삭제됨';

  @override
  String get explorerKindRenamed => '이름 변경';

  @override
  String get explorerKindNew => '새 파일';

  @override
  String get explorerKindConflict => '충돌';

  @override
  String get folderTitle => '프로젝트 폴더 선택';

  @override
  String get folderUseThisFolder => '이 폴더 사용';

  @override
  String get folderComputer => '컴퓨터';

  @override
  String get folderDrives => '드라이브';

  @override
  String get folderHome => '홈';

  @override
  String get folderParent => '상위 폴더';

  @override
  String get folderEmpty => '하위 폴더가 없습니다';

  @override
  String get runStop => '중지';

  @override
  String get runStopping => '중지 중…';

  @override
  String get runLive => '실행 중';

  @override
  String get runToggleExplorer => '탐색기 사이드바 전환';

  @override
  String get runCouldNotAnswer => '그 답변을 보내지 못했습니다. 다시 시도하세요.';

  @override
  String get runCouldNotUpdateTask => '컴퓨터의 작업을 갱신하지 못했습니다.';

  @override
  String get runCouldNotSend => '보내지 못했습니다. 다시 시도하세요.';

  @override
  String get runCouldNotStop => '실행을 중지하지 못했습니다. 다시 시도하세요.';

  @override
  String get runNoFolder => '이 작업에는 아직 폴더가 없습니다.';

  @override
  String get runCouldNotOpen => '이 실행을 열지 못했습니다.';

  @override
  String get runEarlierNotHere => '이전 대화가 이 컴퓨터에 없습니다. 새 메시지를 보내면 여기서 시작합니다.';

  @override
  String get runHistoryGap => '이 작업의 기록 일부가 도착하지 않았습니다. 여기 있는 내용은 순서대로입니다.';

  @override
  String get runQueue => '대기';

  @override
  String get runSteer => '개입';

  @override
  String get runJoinsTurn => '지금 턴에 들어갑니다';

  @override
  String get runWaitsTurn => '이 턴이 끝나기를 기다립니다';

  @override
  String get runPlaceholderAnswer => '먼저 위 요청에 답하세요';

  @override
  String get runPlaceholderFollowUp => '이어서 보내기…';

  @override
  String get runPlaceholderContinue => '계속하려면 메시지를 보내세요';

  @override
  String get runYou => '나';

  @override
  String get runYouSteered => '바로 보냄';

  @override
  String get runYouQueued => '대기 중';

  @override
  String get runThoughtTitle => '어떻게 생각했는지';

  @override
  String get runStepsSummary => '단계';

  @override
  String get runStepsWorking => '작업 중…';

  @override
  String get runToolsEditedOne => '파일 1개 편집';

  @override
  String runToolsEditedMany(int count) {
    return '파일 $count개 편집';
  }

  @override
  String get runToolsRanOne => '명령 1회 실행';

  @override
  String runToolsRanMany(int count) {
    return '명령 $count회 실행';
  }

  @override
  String get runToolsSearchedOne => '검색 1회';

  @override
  String runToolsSearchedMany(int count) {
    return '검색 $count회';
  }

  @override
  String get runToolsOtherOne => '도구 1회 사용';

  @override
  String runToolsOtherMany(int count) {
    return '도구 $count회 사용';
  }

  @override
  String get runToolsSummaryEmpty => '도구';

  @override
  String runToolsSummaryTwo(String a, String b) {
    return '$a 및 $b';
  }

  @override
  String runToolsSummaryMany(String head, String last) {
    return '$head 및 $last';
  }

  @override
  String get runToolsSummaryComma => ', ';

  @override
  String get runEmptyTitle => '아직 아무것도 없습니다';

  @override
  String runEmptyBody(String cwd) {
    return '무언가를 요청하면 에이전트가 $cwd에서 작업합니다. 도구 호출, 승인, 변경 내역이 일어나는 대로 여기에 나타납니다.';
  }

  @override
  String get runEmptySuggestionOne => '이 프로젝트가 무엇을 하는지 설명해줘';

  @override
  String get runEmptySuggestionTwo => '실패하는 테스트를 찾아 고쳐줘';

  @override
  String get runEmptySuggestionThree => '최근 변경에 테스트를 추가해줘';

  @override
  String get runTranscriptLoading => '이 턴을 불러오는 중…';

  @override
  String get runComposerQueueStatus => '에이전트가 이 답변을 마치면 보냅니다';

  @override
  String get taskComposerSessionWorking => '작업 중…';

  @override
  String get taskComposerSessionReady => '준비됨 — 원할 때 보내세요; 세션은 열려 있습니다';

  @override
  String get runPlanReviewImplement => '계획대로 구현';

  @override
  String get runPlanReviewRevise => '계속 계획';

  @override
  String get runPlanReviewQuestion => '이 계획대로 구현할까요?';

  @override
  String get runToolDetails => '세부 정보';

  @override
  String get runAnswered => '답변함';

  @override
  String runAnsweredWith(String option) {
    return '답변함: $option';
  }

  @override
  String get runNeedsAnswer => '에이전트가 당신의 답변을 기다립니다';

  @override
  String get runApprovalStopAsking => '다시 묻지 않음';

  @override
  String get runApprovalStopAskingSession => '이번 실행에서는 다시 묻지 않음';

  @override
  String get runApprovalStopAskingMachine => '이 기기에서는 다시 묻지 않음';

  @override
  String get runApprovalStopAskingHint =>
      '이번 실행: 끝날 때까지 이후 단계를 허용. 이 기기: 설정 → 위험한 단계 전에 확인 끔.';

  @override
  String get runApprovalAnswerBelow => '아래 입력란에서 답하세요';

  @override
  String get runPlanTitle => '계획';

  @override
  String runPlanProgress(int done, int total) {
    return '계획 · $done/$total';
  }

  @override
  String get runPlanPriorityHigh => '높음';

  @override
  String approvalQuestionTool(String tool) {
    return '에이전트가 “$tool”을(를) 실행하도록 허용할까요?';
  }

  @override
  String approvalQuestionStep(String step) {
    return '“$step”을(를) 허용할까요?';
  }

  @override
  String get approvalQuestionGeneric => '에이전트가 계속하도록 허용할까요?';

  @override
  String get approvalQuestionAsk => '에이전트가 질문을 했습니다.';

  @override
  String get approvalDetail =>
      '이 단계 전에 멈춰 있고 당신이 답하기 전에는 계속하지 않습니다. 허용하면 같은 작업은 이 프로젝트에서 다시 묻지 않습니다.';

  @override
  String get approvalDetailRemember => '허용하면 같은 단계는 이 프로젝트에서 다시 묻지 않습니다.';

  @override
  String get approvalDetailPick => '하나를 고르세요. 이 답은 이 질문에만 적용됩니다.';

  @override
  String get approvalDetailMultiple =>
      '해당하는 항목을 모두 고른 다음 확인하세요. 이 답은 이 질문에만 적용됩니다.';

  @override
  String get approvalDetailText => '답을 입력하세요. 보내기 전에는 에이전트가 계속하지 않습니다.';

  @override
  String get approvalAllow => '허용';

  @override
  String get approvalDeny => '허용 안 함';

  @override
  String get runApprovalNeedsDecision => '에이전트가 결정을 기다리고 있습니다.';

  @override
  String get runNoLongerWaiting => '더 이상 기다리지 않습니다.';

  @override
  String get runYourAnswer => '답변 입력';

  @override
  String get runToolFallback => '도구';

  @override
  String runNoteDiff(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '파일 $count개를 변경했습니다.',
      one: '파일 1개를 변경했습니다.',
    );
    return '$_temp0';
  }

  @override
  String runNoteContext(int percent) {
    return '컨텍스트가 $percent% 찼습니다.';
  }

  @override
  String get runNoteFinished => '완료했습니다.';

  @override
  String get runNoteStopped => '중지했습니다.';

  @override
  String get runNoteStoppedBefore => '끝나기 전에 중지했습니다. 더 자세한 내용은 기록되지 않았습니다.';

  @override
  String get runNoteEnded => '종료했습니다.';

  @override
  String get runStopRefusal => '에이전트가 이 요청의 계속 진행을 거절했습니다.';

  @override
  String get runStopMaxIterations => '에이전트가 반복 한도를 모두 썼지만 끝내지 못했습니다.';

  @override
  String get runStopUnknown => '에이전트가 오류로 중지했습니다.';

  @override
  String get runAuthWaiting => '에이전트에 로그인하는 중… 이미 로그인한 상태여도 약 1분 정도 걸릴 수 있습니다.';

  @override
  String get runIdleWaiting =>
      '답변이 끝났습니다. 준비되면 다음 메시지를 보내세요 — 다음 답변이 빠르도록 세션을 열어 둡니다.';

  @override
  String get runRetriableLeakRetrying => '에이전트 연결이 답변 중간에 끊겼습니다. 다시 시도하는 중…';

  @override
  String get runRetriableLeakAfterTools =>
      '도구 실행 후 에이전트 연결이 끊겼습니다. 이어서 보내 계속하세요 — 도구는 다시 실행하지 않았습니다.';

  @override
  String get runToolRunnerRetrying => '도구가 잠시 실패했습니다. 다시 시도하는 중…';

  @override
  String get runToolRunnerFailed =>
      '도구가 일시적으로 중단되었습니다. 다시 보내 재시도하거나, Cursor 도구 실행기를 피하려면 에이전트를 바꾸세요.';

  @override
  String get runToolRunnerFailedQueued =>
      '도구가 일시적으로 중단되었습니다. 대기 중이던 후속 메시지 1개가 보내지지 않았습니다. 다시 보내거나 에이전트를 바꾸세요.';

  @override
  String runToolRunnerFailedQueuedMany(int count) {
    return '도구가 일시적으로 중단되었습니다. 대기 중이던 후속 메시지 $count개가 보내지지 않았습니다. 다시 보내거나 에이전트를 바꾸세요.';
  }

  @override
  String get runRetriableLeakFailed => '에이전트 연결이 답변 중간에 끊겼습니다. 다시 보내 재시도하세요.';

  @override
  String get runRetriableLeakFailedQueued =>
      '에이전트 연결이 답변 중간에 끊겼습니다. 대기 중이던 후속 메시지 1개가 보내지지 않았습니다. 다시 보내 재시도하세요.';

  @override
  String runRetriableLeakFailedQueuedMany(int count) {
    return '에이전트 연결이 답변 중간에 끊겼습니다. 대기 중이던 후속 메시지 $count개가 보내지지 않았습니다. 다시 보내 재시도하세요.';
  }

  @override
  String get attachAdd => '이미지 추가';

  @override
  String get attachTooltip => '첨부';

  @override
  String get attachPaste => '이미지 붙여넣기';

  @override
  String get attachFile => '파일 추가';

  @override
  String attachRemove(String name) {
    return '$name 제거';
  }

  @override
  String get attachTooBig => '파일이 너무 커서 첨부할 수 없습니다.';

  @override
  String get attachBinary => '이미지와 텍스트 파일만 첨부할 수 있습니다.';

  @override
  String get attachUnreadable => '이 파일을 읽을 수 없습니다.';

  @override
  String get attachEmpty => '이 파일은 비어 있습니다.';

  @override
  String attachLimit(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '최대 $count개까지 첨부할 수 있습니다.',
      one: '파일 1개까지 첨부할 수 있습니다.',
    );
    return '$_temp0';
  }

  @override
  String get attachClipboardMissing => '클립보드에 이미지가 없습니다.';

  @override
  String get attachFailed => '파일을 첨부할 수 없습니다.';

  @override
  String get attachImagesOnly => '첨부한 이미지를 봐 주세요.';

  @override
  String get attachImagesOnlyMany => '첨부한 이미지들을 봐 주세요.';

  @override
  String attachNamed(String names) {
    return '첨부: $names';
  }

  @override
  String get addProjectTitle => '프로젝트 추가';

  @override
  String get addProjectDetail => '이 컴퓨터의 폴더를 고르세요. 에이전트는 그 안에서 실행됩니다.';

  @override
  String get addProjectFolder => '폴더';

  @override
  String get addProjectFolderHint => '/Users/you/work/repo';

  @override
  String get addProjectBrowse => '선택…';

  @override
  String get addProjectDefaultAgent => '기본 에이전트';

  @override
  String get addProjectChooseFolder => '이 컴퓨터의 폴더를 고르세요.';

  @override
  String get addProjectSubmit => '프로젝트 추가';

  @override
  String get markdownMermaid =>
      'Mermaid 다이어그램 — 소스는 여기에 표시되고, 차트는 컴퓨터의 데스크톱 앱이 그립니다.';

  @override
  String get markdownCopy => '복사';

  @override
  String get markdownCopied => '복사됨';

  @override
  String projectListAttention(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '작업 $count개가 당신을 기다립니다',
      one: '작업 1개가 당신을 기다립니다',
    );
    return '$_temp0';
  }

  @override
  String get projectListNoProjects => '아직 프로젝트가 없습니다 — 이 컴퓨터에서 폴더를 추가하세요.';

  @override
  String get projectListNoMatch => '검색과 일치하는 것이 없습니다.';

  @override
  String projectListCouldNotLoad(String detail) {
    return '이 컴퓨터에서 작업을 불러올 수 없습니다. $detail';
  }

  @override
  String get commonConnectionFailed => '연결하지 못했습니다.';

  @override
  String get projectListCouldNotChangeAgent => '프로젝트 에이전트를 변경할 수 없습니다.';

  @override
  String projectListRemoveTitle(String project) {
    return '“$project”을(를) 제거할까요?';
  }

  @override
  String get projectListRemoveMessage =>
      '프로젝트가 EnvoyDev에서 사라지고 그 작업도 목록에서 사라집니다 — 삭제가 아니라 보관이며, 그 폴더의 어떤 것도 건드리지 않습니다. 프로젝트 제거는 되돌릴 수 없습니다.';

  @override
  String projectListRemoveFailed(String project) {
    return '“$project”을(를) 제거할 수 없습니다. 아직 목록에 있습니다.';
  }

  @override
  String projectListRemoved(String project) {
    return '“$project”을(를) 제거했습니다.';
  }

  @override
  String projectListRemovedArchived(String project, int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '작업 $count개를 보관했습니다.',
      one: '작업 1개를 보관했습니다.',
    );
    return '“$project”을(를) 제거했습니다. $_temp0';
  }

  @override
  String taskRemoveTitle(String title) {
    return '“$title”을(를) 제거할까요?';
  }

  @override
  String get taskRemoveMessage =>
      '작업 목록에서 사라집니다. 폴더와 파일, 기록은 이 컴퓨터에 그대로 남습니다 — 보관은 삭제가 아닙니다.';

  @override
  String projectListRemoveTaskFailed(String title) {
    return '“$title”을(를) 제거할 수 없습니다. 아직 목록에 있습니다.';
  }

  @override
  String get runCouldNotRemove => '이 작업을 제거할 수 없습니다. 아직 여기에 있습니다.';

  @override
  String get projectListRenameTaskTitle => '작업 이름 바꾸기';

  @override
  String get projectListRenameTaskField => '작업 이름';

  @override
  String get projectListRenameTaskEmpty => '이 작업의 이름을 입력하세요.';

  @override
  String projectListRenameTaskFailed(String title) {
    return '“$title”의 이름을 바꿀 수 없습니다. 이름은 그대로입니다.';
  }

  @override
  String projectListNetworkStatusFor(String host, String state) {
    return '$host의 네트워크 상태 — $state';
  }

  @override
  String projectListSwitchConnection(String host) {
    return '연결 전환 — 현재: $host';
  }

  @override
  String get projectListNoTasks => '아직 이 프로젝트에 작업이 없습니다';

  @override
  String projectListAgentFor(String project) {
    return '“$project”의 에이전트';
  }

  @override
  String get projectListChangeAgent => '에이전트 변경';

  @override
  String gitBranchesAria(String project) {
    return '$project의 브랜치';
  }

  @override
  String get gitBranchesTitle => '브랜치';

  @override
  String gitBranchesChip(String branch) {
    return '브랜치: $branch';
  }

  @override
  String get gitBranchesDetachedChip => '브랜치 없음';

  @override
  String get gitBranchesDetached => '이 저장소는 HEAD가 분리되어 있어 현재 브랜치가 없습니다.';

  @override
  String get gitBranchesEmpty => '이 저장소에는 아직 브랜치가 없습니다.';

  @override
  String get gitBranchesNew => '새 브랜치';

  @override
  String get gitBranchesName => '브랜치 이름';

  @override
  String get gitBranchesCreate => '만들고 전환';

  @override
  String gitBranchesSwitched(String branch) {
    return '$branch(으)로 전환했습니다.';
  }

  @override
  String gitBranchesCreated(String branch) {
    return '$branch을(를) 만들고 전환했습니다.';
  }

  @override
  String gitMergeInto(String branch, String current) {
    return '$branch을(를) $current에 병합';
  }

  @override
  String get gitMergeCta => '병합';

  @override
  String gitMergeDone(String branch, String into) {
    return '$branch을(를) $into에 병합했습니다.';
  }

  @override
  String get gitFetchCta => '가져오기';

  @override
  String gitFetchDone(String summary) {
    return '가져왔습니다. $summary';
  }

  @override
  String get gitFetchNothing => '가져왔습니다. 새로운 것은 없습니다.';

  @override
  String get gitPullCta => '풀';

  @override
  String gitPullDone(String summary) {
    return '풀했습니다. $summary';
  }

  @override
  String get gitPullNothing => '풀했습니다. 이미 최신입니다.';

  @override
  String errorGitMergeConflict(String branch, String files) {
    return '$branch을(를) 자동으로 병합할 수 없습니다. 다음 파일이 충돌합니다: $files. 아무것도 바뀌지 않았습니다 — 브랜치와 작업 트리는 그대로입니다.';
  }

  @override
  String get errorGitPullDiverged =>
      '컴퓨터의 브랜치와 원격의 브랜치가 모두 바뀌어 pull로 합칠 수 없습니다. 병합하거나 브랜치를 push하세요.';

  @override
  String get gitStashTitle => '스태시';

  @override
  String get gitStashCta => '스태시';

  @override
  String get gitStashDone => '치워 두었습니다.';

  @override
  String get gitStashPop => '되돌리기';

  @override
  String get gitStashDrop => '버리기';

  @override
  String get gitStashConfirm => '이 스태시를 버릴까요?';

  @override
  String get errorGitNothingToStash =>
      '치워 둘 변경이 없습니다. 이 폴더에서 커밋되지 않은 변경이 있는 파일이 없습니다.';

  @override
  String get errorGitStashDirty =>
      '스태시를 되돌리려면 작업 트리가 깨끗해야 합니다. 먼저 이 폴더의 변경을 커밋하거나 스태시하세요.';

  @override
  String errorGitStashConflict(String files) {
    return '이 스태시는 깨끗하게 되돌릴 수 없습니다. 다음 파일이 충돌합니다: $files. 아무것도 변경되지 않았고 스태시는 그대로 있습니다.';
  }

  @override
  String errorGitMergeUnresolved(String files) {
    return '머지가 끝나지 않았습니다: $files에 아직 충돌이 있습니다. 해결하고 머지를 끝내거나 취소하세요.';
  }

  @override
  String get errorGitMergeNone => '진행 중인 머지가 없어 끝내거나 취소할 것이 없습니다.';

  @override
  String errorGitConflicted(String files) {
    return '이 저장소에는 해결되지 않은 충돌이 있습니다: $files. EnvoyDev가 시작한 작업이 아닙니다. 여기서 다른 일을 하기 전에 그쪽에서 끝내거나 되돌리세요.';
  }

  @override
  String errorGitMergeResolveFailed(String detail) {
    return '에이전트를 시작할 수 없어 머지를 되돌렸고 아무것도 바뀌지 않았습니다: $detail';
  }

  @override
  String get gitMergeStopped => '머지가 충돌로 멈췄습니다.';

  @override
  String gitMergeStoppedFrom(String branch) {
    return '$branch 머지가 충돌로 멈췄습니다.';
  }

  @override
  String get gitMergeResolved => '모든 충돌이 해결되었습니다. 머지를 끝내면 기록됩니다.';

  @override
  String get gitMergeResolve => '에이전트로 해결';

  @override
  String get gitMergeFinish => '머지 끝내기';

  @override
  String get gitMergeAbort => '머지 취소';

  @override
  String gitMergeResolving(String task) {
    return '에이전트가 이 머지를 해결하고 있습니다: $task.';
  }

  @override
  String get gitMergeAborted => '머지를 취소했습니다. 아무것도 병합되지 않았습니다.';

  @override
  String get gitMergeRecorded => '머지를 기록했습니다.';

  @override
  String get gitBranchesConflictsChip => '충돌';

  @override
  String get newTaskNoProjects => '이 컴퓨터에 프로젝트를 먼저 추가한 뒤 다시 시도하세요.';

  @override
  String get newTaskProjectLabel => '프로젝트';

  @override
  String get newTaskPromptHint => '작업 설명';

  @override
  String newTaskCouldNotStart(String detail) {
    return '그 작업을 시작할 수 없습니다. $detail';
  }

  @override
  String get composerAgentDefault => '에이전트 자체 기본값';

  @override
  String get composerUse => '사용';

  @override
  String get composerAgentBare => '에이전트';

  @override
  String composerModelValue(String value) {
    return '모델: $value';
  }

  @override
  String composerModeValue(String value) {
    return '모드: $value';
  }

  @override
  String composerAgentValue(String value) {
    return '에이전트: $value';
  }

  @override
  String get composerAgentTooltip => '이 작업의 코딩 에이전트 변경';

  @override
  String composerThinkingValue(String value) {
    return '사고: $value';
  }

  @override
  String get projectListSearchHint => '작업, 저장소, 경로 검색';

  @override
  String get projectListRemoveConfirm => '프로젝트 제거';

  @override
  String projectListNewTaskIn(Object project) {
    return '$project의 새 작업';
  }

  @override
  String get newTaskTitle => '새 작업';

  @override
  String get newTaskSubmitting => '추가 중…';

  @override
  String get runRemoveTask => '작업 제거';

  @override
  String get composerDefault => '기본값';

  @override
  String get composerModeSheet => '모드';

  @override
  String get composerModeTooltip => '이 작업에서 에이전트가 할 수 있는 일';

  @override
  String get composerModelSheet => '모델';

  @override
  String get composerModelTooltip => '이 작업에서 에이전트가 사용하는 모델';

  @override
  String get composerModelHint => '제공자/모델';

  @override
  String get composerModelCustom => 'Custom…';

  @override
  String get composerThinkingSheet => '사고';

  @override
  String get composerThinkingTooltip => '에이전트가 답하기 전에 얼마나 생각할지';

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
  String get composerPlanOn => '계획';

  @override
  String get composerPlanOff => '에이전트';

  @override
  String get composerPlanTooltip => '계획은 살펴보고 제안합니다. 에이전트가 작업합니다';

  @override
  String get composerAutonomyAskingOn => '확인 켜짐';

  @override
  String get composerAutonomyAskingOff => '확인 꺼짐';

  @override
  String get composerAutonomyFullAccess => '전체 액세스';

  @override
  String get composerAutonomyReadOnly => '읽기 전용';

  @override
  String get composerAutonomyDefault => '기본';

  @override
  String get composerAutonomyConfirmTitle => '전체 액세스를 켤까요?';

  @override
  String get composerAutonomyConfirmBody =>
      '전체 액세스는 이 기기에서 확인을 끄고, 이 에이전트가 승인 없이 파일을 편집하고 도구를 실행하도록 합니다. 원치 않는 편집, 데이터 손실, 예상치 못한 동작의 위험이 커집니다. 설정에서 다시 켤 수 있습니다.';

  @override
  String get composerAutonomyConfirm => '예, 계속합니다';

  @override
  String get composerAutonomySheet => '자율성';

  @override
  String get composerAutonomyUnavailable =>
      '이 에이전트는 계속 스스로 권한을 요청합니다. 여기서는 전체 접근을 쓸 수 없습니다 — 프롬프트에서 항상 허용을 쓰거나, 기기 질문 끄기는 Envoy / Claude / Codex를 선택하세요.';

  @override
  String get composerDomainOff => '도구 끔';

  @override
  String get composerDomainMobile => '폰 및 시뮬레이터';

  @override
  String get composerDomainWebdev => '브라우저';

  @override
  String get composerDomainSheet => '도구';

  @override
  String get composerDomainTooltip => 'Envoy Harness용 폰·시뮬레이터 또는 브라우저 도구 잠금 해제';

  @override
  String get composerAutonomyTooltip => '이 에이전트가 묻는 빈도 — 읽기 전용, 기본 또는 전체 액세스';

  @override
  String get taskPostureAria => '이 작업의 자율성';

  @override
  String get taskUntitled => '제목 없는 작업';

  @override
  String get projectUnknown => '알 수 없는 프로젝트';

  @override
  String get statusQueued => '대기 중';

  @override
  String get statusDone => '완료';

  @override
  String get statusFailed => '실패';

  @override
  String get statusUnknown => '알 수 없음';

  @override
  String get statusNeedsAnswer => '당신의 답변 필요';

  @override
  String get statusWorking => '실행 중';

  @override
  String get statusIdle => '준비됨';

  @override
  String get statusStopped => '중지됨';

  @override
  String get teamJobCreateTitle => '팀 작업';

  @override
  String teamJobCreateBlurb(String project) {
    return '$project에서 함께 작업합니다.';
  }

  @override
  String get teamJobCreateTeam => '팀';

  @override
  String get teamJobCreateJobTitle => '제목';

  @override
  String get teamJobCreateJobGoal => '목표';

  @override
  String get teamJobCreateSubmit => '초안 만들기';

  @override
  String get teamJobCreateDraftHint => '크루가 온라인이 되면 나중에 시작하세요.';

  @override
  String get teamJobCrewNoJoiners => '다른 기기를 초대하세요. 초안은 만들 수 있습니다.';

  @override
  String teamJobCrewAllOffline(String machines) {
    return '$machines이(가) 온라인될 때까지 기다리는 중.';
  }

  @override
  String get jobPaneCrewNoSteps => '시작하기 전에 단계를 추가하세요(단계 템플릿 사용).';

  @override
  String get jobPaneCrewNoMembers => '이 팀에는 아직 기기가 없습니다. 팀에서 초대하세요.';

  @override
  String jobPaneCrewAllOffline(String machines) {
    return '온라인 기기가 없습니다. 대기 중: $machines.';
  }

  @override
  String jobPaneCrewMissingRoles(String roles) {
    return '온라인 기기가 제공하지 않음: $roles. 팀에서 역할을 고치거나 맞는 피어를 기다리세요.';
  }

  @override
  String get jobPaneStart => '작업 시작';

  @override
  String get teamJobStartBlocked => '시작하기 전에 구성원을 맞추세요.';

  @override
  String get teamJobGitOk => 'Git 준비됨 — 원격이 있는 저장소.';

  @override
  String get teamJobGitPathMissing => '프로젝트 폴더가 없습니다.';

  @override
  String get teamJobGitNotARepo =>
      '이 프로젝트는 Git 저장소가 아닙니다. 팀 작업은 파일 공유에 Git이 필요합니다.';

  @override
  String get teamJobGitNoRemote => '팀 작업을 시작하기 전에 Git 원격(예: origin)을 추가하세요.';

  @override
  String get teamJobGitMissing => '이 기기에서 Git을 사용할 수 없습니다.';

  @override
  String get teamJobGitChecking => 'Git 확인 중…';

  @override
  String get errorJobNotDrafting => '초안 상태의 작업만 시작할 수 있습니다.';

  @override
  String get errorOriginClientOnly => '이 기기의 EnvoyDev 또는 그에 페어링된 휴대전화가 필요합니다.';

  @override
  String get projectListTeamJob => '팀 작업';

  @override
  String get teamJobCrewNoTeamDesktop => '데스크톱 EnvoyDev에서 팀을 만든 뒤 당겨서 새로고침하세요.';

  @override
  String get teamJobNeedsDesktopHint => '추방, 토큰 교체, 재배정은 데스크톱 Job 창에서 합니다.';

  @override
  String get teamJobReadyToStart => '크루와 Git이 준비되었습니다 — 시작할 수 있습니다.';

  @override
  String get teamJobWatchTitle => '팀 작업';

  @override
  String get teamJobStepsHeading => '단계';

  @override
  String get teamJobLedgerHeading => '최근 메모';

  @override
  String get teamJobStatusDrafting => '초안';

  @override
  String get teamJobStatusPaused => '일시 중지';

  @override
  String get teamJobStepPending => '대기';

  @override
  String get teamJobStepOffered => '제안됨';

  @override
  String get commonRefresh => '새로고침';

  @override
  String get jobPaneApprove => '허용';

  @override
  String get jobPaneDeny => '허용 안 함';

  @override
  String get jobPaneNeedsApproval => '이 단계 승인 대기';

  @override
  String get teamJobExistingHeading => '이 프로젝트의 팀 작업';

  @override
  String get teamJobNewCta => '새 팀 작업';

  @override
  String get teamJobBackToList => '작업 목록으로';

  @override
  String get teamJobBackToEdit => '편집으로 돌아가기';

  @override
  String get teamJobPeersHeading => '기기';

  @override
  String get teamJobPeerOnline => '온라인';

  @override
  String get teamJobPeerDegraded => '불안정';

  @override
  String get teamJobPeerOffline => '오프라인';

  @override
  String get errorJobGitNotARepo =>
      '해당 폴더는 Git 저장소가 아닙니다. 팀 작업은 Git으로 작업을 공유합니다 — 저장소를 초기화하거나 클론하세요.';

  @override
  String get errorJobGitNoRemote =>
      '이 Git 저장소에 원격이 없습니다. 팀원이 pull/push할 수 있도록 origin(또는 다른 원격)을 추가하세요.';

  @override
  String get errorJobGitMissingInstall =>
      '이 기기에 Git이 설치되어 있지 않거나 PATH에 없습니다. 팀 작업 단계를 수락하기 전에 Git을 설치하세요.';

  @override
  String get errorJobGitSyncDirty =>
      '이 폴더에 커밋되지 않은 변경이 있습니다. 팀 잡 단계를 수락하기 전에 커밋하거나 stash하세요.';

  @override
  String get errorJobGitSyncDiverged =>
      '로컬과 원격 브랜치가 모두 바뀌어 fast-forward pull을 할 수 없습니다.';

  @override
  String get errorJobGitSyncPullFailed =>
      'Git pull에 실패했습니다. 원격과 인증을 확인한 뒤 다시 시도하세요.';

  @override
  String get errorJobGitSyncBranchInvalid => '해당 브랜치 이름은 Git에서 유효하지 않습니다.';

  @override
  String get errorJobGitSyncBranchFailed => '단계 브랜치를 체크아웃하거나 만들 수 없습니다.';

  @override
  String get errorJobGitSyncPushFailed =>
      'Git push에 실패했습니다. 원격과 인증을 확인한 뒤 다시 시도하세요.';

  @override
  String get errorTeamMembersMayNotStart =>
      '이 팀은 멤버가 작업을 시작할 수 없습니다. 호스트에게 설정 → 팀에서 켜 달라고 요청하세요.';

  @override
  String get teamJobStepWaitingPeer => '기기 대기 중';

  @override
  String teamJobStepWaitingPeerDetail(String machine) {
    return '$machine이(가) 돌아오면 다시 시도합니다';
  }

  @override
  String get errorJobMissing => '해당 id의 작업이 없습니다.';

  @override
  String get errorJobStepMissing => '해당 id의 단계가 없습니다.';

  @override
  String get errorJobStepsLocked => '단계는 작업이 초안 또는 실행 중일 때만 편집할 수 있습니다.';

  @override
  String errorJobWriterLock(String key) {
    return '두 구현 단계가 워킹트리 키 “$key”를 공유합니다.';
  }

  @override
  String get errorJobNotRunning => '작업이 이 작업을 허용하는 상태가 아닙니다.';

  @override
  String get errorJobDeps => '단계 종속성이 충족되지 않았습니다.';

  @override
  String get errorJobNoSteps => '시작하기 전에 단계를 하나 이상 추가하세요.';

  @override
  String errorJobNoCandidate(String role) {
    return '역할 “$role”을(를) 제공하는 온라인 기기가 없습니다. 팀을 고친 뒤 다시 시작하세요.';
  }

  @override
  String get errorJobStepsInFlight =>
      '이미 진행 중인 단계는 바꿀 수 없습니다. 먼저 작업을 일시 중지하거나 대기 중인 단계만 편집하세요.';

  @override
  String get errorJobOfferMissing => '해당 id의 제안이 없습니다.';

  @override
  String get errorJobOfferClosed => '해당 제안은 더 이상 대기 중이 아닙니다.';

  @override
  String get errorJobExhausted => '단계의 재시도 및 재할당을 모두 사용했습니다.';

  @override
  String get errorJobPathMissing =>
      '이 기기에 해당 폴더가 없습니다. 프로젝트를 클론해 연 뒤 다시 시도하세요.';

  @override
  String get errorJobFailed => '이 작업이 실패했습니다.';

  @override
  String get jobPaneHasGap => '이벤트 공백 — 일부 진행 상황이 빠졌을 수 있습니다';

  @override
  String get workAttentionAria => '당신이 필요한 작업 항목';

  @override
  String get workAttentionHeading => '작업 항목';

  @override
  String get workAttentionStageDelivery => '입력 미전달';

  @override
  String get workAttentionStageAnswer => '답변 대기';

  @override
  String get workAttentionStageReview => '검토 대기';

  @override
  String get workAttentionStageBlocked => '차단됨';

  @override
  String get workAttentionOpenTask => '작업 열기';

  @override
  String get workAttentionRetry => '다시 시도';

  @override
  String get workAttentionStop => '중지';

  @override
  String get workAttentionAnswerPlaceholder => '당신의 답변';

  @override
  String get workAttentionAnswerSend => '보내기';

  @override
  String get teamJobPause => '일시 중지';

  @override
  String get teamJobStop => '중지';

  @override
  String get teamJobResume => '재개';

  @override
  String get teamJobTemplate => '단계 템플릿';

  @override
  String get teamJobOpenRun => '실행 열기';

  @override
  String teamJobStepPhase(String phase) {
    return '$phase';
  }

  @override
  String get teamJobRecentHeading => '최근 팀 작업';

  @override
  String get welcomeSkip => '건너뛰기';

  @override
  String get welcomeNext => '다음';

  @override
  String get welcomeSlide1Title => 'EnvoyDev에 오신 것을 환영합니다';

  @override
  String get welcomeSlide1Body =>
      'EnvoyDev는 컴퓨터에서 실행되는 코딩 에이전트를 위한 휴대폰 동반 앱입니다. 작업을 확인하고 도구를 승인하며 어디서든 상황을 파악하세요.';

  @override
  String get welcomeSlide2Title => '작업은 컴퓨터에서 진행됩니다';

  @override
  String get welcomeSlide2Body =>
      'Mac 또는 Windows PC에 EnvoyDev를 설치하세요. 에이전트·프로젝트·설정은 그 기기에 남고, 휴대폰은 원격 창입니다.';

  @override
  String get welcomeSlide3Title => 'QR로 페어링';

  @override
  String get welcomeSlide3Body =>
      '컴퓨터에서 EnvoyDev를 열고 페어링 QR을 표시하세요. 이 휴대폰에서 지금 페어링(또는 나중에 호스트 추가)을 누른 뒤 스캔하세요. 페어링 링크를 붙여넣을 수도 있습니다.';

  @override
  String get welcomeSlideRequiredTitle => '시작하려면 페어링';

  @override
  String get welcomeSlideRequiredBody =>
      'EnvoyDev에는 데스크톱 앱이 실행 중인 컴퓨터가 필요합니다. 에이전트는 거기에서 실행됩니다. 계속하려면 이 휴대폰을 그 컴퓨터와 페어링하세요.';

  @override
  String get setupGuideTitle => 'EnvoyDev 사용 방법';

  @override
  String get setupGuideIntro =>
      '휴대폰의 EnvoyDev는 컴퓨터의 EnvoyDev와 통신합니다. 데스크톱을 설치하고 한 번 페어링하면 어디서든 에이전트를 확인할 수 있습니다.';

  @override
  String get setupGuidePairRequiredTitle => '계속하려면 페어링';

  @override
  String get setupGuidePairRequiredBody =>
      'EnvoyDev는 컴퓨터의 휴대폰 동반 앱입니다. 페어링된 컴퓨터가 없으면 여기에 표시할 내용이 없습니다.';

  @override
  String get setupGuideStep1Title => '컴퓨터 준비';

  @override
  String get setupGuideStep1Body =>
      'Mac 또는 Windows PC가 필요합니다. 그 기기가 EnvoyDev 호스트가 되며 에이전트가 거기에서 실행됩니다.';

  @override
  String get setupGuideStep2Title => 'EnvoyDev 다운로드 및 설치';

  @override
  String get setupGuideStep2Body =>
      '다운로드 페이지를 열고 그 컴퓨터에 EnvoyDev를 설치한 뒤 실행을 유지하세요.';

  @override
  String get setupGuideDownloadCta => 'EnvoyDev 다운로드 열기';

  @override
  String get setupGuideStep3Title => '페어링 QR 표시';

  @override
  String get setupGuideStep3Body =>
      '데스크톱 EnvoyDev에서 휴대폰 페어링을 열고 QR을 화면에 유지하세요.';

  @override
  String get setupGuideStep4Title => '이 휴대폰으로 스캔';

  @override
  String get setupGuideStep4Body =>
      '아래 지금 페어링(또는 나중에 호스트 추가)을 탭하세요. 카메라 권한을 허용한 뒤 QR을 스캔합니다. envoy:// 링크를 붙여넣을 수도 있습니다.';

  @override
  String get setupGuideStep5Title => '연결되었습니다';

  @override
  String get setupGuideStep5Body =>
      '페어링이 끝나면 이 휴대폰에 그 컴퓨터의 프로젝트와 작업이 표시됩니다. 휴대폰 연결 여부와 관계없이 에이전트는 계속 실행됩니다.';

  @override
  String get setupGuideNoHomeTitle => '나중에 페어링해도 됩니다';

  @override
  String get setupGuideNoHomeBody =>
      '지금은 계속하고 언제든지 호스트 추가에서 페어링할 수 있습니다. 페어링된 컴퓨터가 없으면 여기에 표시할 내용이 없습니다.';

  @override
  String get setupGuidePairCta => '지금 페어링';

  @override
  String get setupGuidePairLaterCta => '나중에 페어링';

  @override
  String get setupGuideSkipCta => '먼저 둘러보기';

  @override
  String get setupGuideDoneCta => '확인';

  @override
  String get settingsSetupGuideSubtitle => '데스크톱 앱 설치 및 이 휴대폰 페어링 방법.';
}
