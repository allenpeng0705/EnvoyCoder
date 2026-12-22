// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for French (`fr`).
class AppLocalizationsFr extends AppLocalizations {
  AppLocalizationsFr([String locale = 'fr']) : super(locale);

  @override
  String get appName => 'EnvoyDev';

  @override
  String get commonAdd => 'Ajouter';

  @override
  String get commonCancel => 'Annuler';

  @override
  String get commonClear => 'Effacer';

  @override
  String get commonConfirm => 'Confirmer';

  @override
  String get commonContinue => 'Continuer';

  @override
  String get commonNone => 'aucun';

  @override
  String get commonNotSet => 'Non défini';

  @override
  String get commonOk => 'D\'accord';

  @override
  String get commonRemove => 'Retirer';

  @override
  String get commonRename => 'Renommer';

  @override
  String get commonSave => 'Enregistrer';

  @override
  String get commonSaving => 'Enregistrement…';

  @override
  String get connectionStateConnected => 'Connecté';

  @override
  String get connectionStateConnecting => 'Connexion…';

  @override
  String get connectionStateReconnecting =>
      'Reconnexion — vos tâches continuent';

  @override
  String get connectionStateFailed => 'Injoignable';

  @override
  String get connectionStateIdle => 'Pas encore connecté';

  @override
  String get connectionsTitle => 'Connexions';

  @override
  String connectionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ordinateurs',
      one: '1 ordinateur',
    );
    return '$_temp0';
  }

  @override
  String get connectionsAddHost => 'Ajouter un hôte';

  @override
  String get connectionsAddHostSubtitle =>
      'Scannez un code, ou saisissez une adresse';

  @override
  String get connectionsEmpty => 'Aucun ordinateur associé pour l\'instant.';

  @override
  String get connectionsPairingRefused =>
      'Cet ordinateur a refusé l\'appairage de ce téléphone';

  @override
  String connectionsPairingRefusedDetail(Object name) {
    return 'Appairez à nouveau avec $name. Cet ordinateur n\'accepte plus la paire que ce téléphone détient.';
  }

  @override
  String get connectionsPairingRePair => 'Appairer à nouveau';

  @override
  String connectionsCurrent(String name) {
    return '$name · actuel';
  }

  @override
  String connectionsRowDetail(String endpoint, String state) {
    return '$endpoint · $state';
  }

  @override
  String connectionsRowDetailVia(String endpoint, String state, String route) {
    return '$endpoint · $state · par $route';
  }

  @override
  String get connectionsRenameTitle => 'Renommer la connexion';

  @override
  String get connectionsRenameField => 'Nom de la connexion';

  @override
  String get connectionsRenameEmpty => 'Saisissez un nom pour cette connexion.';

  @override
  String connectionsForgetTitle(String name) {
    return 'Oublier $name ?';
  }

  @override
  String get connectionsForgetMessage =>
      'Ce téléphone cessera de se connecter à cet ordinateur et oubliera l\'association. Les tâches déjà en cours là-bas continuent.';

  @override
  String get connectionsForgetConfirm => 'Oublier';

  @override
  String connectionsMenuAria(String name) {
    return 'Autres actions pour $name';
  }

  @override
  String get connectionsMenuForget => 'Oublier l\'hôte';

  @override
  String get connectionsShareLink => 'Partager le lien d’association';

  @override
  String get connectionsShareDirect => 'Partager hôte:port + jeton';

  @override
  String get connectionsShareSsh => 'Partager la connexion SSH';

  @override
  String get connectionsShareSubtitle =>
      'Pour un portable qui ne peut pas générer un code sur la machine d’accueil';

  @override
  String get connectionsShareCopied =>
      'Connexion copiée — collez-la sous Homes associés sur le portable';

  @override
  String get hostScanQr => 'Scanner un QR';

  @override
  String get hostScanQrSubtitle => 'Associez avec le code de votre ordinateur';

  @override
  String get hostPasteLink => 'Coller un lien';

  @override
  String get hostPasteLinkSubtitle =>
      'Collez le lien d\'association d\'EnvoyDev';

  @override
  String get hostPasteLinkTitle => 'Coller le lien d\'association';

  @override
  String get hostPasteLinkHint => 'envoy://pair?…';

  @override
  String get hostDirectTcp => 'TCP direct';

  @override
  String get hostDirectTcpSubtitle => 'Hôte, port et jeton facultatif';

  @override
  String get hostRemoteSsh => 'SSH distant';

  @override
  String get hostRemoteSshSubtitle => 'Joindre le service via un saut SSH';

  @override
  String get hostFieldHostPort => 'Hôte:port';

  @override
  String get hostFieldToken => 'Jeton (facultatif si déjà associé)';

  @override
  String get hostFieldTokenHelper =>
      'Conservé uniquement sur ce téléphone — jamais affiché dans la liste.';

  @override
  String get hostFieldLabel => 'Libellé (facultatif)';

  @override
  String get hostFieldSshHost => 'Hôte SSH';

  @override
  String get hostFieldUser => 'Utilisateur';

  @override
  String get hostFieldSshPort => 'Port SSH';

  @override
  String get hostFieldPassword => 'Mot de passe';

  @override
  String get hostFieldDaemon => 'Service à distance (hôte:port)';

  @override
  String get hostFieldDaemonHelper =>
      'Généralement 127.0.0.1:4770 sur cette machine';

  @override
  String get hostFieldPairingToken =>
      'Jeton d\'association (facultatif en SSH)';

  @override
  String get hostFieldPairingTokenHelper =>
      'Le tunnel arrive comme la machine elle-même, donc il est digne de confiance';

  @override
  String get hostRefusedTitle => 'Cela n\'a pas ajouté de machine';

  @override
  String get hostScanTitle => 'Scanner le code d\'association';

  @override
  String get hostScanHint =>
      'Pointez la caméra vers le QR de votre ordinateur.';

  @override
  String get hostNoHostsTitle => 'Aucun ordinateur associé pour l\'instant';

  @override
  String get hostNoHostsBody =>
      'Sur votre ordinateur, ouvrez EnvoyDev → Associer un téléphone, puis scannez le code. Vos agents continuent de tourner, que le téléphone soit connecté ou non.';

  @override
  String get errorPairingEmpty => 'Ce code d\'association est vide.';

  @override
  String get errorPairingMalformed =>
      'Cela ne ressemble pas à un code d\'association.';

  @override
  String get errorPairingUnreadable =>
      'Ce code d\'association n\'a pas pu être lu. Demandez à l\'ordinateur de l\'afficher à nouveau.';

  @override
  String get errorPairingAddress =>
      'Ce code d\'association porte une adresse que cette appli ne peut pas lire.';

  @override
  String get errorPairingOtherApp => 'Ce code est destiné à une autre appli';

  @override
  String get errorAddHostNotHostPort =>
      'Ce n\'est pas un hôte et un port. Écrivez-le « machine:4770 » — l\'adresse et le port sur lesquels le service écoute.';

  @override
  String get errorAddHostNeedsToken =>
      'EnvoyDev refuse quiconque n\'est pas sur la machine elle-même, donc cette route a besoin du jeton d\'un lien d\'association. Utilisez « Scanner un QR » ou « Coller un lien », ou collez aussi le jeton ici.';

  @override
  String get errorAddHostSshHost =>
      'Par quelle machine le tunnel doit-il passer ? Saisissez son hôte SSH.';

  @override
  String get errorAddHostSshPort =>
      'Le port SSH doit être un nombre entre 1 et 65535. Il vaut 22 par défaut.';

  @override
  String get errorAddHostDaemon =>
      'Le service de cette machine se nomme « hôte:port ». Écrivez-le « 127.0.0.1:4770 » — c\'est le cas de presque toutes les machines, et c\'est l\'adresse telle que vue *depuis* la machine.';

  @override
  String get pairingNameTitle => 'Nommer cette connexion';

  @override
  String get pairingNameField => 'Nom de la connexion';

  @override
  String get pairingNameHelper =>
      'Affiché dans la liste des connexions — l\'adresse est conservée aussi.';

  @override
  String nameTooLong(int count) {
    return '$count caractères au maximum.';
  }

  @override
  String get settingsTitle => 'Réglages';

  @override
  String get settingsLoadFailed => 'Impossible de charger les réglages.';

  @override
  String get settingsSaveFailed => 'Impossible d\'enregistrer les réglages.';

  @override
  String get settingsSaveNoModel =>
      'Réglages enregistrés. Saisissez un modèle pour enregistrer les réglages LLM.';

  @override
  String get settingsSavedOnComputer =>
      'Réglages enregistrés sur l\'ordinateur.';

  @override
  String get settingsSavedLlmFailed =>
      'Réglages enregistrés, mais pas les réglages LLM.';

  @override
  String get settingsComputerHeading => 'Sur l\'ordinateur';

  @override
  String get settingsComputerDetail =>
      'Ces réglages vivent sur la machine associée. Le téléphone ne fait que les modifier.';

  @override
  String get settingsPairingHeading => 'Appairage';

  @override
  String settingsPairingPairedWith(Object name) {
    return 'Ce téléphone est appairé avec $name.';
  }

  @override
  String get settingsPairingNotPaired =>
      'Ce téléphone n\'a aucune paire pour cet ordinateur. Scanne le code sur l\'ordinateur pour appairer à nouveau.';

  @override
  String get settingsPairingUnavailable =>
      'Ce téléphone n\'a pas pu lire sa paire enregistrée.';

  @override
  String get settingsPairingNotReached =>
      'Pas encore connecté sur ce téléphone.';

  @override
  String get settingsPairingJustNow => 'Connecté à l\'instant';

  @override
  String get settingsPairingPhoneClock =>
      'Enregistré sur ce téléphone, selon l\'horloge de ce téléphone.';

  @override
  String get settingsPairingLastSeenRecent =>
      'Connecté à l\'instant. Enregistré sur ce téléphone, selon l\'horloge de ce téléphone.';

  @override
  String settingsPairingLastSeenOn(Object date) {
    return 'Dernière connexion le $date. Enregistré sur ce téléphone, selon l\'horloge de ce téléphone.';
  }

  @override
  String get settingsApprovals => 'Demander avant les étapes risquées';

  @override
  String get settingsApprovalsDetail =>
      'Activé : demander avant les étapes risquées. Désactivé : ne pas demander sur cette machine.';

  @override
  String settingsApprovalsReaches(String agent) {
    return 'Transmis à $agent comme sa propre politique à chaque exécution, pour que la demande se fasse là où le travail se fait.';
  }

  @override
  String settingsApprovalsReachesMode(String agent, String mode) {
    return 'Désactivé démarre $agent en « $mode » pour qu\'il ne s\'arrête pas pour demander. Activé conserve le mode que vous choisissez pour la tâche.';
  }

  @override
  String settingsApprovalsReachesLaunch(String agent) {
    return 'Désactivé démarre $agent avec autorisation forcée pour qu\'il ne s\'arrête pas pour demander. Activé conserve ses invites habituelles. Une exécution en cours est couverte jusqu\'à la fin ; la suivante utilise l\'autorisation forcée.';
  }

  @override
  String settingsApprovalsReachesSession(String agent) {
    return 'Désactivé : EnvoyDev autorise automatiquement les invites de $agent pour l\'exécution (une fois / toujours). Activé conserve ses invites habituelles. $agent n\'a pas de mode YOLO distinct qu\'EnvoyDev puisse régler.';
  }

  @override
  String settingsApprovalsReachesApproval(String agent, String mode) {
    return 'Désactivé démarre $agent en « $mode » (`--approval-mode yolo`) pour qu\'il ne s\'arrête pas pour demander. Activé conserve son mode d\'approbation habituel. Une exécution en cours est autorisée automatiquement jusqu\'à la fin ; la suivante utilise yolo.';
  }

  @override
  String settingsApprovalsUnsupported(String agent) {
    return 'EnvoyDev ne peut pas changer ceci pour $agent : il n\'a aucun moyen de le recevoir et demande selon ses propres règles. Choisissez un agent auquel EnvoyDev peut transmettre une politique ou un mode sans surveillance, ou répondez aux demandes de $agent lui-même.';
  }

  @override
  String settingsApprovalsUnknown(String agent) {
    return 'EnvoyDev ne sait pas encore ce que $agent accepte ; ce réglage reste donc désactivé plutôt que d\'enregistrer un choix que personne ne lit.';
  }

  @override
  String get settingsTranscripts =>
      'Conserver les transcriptions après la fin d\'une tâche';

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
  String get runVoiceStart => 'Démarrer la dictée';

  @override
  String get runVoiceStop => 'Arrêter la dictée';

  @override
  String get runVoiceUnavailable =>
      'La dictée a besoin du micro et de la reconnaissance vocale. Autorisez-les pour EnvoyDev dans Réglages, puis réessayez.';

  @override
  String get runVoiceListening =>
      'Écoute en cours. Parlez maintenant, puis touchez le micro lorsque vous avez fini.';

  @override
  String get runVoiceFailed =>
      'Impossible de démarrer la dictée. Touchez à nouveau le micro.';

  @override
  String get settingsLanguage => 'Langue';

  @override
  String get settingsLanguageSystem => 'Comme cet ordinateur';

  @override
  String get settingsDefaultAgent =>
      'L\'agent avec lequel démarrent les nouvelles tâches';

  @override
  String get settingsLlmHeading => 'LLM';

  @override
  String get settingsLlmDetail =>
      'URL de base, modèle et clé API pour Envoy Harness.';

  @override
  String get settingsBaseUrl => 'URL de base';

  @override
  String get settingsBaseUrlHint =>
      'Facultatif — laissez vide pour la valeur par défaut du fournisseur';

  @override
  String get settingsModel => 'Modèle';

  @override
  String get settingsModelHint => 'gpt-4o or anthropic/claude-sonnet-4-5';

  @override
  String get settingsApiKeySaved => 'Clé API enregistrée sur cette machine.';

  @override
  String get settingsApiKey => 'Clé API';

  @override
  String get settingsApiKeyHint =>
      'Collez une nouvelle clé pour remplacer celle enregistrée';

  @override
  String get settingsLanguageDaemonFailed =>
      'Le téléphone est maintenant dans cette langue, mais l\'ordinateur n\'a pas pu être mis à jour.';

  @override
  String get networkTitle => 'État du réseau';

  @override
  String get networkCheckAgain => 'Vérifier à nouveau';

  @override
  String get networkCopyReport => 'Copier le rapport';

  @override
  String get networkCopied =>
      'Rapport réseau copié — collez-le dans le rapport de bug.';

  @override
  String get networkTokenNote =>
      'Le jeton d\'association n\'est jamais affiché ici — c\'est un secret.';

  @override
  String get networkComputer => 'Ordinateur';

  @override
  String get networkActiveRoute => 'Route active';

  @override
  String get networkApp => 'Appli';

  @override
  String get networkPairingHeading => 'Ce que l\'association nous a donné';

  @override
  String get networkDesktopPeerId => 'Pair de l\'ordinateur';

  @override
  String get networkDialablePeers => 'Adresses de pair joignables';

  @override
  String get networkPairingMissing =>
      'Les deux sont nécessaires à la route pair à pair, donc cet hôte n\'en a aucun. Une association faite avant que l\'ordinateur ne porte ces champs n\'a ni l\'un ni l\'autre — le téléphone se retrouve avec l\'adresse directe et le relais.';

  @override
  String get networkLadderHeading => 'Comment cet ordinateur a été essayé';

  @override
  String get networkLadderNoCandidatesYet =>
      'Aucun candidat pour l\'instant — rien n\'a été appelé pour cet ordinateur.';

  @override
  String get networkLadderNoCandidates =>
      'Ce passage n\'a produit aucun candidat : la marche est retenue sous pression d\'appels, ou l\'association ne nomme aucune adresse.';

  @override
  String networkLadderLimit(int limit, int waiting, int total) {
    return 'Ce passage appelle au plus $limit : $waiting sur $total attendent le passage suivant.';
  }

  @override
  String get networkAttemptConnected => 'connecté';

  @override
  String get networkAttemptFailed => 'échec';

  @override
  String get networkAttemptNoAnswer => 'sans réponse';

  @override
  String get networkAttemptDialling => 'appel en cours';

  @override
  String get networkAttemptNotTried => 'non essayé';

  @override
  String get networkAttemptPlanned => 'prévu';

  @override
  String get networkLastRequestHeading => 'Dernière requête à l\'ordinateur';

  @override
  String get networkNothingAsked =>
      'Rien n\'a encore été demandé depuis le démarrage de l\'appli.';

  @override
  String get networkMethod => 'Méthode';

  @override
  String get networkOutcome => 'Résultat';

  @override
  String get networkAnswered => 'répondu';

  @override
  String get networkTook => 'Durée';

  @override
  String get networkLastWalk => 'Dernière marche';

  @override
  String get networkPhoneNodeHeading => 'Le nœud libp2p de ce téléphone';

  @override
  String get networkNodeNotStarted =>
      'Non démarré — aucune route pair à pair n\'a été appelée dans ce lancement. Il démarre au premier appel de ce type, et regarder cet écran ne le démarre pas.';

  @override
  String get networkPeerId => 'Identifiant de pair';

  @override
  String get networkStarting => 'démarrage';

  @override
  String get networkRelayDialling => 'Appel du relais';

  @override
  String get networkEnabled => 'activé';

  @override
  String get networkDisabled => 'désactivé';

  @override
  String get networkRelayReservation => 'Réservation de relais';

  @override
  String get networkConnectedPeers => 'Pairs connectés';

  @override
  String get networkConnectedPeersUnavailable =>
      'indisponible — le nœud partagé n\'expose aucune vue des connexions';

  @override
  String get networkLanPeers => 'Pairs vus sur le réseau local';

  @override
  String get networkMdns => 'mDNS';

  @override
  String get networkActive => 'actif';

  @override
  String get networkInactive => 'inactif';

  @override
  String get networkRegisteredProtocols => 'Protocoles enregistrés';

  @override
  String get networkHostGeneration => 'Génération de l\'hôte';

  @override
  String get networkDesktopMeshHeading =>
      'Ce que l\'ordinateur dit de lui-même';

  @override
  String get networkNotAsked =>
      'Pas encore demandé. « Vérifier à nouveau » demande à l\'ordinateur son propre état de mesh — la différence entre « ce téléphone ne peut pas l\'atteindre » et « il n\'y a rien à atteindre ».';

  @override
  String networkNoUsableAnswer(String reason) {
    return 'Aucune réponse utilisable : $reason';
  }

  @override
  String get networkUnreadable => 'illisible';

  @override
  String get networkState => 'État';

  @override
  String get networkItsPeerId => 'Son identifiant de pair';

  @override
  String get networkItsDialable => 'Ses adresses joignables';

  @override
  String get networkItsRelayHints => 'Ses indices de relais';

  @override
  String get networkPeersConnected => 'Pairs auxquels il est connecté';

  @override
  String get networkItsReason => 'Sa raison';

  @override
  String get explorerTitle => 'Explorateur';

  @override
  String get explorerFiles => 'Fichiers';

  @override
  String get explorerChanges => 'Modifications';

  @override
  String get explorerFolderEmpty => 'Ce dossier est vide.';

  @override
  String get explorerCouldNotList => 'Impossible de lister ce dossier.';

  @override
  String get explorerNotRepo => 'Ce dossier n’est pas un dépôt Git.';

  @override
  String get explorerNoChanges => 'Aucune modification dans ce dossier.';

  @override
  String get explorerCommitMessage => 'Message de commit';

  @override
  String get explorerCommitCta => 'Committer';

  @override
  String get explorerCommitStageAll => 'Tout indexer';

  @override
  String explorerCommitDone(String sha) {
    return '$sha commité.';
  }

  @override
  String explorerStage(String path) {
    return 'Indexer $path';
  }

  @override
  String explorerUnstage(String path) {
    return 'Désindexer $path';
  }

  @override
  String get explorerCouldNotRead => 'Impossible de lire les modifications.';

  @override
  String get explorerKindAdded => 'Ajouté';

  @override
  String get explorerKindModified => 'Modifié';

  @override
  String get explorerKindDeleted => 'Supprimé';

  @override
  String get explorerKindRenamed => 'Renommé';

  @override
  String get explorerKindNew => 'Nouveau';

  @override
  String get explorerKindConflict => 'Conflit';

  @override
  String get folderTitle => 'Choisir un dossier de projet';

  @override
  String get folderUseThisFolder => 'Utiliser ce dossier';

  @override
  String get folderComputer => 'Ordinateur';

  @override
  String get folderDrives => 'Lecteurs';

  @override
  String get folderHome => 'Dossier personnel';

  @override
  String get folderParent => 'Dossier parent';

  @override
  String get folderEmpty => 'Aucun sous-dossier ici';

  @override
  String get runStop => 'Arrêter';

  @override
  String get runStopping => 'Arrêt…';

  @override
  String get runLive => 'En cours';

  @override
  String get runToggleExplorer => 'Afficher ou masquer l’explorateur';

  @override
  String get runCouldNotAnswer =>
      'Impossible d\'envoyer cette réponse. Réessayez.';

  @override
  String get runCouldNotUpdateTask =>
      'Impossible de mettre à jour la tâche sur l\'ordinateur.';

  @override
  String get runCouldNotSend => 'Impossible d\'envoyer. Réessayez.';

  @override
  String get runCouldNotStop =>
      'Impossible d\'arrêter l\'exécution. Réessayez.';

  @override
  String get runNoFolder => 'Cette tâche n\'a pas encore de dossier.';

  @override
  String get runCouldNotOpen => 'Impossible d\'ouvrir cette exécution.';

  @override
  String get runEarlierNotHere =>
      'La conversation précédente n\'est pas sur cet ordinateur. Un nouveau message démarre quand même ici.';

  @override
  String get runHistoryGap =>
      'Une partie de l\'historique de cette tâche n\'est pas arrivée. Ce qui est là est dans l\'ordre.';

  @override
  String get runQueue => 'File';

  @override
  String get runSteer => 'Orienter';

  @override
  String get runJoinsTurn => 'Rejoint le tour maintenant';

  @override
  String get runWaitsTurn => 'Attend la fin de ce tour';

  @override
  String get runPlaceholderAnswer => 'Répondez d\'abord à la demande ci-dessus';

  @override
  String get runPlaceholderFollowUp => 'Ajoutez une suite…';

  @override
  String get runPlaceholderContinue => 'Envoyez un message pour continuer';

  @override
  String get runYou => 'Vous';

  @override
  String get runYouSteered => 'Envoyé maintenant';

  @override
  String get runYouQueued => 'En file';

  @override
  String get runThoughtTitle => 'Comment il y a réfléchi';

  @override
  String get runStepsSummary => 'Étapes';

  @override
  String get runStepsWorking => 'En cours…';

  @override
  String get runToolsEditedOne => '1 fichier modifié';

  @override
  String runToolsEditedMany(int count) {
    return '$count fichiers modifiés';
  }

  @override
  String get runToolsRanOne => '1 commande exécutée';

  @override
  String runToolsRanMany(int count) {
    return '$count commandes exécutées';
  }

  @override
  String get runToolsSearchedOne => '1 recherche';

  @override
  String runToolsSearchedMany(int count) {
    return '$count recherches';
  }

  @override
  String get runToolsOtherOne => '1 outil utilisé';

  @override
  String runToolsOtherMany(int count) {
    return '$count outils utilisés';
  }

  @override
  String get runToolsSummaryEmpty => 'Outils';

  @override
  String runToolsSummaryTwo(String a, String b) {
    return '$a et $b';
  }

  @override
  String runToolsSummaryMany(String head, String last) {
    return '$head et $last';
  }

  @override
  String get runToolsSummaryComma => ', ';

  @override
  String get runEmptyTitle => 'Rien pour l\'instant';

  @override
  String runEmptyBody(String cwd) {
    return 'Demandez quelque chose et l\'agent travaille dans $cwd. Les appels d\'outils, les approbations et les diffs apparaissent ici au fur et à mesure.';
  }

  @override
  String get runEmptySuggestionOne => 'Explique ce que fait ce projet';

  @override
  String get runEmptySuggestionTwo => 'Trouve et corrige le test qui échoue';

  @override
  String get runEmptySuggestionThree =>
      'Ajoute des tests pour la dernière modification';

  @override
  String get runTranscriptLoading => 'Chargement de ce tour…';

  @override
  String get runComposerQueueStatus =>
      'Envoi quand l’agent aura fini cette réponse';

  @override
  String get taskComposerSessionWorking => 'En cours…';

  @override
  String get taskComposerSessionReady =>
      'Prêt — envoyez quand vous voulez ; la session reste ouverte';

  @override
  String get runPlanReviewImplement => 'Mettre en œuvre le plan';

  @override
  String get runPlanReviewRevise => 'Continuer à planifier';

  @override
  String get runPlanReviewQuestion => 'Mettre en œuvre ce plan ?';

  @override
  String get runToolDetails => 'Détails';

  @override
  String get runAnswered => 'Répondu';

  @override
  String runAnsweredWith(String option) {
    return 'Répondu : $option';
  }

  @override
  String get runNeedsAnswer => 'L\'agent attend votre réponse';

  @override
  String get runApprovalStopAsking => 'Ne plus demander';

  @override
  String get runApprovalStopAskingSession =>
      'Ne plus demander pour cette exécution';

  @override
  String get runApprovalStopAskingMachine =>
      'Ne plus demander sur cette machine';

  @override
  String get runApprovalStopAskingHint =>
      'Cette exécution : autoriser les étapes suivantes jusqu’à la fin. Cette machine : Paramètres → Demander avant les étapes risquées désactivé.';

  @override
  String get runApprovalAnswerBelow => 'Répondez dans le champ ci-dessous';

  @override
  String get runPlanTitle => 'Plan';

  @override
  String runPlanProgress(int done, int total) {
    return 'Plan · $done sur $total';
  }

  @override
  String get runPlanPriorityHigh => 'Élevée';

  @override
  String approvalQuestionTool(String tool) {
    return 'Autoriser l\'agent à exécuter « $tool » ?';
  }

  @override
  String approvalQuestionStep(String step) {
    return 'Autoriser « $step » ?';
  }

  @override
  String get approvalQuestionGeneric => 'Autoriser l\'agent à continuer ?';

  @override
  String get approvalQuestionAsk => 'L\'agent a posé une question.';

  @override
  String get approvalDetail =>
      'Il s\'est arrêté avant cette étape et ne continuera pas avant votre réponse. L\'autoriser permet de refaire cette même étape dans ce projet sans redemander.';

  @override
  String get approvalDetailRemember =>
      'L\'autoriser permet de refaire cette même étape dans ce projet sans redemander.';

  @override
  String get approvalDetailPick =>
      'Choisissez-en une. Cette réponse ne concerne que cette question.';

  @override
  String get approvalDetailMultiple =>
      'Cochez chaque option qui convient, puis confirmez. Cette réponse ne concerne que cette question.';

  @override
  String get approvalDetailText =>
      'Écrivez votre réponse. L\'agent ne continuera pas tant que vous ne l\'aurez pas envoyée.';

  @override
  String get approvalAllow => 'Autoriser';

  @override
  String get approvalDeny => 'Ne pas autoriser';

  @override
  String get runApprovalNeedsDecision => 'L\'agent attend une décision.';

  @override
  String get runNoLongerWaiting => 'N\'attend plus.';

  @override
  String get runYourAnswer => 'Votre réponse';

  @override
  String get runToolFallback => 'outil';

  @override
  String runNoteDiff(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count fichiers modifiés.',
      one: '1 fichier modifié.',
    );
    return '$_temp0';
  }

  @override
  String runNoteContext(int percent) {
    return 'Contexte rempli à $percent %.';
  }

  @override
  String get runNoteFinished => 'Terminé.';

  @override
  String get runNoteStopped => 'Arrêté.';

  @override
  String get runNoteStoppedBefore =>
      'Arrêté avant la fin. Aucun autre détail n’a été enregistré.';

  @override
  String get runNoteEnded => 'Fini.';

  @override
  String get runStopRefusal => 'L’agent a refusé de poursuivre cette demande.';

  @override
  String get runStopMaxIterations =>
      'L’agent a épuisé son budget d’itérations sans terminer.';

  @override
  String get runStopUnknown => 'L’agent s’est arrêté avec une erreur.';

  @override
  String get runAuthWaiting =>
      'Connexion à l’agent… Cela peut prendre environ une minute, même si vous êtes déjà connecté.';

  @override
  String get runIdleWaiting =>
      'Réponse terminée. Envoyez un autre message quand vous voulez — la session reste ouverte pour que la prochaine réponse soit rapide.';

  @override
  String get runRetriableLeakRetrying =>
      'La connexion de l’agent s’est interrompue au milieu de la réponse. Nouvel essai…';

  @override
  String get runRetriableLeakAfterTools =>
      'La connexion de l’agent s’est interrompue après l’exécution des outils. Envoyez une suite pour continuer — les outils n’ont pas été relancés.';

  @override
  String get runToolRunnerRetrying =>
      'Un outil a brièvement échoué. Nouvel essai…';

  @override
  String get runToolRunnerFailed =>
      'Un outil a subi une panne temporaire. Renvoyez pour réessayer — ou changez d’agent pour éviter l’exécuteur d’outils de Cursor.';

  @override
  String get runToolRunnerFailedQueued =>
      'Un outil a subi une panne temporaire. 1 suite en file n’a pas été envoyée. Renvoyez — ou changez d’agent.';

  @override
  String runToolRunnerFailedQueuedMany(int count) {
    return 'Un outil a subi une panne temporaire. $count suites en file n’ont pas été envoyées. Renvoyez — ou changez d’agent.';
  }

  @override
  String get runRetriableLeakFailed =>
      'La connexion de l’agent s’est interrompue au milieu de la réponse. Renvoyez pour réessayer.';

  @override
  String get runRetriableLeakFailedQueued =>
      'La connexion de l’agent s’est interrompue au milieu de la réponse. 1 suite en file n’a pas été envoyée. Renvoyez pour réessayer.';

  @override
  String runRetriableLeakFailedQueuedMany(int count) {
    return 'La connexion de l’agent s’est interrompue au milieu de la réponse. $count suites en file n’ont pas été envoyées. Renvoyez pour réessayer.';
  }

  @override
  String get attachAdd => 'Ajouter une image';

  @override
  String get attachTooltip => 'Joindre';

  @override
  String get attachPaste => 'Coller une image';

  @override
  String get attachFile => 'Ajouter un fichier';

  @override
  String attachRemove(String name) {
    return 'Retirer $name';
  }

  @override
  String get attachTooBig => 'Ce fichier est trop volumineux pour être joint.';

  @override
  String get attachBinary =>
      'Seules les images et les fichiers texte peuvent être joints.';

  @override
  String get attachUnreadable => 'Impossible de lire ce fichier.';

  @override
  String get attachEmpty => 'Ce fichier est vide.';

  @override
  String attachLimit(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Vous pouvez joindre jusqu\'à $count fichiers.',
      one: 'Vous pouvez joindre 1 fichier.',
    );
    return '$_temp0';
  }

  @override
  String get attachClipboardMissing => 'Aucune image dans le presse-papiers.';

  @override
  String get attachFailed => 'Ce fichier n\'a pas pu être joint.';

  @override
  String get attachImagesOnly => 'Regarde l\'image jointe.';

  @override
  String get attachImagesOnlyMany => 'Regarde les images jointes.';

  @override
  String attachNamed(String names) {
    return 'Joint : $names';
  }

  @override
  String get addProjectTitle => 'Ajouter un projet';

  @override
  String get addProjectDetail =>
      'Choisissez un dossier sur cet ordinateur. Les agents s\'exécuteront dedans.';

  @override
  String get addProjectFolder => 'Dossier';

  @override
  String get addProjectFolderHint => '/Users/you/work/repo';

  @override
  String get addProjectBrowse => 'Choisir…';

  @override
  String get addProjectDefaultAgent => 'Agent par défaut';

  @override
  String get addProjectChooseFolder =>
      'Choisissez un dossier sur cet ordinateur.';

  @override
  String get addProjectSubmit => 'Ajouter le projet';

  @override
  String get markdownMermaid =>
      'Diagramme Mermaid — la source est affichée ici ; l\'ordinateur rend le graphique dans l\'appli de bureau.';

  @override
  String get markdownCopy => 'Copier';

  @override
  String get markdownCopied => 'Copié';

  @override
  String projectListAttention(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count tâches vous attendent',
      one: '1 tâche vous attend',
    );
    return '$_temp0';
  }

  @override
  String get projectListNoProjects =>
      'Aucun projet pour l\'instant — ajoutez un dossier sur cet ordinateur.';

  @override
  String get projectListNoMatch => 'Rien ne correspond à cette recherche.';

  @override
  String projectListCouldNotLoad(String detail) {
    return 'Impossible de charger le travail depuis cet ordinateur. $detail';
  }

  @override
  String get commonConnectionFailed => 'La connexion a échoué.';

  @override
  String get projectListCouldNotChangeAgent =>
      'Impossible de changer l\'agent du projet.';

  @override
  String projectListRemoveTitle(String project) {
    return 'Retirer « $project » ?';
  }

  @override
  String get projectListRemoveMessage =>
      'Le projet quitte EnvoyDev et ses tâches quittent la liste — elles sont archivées, pas supprimées, et rien n\'est touché dans ce dossier. Retirer le projet est irréversible.';

  @override
  String projectListRemoveFailed(String project) {
    return 'Impossible de retirer $project. Il est toujours dans la liste.';
  }

  @override
  String projectListRemoved(String project) {
    return 'Projet « $project » retiré.';
  }

  @override
  String projectListRemovedArchived(String project, int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count tâches ont été archivées.',
      one: '1 tâche a été archivée.',
    );
    return 'Projet « $project » retiré. $_temp0';
  }

  @override
  String taskRemoveTitle(String title) {
    return 'Retirer « $title » ?';
  }

  @override
  String get taskRemoveMessage =>
      'Elle quitte la liste des tâches. Le dossier, ses fichiers et la transcription restent sur cet ordinateur — archiver n\'est pas supprimer.';

  @override
  String projectListRemoveTaskFailed(String title) {
    return 'Impossible de retirer « $title ». Elle est toujours dans la liste.';
  }

  @override
  String get runCouldNotRemove =>
      'Impossible de retirer cette tâche. Elle est toujours là.';

  @override
  String get projectListRenameTaskTitle => 'Renommer la tâche';

  @override
  String get projectListRenameTaskField => 'Nom de la tâche';

  @override
  String get projectListRenameTaskEmpty => 'Saisissez un nom pour cette tâche.';

  @override
  String projectListRenameTaskFailed(String title) {
    return 'Impossible de renommer « $title ». Le nom est inchangé.';
  }

  @override
  String projectListNetworkStatusFor(String host, String state) {
    return 'État du réseau pour $host — $state';
  }

  @override
  String projectListSwitchConnection(String host) {
    return 'Changer de connexion — actuelle : $host';
  }

  @override
  String get projectListNoTasks =>
      'Aucune tâche dans ce projet pour l\'instant';

  @override
  String projectListAgentFor(String project) {
    return 'Agent pour $project';
  }

  @override
  String get projectListChangeAgent => 'Changer d\'agent';

  @override
  String gitBranchesAria(String project) {
    return 'Branches de $project';
  }

  @override
  String get gitBranchesTitle => 'Branches';

  @override
  String gitBranchesChip(String branch) {
    return 'Branche : $branch';
  }

  @override
  String get gitBranchesDetachedChip => 'Aucune branche';

  @override
  String get gitBranchesDetached =>
      'Ce dépôt a un HEAD détaché, donc aucune branche n\'est active.';

  @override
  String get gitBranchesEmpty => 'Ce dépôt n\'a pas encore de branche.';

  @override
  String get gitBranchesNew => 'Nouvelle branche';

  @override
  String get gitBranchesName => 'Nom de branche';

  @override
  String get gitBranchesCreate => 'Créer et basculer';

  @override
  String gitBranchesSwitched(String branch) {
    return 'Basculé sur $branch.';
  }

  @override
  String gitBranchesCreated(String branch) {
    return '$branch créée, et basculé dessus.';
  }

  @override
  String gitMergeInto(String branch, String current) {
    return 'Fusionner $branch dans $current';
  }

  @override
  String get gitMergeCta => 'Fusionner';

  @override
  String gitMergeDone(String branch, String into) {
    return '$branch fusionnée dans $into.';
  }

  @override
  String get gitFetchCta => 'Récupérer';

  @override
  String gitFetchDone(String summary) {
    return 'Récupéré. $summary';
  }

  @override
  String get gitFetchNothing => 'Récupéré. Rien de nouveau.';

  @override
  String get gitPullCta => 'Tirer';

  @override
  String gitPullDone(String summary) {
    return 'Tiré. $summary';
  }

  @override
  String get gitPullNothing => 'Tiré. Déjà à jour.';

  @override
  String errorGitMergeConflict(String branch, String files) {
    return '$branch ne peut pas être fusionnée automatiquement. Ces fichiers sont en conflit : $files. Rien n\'a été modifié — votre branche et votre arbre de travail sont exactement comme avant.';
  }

  @override
  String get errorGitPullDiverged =>
      'La branche sur l\'ordinateur et celle du dépôt distant ont toutes deux changé : un pull ne peut pas les réunir. Fusionnez-les, ou poussez votre branche.';

  @override
  String get gitStashTitle => 'Remisages';

  @override
  String get gitStashCta => 'Remiser';

  @override
  String get gitStashDone => 'Remisé.';

  @override
  String get gitStashPop => 'Remettre en place';

  @override
  String get gitStashDrop => 'Supprimer';

  @override
  String get gitStashConfirm => 'Supprimer ce stash ?';

  @override
  String get errorGitNothingToStash =>
      'Il n\'y a rien à remiser — aucun fichier de ce dossier n\'a de modification non validée.';

  @override
  String get errorGitStashDirty =>
      'Remettre un stash en place exige une copie de travail propre. Validez ou remisez d\'abord les modifications de ce dossier.';

  @override
  String errorGitStashConflict(String files) {
    return 'Ce stash ne peut pas être remis en place proprement. Ces fichiers sont en conflit : $files. Rien n\'a été modifié, et le stash est toujours là.';
  }

  @override
  String errorGitMergeUnresolved(String files) {
    return 'Une fusion n\'est pas terminée : $files a encore des conflits. Résolvez-les et terminez la fusion, ou annulez-la.';
  }

  @override
  String get errorGitMergeNone =>
      'Aucune fusion n\'est en cours : il n\'y a rien à terminer ni à annuler.';

  @override
  String errorGitConflicted(String files) {
    return 'Ce dépôt a des conflits non résolus dans $files, venant d\'une opération qu\'EnvoyDev n\'a pas lancée. Terminez-la ou annulez-la là-bas avant de faire autre chose ici.';
  }

  @override
  String errorGitMergeResolveFailed(String detail) {
    return 'L\'agent n\'a pas pu démarrer : la fusion a donc été annulée et rien n\'a changé : $detail';
  }

  @override
  String get gitMergeStopped => 'Une fusion s\'est arrêtée sur des conflits.';

  @override
  String gitMergeStoppedFrom(String branch) {
    return 'La fusion de $branch s\'est arrêtée sur des conflits.';
  }

  @override
  String get gitMergeResolved =>
      'Tous les conflits sont résolus. Terminez la fusion pour l\'enregistrer.';

  @override
  String get gitMergeResolve => 'Résoudre avec un agent';

  @override
  String get gitMergeFinish => 'Terminer la fusion';

  @override
  String get gitMergeAbort => 'Annuler la fusion';

  @override
  String gitMergeResolving(String task) {
    return 'Un agent résout cette fusion : $task.';
  }

  @override
  String get gitMergeAborted =>
      'La fusion a été annulée, et rien n\'a été fusionné.';

  @override
  String get gitMergeRecorded => 'La fusion a été enregistrée.';

  @override
  String get gitBranchesConflictsChip => 'Conflits';

  @override
  String get newTaskNoProjects =>
      'Ajoutez d\'abord un projet sur l\'ordinateur, puis réessayez.';

  @override
  String get newTaskProjectLabel => 'Projet';

  @override
  String get newTaskPromptHint => 'Décrivez la tâche';

  @override
  String newTaskCouldNotStart(String detail) {
    return 'Impossible de démarrer cette tâche. $detail';
  }

  @override
  String get composerAgentDefault => 'Défaut de l\'agent';

  @override
  String get composerUse => 'Utiliser';

  @override
  String get composerAgentBare => 'Agent';

  @override
  String composerModelValue(String value) {
    return 'Modèle : $value';
  }

  @override
  String composerModeValue(String value) {
    return 'Mode : $value';
  }

  @override
  String composerAgentValue(String value) {
    return 'Agent : $value';
  }

  @override
  String get composerAgentTooltip =>
      'Changer l\'agent de coding de cette tâche';

  @override
  String composerThinkingValue(String value) {
    return 'Réflexion : $value';
  }

  @override
  String get projectListSearchHint => 'Rechercher tâches, dépôts, chemins';

  @override
  String get projectListRemoveConfirm => 'Retirer le projet';

  @override
  String projectListNewTaskIn(Object project) {
    return 'Nouvelle tâche dans $project';
  }

  @override
  String get newTaskTitle => 'Nouvelle tâche';

  @override
  String get newTaskSubmitting => 'Ajout…';

  @override
  String get runRemoveTask => 'Retirer la tâche';

  @override
  String get composerDefault => 'Par défaut';

  @override
  String get composerModeSheet => 'Mode';

  @override
  String get composerModeTooltip =>
      'Ce que l\'agent a le droit de faire dans cette tâche';

  @override
  String get composerModelSheet => 'Modèle';

  @override
  String get composerModelTooltip =>
      'Le modèle que l\'agent utilise pour cette tâche';

  @override
  String get composerModelHint => 'fournisseur/modèle';

  @override
  String get composerModelCustom => 'Custom…';

  @override
  String get composerThinkingSheet => 'Réflexion';

  @override
  String get composerThinkingTooltip =>
      'Combien l\'agent réfléchit avant de répondre';

  @override
  String composerModelAskFirst(String agent) {
    return 'Demandez à $agent ce qu\'il propose — EnvoyDev ne connaît pas encore les modèles qu\'il liste.';
  }

  @override
  String composerModeAskFirst(String agent) {
    return 'Demandez à $agent ce qu\'il propose — EnvoyDev ne connaît pas encore ses modes.';
  }

  @override
  String composerThinkingAskFirst(String agent) {
    return 'Demandez à $agent ce qu\'il propose — EnvoyDev ne connaît pas encore ses niveaux de réflexion.';
  }

  @override
  String composerProbeAsk(String agent) {
    return 'Demander à $agent ce qu\'il propose';
  }

  @override
  String composerProbeAskAgain(String agent) {
    return 'Redemander à $agent';
  }

  @override
  String composerProbeAsking(String agent) {
    return 'Demande à $agent…';
  }

  @override
  String get runComposerQueueStatusSteer =>
      'Sera envoyé quand l\'agent aura fini cette réponse · Réglages Orienter interrompt si cet agent le permet';

  @override
  String get composerPlanOn => 'Plan';

  @override
  String get composerPlanOff => 'Agent';

  @override
  String get composerPlanTooltip =>
      'Plan observe et propose ; Agent fait le travail';

  @override
  String get composerAutonomyAskingOn => 'Demandes activées';

  @override
  String get composerAutonomyAskingOff => 'Demandes désactivées';

  @override
  String get composerAutonomyFullAccess => 'Accès complet';

  @override
  String get composerAutonomyReadOnly => 'Lecture seule';

  @override
  String get composerAutonomyDefault => 'Par défaut';

  @override
  String get composerAutonomyConfirmTitle => 'Activer l’accès complet ?';

  @override
  String get composerAutonomyConfirmBody =>
      'L’accès complet désactive les demandes sur cette machine et laisse cet agent modifier des fichiers et exécuter des outils sans approbation. Cela augmente le risque de modifications indésirables, de perte de données ou de comportement inattendu. Vous pouvez réactiver les demandes dans Paramètres.';

  @override
  String get composerAutonomyConfirm => 'Oui, continuer quand même';

  @override
  String get composerAutonomySheet => 'Autonomie';

  @override
  String get composerAutonomyUnavailable =>
      'Cet agent continue de demander la permission lui-même. L’accès complet n’est pas disponible ici — utilisez Toujours autoriser sur ses invites, ou choisissez Envoy / Claude / Codex pour désactiver les demandes sur cette machine.';

  @override
  String get composerDomainOff => 'Outils désactivés';

  @override
  String get composerDomainMobile => 'Téléphone et simulateur';

  @override
  String get composerDomainWebdev => 'Navigateur';

  @override
  String get composerDomainSheet => 'Outils';

  @override
  String get composerDomainTooltip =>
      'Déverrouiller les outils téléphone/simulateur ou navigateur pour Envoy Harness';

  @override
  String get composerAutonomyTooltip =>
      'À quelle fréquence cet agent demande — Lecture seule, Par défaut ou Accès complet';

  @override
  String get taskPostureAria => 'Posture d’autonomie pour cette tâche';

  @override
  String get taskUntitled => 'Tâche sans titre';

  @override
  String get projectUnknown => 'Projet inconnu';

  @override
  String get statusQueued => 'En attente';

  @override
  String get statusDone => 'Terminé';

  @override
  String get statusFailed => 'Échec';

  @override
  String get statusUnknown => 'Inconnu';

  @override
  String get statusNeedsAnswer => 'Attend votre réponse';

  @override
  String get statusWorking => 'En cours';

  @override
  String get statusIdle => 'Prêt';

  @override
  String get statusStopped => 'Arrêté';

  @override
  String get teamJobCreateTitle => 'Job d’équipe';

  @override
  String teamJobCreateBlurb(String project) {
    return 'Travaillez ensemble sur $project.';
  }

  @override
  String get teamJobCreateTeam => 'Équipe';

  @override
  String get teamJobCreateJobTitle => 'Titre';

  @override
  String get teamJobCreateJobGoal => 'Objectif';

  @override
  String get teamJobCreateSubmit => 'Créer un brouillon';

  @override
  String get teamJobCreateDraftHint =>
      'Démarrez plus tard quand l’équipe est en ligne.';

  @override
  String get teamJobCrewNoJoiners =>
      'Invitez une autre machine. Vous pouvez encore créer un brouillon.';

  @override
  String teamJobCrewAllOffline(String machines) {
    return 'En attente que $machines soient en ligne.';
  }

  @override
  String get jobPaneCrewNoSteps =>
      'Ajoutez des étapes avant de démarrer (utilisez un modèle d’étapes).';

  @override
  String get jobPaneCrewNoMembers =>
      'Cette équipe n’a encore aucune machine. Invitez quelqu’un depuis Équipes.';

  @override
  String jobPaneCrewAllOffline(String machines) {
    return 'Aucune machine en ligne. En attente de : $machines.';
  }

  @override
  String jobPaneCrewMissingRoles(String roles) {
    return 'Aucune machine en ligne ne propose : $roles. Corrigez les rôles dans Équipes, ou attendez le bon pair.';
  }

  @override
  String get jobPaneStart => 'Démarrer le travail';

  @override
  String get teamJobStartBlocked => 'Complétez l’équipe avant de démarrer.';

  @override
  String get teamJobGitOk => 'Git prêt — dépôt avec un remote.';

  @override
  String get teamJobGitPathMissing => 'Le dossier du projet est manquant.';

  @override
  String get teamJobGitNotARepo =>
      'Ce projet n’est pas un dépôt Git. Les jobs d’équipe ont besoin de Git pour partager les fichiers.';

  @override
  String get teamJobGitNoRemote =>
      'Ajoutez un remote Git (p. ex. origin) avant de démarrer un job d’équipe.';

  @override
  String get teamJobGitMissing => 'Git n’est pas disponible sur cette machine.';

  @override
  String get teamJobGitChecking => 'Vérification de Git…';

  @override
  String get errorJobNotDrafting =>
      'Seul un job en rédaction peut être démarré.';

  @override
  String get errorOriginClientOnly =>
      'Cela nécessite EnvoyDev sur cette machine ou un téléphone qui y est associé.';

  @override
  String get projectListTeamJob => 'Job d’équipe';

  @override
  String get teamJobCrewNoTeamDesktop =>
      'Créez une équipe dans EnvoyDev sur le bureau, puis tirez pour actualiser.';

  @override
  String get teamJobNeedsDesktopHint =>
      'Expulser, faire tourner le jeton et réassigner restent dans le volet Job du bureau.';

  @override
  String get teamJobReadyToStart =>
      'Équipe et Git sont prêts — vous pouvez démarrer.';

  @override
  String get teamJobWatchTitle => 'Job d’équipe';

  @override
  String get teamJobStepsHeading => 'Étapes';

  @override
  String get teamJobLedgerHeading => 'Notes récentes';

  @override
  String get teamJobStatusDrafting => 'Brouillon';

  @override
  String get teamJobStatusPaused => 'En pause';

  @override
  String get teamJobStepPending => 'En attente';

  @override
  String get teamJobStepOffered => 'Proposé';

  @override
  String get commonRefresh => 'Actualiser';

  @override
  String get jobPaneApprove => 'Autoriser';

  @override
  String get jobPaneDeny => 'Ne pas autoriser';

  @override
  String get jobPaneNeedsApproval =>
      'En attente d’approbation pour cette étape';

  @override
  String get teamJobExistingHeading => 'Jobs d’équipe sur ce projet';

  @override
  String get teamJobNewCta => 'Nouveau job d’équipe';

  @override
  String get teamJobBackToList => 'Retour aux jobs';

  @override
  String get teamJobBackToEdit => 'Retour à la modification';

  @override
  String get teamJobPeersHeading => 'Machines';

  @override
  String get teamJobPeerOnline => 'En ligne';

  @override
  String get teamJobPeerDegraded => 'Instable';

  @override
  String get teamJobPeerOffline => 'Hors ligne';

  @override
  String get errorJobGitNotARepo =>
      'Ce dossier n’est pas un dépôt Git. Les jobs d’équipe partagent le travail via Git — initialisez ou clonez un dépôt.';

  @override
  String get errorJobGitNoRemote =>
      'Ce dépôt Git n’a pas de remote. Ajoutez origin (ou un autre remote) pour que l’équipe puisse tirer et pousser.';

  @override
  String get errorJobGitMissingInstall =>
      'Git n’est pas installé (ou pas dans le PATH) sur cette machine. Installez Git avant d’accepter une étape de job d’équipe.';

  @override
  String get errorJobGitSyncDirty =>
      'Ce dossier a des modifications non validées. Validez ou mettez-les de côté avant d’accepter l’étape.';

  @override
  String get errorJobGitSyncDiverged =>
      'Les branches locale et distante ont toutes deux changé — un pull en avance rapide est impossible.';

  @override
  String get errorJobGitSyncPullFailed =>
      'Échec du git pull. Vérifiez le distant et vos identifiants, puis réessayez.';

  @override
  String get errorJobGitSyncBranchInvalid =>
      'Ce nom de branche n’est pas valide pour Git.';

  @override
  String get errorJobGitSyncBranchFailed =>
      'Impossible de basculer ou de créer la branche de l’étape.';

  @override
  String get errorJobGitSyncPushFailed =>
      'Échec du git push. Vérifiez le distant et vos identifiants, puis réessayez.';

  @override
  String get errorTeamMembersMayNotStart =>
      'Cette équipe n’autorise pas les membres à démarrer des jobs. Demandez à l’hôte de l’activer dans Réglages → Équipes.';

  @override
  String get teamJobStepWaitingPeer => 'En attente d’une machine';

  @override
  String teamJobStepWaitingPeerDetail(String machine) {
    return 'Nouvel essai quand $machine sera de retour';
  }

  @override
  String get errorJobMissing => 'Aucun job avec cet identifiant.';

  @override
  String get errorJobStepMissing => 'Aucune étape avec cet identifiant.';

  @override
  String get errorJobStepsLocked =>
      'Les étapes ne peuvent être modifiées que pendant la rédaction ou l’exécution du job.';

  @override
  String errorJobWriterLock(String key) {
    return 'Deux étapes d’implémentation partagent la clé de worktree « $key ».';
  }

  @override
  String get errorJobNotRunning =>
      'Le job n’est pas dans un état qui accepte cette action.';

  @override
  String get errorJobDeps =>
      'Les dépendances des étapes ne sont pas satisfaites.';

  @override
  String get errorJobNoSteps => 'Ajoutez au moins une étape avant de démarrer.';

  @override
  String errorJobNoCandidate(String role) {
    return 'Aucune machine en ligne ne propose le rôle « $role ». Corrigez l’équipe, puis réessayez Démarrer.';
  }

  @override
  String get errorJobStepsInFlight =>
      'Impossible de remplacer des étapes déjà en cours. Mettez d’abord le job en pause, ou modifiez uniquement les étapes en attente.';

  @override
  String get errorJobOfferMissing => 'Aucune offre avec cet identifiant.';

  @override
  String get errorJobOfferClosed => 'Cette offre n’est plus en attente.';

  @override
  String get errorJobExhausted =>
      'L’étape a épuisé les nouvelles tentatives et réassignations.';

  @override
  String get errorJobPathMissing =>
      'Ce dossier est absent sur cette machine. Clonez le projet et ouvrez-le, puis réessayez.';

  @override
  String get errorJobFailed => 'Ce job a échoué.';

  @override
  String get jobPaneHasGap =>
      'Lacune d’événements — une partie de la progression peut manquer';

  @override
  String get workAttentionAria => 'Éléments de travail qui ont besoin de vous';

  @override
  String get workAttentionHeading => 'Éléments de travail';

  @override
  String get workAttentionStageDelivery => 'Entrée non livrée';

  @override
  String get workAttentionStageAnswer => 'En attente de réponse';

  @override
  String get workAttentionStageReview => 'En attente d’examen';

  @override
  String get workAttentionStageBlocked => 'Bloqué';

  @override
  String get workAttentionOpenTask => 'Ouvrir la tâche';

  @override
  String get workAttentionRetry => 'Réessayer';

  @override
  String get workAttentionStop => 'Arrêter';

  @override
  String get workAttentionAnswerPlaceholder => 'Votre réponse';

  @override
  String get workAttentionAnswerSend => 'Envoyer';

  @override
  String get teamJobPause => 'Pause';

  @override
  String get teamJobStop => 'Arrêter';

  @override
  String get teamJobResume => 'Reprendre';

  @override
  String get teamJobTemplate => 'Modèle d’étapes';

  @override
  String get teamJobOpenRun => 'Ouvrir la course';

  @override
  String teamJobStepPhase(String phase) {
    return '$phase';
  }

  @override
  String get teamJobRecentHeading => 'Jobs d’équipe récents';

  @override
  String get welcomeSkip => 'Ignorer';

  @override
  String get welcomeNext => 'Suivant';

  @override
  String get welcomeSlide1Title => 'Bienvenue dans EnvoyDev';

  @override
  String get welcomeSlide1Body =>
      'EnvoyDev est le compagnon téléphone des agents de code sur votre ordinateur. Suivez les tâches, approuvez les outils et restez informé où que vous soyez.';

  @override
  String get welcomeSlide2Title => 'Le travail se fait sur l’ordinateur';

  @override
  String get welcomeSlide2Body =>
      'Installez EnvoyDev sur un Mac ou un PC Windows. Agents, projets et réglages restent sur cette machine — le téléphone est une fenêtre à distance.';

  @override
  String get welcomeSlide3Title => 'Associer avec un QR code';

  @override
  String get welcomeSlide3Body =>
      'Sur l’ordinateur, ouvrez EnvoyDev et affichez le QR d’association. Sur ce téléphone, touchez Associer maintenant (ou Ajouter un hôte plus tard) et scannez. Vous pouvez aussi coller un lien d’association.';

  @override
  String get welcomeSlideRequiredTitle => 'Associez pour commencer';

  @override
  String get welcomeSlideRequiredBody =>
      'EnvoyDev a besoin d’un ordinateur avec l’app de bureau. Les agents y tournent — associez ce téléphone à cet ordinateur pour continuer.';

  @override
  String get setupGuideTitle => 'Comment fonctionne EnvoyDev';

  @override
  String get setupGuideIntro =>
      'EnvoyDev sur le téléphone parle à EnvoyDev sur l’ordinateur. Installez le bureau, associez une fois, puis suivez les agents de n’importe où.';

  @override
  String get setupGuidePairRequiredTitle => 'Associez pour continuer';

  @override
  String get setupGuidePairRequiredBody =>
      'EnvoyDev est le compagnon téléphone de votre ordinateur. Sans ordinateur associé, il n’y a encore rien à afficher ici.';

  @override
  String get setupGuideStep1Title => 'Préparez un ordinateur';

  @override
  String get setupGuideStep1Body =>
      'Il vous faut un Mac ou un PC Windows. Cette machine devient votre hôte EnvoyDev — là où tournent les agents.';

  @override
  String get setupGuideStep2Title => 'Téléchargez et installez EnvoyDev';

  @override
  String get setupGuideStep2Body =>
      'Ouvrez la page de téléchargement et installez EnvoyDev sur cet ordinateur. Lancez-le et laissez-le tourner.';

  @override
  String get setupGuideDownloadCta => 'Ouvrir les téléchargements EnvoyDev';

  @override
  String get setupGuideStep3Title => 'Affichez le QR d’association';

  @override
  String get setupGuideStep3Body =>
      'Dans EnvoyDev bureau, ouvrez Associer un téléphone. Gardez le QR à l’écran.';

  @override
  String get setupGuideStep4Title => 'Scannez avec ce téléphone';

  @override
  String get setupGuideStep4Body =>
      'Touchez Associer maintenant ci-dessous (ou Ajouter un hôte plus tard). Autorisez la caméra, puis scannez le QR. Vous pouvez aussi coller un lien envoy://.';

  @override
  String get setupGuideStep5Title => 'Vous êtes connecté';

  @override
  String get setupGuideStep5Body =>
      'Une fois associé, ce téléphone affiche les projets et tâches de cet ordinateur. Les agents continuent qu’il soit connecté ou non.';

  @override
  String get setupGuideNoHomeTitle => 'Associer plus tard convient';

  @override
  String get setupGuideNoHomeBody =>
      'Vous pouvez continuer maintenant et associer à tout moment via Ajouter un hôte. Sans ordinateur associé, il n’y a encore rien à afficher ici.';

  @override
  String get setupGuidePairCta => 'Associer maintenant';

  @override
  String get setupGuidePairLaterCta => 'Plus tard';

  @override
  String get setupGuideSkipCta => 'Explorer d’abord';

  @override
  String get setupGuideDoneCta => 'Compris';

  @override
  String get settingsSetupGuideSubtitle =>
      'Comment installer l’app de bureau et associer ce téléphone.';
}
