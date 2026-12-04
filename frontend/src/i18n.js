// Central UI dictionary (UI chrome only — nav, buttons, labels, states,
// page copy). Exhibit/room/milestone content travels via the API ?lang=
// parameter and never lives here.
//
// Flat dictionary: every key is a "dotted key" (nav.rooms, wheel.spin, …).
// fr is the source of truth; en must mirror it exactly (enforced by test).
// t(key, vars) falls back to the French text when the English key is
// missing, and never renders a raw key.
import { useCallback } from 'react'
import { getLanguage, useLanguage } from './language.js'

export const MESSAGES = {
  fr: {
    // App shell
    'nav.skip': 'Aller au contenu principal',
    'nav.aria': 'Navigation principale',
    'nav.home': 'Accueil',
    'nav.rooms': 'Salles',
    'nav.tour': 'Visite guidée',
    'nav.wheel': 'La Roue',
    'nav.frieze': 'Frise',
    'nav.plan': 'Le plan',
    'nav.history': 'Histoire',
    'nav.stories': 'Les histoires d’Eddie',
    'story.eyebrow': 'Une aventure à lire à ton rythme',
    'story.largeText': 'Texte plus grand',
    'story.soundOff': 'Sons désactivés',
    'story.soundOn': 'Sons activés',
    'story.progress': 'Souvenirs gardés : {count} / {total}',
    'story.sessionOnly': 'Ta lecture reste gardée pendant cette visite.',
    'story.choose': 'Choisir un chapitre',
    'story.finished': 'Chapitre terminé',
    'story.today': 'Chapitre du jour',
    'story.invitation': 'Une idée pour aujourd’hui. Tous les chapitres sont ouverts, quand tu veux.',
    'story.illustration': 'Eddie et Lumie dans la salle {room}, sur la trace de {year}',
    'story.history': 'Une aventure inventée autour d’un fait du passé',
    'story.projection': 'Un futur inventé par le musée',
    'story.finish': 'J’ai fini ce chapitre',
    'story.collected': 'Souvenir dans mon album',
    'story.reward': 'Le souvenir de {year} reste dans ton album. Tu peux relire quand tu veux.',
    'story.takeTime': 'Prends ton temps. Tu peux lire, regarder ou revenir plus tard.',
    'story.previous': 'Chapitre précédent',
    'story.next': 'Chapitre suivant',
    'story.position': '{current} sur {total}',
    'story.album': 'Mon album de souvenirs',
    'story.albumHint': 'Un petit dessin pour chaque chapitre terminé. Tes souvenirs restent ici.',
    'story.souvenir': 'Souvenir de {year}',
    'story.badge': 'Gardien de mémoire · Tes douze souvenirs sont réunis !',
    'storyvoice.aria': 'Lecture de l’histoire',
    'storyvoice.read': 'Lire l’histoire',
    'storyvoice.resume': 'Reprendre l’histoire',
    'storyvoice.hint': 'Tu peux écouter ou lire à ton rythme.',
    'nav.how': 'Comment ça marche',
    'nav.list': 'Vue liste',
    'nav.carnet': 'Mon carnet',
    'nav.kidMode': 'Mode enfant',
    'nav.kidOn': 'Mode enfant activé',
    'nav.adultOn': 'Mode adulte activé',
    'brand.label': 'Le Musée des Réussites de l’Humanité',
    'brand.prefix': 'Le Musée des Réussites de l’Humanit',
    'brand.fading': 'é',
    'footer.name': 'Nuit de l’Info 2026 — VNStack',
    'footer.method': 'Notre méthode',
    'footer.how': 'Comment ça marche',
    'lang.control': 'Langue du site',

    // Room names (nav + wheel labels; catalogue content comes from the API)
    'rooms.energy': 'Énergie',
    'rooms.health': 'Santé',
    'rooms.space': 'Espace',
    'rooms.society': 'Société',
    'rooms.nature': 'Nature',
    'rooms.culture': 'Culture',

    // /methode — the method page (accuracy must be preserved: model, limits)
    'method.docTitle': 'Notre méthode — le guide du musée',
    'method.title': 'Notre méthode',
    'method.back': 'Retour à l’accueil',
    'method.lead':
      'Comment fonctionne le guide du musée (Copilote), ce qui quitte votre navigateur, combien il coûte en appels, et ce qu’il ne sait pas faire.',
    'method.modelTitle': 'Le modèle',
    'method.modelPre': 'Le guide utilise le modèle ',
    'method.modelName': 'deepseek/deepseek-v4-flash-0731',
    'method.modelPost':
      ', appelé via OpenRouter. Il reçoit votre question et le catalogue du musée, et répond uniquement à partir de ces fiches.',
    'method.dataTitle': 'Ce qui quitte votre navigateur',
    'method.dataText':
      'Seuls deux éléments quittent votre navigateur : le texte de votre question et la liste des titres d’expositions du musée. Aucun cookie de suivi n’est déposé, aucune adresse IP n’est stockée, aucun compte n’est demandé.',
    'method.costTitle': 'Le coût d’une visite',
    'method.costText':
      'Une question coûte un appel IA. L’usage est protégé : un plafond quotidien de 300 appels pour tout le musée et une limite de 10 questions par minute et par adresse IP. Au-delà, le guide bascule en mode simplifié au lieu de refuser la visite.',
    'method.limitsTitle': 'Les limites connues',
    'method.limitsText':
      'Le modèle peut se tromper, notamment sur les dates. Les fiches du musée restent la source de vérité : si un doute apparaît, vérifiez sur la fiche de l’objet. Le guide ne cite jamais une exposition qui n’est pas dans le catalogue.',
    'method.degradedTitle': 'Le mode dégradé',
    'method.degradedText':
      'Quand l’IA est indisponible — clé manquante, plafond atteint, panne du fournisseur, réponse trop lente — le guide bascule sur une recherche par mots-clés dans les fiches et l’annonce clairement avec le badge « Réponse simplifiée (IA indisponible) ». Le musée ne s’arrête jamais.',

    // /how-it-works — the honest explanation page
    'how.docTitle': 'Comment ça marche ? — Le guide du musée',
    'how.title': 'Comment ça marche ?',
    'how.back': 'Retour à l’accueil',
    'how.lead': 'Tout sur le guide du musée (Copilote) : ce qu’il fait, ce qu’il sait, ses limites.',
    'how.doesTitle': 'Ce que fait l’assistant',
    'how.doesText':
      'Le guide répond à vos questions sur les expositions du musée : il vous parle des objets, de leur année et de leur salle. Il est conçu pour répondre uniquement à partir du catalogue du musée, rien d’autre.',
    'how.dataTitle': 'Les données utilisées',
    'how.dataText':
      'Seul le catalogue du musée est utilisé : les 36 expositions, leur nom, leur année, leur salle et leur résumé. Votre question est envoyée au fournisseur d’IA uniquement pour obtenir une réponse ; aucune donnée personnelle n’est demandée, conservée ou partagée.',
    'how.limitsTitle': 'Ses limites',
    'how.limitsText':
      'Comme toute IA, le guide peut se tromper, être imprécis ou mal comprendre une question. Les règles du guide interdisent d’inventer des expositions, des dates ou des personnes : vérifiez toujours sur la fiche de l’objet. N’essayez pas de lui faire quitter son rôle : il est programmé pour l’ignorer et pour ne jamais révéler de secrets techniques.',
    'how.degradedTitle': 'Si l’IA est indisponible (mode dégradé)',
    'how.degradedText':
      'Quand l’assistant IA est éteint, trop lent ou en maintenance, le musée bascule automatiquement sur un mode simple : une recherche par mots-clés dans les noms et résumés du catalogue. La réponse affiche alors le badge « Réponse simplifiée (IA indisponible) ». Le site ne s’arrête jamais.',
    'how.privacyTitle': 'Votre vie privée',
    'how.privacyText':
      'Aucune donnée personnelle n’est stockée. Le musée limite simplement l’usage de l’IA (un quota quotidien et un rythme maximal par visiteur) pour protéger le service et son coût.',

    // 404
    'notfound.title': 'Page introuvable',
    'notfound.text': 'Cette page n’existe pas ou n’est plus disponible.',
    'notfound.back': 'Retour à l’accueil',

    // Copilote chat widget
    'chat.welcome': 'Bonjour ! Je suis le guide du musée. Posez-moi une question sur les expositions.',
    'chat.example1': 'Parlez-moi du Solar Skin.',
    'chat.example2': 'Comparez le Solar Skin et la Lampe du retour.',
    'chat.example3': 'Connaissez-vous le téléporteur de Lyon ?',
    'chat.open': 'Ouvrir le guide du musée',
    'chat.close': 'Fermer le guide du musée',
    'chat.title': 'Guide du musée',
    'chat.closeLabel': 'Fermer',
    'chat.degraded': 'Réponse simplifiée (IA indisponible)',
    'chat.see': 'Voir : {id}',
    'chat.thinking': 'Le guide réfléchit',
    'chat.inputLabel': 'Votre question au guide',
    'chat.placeholder': 'Votre question…',
    'chat.send': 'Envoyer',
    'chat.examplesAria': 'Questions d’exemple',
    'chat.try': 'Essayez :',
    'chat.error': 'Impossible de joindre le guide pour le moment ({message}). Réessayez dans un instant.',

    // Jury questions block (home + /methode under the Copilote block)
    'jury.title': 'Testez le Copilote : 3 questions pour le jury',
    'jury.intro':
      'Cliquez sur une question : le guide répond dans la fenêtre de chat. La réponse attendue est rappelée en une ligne pour comparer.',
    'jury.expectedLabel': 'Réponse attendue :',
    'jury.askAria': 'Poser au guide : {question}',

    // Memory bar
    'memory.label': 'Mémoire du musée : {pct} %',
    'memory.collective': 'Mémoire collective : {value}',
    'memory.notes': ' · {n} mot(s) laissé(s)',

    // Prologue (intro scenes)
    'prologue.eyebrow': '2046 · Gardien de mémoire',
    'prologue.scene1Title': 'Tout semble s’effacer.',
    'prologue.scene1Text': '2046. Dans ce musée, les objets attendent encore que quelqu’un se souvienne.',
    'prologue.scene2Title': 'Il reste une trace.',
    'prologue.scene2Text': 'Un geste, une voix, une invention. Quarante années de petites et de grandes réussites, gardées ici.',
    'prologue.scene3Title': 'Votre regard les ramène.',
    'prologue.scene3Text': 'Devenez Gardien de mémoire. Prenez le temps de regarder : chaque souvenir restitué compte.',
    'prologue.enter': 'Entrer dans le musée',
    'prologue.skip': 'Passer l’introduction',

    // Status line (shared)
    'status.restored': 'Souvenir restitué',
    'status.fading': 'En train de s’effacer',

    // Year frieze
    'year.aria': 'Frise de 2006 à 2046',
    'year.count': '{year} : {count} souvenir(s)',
    'year.lostAria': 'année perdue',
    'year.lostTitle': 'Année perdue',
    'year.lostText': 'Le souvenir manque encore.',

    // Exhibit tile
    'tile.see': 'Voir : {name}',
    'tile.restore': 'Restituer le souvenir : {name}',
    'tile.reveal': 'Révéler le souvenir',

    // Museum hero
    'hero.aria': 'Bienvenue au musée',
    'hero.eyebrow': 'Une archive du futur · 2006—2046',
    'hero.title1': 'Le Musée des Réussites',
    'hero.title2': 'de l’Humanité',
    'hero.intro': 'Ce que nous avons accompli mérite qu’on s’en souvienne.',
    'hero.restore': 'Restituer un souvenir',
    'hero.find': 'Se repérer dans le musée',
    'hero.scroll': 'Défiler pour se souvenir',

    // Gallery row
    'gallery.scroll': 'Faire défiler les souvenirs',
    'gallery.prevAria': 'Objets précédents',
    'gallery.nextAria': 'Objets suivants',
    'gallery.prev': 'Précédents',
    'gallery.next': 'Suivants',
    'gallery.aria': 'Galerie d’objets, flèches gauche et droite pour parcourir',

    // Frieze (home)
    'frieze.aria': 'Frise chronologique des expositions, de 2006 à 2046',
    'frieze.lost': 'Année perdue : {year}',

    // History timeline strip
    'timeline.eyebrow': 'Ce qui a vraiment eu lieu · 2006—2025',
    'timeline.title': 'Vingt ans que nous pouvons encore prouver.',
    'timeline.prev': 'Précédents',
    'timeline.next': 'Suivants',
    'timeline.intro':
      'De vraies découvertes, de vraies photographies, chacune sourcée. Derrière elles, le musée imagine la suite.',
    'timeline.trackAria': 'Frise des jalons réels',
    'timeline.seamAria': 'Le musée continue en 2046',
    'timeline.seamTitle': 'Et ce qui vient après ?',
    'timeline.seamText': 'À partir d’ici les objets sont imaginés, et la mémoire s’efface. Révélez-les un par un.',
    'timeline.cta': 'Entrer dans les salles qui s’effacent',

    // History image
    'histImg.lost': 'Image perdue',
    'histImg.imagined': 'Aucune photographie ne documenterait cette projection.',
    'histImg.unavailable': 'Image indisponible. La description reste accessible.',
    'histImg.pause': 'Arrêter l’animation',
    'histImg.play': 'Lancer l’animation',
    'histImg.frame': 'Préparation de l’image fixe…',
    'histImg.source': 'Page source de l’image',
    'histImg.credits': 'Crédits',
    'histImg.drawn': 'Illustration originale du musée',
    'histImg.projectionIllustration': 'Illustration dessinée pour une projection de {year}, salle {room}',
    'credits.title': 'Crédits des photographies',
    'credits.intro': 'Les photographies proviennent de Wikimedia Commons. Chaque image est utilisée sous la licence indiquée, avec son auteur et sa page source.',
    'credits.cropNote': 'Les vignettes peuvent être cadrées pour l’affichage. La vue détaillée conserve la photographie entière.',
    'credits.author': 'Auteur :',
    'empty.illustration': 'Dessin original d’Eddie et de Lumie dans la salle {room}',
    'roue.roomsLegend': 'Six salles à explorer',
    'roue.welcomeTitle': 'Une nouvelle rencontre avec le musée',
    'roue.welcomeText': 'La roue propose une année et un objet de la collection. Le guide raconte ensuite le souvenir qui leur est lié.',
    'roue.ruleChoose': 'Choisissez un tour pour découvrir une proposition.',
    'roue.ruleDiscover': 'Regardez l’objet, son année et sa salle.',
    'roue.ruleKeep': 'Ouvrez sa fiche pour garder le souvenir dans votre carnet.',
    'roue.allIn': 'All in',
    'roue.allInBusy': 'All in…',
    'histImg.licence': 'Licence',
    'histImg.description': 'Description détaillée de l’image',

    // History shared layout
    'hist.back': 'Retour à l’histoire',
    'hist.loading': 'Nous retrouvons les archives…',
    'hist.error': 'Les archives sont indisponibles pour le moment.',
    'hist.retry': 'Réessayer',
    'hist.empty': 'Aucun document à afficher.',
    'hist.simple': 'Texte simplifié',
    'hist.notice': 'Version simplifiée (non certifiée FALC)',
    'hist.original': 'Ce texte est disponible en français ; sa traduction anglaise manque dans les archives.',
    'hist.sources': 'Sources',
    'hist.source': 'Consulter la source',
    'hist.projection': 'Projection — ce musée imagine',
    'hist.documented': 'Histoire documentée',
    'hist.docTitle': '{title} — Musée 2006–2046',

    // Home page
    'home.title': 'Le Musée des Réussites de l’Humanité',
    'home.loadingAlt': 'Un premier souvenir attend : un alphabet de terre.',
    'home.archivesEyebrow': 'Les archives se réveillent',
    'home.objectsTitle': 'Un objet. Une vie. Une trace.',
    'home.allCollection': 'Voir toute la collection',
    'home.objectsIntro': 'Approchez-vous. Sous le voile, les souvenirs attendent votre regard.',
    'home.roomsTitle': 'I. Les salles',
    'home.explorePlan': 'Explorer le plan',
    'home.roomCard': 'Salle {number} · {count} objets',
    'home.friezeTitle': 'II. La frise',
    'home.friezeIntro': 'Quarante années, et quelques silences. Survolez une année ou parcourez-la au clavier.',
    'home.carnetEyebrow': 'Ce qui reste, c’est ce que l’on garde',
    'home.carnetTitle': 'III. Le carnet',
    'home.carnetIntro':
      'Rassemblez les objets qui vous parlent. Un carnet pour vous souvenir, et pour transmettre.',
    'home.openCarnet': 'Ouvrir mon carnet',
    'home.followTour': 'Suivre la visite guidée',
    'home.copilotEyebrow': 'Un guide, pas un oracle',
    'home.copilotTitle': 'Le guide du musée',
    'home.copilotText':
      'Le Copilote répond à vos questions sur les expositions, uniquement à partir de leurs fiches. Il peut se tromper : en cas de doute, les textes du musée font autorité.',
    'home.methodCta': 'Découvrir notre méthode',
    'home.wheelEyebrow': 'Le hasard fait bien les choses',
    'home.wheelTitle': 'La Roue du Temps',
    'home.wheelIntro': 'Un tour de roue ressuscite une année du musée et rapporte des jetons de mémoire.',
    'home.spinCta': 'Tourner la roue',

    // Room page
    'room.title': 'Salle du musée',
    'room.lost': 'Cette salle s’est égarée.',
    'room.find': 'Retrouver les salles',
    'room.museum': 'Le musée',
    'room.count': '{count} souvenirs à restituer',
    'room.corridor': 'Le corridor des souvenirs',
    'room.corridorIntro': 'Un regard suffit parfois à retrouver ce que l’on croyait perdu.',
    'room.waiting': 'Les objets de cette salle attendent leur retour.',
    'room.other': 'Retrouver les autres souvenirs',

    // Exhibit page
    'exhibit.docTitle': 'Exposition',
    'exhibit.backHome': 'Retour à l’accueil',
    'exhibit.backRoom': 'Retour à la salle',
    'exhibit.zoomAria': 'Agrandir l’image de {name}',
    'exhibit.year': 'Année {year}',
    'exhibit.clickHint': 'Cliquez sur l’image pour regarder de plus près.',
    'exhibit.imageDescription': 'Description détaillée de l’image',
    'exhibit.fragmentLabel': 'Fragment retrouvé',
    'exhibit.story': 'L’histoire',
    'exhibit.impact': 'Impact',
    'exhibit.fiche': 'Fiche',
    'exhibit.yearLabel': 'Année',
    'exhibit.roomLabel': 'Salle',
    'exhibit.inventor': 'Inventeur',
    'exhibit.saved': 'Sauvé dans mon carnet · {date}',
    'exhibit.remember': 'Je me souviens de cet objet',
    'exhibit.siblingsAria': 'Expositions voisines dans la salle',
    'exhibit.prev': 'Précédent',
    'exhibit.next': 'Suivant',
    'exhibit.lightboxAria': 'Image agrandie : {name}',
    'exhibit.close': 'Fermer',

    // List page (/salles)
    'list.docTitle': 'Toutes les salles — Vue liste',
    'list.back': 'Retour à l’accueil',
    'list.h1': 'Le musée, salle par salle',
    'list.lead': 'La liste complète des 6 salles et de leurs {exhibits}. Une alternative simple au plan interactif.',

    // Guided tour (/tour)
    'tour.docTitle': 'Visite guidée — 2006 à 2046',
    'tour.back': 'Retour à l’accueil',
    'tour.empty': 'Aucune exposition à visiter pour le moment.',
    'tour.aria': 'Visite guidée chronologique. Utilisez les flèches gauche et droite pour naviguer.',
    'tour.year': 'Année {year}',
    'tour.fiche': 'Voir la fiche',
    'tour.prev': 'Exposition précédente',
    'tour.next': 'Exposition suivante',
    'tour.progress': 'Progression de la visite',

    // Memory tours page (/parcours)
    'tours.title': 'Parcours de mémoire',
    'tours.start': 'Commencer',
    'tours.ordering': 'Pourquoi cet ordre ?',
    'tours.stop': 'Arrêt',
    'tours.of': 'sur',
    'tours.previous': 'Précédent',
    'tours.next': 'Suivant',
    'tours.finish': 'Terminer le parcours',
    'tours.exit': 'Revenir aux parcours',
    'tours.detail': 'Lire le jalon',
    'tours.completed': 'Parcours terminé. Nous gardons ces traces avec vous.',
    'tours.missing': 'Ce jalon manque dans les archives.',

    // Carnet (scrapbook)
    'carnet.docTitle': 'Le carnet — souvenirs du musée',
    'carnet.back': 'Retour au musée',
    'carnet.eyebrow': 'Une petite archive personnelle',
    'carnet.h1': 'Mon carnet',
    'carnet.h1Shared': 'Un carnet transmis',
    'carnet.lead':
      'Les objets dont vous vous souvenez, rassemblés comme des notes fixées à la hâte, avant que la brume ne les reprenne.',
    'carnet.noteShared': 'Ce carnet rassemble {saved} sur {total}.',
    'carnet.noteOwn': 'Vous avez sauvé {saved} sur {total}.',
    'carnet.nounOne': 'souvenir',
    'carnet.nounOther': 'souvenirs',
    'carnet.authorsNote': 'Les souvenirs de ce carnet restent ceux de son auteur.',
    'carnet.findMine': 'Retrouver mon carnet',
    'carnet.share': 'Partager mon carnet',
    'carnet.print': 'Imprimer mon carnet',
    'carnet.linkLabel': 'Lien du carnet',
    'carnet.copyHint': 'Copiez le lien ci-dessous pour transmettre ces souvenirs.',
    'carnet.copied': 'Lien copié. Ces souvenirs peuvent maintenant voyager.',
    'carnet.emptyTitle': 'Le carnet attend votre premier souvenir.',
    'carnet.emptyText':
      'Un objet vous rappelle quelqu’un, un lieu, un geste ? Ouvrez sa fiche et dites « Je me souviens de cet objet ». Il trouvera sa place ici.',
    'carnet.emptyCta': 'Retrouver les objets du musée',
    'carnet.savedOn': 'Sauvé le {date}',
    'carnet.passed': 'Souvenir transmis',

    // Roue du Temps
    'roue.docTitle': 'La Roue du Temps',
    'roue.back': 'Retour à l’accueil',
    'roue.lead':
      'Un tour de roue ressuscite une année du musée et rapporte des jetons de mémoire. Le Conservateur commente chaque arrêt.',
    'roue.wheelAria': 'La Roue du Temps, douze segments, une salle du musée par couleur',
    'roue.stageAria': 'La roue',
    'roue.spin': 'Tourner la roue',
    'roue.spinning': 'La roue tourne…',
    'roue.limit':
      'La roue est à bout de souffle : la limite horaire est atteinte (20 tours par heure). Revenez dans une heure — la mémoire du musée vous attendra.',
    'roue.hudAria': 'Compteur de jetons',
    'roue.tokens': 'Jetons',
    'roue.mise': 'Mise',
    'roue.budget': '{budget} restants',
    'roue.budgetDefault': '20 restants',
    'roue.streak': 'Série',
    'roue.year': 'Année {year}',
    'roue.tokensWon': '+{tokens} jetons',
    'roue.allInSum': ' — All in : +{sum} jetons',
    'roue.curator': 'Le Conservateur commente',
    'roue.degraded': 'Mode dégradé : réponse de secours',
    'roue.error': 'La roue n’a pas répondu.',

    // Plan / expedition map
    'plan.docTitle': 'Carte d’expédition',
    'plan.eyebrow': 'Carte d’expédition · 2006—2046',
    'plan.h1': 'Six salles à explorer.',
    'plan.intro':
      'Suivez les sentiers depuis l’entrée. Chaque île garde une part de ce que nous avons accompli, et de ce que nous pourrions perdre.',
    'plan.mapAria': 'Carte des six salles',
    'plan.roomAria': 'Salle {number} · {name} · {count} objets',
    'plan.roomKicker': 'SALLE',
    'plan.objects': 'objets',
    'plan.entrance': 'ENTRÉE',
    'plan.chart': 'CARTE DU MUSÉE',
    'plan.floorAria': 'Plan, flèches pour déplacer votre repère entre les salles',
    'plan.drawingAria': 'Six salles en deux rangées, reliées par des passages fixes',
    'plan.drawingTitle': 'Le musée, vu de dessus',
    'plan.entry': 'Entrée',
    'plan.kept': 'Passage gardé',
    'plan.discover': 'À découvrir',
    'plan.youAre': 'Vous êtes ici',
    'plan.visit': 'Visiter cette salle',
    'plan.hall': 'Le hall d’entrée',
    'plan.hallText': 'Les six salles sont ouvertes. Choisissez un premier passage : le musée se souvient de vos pas.',
    'plan.listLink': 'Consulter la liste des salles',
    'plan.move': 'Déplacer le repère',
    'plan.left': 'Gauche',
    'plan.forward': 'Avancer',
    'plan.backward': 'Reculer',
    'plan.right': 'Droite',
    'plan.statusRoom': 'Vous êtes dans la salle {name}.',
    'plan.statusHall': 'Vous êtes dans le hall.',
    'plan.progress': '{count} salles parcourues sur 6.',

    // History page
    'history.title': 'Une histoire à conserver',
    'history.intro':
      'Des traces documentées de 2006 à 2026, puis des futurs que ce musée imaginerait jusqu’en 2046. Nous gardons la frontière visible.',
    'history.room': 'Salle',
    'history.all': 'Toutes les salles',
    'history.kind': 'Type de récit',
    'history.both': 'Histoire et projections',
    'history.documented': 'Histoire documentée',
    'history.projection': 'Projection',
    'history.search': 'Rechercher dans l’histoire',
    'history.strip': 'Frise de 2006 à 2046',
    'history.results': 'documents',
    'history.detail': 'Lire ce jalon',
    'history.explore': 'Poursuivre la visite',
    'history.tours': 'Parcours',
    'history.quiz': 'Quiz',
    'history.glossary': 'Glossaire',
    'history.voices': 'Voix',
    'history.chapters': 'Chapitres',
    'history.year': 'Année',

    // Chapter page
    'chapter.title': 'Chapitre',
    'chapter.missing': 'Chapitre introuvable',
    'chapter.missingText': 'Ce chapitre ne figure pas dans nos archives.',
    'chapter.editorial': 'Citation éditoriale',
    'chapter.step': 'Étape',
    'chapter.of': 'sur',
    'chapter.previousStep': 'Étape précédente',
    'chapter.nextStep': 'Étape suivante',
    'chapter.milestone': 'Lire le jalon',
    'chapter.previous': 'Chapitre précédent',
    'chapter.next': 'Chapitre suivant',
    'chapter.navigation': 'Navigation entre les chapitres',

    // Milestone page
    'milestone.title': 'Jalon',
    'milestone.missing': 'Jalon introuvable',
    'milestone.missingText':
      'Ce souvenir ne figure pas dans nos archives. Retrouvez les autres jalons dans l’histoire du musée.',
    'milestone.verified': 'Sources vérifiées le',
    'milestone.editorial': 'Note éditoriale',

    // Quiz
    'quiz.title': 'Ce que les traces nous apprennent',
    'quiz.question': 'Question',
    'quiz.of': 'sur',
    'quiz.true': 'Vrai',
    'quiz.false': 'Faux',
    'quiz.insufficient': 'Les informations ne permettent pas de conclure',
    'quiz.unknown': 'Je ne sais pas',
    'quiz.validate': 'Valider',
    'quiz.next': 'Question suivante',
    'quiz.finish': 'Voir le résultat',
    'quiz.score': 'Score',
    'quiz.correct': 'Bonne réponse.',
    'quiz.incorrect': 'Ce n’est pas la réponse attendue.',
    'quiz.answer': 'Réponse attendue',
    'quiz.final': 'Le quiz est terminé',
    'quiz.restart': 'Recommencer',
    'quiz.detail': 'Relire le jalon',
    'quiz.help':
      'Choisissez une réponse. « Les informations ne permettent pas de conclure » et « Je ne sais pas » ne rapportent pas de point.',

    // Glossary
    'glossary.title': 'Les mots des archives',
    'glossary.search': 'Rechercher un terme ou une définition',
    'glossary.alphabet': 'Index alphabétique de A à Z',
    'glossary.terms': 'termes',
    'glossary.detail': 'Lire le jalon associé',

    // Voices
    'voices.title': 'Les voix que nous imaginons',
    'voices.banner': 'Textes de fiction : aucune de ces voix n’est celle d’une personne réelle',
    'voices.fiction': 'Fiction',

    // Shared UI
    'ui.loading': 'Chargement…',
    'ui.error': 'Impossible de charger cette page.',
    'ui.retry': 'Réessayer',
    'ui.oneExhibit': '1 exposition',
    'ui.exhibits': '{count} expositions',

    // Voice guide
    'voice.unavailable': 'La lecture vocale n’est pas disponible sur ce navigateur. Le texte reste affiché ci-dessous.',
    'voice.aria': 'Guide vocal de l’exposition',
    'voice.play': 'Lecture',
    'voice.pause': 'Pause',
    'voice.stop': 'Stop',
    'voice.speed': 'Vitesse de lecture',
    'voice.voice': 'Voix :',
    'voice.stopped': 'Arrêté',
    'voice.playing': 'Lecture en cours',
    'voice.done': 'Lecture terminée',
    'voice.paused': 'En pause',
    'voice.stoppedError': 'La lecture s’est arrêtée.',
    'voice.notSupported': 'La lecture vocale n’est pas disponible sur ce navigateur.',
  },

  en: {
    // App shell
    'nav.skip': 'Skip to main content',
    'nav.aria': 'Main navigation',
    'nav.home': 'Home',
    'nav.rooms': 'Rooms',
    'nav.tour': 'Guided tour',
    'nav.wheel': 'The Wheel',
    'nav.frieze': 'Timeline',
    'nav.plan': 'The map',
    'nav.history': 'History',
    'nav.stories': 'Eddie’s stories',
    'story.eyebrow': 'An adventure at your own pace',
    'story.largeText': 'Larger text',
    'story.soundOff': 'Sounds off',
    'story.soundOn': 'Sounds on',
    'story.progress': 'Memories kept: {count} / {total}',
    'story.sessionOnly': 'Your reading stays saved for this visit.',
    'story.choose': 'Choose a chapter',
    'story.finished': 'Chapter finished',
    'story.today': 'Chapter of the day',
    'story.invitation': 'An idea for today. Every chapter is open, whenever you like.',
    'story.illustration': 'Eddie and Lumie in the {room} room, following a memory from {year}',
    'story.history': 'A made-up adventure around a fact from history',
    'story.projection': 'A future imagined by the museum',
    'story.finish': 'I finished this chapter',
    'story.collected': 'Memory in my album',
    'story.reward': 'Your memory from {year} stays in your album. You can read again whenever you like.',
    'story.takeTime': 'Take your time. You can read, look around, or return later.',
    'story.previous': 'Previous chapter',
    'story.next': 'Next chapter',
    'story.position': '{current} of {total}',
    'story.album': 'My memory album',
    'story.albumHint': 'A little drawing for each finished chapter. Your memories stay here.',
    'story.souvenir': 'Memory from {year}',
    'story.badge': 'Memory Keeper · Your twelve memories are together!',
    'storyvoice.aria': 'Story reading',
    'storyvoice.read': 'Read the story',
    'storyvoice.resume': 'Resume the story',
    'storyvoice.hint': 'You can listen or read at your own pace.',
    'nav.how': 'How it works',
    'nav.list': 'List view',
    'nav.carnet': 'My scrapbook',
    'nav.kidMode': 'Kid mode',
    'nav.kidOn': 'Kid mode on',
    'nav.adultOn': 'Adult mode on',
    'brand.label': 'The Museum of Human Achievements',
    'brand.prefix': 'The Museum of Human Achievement',
    'brand.fading': 's',
    'footer.name': 'Nuit de l’Info 2026 — VNStack',
    'footer.method': 'Our method',
    'footer.how': 'How it works',
    'lang.control': 'Site language',

    // Room names
    'rooms.energy': 'Energy',
    'rooms.health': 'Health',
    'rooms.space': 'Space',
    'rooms.society': 'Society',
    'rooms.nature': 'Nature',
    'rooms.culture': 'Culture',

    // /methode
    'method.docTitle': 'Our method — the museum guide',
    'method.title': 'Our method',
    'method.back': 'Back to home',
    'method.lead':
      'How the museum guide (Copilot) works, what leaves your browser, how much it costs in calls, and what it cannot do.',
    'method.modelTitle': 'The model',
    'method.modelPre': 'The guide uses the ',
    'method.modelName': 'deepseek/deepseek-v4-flash-0731',
    'method.modelPost':
      ' model, called through OpenRouter. It receives your question and the museum catalogue, and answers only from these records.',
    'method.dataTitle': 'What leaves your browser',
    'method.dataText':
      'Only two things leave your browser: the text of your question and the list of museum exhibit titles. No tracking cookie is set, no IP address is stored, no account is required.',
    'method.costTitle': 'What a visit costs',
    'method.costText':
      'One question costs one AI call. Usage is protected: a daily cap of 300 calls for the whole museum and a limit of 10 questions per minute per IP address. Beyond that, the guide switches to simplified mode instead of turning visitors away.',
    'method.limitsTitle': 'Known limits',
    'method.limitsText':
      'The model can be wrong, especially about dates. The museum records remain the source of truth: when in doubt, check the exhibit record. The guide never cites an exhibit that is not in the catalogue.',
    'method.degradedTitle': 'Degraded mode',
    'method.degradedText':
      'When the AI is unavailable — missing key, cap reached, provider outage, answer too slow — the guide falls back to a keyword search of the records and says so clearly with the “Simplified answer (AI unavailable)” badge. The museum never stops.',

    // /how-it-works
    'how.docTitle': 'How it works? — The museum guide',
    'how.title': 'How does it work?',
    'how.back': 'Back to home',
    'how.lead': 'Everything about the museum guide (Copilot): what it does, what it knows, its limits.',
    'how.doesTitle': 'What the assistant does',
    'how.doesText':
      'The guide answers your questions about the museum’s exhibits: it tells you about the objects, their year and their room. It is designed to answer only from the museum catalogue, nothing else.',
    'how.dataTitle': 'The data used',
    'how.dataText':
      'Only the museum catalogue is used: the 36 exhibits, their name, year, room and summary. Your question is sent to the AI provider only to get an answer; no personal data is requested, kept or shared.',
    'how.limitsTitle': 'Its limits',
    'how.limitsText':
      'Like any AI, the guide can be wrong, imprecise, or misunderstand a question. The guide’s rules forbid inventing exhibits, dates or people: always check the exhibit record. Do not try to make it leave its role: it is programmed to ignore such attempts and never reveal technical secrets.',
    'how.degradedTitle': 'If the AI is unavailable (degraded mode)',
    'how.degradedText':
      'When the AI assistant is off, too slow or under maintenance, the museum automatically switches to a simple mode: a keyword search of the catalogue names and summaries. The answer then shows the “Simplified answer (AI unavailable)” badge. The site never stops.',
    'how.privacyTitle': 'Your privacy',
    'how.privacyText':
      'No personal data is stored. The museum simply limits AI usage (a daily quota and a maximum pace per visitor) to protect the service and its cost.',

    // 404
    'notfound.title': 'Page not found',
    'notfound.text': 'This page does not exist or is no longer available.',
    'notfound.back': 'Back to home',

    // Copilote chat widget
    'chat.welcome': 'Hello! I am the museum guide. Ask me anything about the exhibits.',
    'chat.example1': 'Tell me about the Solar Skin.',
    'chat.example2': 'Compare the Solar Skin and the Way Home Lamp.',
    'chat.example3': 'Do you know about the Lyon teleporter?',
    'chat.open': 'Open the museum guide',
    'chat.close': 'Close the museum guide',
    'chat.title': 'Museum guide',
    'chat.closeLabel': 'Close',
    'chat.degraded': 'Simplified answer (AI unavailable)',
    'chat.see': 'View: {id}',
    'chat.thinking': 'The guide is thinking',
    'chat.inputLabel': 'Your question to the guide',
    'chat.placeholder': 'Your question…',
    'chat.send': 'Send',
    'chat.examplesAria': 'Example questions',
    'chat.try': 'Try:',
    'chat.error': 'The guide is unreachable right now ({message}). Try again in a moment.',

    // Jury questions block (home + /methode under the Copilote block)
    'jury.title': 'Test the Copilot: 3 questions for the jury',
    'jury.intro':
      'Click a question: the guide answers in the chat window. The expected answer is recalled in one line for comparison.',
    'jury.expectedLabel': 'Expected answer:',
    'jury.askAria': 'Ask the guide: {question}',

    // Memory bar
    'memory.label': 'Museum memory: {pct}%',
    'memory.collective': 'Collective memory: {value}',
    'memory.notes': ' · {n} note(s) left',

    // Prologue (intro scenes)
    'prologue.eyebrow': '2046 · Keeper of Memory',
    'prologue.scene1Title': 'Everything seems to fade away.',
    'prologue.scene1Text': '2046. In this museum, the objects are still waiting for someone to remember.',
    'prologue.scene2Title': 'A trace remains.',
    'prologue.scene2Text': 'A gesture, a voice, an invention. Forty years of small and great achievements, kept here.',
    'prologue.scene3Title': 'Your gaze brings them back.',
    'prologue.scene3Text': 'Become a Keeper of Memory. Take the time to look: every restored memory counts.',
    'prologue.enter': 'Enter the museum',
    'prologue.skip': 'Skip the introduction',

    // Status line (shared)
    'status.restored': 'Memory restored',
    'status.fading': 'Slowly fading',

    // Year frieze
    'year.aria': 'Timeline from 2006 to 2046',
    'year.count': '{year}: {count} memories',
    'year.lostAria': 'lost year',
    'year.lostTitle': 'Lost year',
    'year.lostText': 'The memory is still missing.',

    // Exhibit tile
    'tile.see': 'View: {name}',
    'tile.restore': 'Restore the memory: {name}',
    'tile.reveal': 'Reveal the memory',

    // Museum hero
    'hero.aria': 'Welcome to the museum',
    'hero.eyebrow': 'An archive of the future · 2006—2046',
    'hero.title1': 'The Museum of Human',
    'hero.title2': 'Achievements',
    'hero.intro': 'What we have achieved deserves to be remembered.',
    'hero.restore': 'Restore a memory',
    'hero.find': 'Find your way in the museum',
    'hero.scroll': 'Scroll to remember',

    // Gallery row
    'gallery.scroll': 'Scroll through the memories',
    'gallery.prevAria': 'Previous exhibits',
    'gallery.nextAria': 'Next exhibits',
    'gallery.prev': 'Previous',
    'gallery.next': 'Next',
    'gallery.aria': 'Exhibit gallery, use the left and right arrow keys to browse',

    // Frieze (home)
    'frieze.aria': 'Chronological timeline of the exhibits, from 2006 to 2046',
    'frieze.lost': 'Lost year: {year}',

    // History timeline strip
    'timeline.eyebrow': 'What really happened · 2006—2025',
    'timeline.title': 'Twenty years we can still prove.',
    'timeline.prev': 'Previous',
    'timeline.next': 'Next',
    'timeline.intro':
      'Real discoveries, real photographs, each one sourced. Behind them, the museum keeps inventing what comes next.',
    'timeline.trackAria': 'Timeline of real milestones',
    'timeline.seamAria': 'The museum continues in 2046',
    'timeline.seamTitle': 'And what comes after?',
    'timeline.seamText': 'From here the objects are imagined, and the memory fades. Reveal them one by one.',
    'timeline.cta': 'Enter the fading rooms',

    // History image
    'histImg.lost': 'Lost image',
    'histImg.imagined': 'No photograph would document this projection.',
    'histImg.unavailable': 'Image unavailable. Its description remains accessible.',
    'histImg.pause': 'Stop animation',
    'histImg.play': 'Start animation',
    'histImg.frame': 'Preparing the still frame…',
    'histImg.source': 'Image source page',
    'histImg.credits': 'Credits',
    'histImg.drawn': 'Original museum illustration',
    'histImg.projectionIllustration': 'Drawn illustration for an imagined {year} exhibit in the {room} room',
    'credits.title': 'Photograph credits',
    'credits.intro': 'The photographs come from Wikimedia Commons. Each image is used under the listed licence, with its author and source page.',
    'credits.cropNote': 'Thumbnails may be cropped for display. The detailed view preserves the whole photograph.',
    'credits.author': 'Author:',
    'empty.illustration': 'Original drawing of Eddie and Lumie in the {room} room',
    'roue.roomsLegend': 'Six rooms to explore',
    'roue.welcomeTitle': 'Another way to meet the museum',
    'roue.welcomeText': 'The wheel suggests a year and an object from the collection. The guide then tells the memory behind them.',
    'roue.ruleChoose': 'Choose a turn to discover a suggestion.',
    'roue.ruleDiscover': 'Look at the object, its year and its room.',
    'roue.ruleKeep': 'Open its record to keep the memory in your notebook.',
    'roue.allIn': 'All in',
    'roue.allInBusy': 'All in…',
    'histImg.licence': 'Licence',
    'histImg.description': 'Detailed image description',

    // History shared layout
    'hist.back': 'Back to history',
    'hist.loading': 'Retrieving the archives…',
    'hist.error': 'The archives are temporarily unavailable.',
    'hist.retry': 'Try again',
    'hist.empty': 'No documents to display.',
    'hist.simple': 'Simplified text',
    'hist.notice': 'Simplified version (not FALC certified)',
    'hist.original': 'This text is available in French; its English translation is missing from the archives.',
    'hist.sources': 'Sources',
    'hist.source': 'Read the source',
    'hist.projection': 'Projection — imagined by this museum',
    'hist.documented': 'Documented history',
    'hist.docTitle': '{title} — Museum 2006–2046',

    // Home page
    'home.title': 'The Museum of Human Achievements',
    'home.loadingAlt': 'A first memory is waiting: an alphabet in clay.',
    'home.archivesEyebrow': 'The archives are waking up',
    'home.objectsTitle': 'One object. One life. One trace.',
    'home.allCollection': 'See the whole collection',
    'home.objectsIntro': 'Come closer. Beneath the veil, the memories wait for your gaze.',
    'home.roomsTitle': 'I. The rooms',
    'home.explorePlan': 'Explore the map',
    'home.roomCard': 'Room {number} · {count} objects',
    'home.friezeTitle': 'II. The timeline',
    'home.friezeIntro': 'Forty years, and a few silences. Hover over a year or browse it with your keyboard.',
    'home.carnetEyebrow': 'What remains is what we keep',
    'home.carnetTitle': 'III. The scrapbook',
    'home.carnetIntro': 'Gather the objects that speak to you. A scrapbook to remember, and to pass on.',
    'home.openCarnet': 'Open my scrapbook',
    'home.followTour': 'Take the guided tour',
    'home.copilotEyebrow': 'A guide, not an oracle',
    'home.copilotTitle': 'The museum guide',
    'home.copilotText':
      'The Copilot answers your questions about the exhibits, only from their records. It can be wrong: when in doubt, the museum’s texts are the authority.',
    'home.methodCta': 'Discover our method',
    'home.wheelEyebrow': 'Chance works wonders',
    'home.wheelTitle': 'The Wheel of Time',
    'home.wheelIntro': 'A spin of the wheel brings a museum year back to life and earns memory tokens.',
    'home.spinCta': 'Spin the wheel',

    // Room page
    'room.title': 'Museum room',
    'room.lost': 'This room has wandered off.',
    'room.find': 'Find the rooms',
    'room.museum': 'The museum',
    'room.count': '{count} memories to restore',
    'room.corridor': 'The corridor of memories',
    'room.corridorIntro': 'Sometimes a single glance is enough to find what we thought was lost.',
    'room.waiting': 'The exhibits in this room are waiting to come back.',
    'room.other': 'Find the other memories',

    // Exhibit page
    'exhibit.docTitle': 'Exhibit',
    'exhibit.backHome': 'Back to home',
    'exhibit.backRoom': 'Back to the room',
    'exhibit.zoomAria': 'Enlarge the image of {name}',
    'exhibit.year': 'Year {year}',
    'exhibit.clickHint': 'Click the image to take a closer look.',
    'exhibit.imageDescription': 'Detailed image description',
    'exhibit.fragmentLabel': 'Recovered fragment',
    'exhibit.story': 'The story',
    'exhibit.impact': 'Impact',
    'exhibit.fiche': 'Record',
    'exhibit.yearLabel': 'Year',
    'exhibit.roomLabel': 'Room',
    'exhibit.inventor': 'Inventor',
    'exhibit.saved': 'Saved in my scrapbook · {date}',
    'exhibit.remember': 'I remember this object',
    'exhibit.siblingsAria': 'Neighbouring exhibits in the room',
    'exhibit.prev': 'Previous',
    'exhibit.next': 'Next',
    'exhibit.lightboxAria': 'Enlarged image: {name}',
    'exhibit.close': 'Close',

    // List page (/salles)
    'list.docTitle': 'All rooms — list view',
    'list.back': 'Back to home',
    'list.h1': 'The museum, room by room',
    'list.lead': 'The complete list of the 6 rooms and their {exhibits}. A simple alternative to the interactive map.',

    // Guided tour (/tour)
    'tour.docTitle': 'Guided tour — 2006 to 2046',
    'tour.back': 'Back to home',
    'tour.empty': 'No exhibits to visit right now.',
    'tour.aria': 'Chronological guided tour. Use the left and right arrow keys to navigate.',
    'tour.year': 'Year {year}',
    'tour.fiche': 'See the exhibit record',
    'tour.prev': 'Previous exhibit',
    'tour.next': 'Next exhibit',
    'tour.progress': 'Tour progress',

    // Memory tours page (/parcours)
    'tours.title': 'Memory tours',
    'tours.start': 'Start',
    'tours.ordering': 'Why this order?',
    'tours.stop': 'Stop',
    'tours.of': 'of',
    'tours.previous': 'Previous',
    'tours.next': 'Next',
    'tours.finish': 'Finish the tour',
    'tours.exit': 'Back to tours',
    'tours.detail': 'Read the milestone',
    'tours.completed': 'Tour complete. We keep these traces with you.',
    'tours.missing': 'This milestone is missing from the archives.',

    // Carnet (scrapbook)
    'carnet.docTitle': 'The scrapbook — museum memories',
    'carnet.back': 'Back to the museum',
    'carnet.eyebrow': 'A small personal archive',
    'carnet.h1': 'My scrapbook',
    'carnet.h1Shared': 'A shared scrapbook',
    'carnet.lead':
      'The objects you remember, gathered like notes pinned down in a hurry, before the mist takes them back.',
    'carnet.noteShared': 'This scrapbook gathers {saved} out of {total}.',
    'carnet.noteOwn': 'You have saved {saved} out of {total}.',
    'carnet.nounOne': 'memory',
    'carnet.nounOther': 'memories',
    'carnet.authorsNote': 'The memories in this scrapbook remain those of its author.',
    'carnet.findMine': 'Find my scrapbook',
    'carnet.share': 'Share my scrapbook',
    'carnet.print': 'Print my scrapbook',
    'carnet.linkLabel': 'Scrapbook link',
    'carnet.copyHint': 'Copy the link below to pass these memories on.',
    'carnet.copied': 'Link copied. These memories can now travel.',
    'carnet.emptyTitle': 'Your scrapbook is waiting for its first memory.',
    'carnet.emptyText':
      'Does an object remind you of someone, a place, a gesture? Open its record and say “I remember this object”. It will find its place here.',
    'carnet.emptyCta': 'Find the museum’s exhibits',
    'carnet.savedOn': 'Saved on {date}',
    'carnet.passed': 'Memory passed on',

    // Roue du Temps
    'roue.docTitle': 'The Wheel of Time',
    'roue.back': 'Back to home',
    'roue.lead':
      'A spin of the wheel brings a museum year back to life and earns memory tokens. The Curator comments on every stop.',
    'roue.wheelAria': 'The Wheel of Time, twelve segments, one museum room per colour',
    'roue.stageAria': 'The wheel',
    'roue.spin': 'Spin the wheel',
    'roue.spinning': 'The wheel is spinning…',
    'roue.limit':
      'The wheel is out of breath: the hourly limit has been reached (20 spins per hour). Come back in an hour — the museum’s memory will wait for you.',
    'roue.hudAria': 'Token counter',
    'roue.tokens': 'Tokens',
    'roue.mise': 'Stake',
    'roue.budget': '{budget} left',
    'roue.budgetDefault': '20 left',
    'roue.streak': 'Streak',
    'roue.year': 'Year {year}',
    'roue.tokensWon': '+{tokens} tokens',
    'roue.allInSum': ' — All in: +{sum} tokens',
    'roue.curator': 'The Curator comments',
    'roue.degraded': 'Degraded mode: fallback answer',
    'roue.error': 'The wheel did not respond.',

    // Plan / expedition map
    'plan.docTitle': 'Expedition map',
    'plan.eyebrow': 'Expedition chart · 2006—2046',
    'plan.h1': 'Six rooms to explore.',
    'plan.intro':
      'Follow the trails from the entrance. Each island hides a part of what we have achieved, and what we may lose.',
    'plan.mapAria': 'Map of the six rooms',
    'plan.roomAria': 'Room {number} · {name} · {count} objects',
    'plan.roomKicker': 'ROOM',
    'plan.objects': 'objects',
    'plan.entrance': 'ENTRANCE',
    'plan.chart': 'CHART OF THE MUSEUM',
    'plan.floorAria': 'Floor plan, use the arrow keys to move your marker between rooms',
    'plan.drawingAria': 'Six rooms in two rows, connected by fixed passages',
    'plan.drawingTitle': 'The museum, seen from above',
    'plan.entry': 'Entrance',
    'plan.kept': 'Passage kept',
    'plan.discover': 'To discover',
    'plan.youAre': 'You are here',
    'plan.visit': 'Visit this room',
    'plan.hall': 'The entrance hall',
    'plan.hallText': 'All six rooms are open. Choose a first passage: the museum remembers your footsteps.',
    'plan.listLink': 'Browse the list of rooms',
    'plan.move': 'Move the marker',
    'plan.left': 'Left',
    'plan.forward': 'Forward',
    'plan.backward': 'Back',
    'plan.right': 'Right',
    'plan.statusRoom': 'You are in room {name}.',
    'plan.statusHall': 'You are in the entrance hall.',
    'plan.progress': '{count} rooms visited out of 6.',

    // History page
    'history.title': 'A history to preserve',
    'history.intro':
      'Documented traces from 2006 to 2026, followed by futures this museum would imagine up to 2046. We keep the boundary visible.',
    'history.room': 'Room',
    'history.all': 'All rooms',
    'history.kind': 'Type of narrative',
    'history.both': 'History and projections',
    'history.documented': 'Documented history',
    'history.projection': 'Projection',
    'history.search': 'Search history',
    'history.strip': 'Timeline from 2006 to 2046',
    'history.results': 'documents',
    'history.detail': 'Read this milestone',
    'history.explore': 'Continue your visit',
    'history.tours': 'Tours',
    'history.quiz': 'Quiz',
    'history.glossary': 'Glossary',
    'history.voices': 'Voices',
    'history.chapters': 'Chapters',
    'history.year': 'Year',

    // Chapter page
    'chapter.title': 'Chapter',
    'chapter.missing': 'Chapter not found',
    'chapter.missingText': 'This chapter is missing from our archives.',
    'chapter.editorial': 'Editorial quote',
    'chapter.step': 'Step',
    'chapter.of': 'of',
    'chapter.previousStep': 'Previous step',
    'chapter.nextStep': 'Next step',
    'chapter.milestone': 'Read the milestone',
    'chapter.previous': 'Previous chapter',
    'chapter.next': 'Next chapter',
    'chapter.navigation': 'Chapter navigation',

    // Milestone page
    'milestone.title': 'Milestone',
    'milestone.missing': 'Milestone not found',
    'milestone.missingText':
      'This memory is missing from our archives. Find other milestones in the museum’s history.',
    'milestone.verified': 'Sources checked on',
    'milestone.editorial': 'Editorial note',

    // Quiz
    'quiz.title': 'What the traces teach us',
    'quiz.question': 'Question',
    'quiz.of': 'of',
    'quiz.true': 'True',
    'quiz.false': 'False',
    'quiz.insufficient': 'The information does not allow a conclusion',
    'quiz.unknown': 'I do not know',
    'quiz.validate': 'Check answer',
    'quiz.next': 'Next question',
    'quiz.finish': 'See the result',
    'quiz.score': 'Score',
    'quiz.correct': 'Correct answer.',
    'quiz.incorrect': 'That is not the expected answer.',
    'quiz.answer': 'Expected answer',
    'quiz.final': 'The quiz is complete',
    'quiz.restart': 'Start again',
    'quiz.detail': 'Read the milestone again',
    'quiz.help':
      'Choose an answer. “The information does not allow a conclusion” and “I do not know” earn no point.',

    // Glossary
    'glossary.title': 'Words from the archives',
    'glossary.search': 'Search for a term or definition',
    'glossary.alphabet': 'Alphabetical index from A to Z',
    'glossary.terms': 'terms',
    'glossary.detail': 'Read the related milestone',

    // Voices
    'voices.title': 'The voices we imagine',
    'voices.banner': 'Fictional texts: none of these voices belongs to a real person',
    'voices.fiction': 'Fiction',

    // Shared UI
    'ui.loading': 'Loading…',
    'ui.error': 'This page could not be loaded.',
    'ui.retry': 'Try again',
    'ui.oneExhibit': '1 exhibit',
    'ui.exhibits': '{count} exhibits',

    // Voice guide
    'voice.unavailable': 'Voice reading is not available in this browser. The text remains below.',
    'voice.aria': 'Exhibit voice guide',
    'voice.play': 'Play',
    'voice.pause': 'Pause',
    'voice.stop': 'Stop',
    'voice.speed': 'Reading speed',
    'voice.voice': 'Voice:',
    'voice.stopped': 'Stopped',
    'voice.playing': 'Reading…',
    'voice.done': 'Finished reading',
    'voice.paused': 'Paused',
    'voice.stoppedError': 'The reading stopped.',
    'voice.notSupported': 'Voice reading is not available in this browser.',
  },
}

// Read a dotted key from a flat dictionary (keys are literal, e.g. 'nav.rooms').
function at(dict, key) {
  const value = dict?.[key]
  return typeof value === 'string' ? value : undefined
}

function format(template, vars) {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    vars[name] !== undefined ? String(vars[name]) : match
  )
}

// Translate a dotted key into `language`; falls back to the French text and
// never renders a raw key (returns '' only when even fr is missing).
export function translate(language, key, vars) {
  const text = at(language === 'en' ? MESSAGES.en : MESSAGES.fr, key) ?? at(MESSAGES.fr, key)
  return typeof text === 'string' ? format(text, vars) : ''
}

// Non-hook flavour: reads the current language at call time. Safe inside any
// component that already subscribes to useLanguage()/useT().
export function t(key, vars) {
  return translate(getLanguage(), key, vars)
}

// Hook flavour: re-renders the component when the language changes.
export function useT() {
  const language = useLanguage()
  return useCallback((key, vars) => translate(language, key, vars), [language])
}
