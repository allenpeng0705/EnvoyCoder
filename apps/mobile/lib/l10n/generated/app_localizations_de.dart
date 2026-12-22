// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for German (`de`).
class AppLocalizationsDe extends AppLocalizations {
  AppLocalizationsDe([String locale = 'de']) : super(locale);

  @override
  String get appName => 'EnvoyDev';

  @override
  String get commonAdd => 'Hinzufügen';

  @override
  String get commonCancel => 'Abbrechen';

  @override
  String get commonClear => 'Löschen';

  @override
  String get commonConfirm => 'Bestätigen';

  @override
  String get commonContinue => 'Weiter';

  @override
  String get commonNone => 'Keine';

  @override
  String get commonNotSet => 'Nicht gesetzt';

  @override
  String get commonOk => 'Verstanden';

  @override
  String get commonRemove => 'Entfernen';

  @override
  String get commonRename => 'Umbenennen';

  @override
  String get commonSave => 'Speichern';

  @override
  String get commonSaving => 'Speichert…';

  @override
  String get connectionStateConnected => 'Verbunden';

  @override
  String get connectionStateConnecting => 'Verbindet…';

  @override
  String get connectionStateReconnecting =>
      'Neuverbindung — deine Aufgaben laufen weiter';

  @override
  String get connectionStateFailed => 'Nicht erreichbar';

  @override
  String get connectionStateIdle => 'Noch nicht verbunden';

  @override
  String get connectionsTitle => 'Verbindungen';

  @override
  String connectionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Rechner',
      one: '1 Rechner',
    );
    return '$_temp0';
  }

  @override
  String get connectionsAddHost => 'Host hinzufügen';

  @override
  String get connectionsAddHostSubtitle => 'Code scannen oder Adresse eingeben';

  @override
  String get connectionsEmpty => 'Noch kein Rechner gekoppelt.';

  @override
  String get connectionsPairingRefused =>
      'Dieser Rechner hat die Kopplung dieses Telefons abgelehnt';

  @override
  String connectionsPairingRefusedDetail(Object name) {
    return 'Erneut mit $name koppeln. Dieser Rechner akzeptiert die Kopplung dieses Telefons nicht mehr.';
  }

  @override
  String get connectionsPairingRePair => 'Erneut koppeln';

  @override
  String connectionsCurrent(String name) {
    return '$name · aktuell';
  }

  @override
  String connectionsRowDetail(String endpoint, String state) {
    return '$state · $endpoint';
  }

  @override
  String connectionsRowDetailVia(String endpoint, String state, String route) {
    return '$state · $endpoint · über $route';
  }

  @override
  String get connectionsRenameTitle => 'Verbindung umbenennen';

  @override
  String get connectionsRenameField => 'Name der Verbindung';

  @override
  String get connectionsRenameEmpty => 'Gib dieser Verbindung einen Namen.';

  @override
  String connectionsForgetTitle(String name) {
    return '$name vergessen?';
  }

  @override
  String get connectionsForgetMessage =>
      'Dieses Telefon verbindet sich nicht mehr mit diesem Rechner und vergisst die Kopplung. Aufgaben, die dort laufen, laufen weiter.';

  @override
  String get connectionsForgetConfirm => 'Verwerfen';

  @override
  String connectionsMenuAria(String name) {
    return 'Weitere Aktionen für $name';
  }

  @override
  String get connectionsMenuForget => 'Host vergessen';

  @override
  String get connectionsShareLink => 'Kopplungslink teilen';

  @override
  String get connectionsShareDirect => 'Host:Port + Token teilen';

  @override
  String get connectionsShareSsh => 'SSH-Verbindung teilen';

  @override
  String get connectionsShareSubtitle =>
      'Für einen Laptop, der zu Hause keinen neuen Code erzeugen kann';

  @override
  String get connectionsShareCopied =>
      'Verbindung kopiert — unter Gekoppelte Homes auf dem Laptop einfügen';

  @override
  String get hostScanQr => 'QR scannen';

  @override
  String get hostScanQrSubtitle => 'Mit dem Code auf deinem Rechner koppeln';

  @override
  String get hostPasteLink => 'Link einfügen';

  @override
  String get hostPasteLinkSubtitle => 'Den Kopplungslink aus EnvoyDev einfügen';

  @override
  String get hostPasteLinkTitle => 'Kopplungslink einfügen';

  @override
  String get hostPasteLinkHint => 'envoy://pair?…';

  @override
  String get hostDirectTcp => 'Direktes TCP';

  @override
  String get hostDirectTcpSubtitle => 'Host, Port und optionales Token';

  @override
  String get hostRemoteSsh => 'SSH';

  @override
  String get hostRemoteSshSubtitle => 'Dienst über einen SSH-Sprung erreichen';

  @override
  String get hostFieldHostPort => 'Host:Port';

  @override
  String get hostFieldToken => 'Token (optional, wenn bereits gekoppelt)';

  @override
  String get hostFieldTokenHelper =>
      'Bleibt nur auf diesem Telefon — wird nie in der Liste gezeigt.';

  @override
  String get hostFieldLabel => 'Bezeichnung (optional)';

  @override
  String get hostFieldSshHost => 'SSH-Host';

  @override
  String get hostFieldUser => 'Benutzer';

  @override
  String get hostFieldSshPort => 'SSH-Port';

  @override
  String get hostFieldPassword => 'Passwort';

  @override
  String get hostFieldDaemon => 'Dienst-Adresse (Host:Port)';

  @override
  String get hostFieldDaemonHelper => 'Auf jenem Rechner meist 127.0.0.1:4770';

  @override
  String get hostFieldPairingToken => 'Kopplungstoken (über SSH optional)';

  @override
  String get hostFieldPairingTokenHelper =>
      'Der Tunnel kommt als der Rechner selbst an, deshalb wird ihm vertraut';

  @override
  String get hostRefusedTitle => 'Das hat keinen Rechner hinzugefügt';

  @override
  String get hostScanTitle => 'Kopplungscode scannen';

  @override
  String get hostScanHint =>
      'Halte die Kamera auf den QR-Code auf deinem Rechner.';

  @override
  String get hostNoHostsTitle => 'Noch kein Rechner gekoppelt';

  @override
  String get hostNoHostsBody =>
      'Öffne auf deinem Rechner EnvoyDev → Telefon koppeln und scanne dann den Code. Deine Agenten laufen weiter, ob das Telefon verbunden ist oder nicht.';

  @override
  String get errorPairingEmpty => 'Dieser Kopplungscode ist leer.';

  @override
  String get errorPairingMalformed =>
      'Das sieht nicht wie ein Kopplungscode aus.';

  @override
  String get errorPairingUnreadable =>
      'Dieser Kopplungscode konnte nicht gelesen werden. Lass ihn dir auf dem Rechner erneut anzeigen.';

  @override
  String get errorPairingAddress =>
      'Dieser Kopplungscode enthält eine Adresse, die diese App nicht lesen kann.';

  @override
  String get errorPairingOtherApp => 'Dieser Code ist für eine andere App';

  @override
  String get errorAddHostNotHostPort =>
      'Das ist kein Host und kein Port. Schreibe es als „rechner:4770“ — die Adresse und der Port, auf dem der Dienst lauscht.';

  @override
  String get errorAddHostNeedsToken =>
      'EnvoyDev weist jeden ab, der nicht an der Maschine selbst ist, deshalb braucht diese Route das Token aus einem Kopplungslink. Nutze QR scannen oder Link einfügen, oder füge das Token hier ebenfalls ein.';

  @override
  String get errorAddHostSshHost =>
      'Über welchen Rechner soll der Tunnel laufen? Gib seinen SSH-Host ein.';

  @override
  String get errorAddHostSshPort =>
      'Der SSH-Port muss eine Zahl zwischen 1 und 65535 sein. Standard ist 22.';

  @override
  String get errorAddHostDaemon =>
      'Der Dienst auf jenem Rechner wird als „host:port“ angegeben. Schreibe es als „127.0.0.1:4770“ — so ist es auf fast jedem Rechner, und es ist die Adresse, wie sie *von* dem Rechner aus gesehen wird.';

  @override
  String get pairingNameTitle => 'Diese Verbindung benennen';

  @override
  String get pairingNameField => 'Name der Verbindung';

  @override
  String get pairingNameHelper =>
      'Wird in der Liste „Verbindungen“ angezeigt — die Adresse bleibt ebenfalls erhalten.';

  @override
  String nameTooLong(int count) {
    return 'Höchstens $count Zeichen.';
  }

  @override
  String get settingsTitle => 'Einstellungen';

  @override
  String get settingsLoadFailed =>
      'Einstellungen konnten nicht geladen werden.';

  @override
  String get settingsSaveFailed =>
      'Einstellungen konnten nicht gespeichert werden.';

  @override
  String get settingsSaveNoModel =>
      'Einstellungen gespeichert. Gib ein Modell ein, um die LLM-Einstellungen zu speichern.';

  @override
  String get settingsSavedOnComputer =>
      'Einstellungen auf dem Rechner gespeichert.';

  @override
  String get settingsSavedLlmFailed =>
      'Einstellungen gespeichert, die LLM-Einstellungen jedoch nicht.';

  @override
  String get settingsComputerHeading => 'Auf dem Rechner';

  @override
  String get settingsComputerDetail =>
      'Diese Einstellungen liegen auf dem gekoppelten Rechner. Das Telefon ändert sie nur.';

  @override
  String get settingsPairingHeading => 'Kopplung';

  @override
  String settingsPairingPairedWith(Object name) {
    return 'Dieses Telefon ist mit $name gekoppelt.';
  }

  @override
  String get settingsPairingNotPaired =>
      'Dieses Telefon hat keine Kopplung für diesen Rechner. Scanne den Code auf dem Rechner, um erneut zu koppeln.';

  @override
  String get settingsPairingUnavailable =>
      'Dieses Telefon konnte seine gespeicherte Kopplung nicht lesen.';

  @override
  String get settingsPairingNotReached =>
      'Auf diesem Telefon noch nicht verbunden.';

  @override
  String get settingsPairingJustNow => 'Gerade eben verbunden';

  @override
  String get settingsPairingPhoneClock =>
      'Auf diesem Telefon vermerkt, nach der Uhr dieses Telefons.';

  @override
  String get settingsPairingLastSeenRecent =>
      'Gerade eben verbunden. Auf diesem Telefon vermerkt, nach der Uhr dieses Telefons.';

  @override
  String settingsPairingLastSeenOn(Object date) {
    return 'Zuletzt verbunden am $date. Auf diesem Telefon vermerkt, nach der Uhr dieses Telefons.';
  }

  @override
  String get settingsApprovals => 'Vor riskanten Schritten fragen';

  @override
  String get settingsApprovalsDetail =>
      'An: vor riskanten Schritten fragen. Aus: auf diesem Rechner nicht fragen.';

  @override
  String settingsApprovalsReaches(String agent) {
    return 'Wird $agent bei jedem Lauf als eigene Richtlinie übergeben, damit das Nachfragen dort geschieht, wo die Arbeit geschieht.';
  }

  @override
  String settingsApprovalsReachesMode(String agent, String mode) {
    return 'Aus startet $agent in „$mode“, damit nicht nachgefragt wird. An behält den Modus, den du für die Aufgabe wählst.';
  }

  @override
  String settingsApprovalsReachesLaunch(String agent) {
    return 'Aus startet $agent mit erzwungenem Zulassen, damit nicht nachgefragt wird. An belässt die üblichen Freigabeaufforderungen. Ein laufender Lauf wird bis zum Ende abgedeckt; der nächste Lauf nutzt erzwungenes Zulassen.';
  }

  @override
  String settingsApprovalsReachesSession(String agent) {
    return 'Aus lässt EnvoyDev die Freigabeaufforderungen von $agent für den Lauf automatisch zulassen (einmal / immer). An belässt die üblichen Aufforderungen. $agent hat keinen eigenen YOLO-Modus, den EnvoyDev setzen kann.';
  }

  @override
  String settingsApprovalsReachesApproval(String agent, String mode) {
    return 'Aus startet $agent in „$mode“ (`--approval-mode yolo`), damit nicht nachgefragt wird. An belässt den üblichen Freigabemodus. Ein laufender Lauf wird bis zum Ende automatisch freigegeben; der nächste Lauf nutzt yolo.';
  }

  @override
  String settingsApprovalsUnsupported(String agent) {
    return 'EnvoyDev kann das für $agent nicht ändern: Dieser Agent kann nichts entgegennehmen und fragt nach eigenen Regeln. Wähle einen Agenten, dem EnvoyDev eine Richtlinie oder einen unbeaufsichtigten Modus übergeben kann, oder beantworte die Rückfragen von $agent selbst.';
  }

  @override
  String settingsApprovalsUnknown(String agent) {
    return 'EnvoyDev weiß noch nicht, was $agent akzeptiert; deshalb bleibt das aus, statt eine Wahl zu speichern, die niemand liest.';
  }

  @override
  String get settingsTranscripts =>
      'Transkripte nach dem Ende einer Aufgabe behalten';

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
  String get runVoiceStart => 'Diktat starten';

  @override
  String get runVoiceStop => 'Diktat stoppen';

  @override
  String get runVoiceUnavailable =>
      'Diktat braucht Mikrofon und Spracherkennung. Erlauben Sie beides für EnvoyDev in den Einstellungen und versuchen Sie es erneut.';

  @override
  String get runVoiceListening =>
      'Ich höre zu. Sprechen Sie jetzt und tippen Sie danach auf das Mikrofon.';

  @override
  String get runVoiceFailed =>
      'Diktat konnte nicht gestartet werden. Tippen Sie erneut auf das Mikrofon.';

  @override
  String get settingsLanguage => 'Sprache';

  @override
  String get settingsLanguageSystem => 'Wie dieses Telefon';

  @override
  String get settingsDefaultAgent => 'Der Agent, mit dem neue Aufgaben starten';

  @override
  String get settingsLlmHeading => 'LLM';

  @override
  String get settingsLlmDetail =>
      'Basis-URL, Modell und API-Schlüssel für Envoy Harness.';

  @override
  String get settingsBaseUrl => 'Basis-URL';

  @override
  String get settingsBaseUrlHint =>
      'Optional — leer lassen für die Vorgabe des Anbieters';

  @override
  String get settingsModel => 'Modell';

  @override
  String get settingsModelHint => 'gpt-4o or anthropic/claude-sonnet-4-5';

  @override
  String get settingsApiKeySaved =>
      'API-Schlüssel auf diesem Rechner gespeichert.';

  @override
  String get settingsApiKey => 'API-Schlüssel';

  @override
  String get settingsApiKeyHint =>
      'Neuen Schlüssel einfügen, um den gespeicherten zu ersetzen';

  @override
  String get settingsLanguageDaemonFailed =>
      'Das Telefon ist jetzt in dieser Sprache, der Rechner konnte aber nicht aktualisiert werden.';

  @override
  String get networkTitle => 'Netzwerkstatus';

  @override
  String get networkCheckAgain => 'Erneut prüfen';

  @override
  String get networkCopyReport => 'Bericht kopieren';

  @override
  String get networkCopied =>
      'Netzwerkbericht kopiert — füge ihn in den Fehlerbericht ein.';

  @override
  String get networkTokenNote =>
      'Das Kopplungstoken wird hier nie gezeigt — es ist ein Geheimnis.';

  @override
  String get networkComputer => 'Rechner';

  @override
  String get networkActiveRoute => 'Aktive Route';

  @override
  String get networkApp => 'Anwendung';

  @override
  String get networkPairingHeading => 'Was die Kopplung ergeben hat';

  @override
  String get networkDesktopPeerId => 'Peer-ID des Rechners';

  @override
  String get networkDialablePeers => 'Wählbare Peer-Adressen';

  @override
  String get networkPairingMissing =>
      'Beides wird für die Peer-to-Peer-Route gebraucht, deshalb hat dieser Host nichts davon. Eine Kopplung, die entstand, bevor der Rechner diese Felder trug, hat nichts davon — dem Telefon bleiben die direkte Adresse und das Relay.';

  @override
  String get networkLadderHeading => 'Wie dieser Rechner versucht wurde';

  @override
  String get networkLadderNoCandidatesYet =>
      'Noch keine Kandidaten — für diesen Rechner wurde noch nichts angewählt.';

  @override
  String get networkLadderNoCandidates =>
      'Dieser Durchlauf hat keine Kandidaten ergeben: Die Suche wird bei zu vielen gleichzeitigen Versuchen zurückgehalten, oder die Kopplung nennt gar keine Adresse.';

  @override
  String networkLadderLimit(int limit, int waiting, int total) {
    return 'Dieser Durchlauf wählt höchstens $limit: $waiting von $total warten auf den nächsten Durchlauf.';
  }

  @override
  String get networkAttemptConnected => 'verbunden';

  @override
  String get networkAttemptFailed => 'fehlgeschlagen';

  @override
  String get networkAttemptNoAnswer => 'keine Antwort';

  @override
  String get networkAttemptDialling => 'wird angewählt';

  @override
  String get networkAttemptNotTried => 'nicht versucht';

  @override
  String get networkAttemptPlanned => 'geplant';

  @override
  String get networkLastRequestHeading => 'Letzte Anfrage an den Rechner';

  @override
  String get networkNothingAsked =>
      'Seit dem Start der App wurde noch keine Anfrage gesendet.';

  @override
  String get networkMethod => 'Methode';

  @override
  String get networkOutcome => 'Ergebnis';

  @override
  String get networkAnswered => 'beantwortet';

  @override
  String get networkTook => 'Dauer';

  @override
  String get networkLastWalk => 'Letzter Durchlauf';

  @override
  String get networkPhoneNodeHeading => 'Der libp2p-Knoten dieses Telefons';

  @override
  String get networkNodeNotStarted =>
      'Nicht gestartet — in diesem Start wurde keine Peer-to-Peer-Route angewählt. Er startet beim ersten solchen Versuch, und ein Blick auf diesen Bildschirm startet ihn nicht.';

  @override
  String get networkPeerId => 'Peer-ID';

  @override
  String get networkStarting => 'startet';

  @override
  String get networkRelayDialling => 'Relay-Anwahl';

  @override
  String get networkEnabled => 'Ein';

  @override
  String get networkDisabled => 'Aus';

  @override
  String get networkRelayReservation => 'Relay-Reservierung';

  @override
  String get networkConnectedPeers => 'Verbundene Peers';

  @override
  String get networkConnectedPeersUnavailable =>
      'nicht verfügbar — der gemeinsame Knoten bietet keine Verbindungsansicht';

  @override
  String get networkLanPeers => 'Gesehene LAN-Peers';

  @override
  String get networkMdns => 'mDNS';

  @override
  String get networkActive => 'aktiv';

  @override
  String get networkInactive => 'inaktiv';

  @override
  String get networkRegisteredProtocols => 'Registrierte Protokolle';

  @override
  String get networkHostGeneration => 'Host-Generation';

  @override
  String get networkDesktopMeshHeading =>
      'Was der Rechner über sich selbst sagt';

  @override
  String get networkNotAsked =>
      'Noch nicht gefragt. „Erneut prüfen“ fragt den Rechner nach seinem eigenen Mesh-Status — der Unterschied zwischen „dieses Telefon erreicht ihn nicht“ und „er hat nichts zu erreichen“.';

  @override
  String networkNoUsableAnswer(String reason) {
    return 'Keine brauchbare Antwort: $reason';
  }

  @override
  String get networkUnreadable => 'nicht lesbar';

  @override
  String get networkState => 'Zustand';

  @override
  String get networkItsPeerId => 'Seine Peer-ID';

  @override
  String get networkItsDialable => 'Seine wählbaren Adressen';

  @override
  String get networkItsRelayHints => 'Seine Relay-Hinweise';

  @override
  String get networkPeersConnected => 'Peers, mit denen es verbunden ist';

  @override
  String get networkItsReason => 'Sein Grund';

  @override
  String get explorerTitle => 'Explorer';

  @override
  String get explorerFiles => 'Dateien';

  @override
  String get explorerChanges => 'Änderungen';

  @override
  String get explorerFolderEmpty => 'Dieser Ordner ist leer.';

  @override
  String get explorerCouldNotList =>
      'Dieser Ordner konnte nicht aufgelistet werden.';

  @override
  String get explorerNotRepo => 'Dieser Ordner ist kein Git-Repository.';

  @override
  String get explorerNoChanges => 'Keine Änderungen in diesem Ordner.';

  @override
  String get explorerCommitMessage => 'Commit-Nachricht';

  @override
  String get explorerCommitCta => 'Committen';

  @override
  String get explorerCommitStageAll => 'Alles bereitstellen';

  @override
  String explorerCommitDone(String sha) {
    return '$sha committet.';
  }

  @override
  String explorerStage(String path) {
    return '$path bereitstellen';
  }

  @override
  String explorerUnstage(String path) {
    return '$path zurücknehmen';
  }

  @override
  String get explorerCouldNotRead =>
      'Die Änderungen konnten nicht gelesen werden.';

  @override
  String get explorerKindAdded => 'Hinzugefügt';

  @override
  String get explorerKindModified => 'Geändert';

  @override
  String get explorerKindDeleted => 'Gelöscht';

  @override
  String get explorerKindRenamed => 'Umbenannt';

  @override
  String get explorerKindNew => 'Neu';

  @override
  String get explorerKindConflict => 'Konflikt';

  @override
  String get folderTitle => 'Projektordner wählen';

  @override
  String get folderUseThisFolder => 'Diesen Ordner verwenden';

  @override
  String get folderComputer => 'Rechner';

  @override
  String get folderDrives => 'Laufwerke';

  @override
  String get folderHome => 'Zuhause';

  @override
  String get folderParent => 'Übergeordneter Ordner';

  @override
  String get folderEmpty => 'Keine Unterordner hier';

  @override
  String get runStop => 'Stoppen';

  @override
  String get runStopping => 'Stoppt…';

  @override
  String get runLive => 'Läuft';

  @override
  String get runToggleExplorer => 'Explorer-Seitenleiste umschalten';

  @override
  String get runCouldNotAnswer =>
      'Die Antwort konnte nicht gesendet werden. Versuche es erneut.';

  @override
  String get runCouldNotUpdateTask =>
      'Die Aufgabe konnte auf dem Rechner nicht aktualisiert werden.';

  @override
  String get runCouldNotSend =>
      'Konnte nicht gesendet werden. Versuche es erneut.';

  @override
  String get runCouldNotStop =>
      'Der Lauf konnte nicht gestoppt werden. Versuche es erneut.';

  @override
  String get runNoFolder => 'Diese Aufgabe hat noch keinen Ordner.';

  @override
  String get runCouldNotOpen => 'Dieser Lauf konnte nicht geöffnet werden.';

  @override
  String get runEarlierNotHere =>
      'Der frühere Verlauf ist nicht auf diesem Rechner. Eine neue Nachricht startet trotzdem hier.';

  @override
  String get runHistoryGap =>
      'Ein Teil des Verlaufs dieser Aufgabe ist nicht angekommen. Was hier steht, ist in der richtigen Reihenfolge.';

  @override
  String get runQueue => 'Warteschlange';

  @override
  String get runSteer => 'Lenken';

  @override
  String get runJoinsTurn => 'Springt jetzt in den Durchgang';

  @override
  String get runWaitsTurn => 'Wartet auf das Ende dieses Durchgangs';

  @override
  String get runPlaceholderAnswer => 'Beantworte zuerst die Anfrage oben';

  @override
  String get runPlaceholderFollowUp => 'Ergänze etwas…';

  @override
  String get runPlaceholderContinue => 'Nachricht senden, um fortzufahren';

  @override
  String get runYou => 'Du';

  @override
  String get runYouSteered => 'Sofort gesendet';

  @override
  String get runYouQueued => 'In Warteschlange';

  @override
  String get runThoughtTitle => 'Wie es darüber nachgedacht hat';

  @override
  String get runStepsSummary => 'Schritte';

  @override
  String get runStepsWorking => 'Arbeitet…';

  @override
  String get runToolsEditedOne => '1 Datei bearbeitet';

  @override
  String runToolsEditedMany(int count) {
    return '$count Dateien bearbeitet';
  }

  @override
  String get runToolsRanOne => '1 Befehl ausgeführt';

  @override
  String runToolsRanMany(int count) {
    return '$count Befehle ausgeführt';
  }

  @override
  String get runToolsSearchedOne => 'einmal gesucht';

  @override
  String runToolsSearchedMany(int count) {
    return '$count-mal gesucht';
  }

  @override
  String get runToolsOtherOne => '1 Werkzeug verwendet';

  @override
  String runToolsOtherMany(int count) {
    return '$count Werkzeuge verwendet';
  }

  @override
  String get runToolsSummaryEmpty => 'Werkzeuge';

  @override
  String runToolsSummaryTwo(String a, String b) {
    return '$a und $b';
  }

  @override
  String runToolsSummaryMany(String head, String last) {
    return '$head und $last';
  }

  @override
  String get runToolsSummaryComma => ', ';

  @override
  String get runEmptyTitle => 'Noch nichts';

  @override
  String runEmptyBody(String cwd) {
    return 'Frag nach etwas, und der Agent arbeitet in $cwd. Tool-Aufrufe, Genehmigungen und Diffs erscheinen hier, sobald sie passieren.';
  }

  @override
  String get runEmptySuggestionOne => 'Erkläre, was dieses Projekt macht';

  @override
  String get runEmptySuggestionTwo =>
      'Finde und behebe den fehlschlagenden Test';

  @override
  String get runEmptySuggestionThree => 'Ergänze Tests für die letzte Änderung';

  @override
  String get runTranscriptLoading => 'Dieser Zug wird geladen…';

  @override
  String get runComposerQueueStatus =>
      'Wird gesendet, wenn der Agent diese Antwort beendet';

  @override
  String get taskComposerSessionWorking => 'Arbeitet…';

  @override
  String get taskComposerSessionReady =>
      'Bereit — senden, wenn du willst; Sitzung bleibt offen';

  @override
  String get runPlanReviewImplement => 'Plan umsetzen';

  @override
  String get runPlanReviewRevise => 'Weiter planen';

  @override
  String get runPlanReviewQuestion => 'Diesen Plan umsetzen?';

  @override
  String get runToolDetails => 'Details';

  @override
  String get runAnswered => 'Beantwortet';

  @override
  String runAnsweredWith(String option) {
    return 'Beantwortet: $option';
  }

  @override
  String get runNeedsAnswer => 'Der Agent braucht deine Antwort';

  @override
  String get runApprovalStopAsking => 'Nicht mehr fragen';

  @override
  String get runApprovalStopAskingSession =>
      'Für diesen Lauf nicht mehr fragen';

  @override
  String get runApprovalStopAskingMachine =>
      'Auf diesem Gerät nicht mehr fragen';

  @override
  String get runApprovalStopAskingHint =>
      'Dieser Lauf: weitere Schritte bis zum Ende zulassen. Dieses Gerät: Einstellungen → Vor riskanten Schritten fragen Aus.';

  @override
  String get runApprovalAnswerBelow => 'Antworte unten im Eingabefeld';

  @override
  String get runPlanTitle => 'Plan';

  @override
  String runPlanProgress(int done, int total) {
    return 'Plan · $done von $total';
  }

  @override
  String get runPlanPriorityHigh => 'Hoch';

  @override
  String approvalQuestionTool(String tool) {
    return 'Dem Agenten erlauben, „$tool“ auszuführen?';
  }

  @override
  String approvalQuestionStep(String step) {
    return '„$step“ erlauben?';
  }

  @override
  String get approvalQuestionGeneric => 'Dem Agenten erlauben, fortzufahren?';

  @override
  String get approvalQuestionAsk => 'Der Agent hat eine Frage gestellt.';

  @override
  String get approvalDetail =>
      'Er hat vor diesem Schritt angehalten und macht erst weiter, wenn du antwortest. Erlaubst du ihn, läuft derselbe Schritt in diesem Projekt danach ohne Nachfrage.';

  @override
  String get approvalDetailRemember =>
      'Erlaubst du diesen Schritt, läuft er in diesem Projekt danach ohne Nachfrage.';

  @override
  String get approvalDetailPick =>
      'Wähle eine. Diese Antwort gilt nur für diese Frage.';

  @override
  String get approvalDetailMultiple =>
      'Wähle jede passende Option und bestätige. Diese Antwort gilt nur für diese Frage.';

  @override
  String get approvalDetailText =>
      'Schreib deine Antwort. Der Agent macht erst weiter, wenn du sie sendest.';

  @override
  String get approvalAllow => 'Erlauben';

  @override
  String get approvalDeny => 'Nicht erlauben';

  @override
  String get runApprovalNeedsDecision => 'Der Agent braucht eine Entscheidung.';

  @override
  String get runNoLongerWaiting => 'Wartet nicht mehr.';

  @override
  String get runYourAnswer => 'Deine Antwort';

  @override
  String get runToolFallback => 'Werkzeug';

  @override
  String runNoteDiff(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Dateien geändert.',
      one: '1 Datei geändert.',
    );
    return '$_temp0';
  }

  @override
  String runNoteContext(int percent) {
    return 'Kontext zu $percent % voll.';
  }

  @override
  String get runNoteFinished => 'Fertig.';

  @override
  String get runNoteStopped => 'Gestoppt.';

  @override
  String get runNoteStoppedBefore =>
      'Gestoppt, bevor es fertig war. Keine weiteren Details erfasst.';

  @override
  String get runNoteEnded => 'Beendet.';

  @override
  String get runStopRefusal =>
      'Der Agent hat abgelehnt, mit dieser Anfrage fortzufahren.';

  @override
  String get runStopMaxIterations =>
      'Der Agent hat sein Iterationsbudget ausgeschöpft, ohne fertig zu werden.';

  @override
  String get runStopUnknown => 'Der Agent wurde mit einem Fehler gestoppt.';

  @override
  String get runAuthWaiting =>
      'Anmeldung beim Agenten… Das kann etwa eine Minute dauern, auch wenn du bereits angemeldet bist.';

  @override
  String get runIdleWaiting =>
      'Antwort fertig. Sende eine weitere Nachricht, wenn du bereit bist — die Sitzung bleibt offen, damit die nächste Antwort schnell kommt.';

  @override
  String get runRetriableLeakRetrying =>
      'Die Verbindung des Agenten ist mitten in der Antwort abgebrochen. Erneuter Versuch…';

  @override
  String get runRetriableLeakAfterTools =>
      'Die Verbindung des Agenten ist nach ausgeführten Tools abgebrochen. Sende eine Folge, um fortzufahren — Tools wurden nicht erneut ausgeführt.';

  @override
  String get runToolRunnerRetrying =>
      'Ein Tool ist kurz fehlgeschlagen. Erneuter Versuch…';

  @override
  String get runToolRunnerFailed =>
      'Ein Tool hatte einen vorübergehenden Ausfall. Nochmal senden zum erneuten Versuch — oder Agent wechseln, um Cursors Tool-Runner zu vermeiden.';

  @override
  String get runToolRunnerFailedQueued =>
      'Ein Tool hatte einen vorübergehenden Ausfall. 1 wartende Folge wurde nicht gesendet. Nochmal senden — oder Agent wechseln.';

  @override
  String runToolRunnerFailedQueuedMany(int count) {
    return 'Ein Tool hatte einen vorübergehenden Ausfall. $count wartende Folgen wurden nicht gesendet. Nochmal senden — oder Agent wechseln.';
  }

  @override
  String get runRetriableLeakFailed =>
      'Die Verbindung des Agenten ist mitten in der Antwort abgebrochen. Nochmal senden, um es erneut zu versuchen.';

  @override
  String get runRetriableLeakFailedQueued =>
      'Die Verbindung des Agenten ist mitten in der Antwort abgebrochen. 1 wartende Folge wurde nicht gesendet. Nochmal senden, um es erneut zu versuchen.';

  @override
  String runRetriableLeakFailedQueuedMany(int count) {
    return 'Die Verbindung des Agenten ist mitten in der Antwort abgebrochen. $count wartende Folgen wurden nicht gesendet. Nochmal senden, um es erneut zu versuchen.';
  }

  @override
  String get attachAdd => 'Bild hinzufügen';

  @override
  String get attachTooltip => 'Anhängen';

  @override
  String get attachPaste => 'Bild einfügen';

  @override
  String get attachFile => 'Datei hinzufügen';

  @override
  String attachRemove(String name) {
    return '$name entfernen';
  }

  @override
  String get attachTooBig => 'Diese Datei ist zu groß zum Anhängen.';

  @override
  String get attachBinary =>
      'Nur Bilder und Textdateien können angehängt werden.';

  @override
  String get attachUnreadable => 'Diese Datei konnte nicht gelesen werden.';

  @override
  String get attachEmpty => 'Diese Datei ist leer.';

  @override
  String attachLimit(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Du kannst höchstens $count Dateien anhängen.',
      one: 'Du kannst 1 Datei anhängen.',
    );
    return '$_temp0';
  }

  @override
  String get attachClipboardMissing =>
      'Es war kein Bild in der Zwischenablage.';

  @override
  String get attachFailed => 'Diese Datei konnte nicht angehängt werden.';

  @override
  String get attachImagesOnly => 'Sieh dir das angehängte Bild an.';

  @override
  String get attachImagesOnlyMany => 'Sieh dir die angehängten Bilder an.';

  @override
  String attachNamed(String names) {
    return 'Angehängt: $names';
  }

  @override
  String get addProjectTitle => 'Projekt hinzufügen';

  @override
  String get addProjectDetail =>
      'Wähle einen Ordner auf diesem Rechner. Darin laufen die Agenten.';

  @override
  String get addProjectFolder => 'Ordner';

  @override
  String get addProjectFolderHint => '/Users/you/work/repo';

  @override
  String get addProjectBrowse => 'Auswählen…';

  @override
  String get addProjectDefaultAgent => 'Standard-Agent';

  @override
  String get addProjectChooseFolder => 'Wähle einen Ordner auf diesem Rechner.';

  @override
  String get addProjectSubmit => 'Projekt hinzufügen';

  @override
  String get markdownMermaid =>
      'Mermaid-Diagramm — hier wird die Quelle gezeigt; das Diagramm zeichnet der Rechner in der Desktop-App.';

  @override
  String get markdownCopy => 'Kopieren';

  @override
  String get markdownCopied => 'Kopiert';

  @override
  String projectListAttention(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count brauchen dich',
      one: '1 braucht dich',
    );
    return '$_temp0';
  }

  @override
  String get projectListNoProjects =>
      'Noch keine Projekte — füge einen Ordner auf diesem Rechner hinzu.';

  @override
  String get projectListNoMatch => 'Nichts passt zu dieser Suche.';

  @override
  String projectListCouldNotLoad(String detail) {
    return 'Die Projekte und Aufgaben konnten von diesem Rechner nicht geladen werden. $detail';
  }

  @override
  String get commonConnectionFailed => 'Die Verbindung ist fehlgeschlagen.';

  @override
  String get projectListCouldNotChangeAgent =>
      'Der Agent des Projekts konnte nicht geändert werden.';

  @override
  String projectListRemoveTitle(String project) {
    return '„$project“ entfernen?';
  }

  @override
  String get projectListRemoveMessage =>
      'Das Projekt verlässt EnvoyDev, seine Aufgaben verlassen die Liste — sie werden archiviert, nicht gelöscht, und in diesem Ordner wird nichts angefasst. Das Entfernen des Projekts lässt sich nicht rückgängig machen.';

  @override
  String projectListRemoveFailed(String project) {
    return '„$project“ konnte nicht entfernt werden. Es ist weiterhin in der Liste.';
  }

  @override
  String projectListRemoved(String project) {
    return '„$project“ entfernt.';
  }

  @override
  String projectListRemovedArchived(String project, int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count Aufgaben wurden archiviert.',
      one: '1 Aufgabe wurde archiviert.',
    );
    return '„$project“ entfernt. $_temp0';
  }

  @override
  String taskRemoveTitle(String title) {
    return '„$title“ entfernen?';
  }

  @override
  String get taskRemoveMessage =>
      'Die Aufgabe verlässt die Liste. Der Ordner, seine Dateien und das Transkript bleiben auf diesem Rechner — Archivieren ist kein Löschen.';

  @override
  String projectListRemoveTaskFailed(String title) {
    return '„$title“ konnte nicht entfernt werden. Sie ist noch in der Liste.';
  }

  @override
  String get runCouldNotRemove =>
      'Diese Aufgabe konnte nicht entfernt werden. Sie ist noch hier.';

  @override
  String get projectListRenameTaskTitle => 'Aufgabe umbenennen';

  @override
  String get projectListRenameTaskField => 'Name der Aufgabe';

  @override
  String get projectListRenameTaskEmpty => 'Gib dieser Aufgabe einen Namen.';

  @override
  String projectListRenameTaskFailed(String title) {
    return '„$title“ konnte nicht umbenannt werden. Der Name ist unverändert.';
  }

  @override
  String projectListNetworkStatusFor(String host, String state) {
    return 'Netzwerkstatus für $host — $state';
  }

  @override
  String projectListSwitchConnection(String host) {
    return 'Verbindung wechseln — aktuell: $host';
  }

  @override
  String get projectListNoTasks => 'Noch keine Aufgaben in diesem Projekt';

  @override
  String projectListAgentFor(String project) {
    return 'Agent für $project';
  }

  @override
  String get projectListChangeAgent => 'Agent ändern';

  @override
  String gitBranchesAria(String project) {
    return 'Branches für $project';
  }

  @override
  String get gitBranchesTitle => 'Branches';

  @override
  String gitBranchesChip(String branch) {
    return 'Branch: $branch';
  }

  @override
  String get gitBranchesDetachedChip => 'Kein Branch';

  @override
  String get gitBranchesDetached =>
      'Dieses Repository hat einen losgelösten HEAD, deshalb ist kein Branch aktuell.';

  @override
  String get gitBranchesEmpty => 'Dieses Repository hat noch keine Branches.';

  @override
  String get gitBranchesNew => 'Neuer Branch';

  @override
  String get gitBranchesName => 'Branch-Name';

  @override
  String get gitBranchesCreate => 'Anlegen und wechseln';

  @override
  String gitBranchesSwitched(String branch) {
    return 'Zu $branch gewechselt.';
  }

  @override
  String gitBranchesCreated(String branch) {
    return '$branch angelegt und dorthin gewechselt.';
  }

  @override
  String gitMergeInto(String branch, String current) {
    return '$branch in $current mergen';
  }

  @override
  String get gitMergeCta => 'Merge';

  @override
  String gitMergeDone(String branch, String into) {
    return '$branch in $into gemergt.';
  }

  @override
  String get gitFetchCta => 'Fetch';

  @override
  String gitFetchDone(String summary) {
    return 'Gefetcht. $summary';
  }

  @override
  String get gitFetchNothing => 'Gefetcht. Nichts Neues.';

  @override
  String get gitPullCta => 'Pull';

  @override
  String gitPullDone(String summary) {
    return 'Gepullt. $summary';
  }

  @override
  String get gitPullNothing => 'Gepullt. Schon aktuell.';

  @override
  String errorGitMergeConflict(String branch, String files) {
    return '$branch kann nicht automatisch gemergt werden. Diese Dateien stehen im Konflikt: $files. Es wurde nichts geändert — dein Branch und dein Arbeitsverzeichnis sind genau wie vorher.';
  }

  @override
  String get errorGitPullDiverged =>
      'Der Branch auf dem Rechner und der auf dem Remote haben sich beide geändert, ein Pull kann sie also nicht zusammenbringen. Merge sie, oder pushe deinen Branch.';

  @override
  String get gitStashTitle => 'Stashes';

  @override
  String get gitStashCta => 'Beiseitelegen';

  @override
  String get gitStashDone => 'Beiseitegelegt.';

  @override
  String get gitStashPop => 'Zurücklegen';

  @override
  String get gitStashDrop => 'Verwerfen';

  @override
  String get gitStashConfirm => 'Diesen Stash verwerfen?';

  @override
  String get errorGitNothingToStash =>
      'Es gibt nichts beiseitezulegen — in diesem Ordner hat keine Datei unversionierte Änderungen.';

  @override
  String get errorGitStashDirty =>
      'Ein Stash lässt sich nur auf einen sauberen Arbeitsbaum zurücklegen. Committe oder stashe zuerst die Änderungen in diesem Ordner.';

  @override
  String errorGitStashConflict(String files) {
    return 'Dieser Stash lässt sich nicht sauber zurücklegen. Diese Dateien stehen im Konflikt: $files. Es wurde nichts geändert, und der Stash ist noch da.';
  }

  @override
  String errorGitMergeUnresolved(String files) {
    return 'Ein Merge ist nicht abgeschlossen: In $files gibt es noch Konflikte. Löse sie und schließe den Merge ab, oder brich ihn ab.';
  }

  @override
  String get errorGitMergeNone =>
      'Es läuft kein Merge, also gibt es nichts abzuschließen oder abzubrechen.';

  @override
  String errorGitConflicted(String files) {
    return 'In diesem Repository gibt es ungelöste Konflikte in $files, aus einem Vorgang, den EnvoyDev nicht gestartet hat. Schließe ihn dort ab oder mache ihn dort rückgängig, bevor du hier etwas anderes tust.';
  }

  @override
  String errorGitMergeResolveFailed(String detail) {
    return 'Der Agent konnte nicht gestartet werden, deshalb wurde der Merge zurückgenommen und nichts hat sich geändert: $detail';
  }

  @override
  String get gitMergeStopped =>
      'Ein Merge ist mit Konflikten stehen geblieben.';

  @override
  String gitMergeStoppedFrom(String branch) {
    return 'Der Merge von $branch ist mit Konflikten stehen geblieben.';
  }

  @override
  String get gitMergeResolved =>
      'Alle Konflikte sind gelöst. Schließe den Merge ab, um ihn festzuhalten.';

  @override
  String get gitMergeResolve => 'Mit einem Agenten lösen';

  @override
  String get gitMergeFinish => 'Merge abschließen';

  @override
  String get gitMergeAbort => 'Merge abbrechen';

  @override
  String gitMergeResolving(String task) {
    return 'Ein Agent löst diesen Merge: $task.';
  }

  @override
  String get gitMergeAborted =>
      'Der Merge wurde abgebrochen, es wurde nichts gemergt.';

  @override
  String get gitMergeRecorded => 'Der Merge wurde festgehalten.';

  @override
  String get gitBranchesConflictsChip => 'Konflikte';

  @override
  String get newTaskNoProjects =>
      'Füge zuerst auf dem Rechner ein Projekt hinzu und versuche es dann erneut.';

  @override
  String get newTaskProjectLabel => 'Projekt';

  @override
  String get newTaskPromptHint => 'Beschreibe die Aufgabe';

  @override
  String newTaskCouldNotStart(String detail) {
    return 'Die Aufgabe konnte nicht gestartet werden. $detail';
  }

  @override
  String get composerAgentDefault => 'Standard des Agenten';

  @override
  String get composerUse => 'Verwenden';

  @override
  String get composerAgentBare => 'Agent';

  @override
  String composerModelValue(String value) {
    return 'Modell: $value';
  }

  @override
  String composerModeValue(String value) {
    return 'Modus: $value';
  }

  @override
  String composerAgentValue(String value) {
    return 'Agent: $value';
  }

  @override
  String get composerAgentTooltip => 'Coding-Agent für diese Aufgabe ändern';

  @override
  String composerThinkingValue(String value) {
    return 'Denken: $value';
  }

  @override
  String get projectListSearchHint => 'Aufgaben, Repos, Pfade durchsuchen';

  @override
  String get projectListRemoveConfirm => 'Projekt entfernen';

  @override
  String projectListNewTaskIn(Object project) {
    return 'Neue Aufgabe in $project';
  }

  @override
  String get newTaskTitle => 'Neue Aufgabe';

  @override
  String get newTaskSubmitting => 'Wird hinzugefügt…';

  @override
  String get runRemoveTask => 'Aufgabe entfernen';

  @override
  String get composerDefault => 'Standard';

  @override
  String get composerModeSheet => 'Modus';

  @override
  String get composerModeTooltip => 'Was der Agent in dieser Aufgabe tun darf';

  @override
  String get composerModelSheet => 'Modell';

  @override
  String get composerModelTooltip =>
      'Welches Modell der Agent für diese Aufgabe verwendet';

  @override
  String get composerModelHint => 'anbieter/modell';

  @override
  String get composerModelCustom => 'Custom…';

  @override
  String get composerThinkingSheet => 'Denken';

  @override
  String get composerThinkingTooltip =>
      'Wie viel der Agent vor der Antwort nachdenkt';

  @override
  String composerModelAskFirst(String agent) {
    return 'Frage $agent, was er anbietet — EnvoyDev kennt die Modelle, die er listet, noch nicht.';
  }

  @override
  String composerModeAskFirst(String agent) {
    return 'Frage $agent, was er anbietet — EnvoyDev kennt seine Modi noch nicht.';
  }

  @override
  String composerThinkingAskFirst(String agent) {
    return 'Frage $agent, was er anbietet — EnvoyDev kennt seine Denkstufen noch nicht.';
  }

  @override
  String composerProbeAsk(String agent) {
    return '$agent fragen, was er anbietet';
  }

  @override
  String composerProbeAskAgain(String agent) {
    return '$agent erneut fragen';
  }

  @override
  String composerProbeAsking(String agent) {
    return '$agent wird gefragt…';
  }

  @override
  String get runComposerQueueStatusSteer =>
      'Wird gesendet, wenn der Agent diese Antwort beendet · Einstellungen „Steuern“ unterbricht, wenn dieser Agent es zulässt';

  @override
  String get composerPlanOn => 'Plan';

  @override
  String get composerPlanOff => 'Agent';

  @override
  String get composerPlanTooltip =>
      'Plan schaut nur und schlägt vor; Agent erledigt die Arbeit';

  @override
  String get composerAutonomyAskingOn => 'Fragen an';

  @override
  String get composerAutonomyAskingOff => 'Fragen aus';

  @override
  String get composerAutonomyFullAccess => 'Voller Zugriff';

  @override
  String get composerAutonomyReadOnly => 'Nur lesen';

  @override
  String get composerAutonomyDefault => 'Standard';

  @override
  String get composerAutonomyConfirmTitle => 'Vollen Zugriff aktivieren?';

  @override
  String get composerAutonomyConfirmBody =>
      'Voller Zugriff schaltet Fragen auf diesem Gerät aus und lässt diesen Agenten Dateien bearbeiten und Tools ohne Freigabe ausführen. Das erhöht das Risiko unerwünschter Änderungen, Datenverlust oder unerwartetem Verhalten. Fragen können Sie unter Einstellungen wieder einschalten.';

  @override
  String get composerAutonomyConfirm => 'Ja, trotzdem fortfahren';

  @override
  String get composerAutonomySheet => 'Autonomie';

  @override
  String get composerAutonomyUnavailable =>
      'Dieser Agent fragt weiterhin selbst nach Erlaubnis. Voller Zugriff ist hier nicht verfügbar — nutze „Immer erlauben“ auf den Abfragen oder wähle Envoy / Claude / Codex für Asking Off auf diesem Gerät.';

  @override
  String get composerDomainOff => 'Werkzeuge aus';

  @override
  String get composerDomainMobile => 'Telefon & Simulator';

  @override
  String get composerDomainWebdev => 'Browser';

  @override
  String get composerDomainSheet => 'Werkzeuge';

  @override
  String get composerDomainTooltip =>
      'Telefon-/Simulator- oder Browser-Tools für Envoy Harness freischalten';

  @override
  String get composerAutonomyTooltip =>
      'Wie oft dieser Agent fragt — Nur lesen, Standard oder Voller Zugriff';

  @override
  String get taskPostureAria => 'Autonomiehaltung für diese Aufgabe';

  @override
  String get taskUntitled => 'Unbenannte Aufgabe';

  @override
  String get projectUnknown => 'Unbekanntes Projekt';

  @override
  String get statusQueued => 'In Warteschlange';

  @override
  String get statusDone => 'Fertig';

  @override
  String get statusFailed => 'Fehlgeschlagen';

  @override
  String get statusUnknown => 'Unbekannt';

  @override
  String get statusNeedsAnswer => 'Braucht deine Antwort';

  @override
  String get statusWorking => 'Läuft';

  @override
  String get statusIdle => 'Bereit';

  @override
  String get statusStopped => 'Gestoppt';

  @override
  String get teamJobCreateTitle => 'Team-Job';

  @override
  String teamJobCreateBlurb(String project) {
    return 'Gemeinsam an $project arbeiten.';
  }

  @override
  String get teamJobCreateTeam => 'Team';

  @override
  String get teamJobCreateJobTitle => 'Titel';

  @override
  String get teamJobCreateJobGoal => 'Ziel';

  @override
  String get teamJobCreateSubmit => 'Entwurf erstellen';

  @override
  String get teamJobCreateDraftHint =>
      'Später starten, wenn die Crew online ist.';

  @override
  String get teamJobCrewNoJoiners =>
      'Eine andere Maschine einladen. Entwurf geht trotzdem.';

  @override
  String teamJobCrewAllOffline(String machines) {
    return 'Warte, bis $machines online kommt.';
  }

  @override
  String get jobPaneCrewNoSteps =>
      'Vor dem Start Schritte hinzufügen (Schrittvorlage nutzen).';

  @override
  String get jobPaneCrewNoMembers =>
      'Dieses Team hat noch keine Geräte. Lade jemanden unter Teams ein.';

  @override
  String jobPaneCrewAllOffline(String machines) {
    return 'Keine Geräte online. Warte auf: $machines.';
  }

  @override
  String jobPaneCrewMissingRoles(String roles) {
    return 'Kein online Gerät bietet: $roles. Rollen unter Teams korrigieren oder auf den richtigen Peer warten.';
  }

  @override
  String get jobPaneStart => 'Job starten';

  @override
  String get teamJobStartBlocked => 'Besetzung vor dem Start klären.';

  @override
  String get teamJobGitOk => 'Git bereit — Repository mit Remote.';

  @override
  String get teamJobGitPathMissing => 'Projektordner fehlt.';

  @override
  String get teamJobGitNotARepo =>
      'Dieses Projekt ist kein Git-Repository. Team-Jobs brauchen Git zum Teilen von Dateien.';

  @override
  String get teamJobGitNoRemote =>
      'Vor dem Start eines Team-Jobs ein Git-Remote hinzufügen (z. B. origin).';

  @override
  String get teamJobGitMissing => 'Git ist auf diesem Gerät nicht verfügbar.';

  @override
  String get teamJobGitChecking => 'Git wird geprüft…';

  @override
  String get errorJobNotDrafting =>
      'Nur ein Job im Entwurf kann gestartet werden.';

  @override
  String get errorOriginClientOnly =>
      'Das braucht EnvoyDev auf dieser Maschine oder ein damit gekoppeltes Telefon.';

  @override
  String get projectListTeamJob => 'Team-Job';

  @override
  String get teamJobCrewNoTeamDesktop =>
      'Erstelle ein Team in EnvoyDev auf dem Desktop, dann zum Aktualisieren ziehen.';

  @override
  String get teamJobNeedsDesktopHint =>
      'Entfernen, Token rotieren und neu zuweisen bleiben in der Desktop-Job-Ansicht.';

  @override
  String get teamJobReadyToStart =>
      'Besetzung und Git sind bereit — Start ist möglich.';

  @override
  String get teamJobWatchTitle => 'Team-Job';

  @override
  String get teamJobStepsHeading => 'Schritte';

  @override
  String get teamJobLedgerHeading => 'Aktuelle Notizen';

  @override
  String get teamJobStatusDrafting => 'Entwurf';

  @override
  String get teamJobStatusPaused => 'Pausiert';

  @override
  String get teamJobStepPending => 'Ausstehend';

  @override
  String get teamJobStepOffered => 'Angeboten';

  @override
  String get commonRefresh => 'Aktualisieren';

  @override
  String get jobPaneApprove => 'Erlauben';

  @override
  String get jobPaneDeny => 'Nicht erlauben';

  @override
  String get jobPaneNeedsApproval => 'Warte auf Freigabe für diesen Schritt';

  @override
  String get teamJobExistingHeading => 'Team-Jobs in diesem Projekt';

  @override
  String get teamJobNewCta => 'Neuer Team-Job';

  @override
  String get teamJobBackToList => 'Zurück zu Jobs';

  @override
  String get teamJobBackToEdit => 'Zurück zum Bearbeiten';

  @override
  String get teamJobPeersHeading => 'Geräte';

  @override
  String get teamJobPeerOnline => 'Online';

  @override
  String get teamJobPeerDegraded => 'Instabil';

  @override
  String get teamJobPeerOffline => 'Offline';

  @override
  String get errorJobGitNotARepo =>
      'Dieser Ordner ist kein Git-Repository. Team-Jobs teilen Arbeit über Git — Repository initialisieren oder klonen.';

  @override
  String get errorJobGitNoRemote =>
      'Dieses Git-Repository hat kein Remote. Origin (oder ein anderes Remote) hinzufügen, damit Kollegen pullen und pushen können.';

  @override
  String get errorJobGitMissingInstall =>
      'Git ist auf diesem Gerät nicht installiert (oder nicht im PATH). Git installieren, bevor ein Team-Job-Schritt angenommen wird.';

  @override
  String get errorJobGitSyncDirty =>
      'Dieser Ordner hat uncommittete Änderungen. Committe oder stash sie, bevor du den Team-Job-Schritt annimmst.';

  @override
  String get errorJobGitSyncDiverged =>
      'Lokaler und Remote-Branch haben sich beide geändert — ein Fast-Forward-Pull ist nicht möglich.';

  @override
  String get errorJobGitSyncPullFailed =>
      'Git-Pull fehlgeschlagen. Remote und Anmeldung prüfen, dann erneut versuchen.';

  @override
  String get errorJobGitSyncBranchInvalid =>
      'Dieser Branch-Name ist für Git ungültig.';

  @override
  String get errorJobGitSyncBranchFailed =>
      'Schritt-Branch konnte nicht ausgecheckt oder erstellt werden.';

  @override
  String get errorJobGitSyncPushFailed =>
      'Git-Push fehlgeschlagen. Remote und Anmeldung prüfen, dann erneut versuchen.';

  @override
  String get errorTeamMembersMayNotStart =>
      'Dieses Team erlaubt Mitgliedern nicht, Jobs zu starten. Bitten Sie den Host, es unter Einstellungen → Teams zu aktivieren.';

  @override
  String get teamJobStepWaitingPeer => 'Warte auf ein Gerät';

  @override
  String teamJobStepWaitingPeerDetail(String machine) {
    return 'Wird erneut versucht, wenn $machine wieder online ist';
  }

  @override
  String get errorJobMissing => 'Kein Job mit dieser ID.';

  @override
  String get errorJobStepMissing => 'Kein Schritt mit dieser ID.';

  @override
  String get errorJobStepsLocked =>
      'Schritte können nur bearbeitet werden, während der Job entworfen oder ausgeführt wird.';

  @override
  String errorJobWriterLock(String key) {
    return 'Zwei Implement-Schritte teilen den Worktree-Schlüssel „$key“.';
  }

  @override
  String get errorJobNotRunning =>
      'Der Job ist in keinem Zustand, der diese Aktion zulässt.';

  @override
  String get errorJobDeps => 'Schrittabhängigkeiten sind nicht erfüllt.';

  @override
  String get errorJobNoSteps =>
      'Vor dem Start mindestens einen Schritt hinzufügen.';

  @override
  String errorJobNoCandidate(String role) {
    return 'Kein online Gerät bietet die Rolle „$role“. Team korrigieren, dann Start erneut versuchen.';
  }

  @override
  String get errorJobStepsInFlight =>
      'Schritte, die schon laufen, können nicht ersetzt werden. Job zuerst pausieren oder nur ausstehende Schritte bearbeiten.';

  @override
  String get errorJobOfferMissing => 'Kein Angebot mit dieser ID.';

  @override
  String get errorJobOfferClosed => 'Dieses Angebot ist nicht mehr ausstehend.';

  @override
  String get errorJobExhausted =>
      'Schritt hat Wiederholungen und Neuweisungen ausgeschöpft.';

  @override
  String get errorJobPathMissing =>
      'Dieser Ordner fehlt auf diesem Gerät. Projekt klonen und öffnen, dann erneut versuchen.';

  @override
  String get errorJobFailed => 'Dieser Job ist fehlgeschlagen.';

  @override
  String get jobPaneHasGap => 'Ereignislücke — Fortschritt könnte fehlen';

  @override
  String get workAttentionAria => 'Arbeitselemente, die dich brauchen';

  @override
  String get workAttentionHeading => 'Arbeitselemente';

  @override
  String get workAttentionStageDelivery => 'Eingabe nicht zugestellt';

  @override
  String get workAttentionStageAnswer => 'Wartet auf Antwort';

  @override
  String get workAttentionStageReview => 'Wartet auf Prüfung';

  @override
  String get workAttentionStageBlocked => 'Blockiert';

  @override
  String get workAttentionOpenTask => 'Aufgabe öffnen';

  @override
  String get workAttentionRetry => 'Erneut versuchen';

  @override
  String get workAttentionStop => 'Stoppen';

  @override
  String get workAttentionAnswerPlaceholder => 'Deine Antwort';

  @override
  String get workAttentionAnswerSend => 'Senden';

  @override
  String get teamJobPause => 'Pause';

  @override
  String get teamJobStop => 'Stopp';

  @override
  String get teamJobResume => 'Fortsetzen';

  @override
  String get teamJobTemplate => 'Schrittvorlage';

  @override
  String get teamJobOpenRun => 'Lauf öffnen';

  @override
  String teamJobStepPhase(String phase) {
    return '$phase';
  }

  @override
  String get teamJobRecentHeading => 'Aktuelle Team-Jobs';

  @override
  String get welcomeSkip => 'Überspringen';

  @override
  String get welcomeNext => 'Weiter';

  @override
  String get welcomeSlide1Title => 'Willkommen bei EnvoyDev';

  @override
  String get welcomeSlide1Body =>
      'EnvoyDev ist der Telefon-Begleiter für Coding-Agenten auf deinem Computer. Aufgaben prüfen, Tools freigeben und überall auf dem Laufenden bleiben.';

  @override
  String get welcomeSlide2Title => 'Dein Computer erledigt die Arbeit';

  @override
  String get welcomeSlide2Body =>
      'Installiere EnvoyDev auf einem Mac oder Windows-PC. Agenten, Projekte und Einstellungen bleiben dort — das Telefon ist ein Remote-Fenster.';

  @override
  String get welcomeSlide3Title => 'Mit QR-Code koppeln';

  @override
  String get welcomeSlide3Body =>
      'Öffne EnvoyDev am Computer und zeige den Kopplungs-QR. Tippe auf diesem Telefon auf Jetzt koppeln (oder später auf Host hinzufügen) und scanne. Du kannst auch einen Kopplungslink einfügen.';

  @override
  String get welcomeSlideRequiredTitle => 'Zum Starten koppeln';

  @override
  String get welcomeSlideRequiredBody =>
      'EnvoyDev braucht einen Computer mit der Desktop-App. Agenten laufen dort — koppel dieses Telefon mit dem Computer, um fortzufahren.';

  @override
  String get setupGuideTitle => 'So funktioniert EnvoyDev';

  @override
  String get setupGuideIntro =>
      'EnvoyDev auf dem Telefon spricht mit EnvoyDev auf dem Computer. Desktop installieren, einmal koppeln, dann Agenten von überall prüfen.';

  @override
  String get setupGuidePairRequiredTitle => 'Zum Fortfahren koppeln';

  @override
  String get setupGuidePairRequiredBody =>
      'EnvoyDev ist der mobile Begleiter für deinen Computer. Ohne gekoppelten Computer gibt es hier noch nichts anzuzeigen.';

  @override
  String get setupGuideStep1Title => 'Computer bereithalten';

  @override
  String get setupGuideStep1Body =>
      'Du brauchst einen Mac oder Windows-PC. Der wird dein EnvoyDev-Host — dort laufen die Agenten.';

  @override
  String get setupGuideStep2Title => 'EnvoyDev herunterladen und installieren';

  @override
  String get setupGuideStep2Body =>
      'Öffne die Downloadseite und installiere EnvoyDev auf diesem Computer. Starte ihn und lass ihn laufen.';

  @override
  String get setupGuideDownloadCta => 'EnvoyDev-Downloads öffnen';

  @override
  String get setupGuideStep3Title => 'Kopplungs-QR anzeigen';

  @override
  String get setupGuideStep3Body =>
      'Öffne in Desktop-EnvoyDev „Telefon koppeln“. Lass den QR sichtbar.';

  @override
  String get setupGuideStep4Title => 'Mit diesem Telefon scannen';

  @override
  String get setupGuideStep4Body =>
      'Tippe unten auf Jetzt koppeln (oder später auf Host hinzufügen). Kamerazugriff erlauben, dann QR scannen. Du kannst auch einen envoy://-Link einfügen.';

  @override
  String get setupGuideStep5Title => 'Du bist verbunden';

  @override
  String get setupGuideStep5Body =>
      'Nach der Kopplung zeigt dieses Telefon Projekte und Aufgaben auf dem Computer. Agenten laufen weiter, ob das Telefon verbunden ist oder nicht.';

  @override
  String get setupGuideNoHomeTitle => 'Später koppeln ist in Ordnung';

  @override
  String get setupGuideNoHomeBody =>
      'Du kannst jetzt fortfahren und jederzeit unter Host hinzufügen koppeln. Ohne gekoppelten Computer gibt es hier noch nichts anzuzeigen.';

  @override
  String get setupGuidePairCta => 'Jetzt koppeln';

  @override
  String get setupGuidePairLaterCta => 'Später koppeln';

  @override
  String get setupGuideSkipCta => 'Erst entdecken';

  @override
  String get setupGuideDoneCta => 'Verstanden';

  @override
  String get settingsSetupGuideSubtitle =>
      'So installierst du die Desktop-App und koppelst dieses Telefon.';
}
