# VNStack — dossier de lecture du contenu

Les ressources sont livrées sur `content/autonomous-museum`. Elles sont prêtes à intégrer dans le musée.
Le frontend existant utilise encore son catalogue API. Cette livraison ne modifie ni ses routes ni son interface.

## Ouvrir les collections

| Ressource | Quantité | Fichier |
| --- | ---: | --- |
| Histoire documentée, 2006–2026 | 60 objets | [milestones.json](../../frontend/public/data/milestones.json) |
| Projections conditionnelles, 2027–2046 | 25 objets | [future.json](../../frontend/public/data/future.json) |
| Récits documentaires | 5 chapitres, 10 étapes chacun | [chapters.json](../../frontend/public/data/chapters.json) |
| Définitions sourcées | 40 termes | [glossaire.json](../../frontend/public/data/glossaire.json) |
| Voix littéraires signalées comme fictives | 12 textes | [temoignages.json](../../frontend/public/data/temoignages.json) |
| Parcours avec justification de l'ordre | 3 visites de 8 arrêts | [parcours.json](../../frontend/public/data/parcours.json) |
| Quiz avec réponse expliquée | 20 questions | [quiz.json](../../frontend/public/data/quiz.json) |
| Illustrations et droits documentés | 39 images | [images.json](../../frontend/public/data/images.json) |

Le [manifeste](../../frontend/public/data/manifest.json) donne les fichiers, leurs effectifs et les limites de cette livraison.
Le [rapport de liens](../../frontend/public/data/source-audit.json) conserve les réponses réseau, y compris les blocages des éditeurs.

## Trois comparaisons à examiner

1. `ligo-signal-2015` et `ligo-announcement-2016` séparent la mesure de sa publication. Le chapitre « Voir l'invisible » conserve cet intervalle.
2. `falcon-landing-2015` et `booster-reflight-2017` distinguent récupérer un étage et le faire voler de nouveau.
3. `fusion-ignition-2022` distingue le bilan de la cible du bilan énergétique de toute l'installation.

La fiche `solar-cost-2019` précise également le périmètre du coût étudié. Elle ne transforme pas ce chiffre en baisse des factures domestiques.
La fiche `genome-cost-2015` distingue produire une séquence brouillon et financer une interprétation médicale complète.

## Lire l'histoire et les projections

Chaque objet historique possède des sources et une date de vérification. La couverture historique s'arrête aux événements vérifiés avant le 4 décembre 2026.
Les objets futurs portent `kind: projection`, `verified: false` et le libellé « Projection — ce musée imagine ».
Ils gardent `image: null` et `image_lost: true`. Le conditionnel doit rester visible dans leur rendu.
Les voix de `temoignages.json` sont des compositions littéraires. Elles ne sont pas attribuées à des personnes réelles.
Les citations mises en avant dans les chapitres sont explicitement éditoriales.

## Registres disponibles

Chaque objet propose les textes français et anglais, une version pour enfants et un texte français simplifié.
Les champs `audio` et `audio_en` contiennent des scripts, sans enregistrement sonore livré.
Leur durée est estimée entre 35 et 45 secondes, à 120 mots par minute en français et 135 en anglais.
Les descriptions longues précisent les éléments visibles, plutôt que leur signification scientifique.
Les textes simplifiés n'ont pas été évalués par les lecteurs concernés. Aucune certification FALC n'est revendiquée.

## Afficher les images avec leurs preuves

Chaque image conserve son auteur, sa licence, le lien vers cette licence et sa page source.
Le crédit et la légende doivent accompagner le visuel. Une image de contexte ne doit pas devenir une photographie de l'événement décrit.
Les maquettes de Vikram et Pragyan restent des maquettes. Le portrait d'Artemis II reste un portrait préparatoire.
L'animation d'Ingenuity demande une commande d'arrêt ou une alternative fixe avant son intégration.
Les schémas transparents doivent rester lisibles sur un fond adapté. `recommended_background` indique un fond blanc pour le schéma rétinien.

## Intégration à réaliser dans une autre modification

Le code React actuel ne lit pas `/data/manifest.json`. Aucun nouvel objet ne possède encore de route de visite dans cette interface.
Ne pas transformer les identifiants en liens `#/exhibit/...` avant d'avoir relié leur source de données.
Un adaptateur devra distinguer le catalogue API existant de ces ressources éditoriales.
Le champ `image` de ces ressources est un objet documentaire. Le contrat API existant utilise un autre format.
Les libellés de projection, les sources et les crédits doivent être rendus avec le contenu.
Cette intégration n'est pas réalisée ici, conformément à l'interdiction de modifier `frontend/src/`, `backend/` et `API.md`.

## Vérifications exécutées

Depuis la racine du dépôt :

```powershell
python validate_data.py
```

Le contrôle complet vérifie les effectifs, les champs, les références croisées, les licences déclarées, les phrases et les durées estimées.
Il refuse aussi les clés JSON dupliquées et les fichiers incomplets. Des essais négatifs ont vérifié ces refus.

Le frontend a été construit avec Vite à partir de ses dépendances déclarées. `package.json` et `package-lock.json` sont inchangés.
Une prévisualisation production a servi les neuf ressources principales avec HTTP 200. Les tableaux contenaient les effectifs attendus.
Un test isolé sous Edge a confirmé le défaut du lien d'évitement décrit dans le [rapport d'accessibilité](a11y-report.md).
Le contrôle réseau est distinct du contrôle de structure. Une réponse 403 ou 429 ne prouve pas qu'une source a disparu.

Le [journal](PROGRESS.md) conserve les unités terminées, les décisions et les limites rencontrées.
