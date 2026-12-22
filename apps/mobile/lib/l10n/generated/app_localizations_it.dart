// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Italian (`it`).
class AppLocalizationsIt extends AppLocalizations {
  AppLocalizationsIt([String locale = 'it']) : super(locale);

  @override
  String get appName => 'EnvoyDev';

  @override
  String get commonAdd => 'Aggiungi';

  @override
  String get commonCancel => 'Annulla';

  @override
  String get commonClear => 'Cancella';

  @override
  String get commonConfirm => 'Conferma';

  @override
  String get commonContinue => 'Continua';

  @override
  String get commonNone => 'nessuno';

  @override
  String get commonNotSet => 'Non impostata';

  @override
  String get commonOk => 'Va bene';

  @override
  String get commonRemove => 'Rimuovi';

  @override
  String get commonRename => 'Rinomina';

  @override
  String get commonSave => 'Salva';

  @override
  String get commonSaving => 'Salvataggio…';

  @override
  String get connectionStateConnected => 'Connesso';

  @override
  String get connectionStateConnecting => 'Connessione…';

  @override
  String get connectionStateReconnecting =>
      'Riconnessione — le tue attività continuano a girare';

  @override
  String get connectionStateFailed => 'Irraggiungibile';

  @override
  String get connectionStateIdle => 'Non ancora connesso';

  @override
  String get connectionsTitle => 'Connessioni';

  @override
  String connectionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count computer',
      one: '1 computer',
    );
    return '$_temp0';
  }

  @override
  String get connectionsAddHost => 'Aggiungi host';

  @override
  String get connectionsAddHostSubtitle =>
      'Scansiona un codice o digita un indirizzo';

  @override
  String get connectionsEmpty => 'Nessun computer ancora abbinato.';

  @override
  String get connectionsPairingRefused =>
      'Questo computer ha rifiutato l\'abbinamento di questo telefono';

  @override
  String connectionsPairingRefusedDetail(Object name) {
    return 'Abbina di nuovo con $name. Questo computer non accetta più l\'abbinamento di questo telefono.';
  }

  @override
  String get connectionsPairingRePair => 'Abbina di nuovo';

  @override
  String connectionsCurrent(String name) {
    return '$name · attuale';
  }

  @override
  String connectionsRowDetail(String endpoint, String state) {
    return '$endpoint — $state';
  }

  @override
  String connectionsRowDetailVia(String endpoint, String state, String route) {
    return '$endpoint — $state — tramite $route';
  }

  @override
  String get connectionsRenameTitle => 'Rinomina connessione';

  @override
  String get connectionsRenameField => 'Nome della connessione';

  @override
  String get connectionsRenameEmpty => 'Dai un nome a questa connessione.';

  @override
  String connectionsForgetTitle(String name) {
    return 'Dimenticare $name?';
  }

  @override
  String get connectionsForgetMessage =>
      'Questo telefono smetterà di connettersi a quel computer e dimenticherà l\'abbinamento. Le attività già in corso lì continuano a girare.';

  @override
  String get connectionsForgetConfirm => 'Dimentica';

  @override
  String connectionsMenuAria(String name) {
    return 'Altre azioni per $name';
  }

  @override
  String get connectionsMenuForget => 'Dimentica host';

  @override
  String get connectionsShareLink => 'Condividi link di abbinamento';

  @override
  String get connectionsShareDirect => 'Condividi host:porta + token';

  @override
  String get connectionsShareSsh => 'Condividi connessione SSH';

  @override
  String get connectionsShareSubtitle =>
      'Per un laptop che non può creare un codice sulla macchina di casa';

  @override
  String get connectionsShareCopied =>
      'Connessione copiata — incollala in Home abbinati sul laptop';

  @override
  String get hostScanQr => 'Scansiona QR';

  @override
  String get hostScanQrSubtitle => 'Abbina con il codice sul tuo computer';

  @override
  String get hostPasteLink => 'Incolla link';

  @override
  String get hostPasteLinkSubtitle =>
      'Incolla il link di abbinamento da EnvoyDev';

  @override
  String get hostPasteLinkTitle => 'Incolla il link di abbinamento';

  @override
  String get hostPasteLinkHint => 'envoy://pair?…';

  @override
  String get hostDirectTcp => 'TCP diretto';

  @override
  String get hostDirectTcpSubtitle => 'Host, porta e token facoltativo';

  @override
  String get hostRemoteSsh => 'SSH remoto';

  @override
  String get hostRemoteSshSubtitle => 'Raggiungi il servizio con un salto SSH';

  @override
  String get hostFieldHostPort => 'Host:porta';

  @override
  String get hostFieldToken => 'Token (facoltativo se già abbinato)';

  @override
  String get hostFieldTokenHelper =>
      'Resta solo su questo telefono — non compare mai nell\'elenco.';

  @override
  String get hostFieldLabel => 'Etichetta (facoltativa)';

  @override
  String get hostFieldSshHost => 'Host SSH';

  @override
  String get hostFieldUser => 'Utente';

  @override
  String get hostFieldSshPort => 'Porta SSH';

  @override
  String get hostFieldPassword => 'Password SSH';

  @override
  String get hostFieldDaemon => 'Servizio remoto (host:porta)';

  @override
  String get hostFieldDaemonHelper =>
      'Di solito 127.0.0.1:4770 su quella macchina';

  @override
  String get hostFieldPairingToken =>
      'Token di abbinamento (facoltativo via SSH)';

  @override
  String get hostFieldPairingTokenHelper =>
      'Il tunnel arriva come la macchina stessa, quindi il servizio se ne fida';

  @override
  String get hostRefusedTitle => 'Non è stata aggiunta alcuna macchina';

  @override
  String get hostScanTitle => 'Scansiona il codice di abbinamento';

  @override
  String get hostScanHint => 'Inquadra il codice QR sul tuo computer.';

  @override
  String get hostNoHostsTitle => 'Nessun computer ancora abbinato';

  @override
  String get hostNoHostsBody =>
      'Sul tuo computer, apri EnvoyDev → Abbina un telefono, poi scansiona il codice. I tuoi agenti continuano a girare, che il telefono sia connesso o no.';

  @override
  String get errorPairingEmpty => 'Il codice di abbinamento è vuoto.';

  @override
  String get errorPairingMalformed => 'Non sembra un codice di abbinamento.';

  @override
  String get errorPairingUnreadable =>
      'Impossibile leggere il codice di abbinamento. Chiedi al computer di mostrarlo di nuovo.';

  @override
  String get errorPairingAddress =>
      'Il codice di abbinamento contiene un indirizzo che questa app non sa leggere.';

  @override
  String get errorPairingOtherApp => 'Quel codice è per un\'altra app';

  @override
  String get errorAddHostNotHostPort =>
      'Non è un host e una porta. Scrivilo come “machine:4770” — l\'indirizzo e la porta su cui ascolta il servizio.';

  @override
  String get errorAddHostNeedsToken =>
      'EnvoyDev rifiuta chiunque non sia sulla macchina stessa, quindi questa rotta richiede il token da un link di abbinamento. Usa Scansiona QR o Incolla link, oppure incolla qui anche il token.';

  @override
  String get errorAddHostSshHost =>
      'Attraverso quale macchina deve passare il tunnel? Digita il suo host SSH.';

  @override
  String get errorAddHostSshPort =>
      'La porta SSH deve essere un numero tra 1 e 65535. Per impostazione predefinita è 22.';

  @override
  String get errorAddHostDaemon =>
      'Il servizio su quella macchina si indica come “host:porta”. Scrivilo come “127.0.0.1:4770” — è così quasi per ogni macchina, ed è l\'indirizzo visto *da* quella macchina.';

  @override
  String get pairingNameTitle => 'Dai un nome a questa connessione';

  @override
  String get pairingNameField => 'Nome della connessione';

  @override
  String get pairingNameHelper =>
      'Compare nell\'elenco Connessioni — anche l\'indirizzo viene conservato.';

  @override
  String nameTooLong(int count) {
    return 'Massimo $count caratteri.';
  }

  @override
  String get settingsTitle => 'Impostazioni';

  @override
  String get settingsLoadFailed => 'Impossibile caricare le impostazioni.';

  @override
  String get settingsSaveFailed => 'Impossibile salvare le impostazioni.';

  @override
  String get settingsSaveNoModel =>
      'Impostazioni salvate. Inserisci un modello per salvare le impostazioni LLM.';

  @override
  String get settingsSavedOnComputer => 'Impostazioni salvate sul computer.';

  @override
  String get settingsSavedLlmFailed =>
      'Impostazioni salvate, ma non quelle LLM.';

  @override
  String get settingsComputerHeading => 'Sul computer';

  @override
  String get settingsComputerDetail =>
      'Queste impostazioni vivono sulla macchina abbinata. Il telefono si limita a modificarle.';

  @override
  String get settingsPairingHeading => 'Abbinamento';

  @override
  String settingsPairingPairedWith(Object name) {
    return 'Questo telefono è abbinato a $name.';
  }

  @override
  String get settingsPairingNotPaired =>
      'Questo telefono non ha un abbinamento per quel computer. Scansiona il codice sul computer per abbinare di nuovo.';

  @override
  String get settingsPairingUnavailable =>
      'Questo telefono non ha potuto leggere il suo abbinamento salvato.';

  @override
  String get settingsPairingNotReached =>
      'Non ancora connesso su questo telefono.';

  @override
  String get settingsPairingJustNow => 'Connesso proprio ora';

  @override
  String get settingsPairingPhoneClock =>
      'Registrato su questo telefono, secondo l\'orologio di questo telefono.';

  @override
  String get settingsPairingLastSeenRecent =>
      'Connesso proprio ora. Registrato su questo telefono, secondo l\'orologio di questo telefono.';

  @override
  String settingsPairingLastSeenOn(Object date) {
    return 'Ultima connessione il $date. Registrato su questo telefono, secondo l\'orologio di questo telefono.';
  }

  @override
  String get settingsApprovals => 'Chiedi prima dei passi rischiosi';

  @override
  String get settingsApprovalsDetail =>
      'Attivo: chiedi prima dei passi rischiosi. Disattivo: non chiedere su questo computer.';

  @override
  String settingsApprovalsReaches(String agent) {
    return 'Viene passato a $agent come sua politica a ogni esecuzione, così la richiesta avviene dove avviene il lavoro.';
  }

  @override
  String settingsApprovalsReachesMode(String agent, String mode) {
    return 'Disattivo avvia $agent in “$mode” così non si ferma a chiedere. Attivo mantiene la modalità che scegli per l\'attività.';
  }

  @override
  String settingsApprovalsReachesLaunch(String agent) {
    return 'Disattivo avvia $agent con autorizzazione forzata così non si ferma a chiedere. Attivo lascia le sue richieste abituali. Un\'esecuzione in corso è coperta fino alla fine; la successiva usa l\'autorizzazione forzata.';
  }

  @override
  String settingsApprovalsReachesSession(String agent) {
    return 'Disattivo: EnvoyDev autorizza automaticamente le richieste di $agent per l\'esecuzione (una volta / sempre). Attivo lascia le sue richieste abituali. $agent non ha una modalità YOLO separata che EnvoyDev possa impostare.';
  }

  @override
  String settingsApprovalsReachesApproval(String agent, String mode) {
    return 'Disattivo avvia $agent in “$mode” (`--approval-mode yolo`) così non si ferma a chiedere. Attivo lascia la sua modalità di approvazione abituale. Un\'esecuzione in corso è autorizzata automaticamente fino alla fine; la successiva usa yolo.';
  }

  @override
  String settingsApprovalsUnsupported(String agent) {
    return 'EnvoyDev non può cambiarlo per $agent: non ha modo di riceverlo e chiede secondo le proprie regole. Scegli un agente a cui EnvoyDev può passare una politica o una modalità non sorvegliata, oppure rispondi alle richieste di $agent stesso.';
  }

  @override
  String settingsApprovalsUnknown(String agent) {
    return 'EnvoyDev non sa ancora cosa accetta $agent, quindi questa opzione resta disattivata invece di salvare una scelta che nessuno legge.';
  }

  @override
  String get settingsTranscripts =>
      'Conserva le trascrizioni dopo la fine di un\'attività';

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
  String get runVoiceStart => 'Avvia dettatura';

  @override
  String get runVoiceStop => 'Ferma dettatura';

  @override
  String get runVoiceUnavailable =>
      'La dettatura richiede microfono e riconoscimento vocale. Consentili per EnvoyDev in Impostazioni, poi riprova.';

  @override
  String get runVoiceListening =>
      'In ascolto. Parla ora, poi tocca il microfono quando hai finito.';

  @override
  String get runVoiceFailed =>
      'Impossibile avviare la dettatura. Tocca di nuovo il microfono.';

  @override
  String get settingsLanguage => 'Lingua';

  @override
  String get settingsLanguageSystem => 'Come il telefono';

  @override
  String get settingsDefaultAgent =>
      'L\'agente con cui partono le nuove attività';

  @override
  String get settingsLlmHeading => 'LLM';

  @override
  String get settingsLlmDetail =>
      'URL di base, modello e chiave API per Envoy Harness.';

  @override
  String get settingsBaseUrl => 'URL di base';

  @override
  String get settingsBaseUrlHint =>
      'Opzionale — lascia vuoto per l\'indirizzo del fornitore';

  @override
  String get settingsModel => 'Modello';

  @override
  String get settingsModelHint => 'gpt-4o or anthropic/claude-sonnet-4-5';

  @override
  String get settingsApiKeySaved => 'Chiave API salvata su questa macchina.';

  @override
  String get settingsApiKey => 'Chiave API';

  @override
  String get settingsApiKeyHint =>
      'Incolla una nuova chiave per sostituire quella salvata';

  @override
  String get settingsLanguageDaemonFailed =>
      'Ora il telefono è in questa lingua, ma il computer non è stato aggiornato.';

  @override
  String get networkTitle => 'Stato della rete';

  @override
  String get networkCheckAgain => 'Controlla di nuovo';

  @override
  String get networkCopyReport => 'Copia il rapporto';

  @override
  String get networkCopied =>
      'Rapporto di rete copiato — incollalo nella segnalazione di bug.';

  @override
  String get networkTokenNote =>
      'Il token di abbinamento non viene mai mostrato qui — è una credenziale.';

  @override
  String get networkComputer => 'Macchina';

  @override
  String get networkActiveRoute => 'Rotta attiva';

  @override
  String get networkApp => 'App abbinata';

  @override
  String get networkPairingHeading => 'Cosa ci ha dato l\'abbinamento';

  @override
  String get networkDesktopPeerId => 'Id peer del desktop';

  @override
  String get networkDialablePeers => 'Indirizzi peer raggiungibili';

  @override
  String get networkPairingMissing =>
      'Servono entrambi per la rotta peer-to-peer, quindi questo host non ne ha nessuno. Un abbinamento fatto prima che il desktop portasse questi campi non ha né l\'uno né l\'altro — al telefono restano l\'indirizzo diretto e il relay.';

  @override
  String get networkLadderHeading => 'Come è stato provato questo computer';

  @override
  String get networkLadderNoCandidatesYet =>
      'Ancora nessun candidato — per questo computer non è stata tentata alcuna connessione.';

  @override
  String get networkLadderNoCandidates =>
      'Questo passaggio non ha prodotto candidati: la ricerca è trattenuta per la pressione delle connessioni, oppure l\'abbinamento non indica alcun indirizzo.';

  @override
  String networkLadderLimit(int limit, int waiting, int total) {
    return 'Questo passaggio contatta al massimo $limit: $waiting di $total aspettano il passaggio successivo.';
  }

  @override
  String get networkAttemptConnected => 'connesso';

  @override
  String get networkAttemptFailed => 'fallito';

  @override
  String get networkAttemptNoAnswer => 'nessuna risposta';

  @override
  String get networkAttemptDialling => 'connessione in corso';

  @override
  String get networkAttemptNotTried => 'non provato';

  @override
  String get networkAttemptPlanned => 'pianificato';

  @override
  String get networkLastRequestHeading => 'Ultima richiesta al desktop';

  @override
  String get networkNothingAsked =>
      'Da quando l\'app è partita non è stato chiesto ancora nulla.';

  @override
  String get networkMethod => 'Metodo';

  @override
  String get networkOutcome => 'Esito';

  @override
  String get networkAnswered => 'risposto';

  @override
  String get networkTook => 'Durata';

  @override
  String get networkLastWalk => 'Ultima ricerca';

  @override
  String get networkPhoneNodeHeading => 'Il nodo libp2p di questo telefono';

  @override
  String get networkNodeNotStarted =>
      'Non avviato — in questa sessione non è stata contattata alcuna rotta peer-to-peer. Parte alla prima connessione di quel tipo, e guardare questa schermata non lo avvia.';

  @override
  String get networkPeerId => 'Id peer';

  @override
  String get networkStarting => 'in avvio';

  @override
  String get networkRelayDialling => 'Connessione relay';

  @override
  String get networkEnabled => 'abilitato';

  @override
  String get networkDisabled => 'disabilitato';

  @override
  String get networkRelayReservation => 'Prenotazione relay';

  @override
  String get networkConnectedPeers => 'Peer connessi';

  @override
  String get networkConnectedPeersUnavailable =>
      'non disponibile — il nodo condiviso non espone una vista delle connessioni';

  @override
  String get networkLanPeers => 'Peer LAN visti';

  @override
  String get networkMdns => 'mDNS';

  @override
  String get networkActive => 'attivo';

  @override
  String get networkInactive => 'inattivo';

  @override
  String get networkRegisteredProtocols => 'Protocolli registrati';

  @override
  String get networkHostGeneration => 'Generazione host';

  @override
  String get networkDesktopMeshHeading => 'Cosa dice il desktop di sé';

  @override
  String get networkNotAsked =>
      'Non ancora chiesto. “Controlla di nuovo” chiede al desktop il suo stato della mesh — la differenza tra “questo telefono non lo raggiunge” e “non ha nulla da raggiungere”.';

  @override
  String networkNoUsableAnswer(String reason) {
    return 'Nessuna risposta utilizzabile: $reason';
  }

  @override
  String get networkUnreadable => 'illeggibile';

  @override
  String get networkState => 'Stato';

  @override
  String get networkItsPeerId => 'Il suo id peer';

  @override
  String get networkItsDialable => 'I suoi indirizzi raggiungibili';

  @override
  String get networkItsRelayHints => 'I suoi suggerimenti relay';

  @override
  String get networkPeersConnected => 'Peer a cui è connesso';

  @override
  String get networkItsReason => 'Il suo motivo';

  @override
  String get explorerTitle => 'Esplora file';

  @override
  String get explorerFiles => 'File';

  @override
  String get explorerChanges => 'Modifiche';

  @override
  String get explorerFolderEmpty => 'Questa cartella è vuota.';

  @override
  String get explorerCouldNotList => 'Impossibile elencare questa cartella.';

  @override
  String get explorerNotRepo => 'Questa cartella non è un repository Git.';

  @override
  String get explorerNoChanges => 'Nessuna modifica in questa cartella.';

  @override
  String get explorerCommitMessage => 'Messaggio di commit';

  @override
  String get explorerCommitCta => 'Committa';

  @override
  String get explorerCommitStageAll => 'Metti tutto in stage';

  @override
  String explorerCommitDone(String sha) {
    return '$sha committato.';
  }

  @override
  String explorerStage(String path) {
    return 'Metti $path in stage';
  }

  @override
  String explorerUnstage(String path) {
    return 'Togli $path dallo stage';
  }

  @override
  String get explorerCouldNotRead => 'Impossibile leggere le modifiche.';

  @override
  String get explorerKindAdded => 'Aggiunto';

  @override
  String get explorerKindModified => 'Modificato';

  @override
  String get explorerKindDeleted => 'Eliminato';

  @override
  String get explorerKindRenamed => 'Rinominato';

  @override
  String get explorerKindNew => 'Nuovo';

  @override
  String get explorerKindConflict => 'Conflitto';

  @override
  String get folderTitle => 'Scegli una cartella di progetto';

  @override
  String get folderUseThisFolder => 'Usa questa cartella';

  @override
  String get folderComputer => 'Questo computer';

  @override
  String get folderDrives => 'Unità';

  @override
  String get folderHome => 'Cartella home';

  @override
  String get folderParent => 'Cartella superiore';

  @override
  String get folderEmpty => 'Nessuna sottocartella qui';

  @override
  String get runStop => 'Ferma';

  @override
  String get runStopping => 'Arresto…';

  @override
  String get runLive => 'In corso';

  @override
  String get runToggleExplorer => 'Mostra o nascondi l’esplora file';

  @override
  String get runCouldNotAnswer =>
      'Impossibile inviare quella risposta. Riprova.';

  @override
  String get runCouldNotUpdateTask =>
      'Impossibile aggiornare l\'attività sul computer.';

  @override
  String get runCouldNotSend => 'Impossibile inviare. Riprova.';

  @override
  String get runCouldNotStop => 'Impossibile fermare l\'esecuzione. Riprova.';

  @override
  String get runNoFolder => 'Questa attività non ha ancora una cartella.';

  @override
  String get runCouldNotOpen => 'Impossibile aprire questa esecuzione.';

  @override
  String get runEarlierNotHere =>
      'La conversazione precedente non è su questo computer. Un nuovo messaggio parte comunque da qui.';

  @override
  String get runHistoryGap =>
      'Una parte della cronologia di questa attività non è arrivata. Ciò che c\'è è in ordine.';

  @override
  String get runQueue => 'Coda';

  @override
  String get runSteer => 'Orienta';

  @override
  String get runJoinsTurn => 'Si inserisce subito nel turno';

  @override
  String get runWaitsTurn => 'Attende la fine di questo turno';

  @override
  String get runPlaceholderAnswer => 'Rispondi prima alla richiesta qui sopra';

  @override
  String get runPlaceholderFollowUp => 'Aggiungi un seguito…';

  @override
  String get runPlaceholderContinue => 'Invia un messaggio per continuare';

  @override
  String get runYou => 'Tu';

  @override
  String get runYouSteered => 'Inviato subito';

  @override
  String get runYouQueued => 'In coda';

  @override
  String get runThoughtTitle => 'Come ci ha riflettuto';

  @override
  String get runStepsSummary => 'Passi';

  @override
  String get runStepsWorking => 'In corso…';

  @override
  String get runToolsEditedOne => '1 file modificato';

  @override
  String runToolsEditedMany(int count) {
    return '$count file modificati';
  }

  @override
  String get runToolsRanOne => '1 comando eseguito';

  @override
  String runToolsRanMany(int count) {
    return '$count comandi eseguiti';
  }

  @override
  String get runToolsSearchedOne => '1 ricerca';

  @override
  String runToolsSearchedMany(int count) {
    return '$count ricerche';
  }

  @override
  String get runToolsOtherOne => '1 strumento usato';

  @override
  String runToolsOtherMany(int count) {
    return '$count strumenti usati';
  }

  @override
  String get runToolsSummaryEmpty => 'Strumenti';

  @override
  String runToolsSummaryTwo(String a, String b) {
    return '$a e $b';
  }

  @override
  String runToolsSummaryMany(String head, String last) {
    return '$head e $last';
  }

  @override
  String get runToolsSummaryComma => ', ';

  @override
  String get runEmptyTitle => 'Ancora nulla';

  @override
  String runEmptyBody(String cwd) {
    return 'Chiedi qualcosa e l\'agente lavora in $cwd. Chiamate agli strumenti, approvazioni e diff compaiono qui man mano che accadono.';
  }

  @override
  String get runEmptySuggestionOne => 'Spiega cosa fa questo progetto';

  @override
  String get runEmptySuggestionTwo => 'Trova e correggi il test che fallisce';

  @override
  String get runEmptySuggestionThree => 'Aggiungi test per l\'ultima modifica';

  @override
  String get runTranscriptLoading => 'Caricamento di questo turno…';

  @override
  String get runComposerQueueStatus =>
      'Invio quando l’agente finisce questa risposta';

  @override
  String get taskComposerSessionWorking => 'In corso…';

  @override
  String get taskComposerSessionReady =>
      'Pronto — invia quando vuoi; la sessione resta aperta';

  @override
  String get runPlanReviewImplement => 'Implementa il piano';

  @override
  String get runPlanReviewRevise => 'Continua a pianificare';

  @override
  String get runPlanReviewQuestion => 'Implementare questo piano?';

  @override
  String get runToolDetails => 'Dettagli';

  @override
  String get runAnswered => 'Risposto';

  @override
  String runAnsweredWith(String option) {
    return 'Risposto: $option';
  }

  @override
  String get runNeedsAnswer => 'L\'agente attende la tua risposta';

  @override
  String get runApprovalStopAsking => 'Non chiedere più';

  @override
  String get runApprovalStopAskingSession =>
      'Non chiedere più per questa esecuzione';

  @override
  String get runApprovalStopAskingMachine =>
      'Non chiedere più su questa macchina';

  @override
  String get runApprovalStopAskingHint =>
      'Questa esecuzione: autorizza altri passi fino alla fine. Questa macchina: Impostazioni → Chiedi prima dei passi rischiosi Off.';

  @override
  String get runApprovalAnswerBelow => 'Rispondi nel campo sotto';

  @override
  String get runPlanTitle => 'Piano';

  @override
  String runPlanProgress(int done, int total) {
    return 'Piano · $done di $total';
  }

  @override
  String get runPlanPriorityHigh => 'Alta';

  @override
  String approvalQuestionTool(String tool) {
    return 'Consentire all\'agente di eseguire «$tool»?';
  }

  @override
  String approvalQuestionStep(String step) {
    return 'Consentire «$step»?';
  }

  @override
  String get approvalQuestionGeneric => 'Consentire all\'agente di proseguire?';

  @override
  String get approvalQuestionAsk => 'L\'agente ha fatto una domanda.';

  @override
  String get approvalDetail =>
      'Si è fermato prima di questo passo e non proseguirà finché non rispondi. Autorizzarlo fa ripetere lo stesso passo in questo progetto senza chiedere di nuovo.';

  @override
  String get approvalDetailRemember =>
      'Autorizzarlo fa ripetere lo stesso passo in questo progetto senza chiedere di nuovo.';

  @override
  String get approvalDetailPick =>
      'Scegline una. Questa risposta vale solo per questa domanda.';

  @override
  String get approvalDetailMultiple =>
      'Seleziona ogni opzione che vale, poi conferma. Questa risposta vale solo per questa domanda.';

  @override
  String get approvalDetailText =>
      'Scrivi la risposta. L\'agente non prosegue finché non la invii.';

  @override
  String get approvalAllow => 'Consenti';

  @override
  String get approvalDeny => 'Non consentire';

  @override
  String get runApprovalNeedsDecision => 'L\'agente attende una decisione.';

  @override
  String get runNoLongerWaiting => 'Non è più in attesa.';

  @override
  String get runYourAnswer => 'La tua risposta';

  @override
  String get runToolFallback => 'strumento';

  @override
  String runNoteDiff(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count file modificati.',
      one: '1 file modificato.',
    );
    return '$_temp0';
  }

  @override
  String runNoteContext(int percent) {
    return 'Contesto pieno al $percent%.';
  }

  @override
  String get runNoteFinished => 'Completato.';

  @override
  String get runNoteStopped => 'Fermato.';

  @override
  String get runNoteStoppedBefore =>
      'Fermato prima di finire. Nessun altro dettaglio registrato.';

  @override
  String get runNoteEnded => 'Concluso.';

  @override
  String get runStopRefusal =>
      'L’agente ha rifiutato di continuare con questa richiesta.';

  @override
  String get runStopMaxIterations =>
      'L’agente ha esaurito il budget di iterazioni senza finire.';

  @override
  String get runStopUnknown => 'L’agente si è interrotto con un errore.';

  @override
  String get runAuthWaiting =>
      'Accesso all’agente… Può richiedere circa un minuto, anche se sei già connesso.';

  @override
  String get runIdleWaiting =>
      'Risposta terminata. Invia un altro messaggio quando vuoi — la sessione resta aperta così la risposta successiva è veloce.';

  @override
  String get runRetriableLeakRetrying =>
      'La connessione dell’agente si è interrotta a metà risposta. Nuovo tentativo…';

  @override
  String get runRetriableLeakAfterTools =>
      'La connessione dell’agente si è interrotta dopo l’esecuzione degli strumenti. Invia un seguito per continuare — gli strumenti non sono stati rieseguiti.';

  @override
  String get runToolRunnerRetrying =>
      'Uno strumento è fallito per un attimo. Nuovo tentativo…';

  @override
  String get runToolRunnerFailed =>
      'Uno strumento ha avuto un’interruzione temporanea. Invia di nuovo per riprovare — o cambia agente per evitare il tool runner di Cursor.';

  @override
  String get runToolRunnerFailedQueued =>
      'Uno strumento ha avuto un’interruzione temporanea. 1 seguito in coda non è stato inviato. Invia di nuovo — o cambia agente.';

  @override
  String runToolRunnerFailedQueuedMany(int count) {
    return 'Uno strumento ha avuto un’interruzione temporanea. $count seguiti in coda non sono stati inviati. Invia di nuovo — o cambia agente.';
  }

  @override
  String get runRetriableLeakFailed =>
      'La connessione dell’agente si è interrotta a metà risposta. Invia di nuovo per riprovare.';

  @override
  String get runRetriableLeakFailedQueued =>
      'La connessione dell’agente si è interrotta a metà risposta. 1 seguito in coda non è stato inviato. Invia di nuovo per riprovare.';

  @override
  String runRetriableLeakFailedQueuedMany(int count) {
    return 'La connessione dell’agente si è interrotta a metà risposta. $count seguiti in coda non sono stati inviati. Invia di nuovo per riprovare.';
  }

  @override
  String get attachAdd => 'Aggiungi immagine';

  @override
  String get attachTooltip => 'Allega';

  @override
  String get attachPaste => 'Incolla immagine';

  @override
  String get attachFile => 'Aggiungi file';

  @override
  String attachRemove(String name) {
    return 'Rimuovi $name';
  }

  @override
  String get attachTooBig => 'Questo file è troppo grande per essere allegato.';

  @override
  String get attachBinary =>
      'Si possono allegare solo immagini e file di testo.';

  @override
  String get attachUnreadable => 'Impossibile leggere questo file.';

  @override
  String get attachEmpty => 'Questo file è vuoto.';

  @override
  String attachLimit(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Puoi allegare al massimo $count file.',
      one: 'Puoi allegare 1 file.',
    );
    return '$_temp0';
  }

  @override
  String get attachClipboardMissing => 'Nessuna immagine negli appunti.';

  @override
  String get attachFailed => 'Impossibile allegare il file.';

  @override
  String get attachImagesOnly => 'Guarda l\'immagine allegata.';

  @override
  String get attachImagesOnlyMany => 'Guarda le immagini allegate.';

  @override
  String attachNamed(String names) {
    return 'Allegato: $names';
  }

  @override
  String get addProjectTitle => 'Aggiungi progetto';

  @override
  String get addProjectDetail =>
      'Scegli una cartella su questo computer. Gli agenti gireranno al suo interno.';

  @override
  String get addProjectFolder => 'Cartella';

  @override
  String get addProjectFolderHint => '/Users/you/work/repo';

  @override
  String get addProjectBrowse => 'Scegli…';

  @override
  String get addProjectDefaultAgent => 'Agente predefinito';

  @override
  String get addProjectChooseFolder =>
      'Scegli una cartella su questo computer.';

  @override
  String get addProjectSubmit => 'Aggiungi progetto';

  @override
  String get markdownMermaid =>
      'Diagramma Mermaid — qui è mostrata la sorgente; il computer disegna il grafico nell\'app desktop.';

  @override
  String get markdownCopy => 'Copia';

  @override
  String get markdownCopied => 'Copiato';

  @override
  String projectListAttention(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count attività ti aspettano',
      one: '1 attività ti aspetta',
    );
    return '$_temp0';
  }

  @override
  String get projectListNoProjects =>
      'Ancora nessun progetto — aggiungi una cartella su questo computer.';

  @override
  String get projectListNoMatch => 'Nessuna corrispondenza con quella ricerca.';

  @override
  String projectListCouldNotLoad(String detail) {
    return 'Impossibile leggere il lavoro da questo computer. $detail';
  }

  @override
  String get commonConnectionFailed => 'La connessione non è riuscita.';

  @override
  String get projectListCouldNotChangeAgent =>
      'Impossibile cambiare l\'agente del progetto.';

  @override
  String projectListRemoveTitle(String project) {
    return 'Rimuovere “$project”?';
  }

  @override
  String get projectListRemoveMessage =>
      'Il progetto lascia EnvoyDev e le sue attività lasciano l\'elenco — vengono archiviate, non eliminate, e nella cartella non viene toccato nulla. La rimozione del progetto non può essere annullata.';

  @override
  String projectListRemoveFailed(String project) {
    return 'Impossibile rimuovere $project. È ancora nell\'elenco.';
  }

  @override
  String projectListRemoved(String project) {
    return 'Rimosso $project.';
  }

  @override
  String projectListRemovedArchived(String project, int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count attività sono state archiviate.',
      one: '1 attività è stata archiviata.',
    );
    return 'Rimosso $project. $_temp0';
  }

  @override
  String taskRemoveTitle(String title) {
    return 'Rimuovere “$title”?';
  }

  @override
  String get taskRemoveMessage =>
      'Lascia l\'elenco delle attività. La cartella, i suoi file e la trascrizione restano su questo computer — archiviare non è eliminare.';

  @override
  String projectListRemoveTaskFailed(String title) {
    return 'Impossibile rimuovere $title. È ancora nell\'elenco.';
  }

  @override
  String get runCouldNotRemove =>
      'Impossibile rimuovere questa attività. È ancora qui.';

  @override
  String get projectListRenameTaskTitle => 'Rinomina attività';

  @override
  String get projectListRenameTaskField => 'Nome dell\'attività';

  @override
  String get projectListRenameTaskEmpty =>
      'Inserisci un nome per questa attività.';

  @override
  String projectListRenameTaskFailed(String title) {
    return 'Impossibile rinominare $title. Il nome non è cambiato.';
  }

  @override
  String projectListNetworkStatusFor(String host, String state) {
    return 'Stato della rete per $host — $state';
  }

  @override
  String projectListSwitchConnection(String host) {
    return 'Cambia connessione — attuale: $host';
  }

  @override
  String get projectListNoTasks => 'Ancora nessuna attività in questo progetto';

  @override
  String projectListAgentFor(String project) {
    return 'Agente per $project';
  }

  @override
  String get projectListChangeAgent => 'Cambia agente';

  @override
  String gitBranchesAria(String project) {
    return 'Branch di $project';
  }

  @override
  String get gitBranchesTitle => 'Branch';

  @override
  String gitBranchesChip(String branch) {
    return 'Branch: $branch';
  }

  @override
  String get gitBranchesDetachedChip => 'Nessun branch';

  @override
  String get gitBranchesDetached =>
      'Questo repository ha un HEAD staccato, quindi nessun branch è attivo.';

  @override
  String get gitBranchesEmpty => 'Questo repository non ha ancora branch.';

  @override
  String get gitBranchesNew => 'Nuovo branch';

  @override
  String get gitBranchesName => 'Nome del branch';

  @override
  String get gitBranchesCreate => 'Crea e passa';

  @override
  String gitBranchesSwitched(String branch) {
    return 'Passato a $branch.';
  }

  @override
  String gitBranchesCreated(String branch) {
    return '$branch creato, e passato lì.';
  }

  @override
  String gitMergeInto(String branch, String current) {
    return 'Unisci $branch in $current';
  }

  @override
  String get gitMergeCta => 'Unisci';

  @override
  String gitMergeDone(String branch, String into) {
    return '$branch unito in $into.';
  }

  @override
  String get gitFetchCta => 'Fetch';

  @override
  String gitFetchDone(String summary) {
    return 'Scaricato. $summary';
  }

  @override
  String get gitFetchNothing => 'Scaricato. Niente di nuovo.';

  @override
  String get gitPullCta => 'Pull';

  @override
  String gitPullDone(String summary) {
    return 'Aggiornato. $summary';
  }

  @override
  String get gitPullNothing => 'Aggiornato. Già tutto aggiornato.';

  @override
  String errorGitMergeConflict(String branch, String files) {
    return '$branch non può essere unito automaticamente. Questi file sono in conflitto: $files. Non è stato cambiato nulla — il branch e il working tree sono esattamente come prima.';
  }

  @override
  String get errorGitPullDiverged =>
      'Il branch sul computer e quello sul remoto sono cambiati entrambi, quindi un pull non può unirli. Uniscili, oppure pusha il tuo branch.';

  @override
  String get gitStashTitle => 'Stash';

  @override
  String get gitStashCta => 'Metti da parte';

  @override
  String get gitStashDone => 'Messo da parte.';

  @override
  String get gitStashPop => 'Rimetti a posto';

  @override
  String get gitStashDrop => 'Elimina';

  @override
  String get gitStashConfirm => 'Eliminare questo stash?';

  @override
  String get errorGitNothingToStash =>
      'Non c\'è niente da mettere da parte — nessun file in questa cartella ha modifiche non committate.';

  @override
  String get errorGitStashDirty =>
      'Per rimettere a posto uno stash serve un albero di lavoro pulito. Committa o metti da parte prima le modifiche in questa cartella.';

  @override
  String errorGitStashConflict(String files) {
    return 'Questo stash non può essere rimesso a posto in modo pulito. Questi file sono in conflitto: $files. Non è stato cambiato nulla e lo stash è ancora lì.';
  }

  @override
  String errorGitMergeUnresolved(String files) {
    return 'Un merge non è concluso: in $files ci sono ancora conflitti. Risolvili e concludi il merge, oppure annullalo.';
  }

  @override
  String get errorGitMergeNone =>
      'Non c\'è nessun merge in corso, quindi non c\'è nulla da concludere o annullare.';

  @override
  String errorGitConflicted(String files) {
    return 'Questo repository ha conflitti non risolti in $files, da un\'operazione che EnvoyDev non ha avviato. Concludila o annullala lì prima di fare altro qui.';
  }

  @override
  String errorGitMergeResolveFailed(String detail) {
    return 'L\'agente non è potuto partire, quindi il merge è stato annullato e nulla è cambiato: $detail';
  }

  @override
  String get gitMergeStopped => 'Un merge si è fermato con dei conflitti.';

  @override
  String gitMergeStoppedFrom(String branch) {
    return 'Il merge di $branch si è fermato con dei conflitti.';
  }

  @override
  String get gitMergeResolved =>
      'Tutti i conflitti sono risolti. Concludi il merge per registrarlo.';

  @override
  String get gitMergeResolve => 'Risolvi con un agente';

  @override
  String get gitMergeFinish => 'Concludi il merge';

  @override
  String get gitMergeAbort => 'Annulla il merge';

  @override
  String gitMergeResolving(String task) {
    return 'Un agente sta risolvendo questo merge: $task.';
  }

  @override
  String get gitMergeAborted =>
      'Il merge è stato annullato e non è stato unito nulla.';

  @override
  String get gitMergeRecorded => 'Il merge è stato registrato.';

  @override
  String get gitBranchesConflictsChip => 'Conflitti';

  @override
  String get newTaskNoProjects =>
      'Aggiungi prima un progetto sul computer, poi riprova.';

  @override
  String get newTaskProjectLabel => 'Progetto';

  @override
  String get newTaskPromptHint => 'Descrivi l\'attività';

  @override
  String newTaskCouldNotStart(String detail) {
    return 'Impossibile avviare l\'attività. $detail';
  }

  @override
  String get composerAgentDefault => 'Predefinito dell\'agente';

  @override
  String get composerUse => 'Usa';

  @override
  String get composerAgentBare => 'Agente';

  @override
  String composerModelValue(String value) {
    return 'Modello: $value';
  }

  @override
  String composerModeValue(String value) {
    return 'Modalità: $value';
  }

  @override
  String composerAgentValue(String value) {
    return 'Agente: $value';
  }

  @override
  String get composerAgentTooltip =>
      'Cambia l\'agente di coding per questa attività';

  @override
  String composerThinkingValue(String value) {
    return 'Ragionamento: $value';
  }

  @override
  String get projectListSearchHint => 'Cerca attività, repository, percorsi';

  @override
  String get projectListRemoveConfirm => 'Rimuovi progetto';

  @override
  String projectListNewTaskIn(Object project) {
    return 'Nuova attività in $project';
  }

  @override
  String get newTaskTitle => 'Nuova attività';

  @override
  String get newTaskSubmitting => 'Aggiunta…';

  @override
  String get runRemoveTask => 'Rimuovi attività';

  @override
  String get composerDefault => 'Predefinito';

  @override
  String get composerModeSheet => 'Modalità';

  @override
  String get composerModeTooltip =>
      'Che cosa l\'agente può fare in questa attività';

  @override
  String get composerModelSheet => 'Modello';

  @override
  String get composerModelTooltip =>
      'Quale modello usa l\'agente per questa attività';

  @override
  String get composerModelHint => 'fornitore/modello';

  @override
  String get composerModelCustom => 'Custom…';

  @override
  String get composerThinkingSheet => 'Ragionamento';

  @override
  String get composerThinkingTooltip =>
      'Quanto l\'agente ragiona prima di rispondere';

  @override
  String composerModelAskFirst(String agent) {
    return 'Chiedi a $agent cosa offre — EnvoyDev non sa ancora quali modelli elenca.';
  }

  @override
  String composerModeAskFirst(String agent) {
    return 'Chiedi a $agent cosa offre — EnvoyDev non conosce ancora le sue modalità.';
  }

  @override
  String composerThinkingAskFirst(String agent) {
    return 'Chiedi a $agent cosa offre — EnvoyDev non conosce ancora i suoi livelli di ragionamento.';
  }

  @override
  String composerProbeAsk(String agent) {
    return 'Chiedi a $agent cosa offre';
  }

  @override
  String composerProbeAskAgain(String agent) {
    return 'Chiedi di nuovo a $agent';
  }

  @override
  String composerProbeAsking(String agent) {
    return 'Sto chiedendo a $agent…';
  }

  @override
  String get runComposerQueueStatusSteer =>
      'Verrà inviato quando l\'agente avrà finito questa risposta · Impostazioni Guida interrompe se questo agente lo consente';

  @override
  String get composerPlanOn => 'Piano';

  @override
  String get composerPlanOff => 'Agente';

  @override
  String get composerPlanTooltip =>
      'Piano osserva e propone; Agente fa il lavoro';

  @override
  String get composerAutonomyAskingOn => 'Richieste attive';

  @override
  String get composerAutonomyAskingOff => 'Richieste disattivate';

  @override
  String get composerAutonomyFullAccess => 'Accesso completo';

  @override
  String get composerAutonomyReadOnly => 'Solo lettura';

  @override
  String get composerAutonomyDefault => 'Predefinito';

  @override
  String get composerAutonomyConfirmTitle => 'Abilitare l’accesso completo?';

  @override
  String get composerAutonomyConfirmBody =>
      'L’accesso completo disattiva le richieste su questa macchina e consente a questo agente di modificare file ed eseguire strumenti senza approvazione. Aumenta il rischio di modifiche indesiderate, perdita di dati o comportamenti imprevisti. Puoi riattivare le richieste in Impostazioni.';

  @override
  String get composerAutonomyConfirm => 'Sì, continua comunque';

  @override
  String get composerAutonomySheet => 'Autonomia';

  @override
  String get composerAutonomyUnavailable =>
      'Questo agente continua a chiedere il permesso da solo. L’accesso completo non è disponibile qui — usa Consenti sempre sulle richieste, oppure scegli Envoy / Claude / Codex per spegnere le richieste su questa macchina.';

  @override
  String get composerDomainOff => 'Strumenti disattivati';

  @override
  String get composerDomainMobile => 'Telefono e simulatore';

  @override
  String get composerDomainWebdev => 'Browser';

  @override
  String get composerDomainSheet => 'Strumenti';

  @override
  String get composerDomainTooltip =>
      'Sblocca strumenti telefono/simulatore o browser per Envoy Harness';

  @override
  String get composerAutonomyTooltip =>
      'Quanto spesso questo agente chiede — Solo lettura, Predefinito o Accesso completo';

  @override
  String get taskPostureAria => 'Postura di autonomia per questa attività';

  @override
  String get taskUntitled => 'Attività senza titolo';

  @override
  String get projectUnknown => 'Progetto sconosciuto';

  @override
  String get statusQueued => 'In coda';

  @override
  String get statusDone => 'Completato';

  @override
  String get statusFailed => 'Non riuscito';

  @override
  String get statusUnknown => 'Sconosciuto';

  @override
  String get statusNeedsAnswer => 'Attende la tua risposta';

  @override
  String get statusWorking => 'In esecuzione';

  @override
  String get statusIdle => 'Pronto';

  @override
  String get statusStopped => 'Fermato';

  @override
  String get teamJobCreateTitle => 'Job di team';

  @override
  String teamJobCreateBlurb(String project) {
    return 'Lavora insieme su $project.';
  }

  @override
  String get teamJobCreateTeam => 'Team';

  @override
  String get teamJobCreateJobTitle => 'Titolo';

  @override
  String get teamJobCreateJobGoal => 'Obiettivo';

  @override
  String get teamJobCreateSubmit => 'Crea bozza';

  @override
  String get teamJobCreateDraftHint =>
      'Avvia più tardi quando il crew è online.';

  @override
  String get teamJobCrewNoJoiners =>
      'Invita un’altra macchina. Puoi comunque creare una bozza.';

  @override
  String teamJobCrewAllOffline(String machines) {
    return 'In attesa che $machines torni online.';
  }

  @override
  String get jobPaneCrewNoSteps =>
      'Aggiungi i passaggi prima di avviare (usa un modello di passaggi).';

  @override
  String get jobPaneCrewNoMembers =>
      'Questo team non ha ancora macchine. Invita qualcuno da Team.';

  @override
  String jobPaneCrewAllOffline(String machines) {
    return 'Nessuna macchina online. In attesa di: $machines.';
  }

  @override
  String jobPaneCrewMissingRoles(String roles) {
    return 'Nessuna macchina online offre: $roles. Correggi i ruoli in Team, o attendi il peer giusto.';
  }

  @override
  String get jobPaneStart => 'Avvia incarico';

  @override
  String get teamJobStartBlocked => 'Sistema il team prima di avviare.';

  @override
  String get teamJobGitOk => 'Git pronto — repository con un remote.';

  @override
  String get teamJobGitPathMissing => 'La cartella del progetto manca.';

  @override
  String get teamJobGitNotARepo =>
      'Questo progetto non è un repository Git. I job di team necessitano di Git per condividere i file.';

  @override
  String get teamJobGitNoRemote =>
      'Aggiungi un remote Git (es. origin) prima di avviare un job di team.';

  @override
  String get teamJobGitMissing => 'Git non è disponibile su questa macchina.';

  @override
  String get teamJobGitChecking => 'Verifica di Git…';

  @override
  String get errorJobNotDrafting => 'Solo un job in bozza può essere avviato.';

  @override
  String get errorOriginClientOnly =>
      'Serve EnvoyDev su questa macchina o un telefono associato a essa.';

  @override
  String get projectListTeamJob => 'Job di team';

  @override
  String get teamJobCrewNoTeamDesktop =>
      'Crea un team in EnvoyDev sul desktop, poi scorri per aggiornare.';

  @override
  String get teamJobNeedsDesktopHint =>
      'Espelli, ruota token e riassegna restano nel riquadro Job sul desktop.';

  @override
  String get teamJobReadyToStart =>
      'Equipaggio e Git sono pronti — puoi avviare.';

  @override
  String get teamJobWatchTitle => 'Job di team';

  @override
  String get teamJobStepsHeading => 'Passi';

  @override
  String get teamJobLedgerHeading => 'Note recenti';

  @override
  String get teamJobStatusDrafting => 'Bozza';

  @override
  String get teamJobStatusPaused => 'In pausa';

  @override
  String get teamJobStepPending => 'In attesa';

  @override
  String get teamJobStepOffered => 'Offerto';

  @override
  String get commonRefresh => 'Aggiorna';

  @override
  String get jobPaneApprove => 'Consenti';

  @override
  String get jobPaneDeny => 'Non consentire';

  @override
  String get jobPaneNeedsApproval =>
      'In attesa di approvazione per questo passaggio';

  @override
  String get teamJobExistingHeading => 'Job di team su questo progetto';

  @override
  String get teamJobNewCta => 'Nuovo job di team';

  @override
  String get teamJobBackToList => 'Torna ai job';

  @override
  String get teamJobBackToEdit => 'Torna alla modifica';

  @override
  String get teamJobPeersHeading => 'Macchine';

  @override
  String get teamJobPeerOnline => 'Online';

  @override
  String get teamJobPeerDegraded => 'Instabile';

  @override
  String get teamJobPeerOffline => 'Offline';

  @override
  String get errorJobGitNotARepo =>
      'Quella cartella non è un repository Git. I job di team condividono il lavoro tramite Git — inizializza o clona un repository.';

  @override
  String get errorJobGitNoRemote =>
      'Questo repository Git non ha remote. Aggiungi origin (o un altro remote) così i compagni possono fare pull e push.';

  @override
  String get errorJobGitMissingInstall =>
      'Git non è installato (o non è nel PATH) su questa macchina. Installa Git prima di accettare un passaggio di un job di team.';

  @override
  String get errorJobGitSyncDirty =>
      'Questa cartella ha modifiche non committate. Fai commit o stash prima di accettare il passo.';

  @override
  String get errorJobGitSyncDiverged =>
      'Il branch locale e remoto sono entrambi cambiati — un pull fast-forward non è possibile.';

  @override
  String get errorJobGitSyncPullFailed =>
      'Git pull non riuscito. Controlla il remote e le credenziali, poi riprova.';

  @override
  String get errorJobGitSyncBranchInvalid =>
      'Quel nome di branch non è valido per Git.';

  @override
  String get errorJobGitSyncBranchFailed =>
      'Impossibile fare checkout o creare il branch del passo.';

  @override
  String get errorJobGitSyncPushFailed =>
      'Git push non riuscito. Controlla il remote e le credenziali, poi riprova.';

  @override
  String get errorTeamMembersMayNotStart =>
      'Questo team non consente ai membri di avviare job. Chiedi all’host di abilitarlo in Impostazioni → Team.';

  @override
  String get teamJobStepWaitingPeer => 'In attesa di una macchina';

  @override
  String teamJobStepWaitingPeerDetail(String machine) {
    return 'Riproverà quando $machine sarà di nuovo online';
  }

  @override
  String get errorJobMissing => 'Nessun job con quell’id.';

  @override
  String get errorJobStepMissing => 'Nessun passaggio con quell’id.';

  @override
  String get errorJobStepsLocked =>
      'I passaggi si possono modificare solo mentre il job è in bozza o in esecuzione.';

  @override
  String errorJobWriterLock(String key) {
    return 'Due passaggi di implementazione condividono la chiave worktree “$key”.';
  }

  @override
  String get errorJobNotRunning =>
      'Il job non è in uno stato che accetta questa azione.';

  @override
  String get errorJobDeps => 'Le dipendenze dei passaggi non sono soddisfatte.';

  @override
  String get errorJobNoSteps =>
      'Aggiungi almeno un passaggio prima di avviare.';

  @override
  String errorJobNoCandidate(String role) {
    return 'Nessuna macchina online offre il ruolo “$role”. Correggi il team, poi riprova Avvia.';
  }

  @override
  String get errorJobStepsInFlight =>
      'Impossibile sostituire passaggi già in corso. Metti prima in pausa il job, o modifica solo i passaggi in sospeso.';

  @override
  String get errorJobOfferMissing => 'Nessuna offerta con quell’id.';

  @override
  String get errorJobOfferClosed => 'Quell’offerta non è più in sospeso.';

  @override
  String get errorJobExhausted =>
      'Il passaggio ha esaurito tentativi e riassegnazioni.';

  @override
  String get errorJobPathMissing =>
      'Quella cartella manca su questa macchina. Clona il progetto e aprilo, poi riprova.';

  @override
  String get errorJobFailed => 'Questo job è fallito.';

  @override
  String get jobPaneHasGap =>
      'Lacuna di eventi — parte del progresso potrebbe mancare';

  @override
  String get workAttentionAria => 'Elementi di lavoro che hanno bisogno di te';

  @override
  String get workAttentionHeading => 'Elementi di lavoro';

  @override
  String get workAttentionStageDelivery => 'Input non consegnato';

  @override
  String get workAttentionStageAnswer => 'In attesa di risposta';

  @override
  String get workAttentionStageReview => 'In attesa di revisione';

  @override
  String get workAttentionStageBlocked => 'Bloccato';

  @override
  String get workAttentionOpenTask => 'Apri attività';

  @override
  String get workAttentionRetry => 'Riprova';

  @override
  String get workAttentionStop => 'Ferma';

  @override
  String get workAttentionAnswerPlaceholder => 'La tua risposta';

  @override
  String get workAttentionAnswerSend => 'Invia';

  @override
  String get teamJobPause => 'Pausa';

  @override
  String get teamJobStop => 'Ferma';

  @override
  String get teamJobResume => 'Riprendi';

  @override
  String get teamJobTemplate => 'Modello di passaggi';

  @override
  String get teamJobOpenRun => 'Apri esecuzione';

  @override
  String teamJobStepPhase(String phase) {
    return '$phase';
  }

  @override
  String get teamJobRecentHeading => 'Job di team recenti';

  @override
  String get welcomeSkip => 'Salta';

  @override
  String get welcomeNext => 'Avanti';

  @override
  String get welcomeSlide1Title => 'Benvenuto in EnvoyDev';

  @override
  String get welcomeSlide1Body =>
      'EnvoyDev è il compagno sul telefono per gli agenti di coding sul computer. Controlla le attività, approva gli strumenti e resta aggiornato ovunque.';

  @override
  String get welcomeSlide2Title => 'Il lavoro avviene sul computer';

  @override
  String get welcomeSlide2Body =>
      'Installa EnvoyDev su un Mac o PC Windows. Agenti, progetti e impostazioni restano su quella macchina — il telefono è una finestra remota.';

  @override
  String get welcomeSlide3Title => 'Abbina con un codice QR';

  @override
  String get welcomeSlide3Body =>
      'Sul computer apri EnvoyDev e mostra il QR di abbinamento. Su questo telefono tocca Abbina ora (o Aggiungi host più tardi) e scansiona. Puoi anche incollare un link di abbinamento.';

  @override
  String get welcomeSlideRequiredTitle => 'Abbina per iniziare';

  @override
  String get welcomeSlideRequiredBody =>
      'EnvoyDev richiede un computer con l’app desktop. Gli agenti girano lì — abbina questo telefono a quel computer per continuare.';

  @override
  String get setupGuideTitle => 'Come funziona EnvoyDev';

  @override
  String get setupGuideIntro =>
      'EnvoyDev sul telefono parla con EnvoyDev sul computer. Installa il desktop, abbina una volta, poi controlla gli agenti da ovunque.';

  @override
  String get setupGuidePairRequiredTitle => 'Abbina per continuare';

  @override
  String get setupGuidePairRequiredBody =>
      'EnvoyDev è il compagno sul telefono del tuo computer. Senza un computer abbinato non c’è ancora nulla da mostrare qui.';

  @override
  String get setupGuideStep1Title => 'Prepara un computer';

  @override
  String get setupGuideStep1Body =>
      'Serve un Mac o PC Windows. Quella macchina diventa l’host EnvoyDev — dove girano gli agenti.';

  @override
  String get setupGuideStep2Title => 'Scarica e installa EnvoyDev';

  @override
  String get setupGuideStep2Body =>
      'Apri la pagina di download e installa EnvoyDev su quel computer. Avvialo e lascialo in esecuzione.';

  @override
  String get setupGuideDownloadCta => 'Apri i download di EnvoyDev';

  @override
  String get setupGuideStep3Title => 'Mostra il QR di abbinamento';

  @override
  String get setupGuideStep3Body =>
      'In EnvoyDev desktop apri Abbina un telefono. Tieni il QR a schermo.';

  @override
  String get setupGuideStep4Title => 'Scansiona con questo telefono';

  @override
  String get setupGuideStep4Body =>
      'Tocca Abbina ora qui sotto (o Aggiungi host più tardi). Consenti la fotocamera, poi scansiona il QR. Puoi anche incollare un link envoy://.';

  @override
  String get setupGuideStep5Title => 'Sei connesso';

  @override
  String get setupGuideStep5Body =>
      'Dopo l’abbinamento, questo telefono mostra progetti e attività di quel computer. Gli agenti continuano anche se il telefono non è connesso.';

  @override
  String get setupGuideNoHomeTitle => 'Abbinare più tardi va bene';

  @override
  String get setupGuideNoHomeBody =>
      'Puoi continuare ora e abbinare in qualsiasi momento da Aggiungi host. Senza un computer abbinato non c’è ancora nulla da mostrare qui.';

  @override
  String get setupGuidePairCta => 'Abbina ora';

  @override
  String get setupGuidePairLaterCta => 'Abbina più tardi';

  @override
  String get setupGuideSkipCta => 'Esplora prima';

  @override
  String get setupGuideDoneCta => 'Ho capito';

  @override
  String get settingsSetupGuideSubtitle =>
      'Come installare l’app desktop e abbinare questo telefono.';
}
