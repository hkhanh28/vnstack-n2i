# Accessibilité — périmètre et constats

Vérification locale du 4 décembre 2026, sur la branche `content/autonomous-museum`.
Ce rapport distingue les données produites, la lecture du code existant et un contrôle clavier automatisé sous Edge.
Il ne constitue pas un audit complet de conformité.

## Contrôle clavier observé

Le test ouvre la prévisualisation production, après avoir marqué l'introduction comme déjà vue.
Il utilise la préférence de réduction des mouvements.

| Action | Résultat observé | Conséquence |
| --- | --- | --- |
| Ouvrir l'accueil | Titre du musée, `lang="fr"`, un élément `main` | Les premiers repères structurels sont présents. |
| Appuyer sur Tab | Le focus atteint « Aller au contenu principal ». | Le lien d'évitement est accessible au clavier. |
| Appuyer sur Entrée | L'URL devient `/#main`, puis le titre devient « Page introuvable ». | Le lien change la route au lieu d'amener le focus au contenu. |
| Examiner le focus après activation | L'élément actif est `BODY`. | Le visiteur n'arrive pas sur la zone principale. |

Le défaut est confirmé dans ce test. Il correspond à `href="#main"` sous un routeur utilisant déjà le fragment d'URL.
Le lien se trouve dans [App.jsx](../../frontend/src/App.jsx#L19). La zone `main` ne reçoit pas de gestion de focus associée.
Une correction devra déplacer le focus sans changer la route. Elle devra ensuite être vérifiée depuis plusieurs pages.
Le code n'est pas modifié dans cette livraison, dont le périmètre exclut `frontend/src/`.

## Éléments relevés dans le code

| Élément | Observation statique | Vérification encore nécessaire |
| --- | --- | --- |
| Langue et structure | `index.html` déclare le français. L'application contient une navigation nommée et une zone principale. | Contrôler les changements de langue lorsqu'un rendu anglais sera intégré. |
| Focus visible | Les feuilles de style définissent des contours avec `:focus-visible`. | Vérifier le contraste et la visibilité sur chaque arrière-plan. |
| Mouvements réduits | Le code prévoit des variantes réduites pour le décor, les révélations et certains défilements. | Parcourir toutes les pages avec cette préférence activée. |
| Images | `ExhibitVisual` fournit un texte alternatif et un remplacement visuel en cas d'échec. | Le remplacement réutilise le même nom accessible, qui peut encore décrire une photographie absente. |
| Agrandissement | Le code place le focus sur le bouton de fermeture et prévoit Échap. | Tester avec un lecteur d'écran et vérifier l'isolation du contenu derrière la fenêtre. |
| Guide | Le panneau possède un nom, des états d'ouverture et une zone d'annonce polie. | Vérifier les annonces, les erreurs, le retour du focus et les longs échanges. |
| Visite guidée | Les commandes et la progression portent des noms accessibles. | Vérifier les changements d'étape avec NVDA ou Narrateur. |

Ces observations ne prouvent pas que chaque interaction fonctionne. Le contrôle automatisé de cette livraison ne couvre que l'accueil et le lien d'évitement.
Le backend n'a pas été testé de bout en bout avec ces nouveaux contenus. Les ressources éditoriales ne sont pas encore reliées à ses routes.

## Accessibilité des ressources livrées

Les 85 objets disposent de textes pour enfants, de scripts audio et de descriptions longues.
Les objets historiques possèdent des descriptions littérales de leurs illustrations. Les projections décrivent explicitement l'absence de photographie.
Les scripts ne constituent pas une fonction audio déjà disponible. Un lecteur, ses commandes et son comportement au clavier restent à intégrer.
Les durées sont estimées, sans mesure d'une voix enregistrée.

Les textes français simplifiés respectent une limite automatique de quinze mots par phrase.
Ils demandent encore une évaluation par des personnes concernées. Le contrôle automatique ne certifie ni leur compréhension ni une conformité FALC.
Les formulations conditionnelles des projections sont conservées pour éviter de présenter une fiction comme un fait.

Les sources et crédits existent dans les données. Leur accessibilité réelle dépendra de leur affichage dans les futures pages.
Les légendes doivent rester disponibles lorsque les images échouent ou sont désactivées.
L'animation d'Ingenuity ne doit pas démarrer sans possibilité d'arrêt. Une version fixe doit accompagner une préférence de mouvements réduits.
Le schéma rétinien transparent demande un fond clair afin de garder ses éléments lisibles.

## Contrôles non réalisés

La visite complète avec NVDA ou Narrateur, le zoom à 200 % et les contrastes mesurés restent à faire.
Le contrôle mobile, la navigation tactile et la lecture à fort agrandissement restent également à faire.
Aucun score Lighthouse ni taux de conformité n'est annoncé pour cette livraison.

## Refaire les vérifications locales

```powershell
python validate_data.py
cd frontend
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 5187
```

Ouvrir ensuite l'accueil et activer le premier lien avec Tab puis Entrée.
Vérifier le titre affiché et la position du focus après activation.
Après intégration des nouvelles ressources, reprendre les mêmes contrôles pour chaque registre et chaque type d'objet.
