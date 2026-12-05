# Checklist des jurys — VNStack

État comparé au dépôt local et au site officiel le 3 décembre 2026. Pour les dépôts, vérifier l’espace équipe connecté. Les pages publiques ne confirment pas les champs ni les échéances propres à chaque défi.

## Sujet national

| Exigence ou critère | État VNStack | À vérifier ou à livrer | Source |
| --- | --- | --- | --- |
| Musée virtuel 2006–2046, salles, visite guidée et accès pour tous | Six salles et 36 fiches dans le catalogue local | Visite complète, intégration de la restauration et accessibilité à confirmer. Barème national détaillé non vérifié. | [Sujet officiel](https://www.nuitdelinfo.com/materiel_communication/2026/sujets/LaNuitDeLInfo2026-Sujet-1-Musee-2026.pdf) |
| Horaires officiels de la Nuit | 3 décembre à 16 h 39 au 4 décembre à 8 h 01, heure de Paris | Heure exacte de clôture des dépôts, modalités et lot du sujet national non vérifiés. | [Officiel](https://www.nuitdelinfo.com/) |

## IA qu’à demander

| Exigence ou critère | État VNStack | À vérifier ou à livrer | Source |
| --- | --- | --- | --- |
| Serveur MCP relié au musée, trois outils utiles au minimum, descriptions claires, README de connexion | Contrat de cinq outils dans API.md et présence d’un module MCP | Vérifier une session complète depuis un client, y compris une action, et les instructions de configuration. | [Officiel](https://www.nuitdelinfo.com/defis/01a21d6c-59ac-7989-829e-9b1e89e6bf0b) |
| Critères de jugement | Intégration, utilité, sécurité et qualité de démonstration | Tester les entrées, documenter trois exemples. Le transport HTTP est un bonus. | [Officiel](https://www.nuitdelinfo.com/defis/01a21d6c-59ac-7989-829e-9b1e89e6bf0b) |
| Lot et dépôt | 600 € en carte cadeau Fnac partagés par l’équipe gagnante | Échéance et champs exacts du dépôt non vérifiés. | [Officiel](https://www.nuitdelinfo.com/defis/01a21d6c-59ac-7989-829e-9b1e89e6bf0b) |

## curl-moi ça

| Exigence ou critère | État VNStack | À vérifier ou à livrer | Source |
| --- | --- | --- | --- |
| URL de production unique, page Web au navigateur et texte UTF-8 de 80 colonnes à curl sur / | Négociation sur la racine du backend dans main.py | Tester l’URL soumise avec la commande officielle et un navigateur. En production, la séparation frontend/backend peut faire échouer le critère éliminatoire. | [Officiel](https://www.nuitdelinfo.com/defis/01a22bfb-7700-71ba-8812-1cc70aa7f82b) |
| Trois écrans texte, action qui change l’état visible sur le Web et dans le terminal, présentation soignée | Catalogue backend disponible en JSON, module texte local | Brancher trois écrans texte et une action partagée. Vérifier les réponses sous dix secondes et sans connexion obligatoire. | [Officiel](https://www.nuitdelinfo.com/defis/01a22bfb-7700-71ba-8812-1cc70aa7f82b) |
| Barème et lots | Racine éliminatoire, puis 6 points chacun pour parcours, interaction et présentation, et 2 pour le lien au sujet. Cartes Amazon de 100 €, 50 € et 25 €. | Maintenir en ligne jusqu’au 11 décembre. Échéance et champs du dépôt non vérifiés. | [Officiel](https://www.nuitdelinfo.com/defis/01a22bfb-7700-71ba-8812-1cc70aa7f82b) |

## Développez façon TPS

| Exigence ou critère | État VNStack | À vérifier ou à livrer | Source |
| --- | --- | --- | --- |
| Dépôt public, workflow Toyota conforme, empreinte d’inscription, SonarCloud et protection de main | Dépôt actuellement privé. La CI générique a réussi sur c565d58. | Le propriétaire doit confirmer la publication après vérification des secrets, installer le workflow officiel, ajouter SONAR_TOKEN et rendre le Quality Gate bloquant. | [Officiel](https://www.nuitdelinfo.com/defis/01a22d66-47a5-78af-bc8f-61b1e59273e3) |
| 20 commits minimum et rapport de couverture. Évaluation de la régularité, de la qualité et de l’amélioration. | Tests backend dans le dépôt et pipeline de build frontend | Vérifier le compteur de commits produits pendant la Nuit et publier le rapport de couverture attendu. | [Officiel](https://www.nuitdelinfo.com/defis/01a22d66-47a5-78af-bc8f-61b1e59273e3) |
| Lots et dépôt | P1 carte Amazon 50 € par membre, veste, mentorat, visite si possible et goodies. P2 mentorat, visite si possible et goodies. P3 goodies. | Échéance et champs du dépôt non vérifiés. | [Officiel](https://www.nuitdelinfo.com/defis/01a22d66-47a5-78af-bc8f-61b1e59273e3) |

## All in sur l’expérience utilisateur

| Exigence ou critère | État VNStack | À vérifier ou à livrer | Source |
| --- | --- | --- | --- |
| Mécanique de casino intégrée et pertinente, composante IA utile, aucun argent réel | Roue de découverte prévue dans le contrat API | Relier le tirage à une fiche du musée, puis faire proposer au conservateur un lien personnalisé vers une autre pièce. Vérifier le parcours complet. | [Officiel](https://www.nuitdelinfo.com/defis/01a231bc-3fea-7c6d-a36e-69908c2c7d69) |
| Critères et lots | Pertinence, intégration, mécanique, IA, UX et qualité technique. Bonus pour références et démo exécutable. Cartes Amazon de 500 €, 200 € et 100 €. | Tester la démo en ligne, le clavier et le mobile. Échéance et champs du dépôt non vérifiés. | [Officiel](https://www.nuitdelinfo.com/defis/01a231bc-3fea-7c6d-a36e-69908c2c7d69) |

## Copilote Responsable

| Exigence ou critère | État VNStack | À vérifier ou à livrer | Source |
| --- | --- | --- | --- |
| Besoin précis présenté à l’accueil, incertitude exprimée, clés côté serveur et continuité sans IA | Bouton du guide observable sur Vercel. Mode dégradé implémenté dans main distant et documenté. | Forcer l’indisponibilité du fournisseur et vérifier la réponse avant la démo. | [Officiel](https://www.nuitdelinfo.com/defis/01a22be8-cb06-7c0e-a2a6-21f08d9522e8) |
| Clavier et lecteur d’écran, page de transparence, trois requêtes dont un piège | Page de transparence publiée, trois requêtes dans le README distant. | Confirmer le modèle configuré et le nombre d’appels par demande. Tester le chat au clavier et avec un lecteur d’écran. | [Officiel](https://www.nuitdelinfo.com/defis/01a22be8-cb06-7c0e-a2a6-21f08d9522e8) |
| Lots et dépôt | Certification Microsoft Data Fundamentals pour une équipe de six personnes maximum | Barème pondéré, échéance et champs du dépôt non vérifiés. | [Officiel](https://www.nuitdelinfo.com/defis/01a22be8-cb06-7c0e-a2a6-21f08d9522e8) |

## Priorités à transmettre à Eddie

1. Tester en premier l’URL racine publique avec la commande officielle. C’est éliminatoire et le test prend quelques minutes. [Officiel](https://www.nuitdelinfo.com/defis/01a22bfb-7700-71ba-8812-1cc70aa7f82b)
2. Ajouter la transparence et les trois requêtes de démonstration du conservateur. Vérifier ensuite une panne simulée. [Officiel](https://www.nuitdelinfo.com/defis/01a22be8-cb06-7c0e-a2a6-21f08d9522e8)
3. Relier la roue au conservateur et à une fiche découverte. L’IA est explicitement requise par CGI. [Officiel](https://www.nuitdelinfo.com/defis/01a231bc-3fea-7c6d-a36e-69908c2c7d69)
4. Vérifier les trois outils MCP depuis un vrai client et faire une démonstration d’écriture dans la collection. [Officiel](https://www.nuitdelinfo.com/defis/01a21d6c-59ac-7989-829e-9b1e89e6bf0b)
5. Faire prendre en charge les prérequis Toyota par le propriétaire maintenant. Le dépôt privé et le Quality Gate sont bloquants. [Officiel](https://www.nuitdelinfo.com/defis/01a22d66-47a5-78af-bc8f-61b1e59273e3)
