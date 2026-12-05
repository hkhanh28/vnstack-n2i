# Accessibilité et performance du musée

État au 5 décembre 2026. Les mesures portent sur le build de production (`vite build`, servi par `vite preview`) et l’API lancée en local. Les chiffres en ligne dépendent en plus du réseau et du réveil de Render. Le premier audit, fait le 3 décembre sur Vercel, est archivé dans [`notes/a11y-audit-2026-12-03.md`](notes/a11y-audit-2026-12-03.md). Les défauts qu’il relevait sont corrigés : le lien d’évitement et le décalage d’affichage de l’accueil.

## Contrôle automatique (axe-core 4.14)

Un script Playwright ouvre chaque page, lance axe-core et relève les erreurs de console, les requêtes en échec, le débordement horizontal, les clés de traduction brutes et les images cassées.

| Périmètre | Résultat |
| --- | --- |
| 123 pages : 16 pages fixes, 6 salles, 5 chapitres, 60 jalons et 36 objets. Chacune en français et en anglais, sur ordinateur (1280 px) et sur iPhone 13. | 0 violation, 0 erreur de console, 0 débordement |
| 43 pages en largeur 320 px, en thème sombre, en mode enfant avec tous les objets restaurés, et avec le mouvement réduit | 0 violation, 0 débordement |
| Un clic sur chaque bouton et chaque lien interactif de 19 pages, dans les deux langues et sur les deux écrans | 0 erreur JavaScript |

Les photos de Wikimedia Commons ne sont pas joignables depuis la machine de test. Le script les remplace par une image neutre.

## Clavier

- Au premier chargement, le premier Tab atteint « Aller au contenu principal ». Entrée place le focus sur `main` sans changer de page.
- Après un changement de page, le focus va sur `main`, et le lecteur d’écran annonce la nouvelle page.
- Les 60 premiers arrêts de tabulation de 9 pages ont tous un contour de focus visible.
- Le guide (chat) garde le focus dans sa fenêtre. Échap la ferme et rend le focus au bouton qui l’a ouverte. La visionneuse d’image fait de même (test `lightbox.test.jsx`).

## Lighthouse 12.8

Les scores sont donnés dans l’ordre performance / accessibilité / bonnes pratiques / SEO. Le profil mobile simule un téléphone moyen en 4G lente.

| Page | Mobile | Ordinateur |
| --- | --- | --- |
| Accueil | 95 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Salles | 97 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Salle Énergie | 88 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Objet Solar Skin | 96 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Plan | 98 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Roue | 97 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Histoire | 100 / 100 / 96 / 100 | 100 / 100 / 96 / 100 |
| Jalon iPhone 2007 | 97 / 100 / 96 / 100 | 100 / 100 / 96 / 100 |
| Histoires pour enfants | 98 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Comment ça marche | 98 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

Les 96 en bonnes pratiques viennent des photos Wikimedia bloquées sur la machine de test, signalées en console. Le décalage d’affichage (CLS) reste sous 0,02 sur toutes ces pages. Il atteignait 0,75 avant le 5 décembre.

## Ce qui reste à vérifier par une personne

- Une visite complète avec un vrai lecteur d’écran (NVDA ou VoiceOver). Les noms accessibles ont été contrôlés par axe et par les tests, pas à l’oreille.
- Le zoom du navigateur à 200 % et 400 %. La largeur de 320 px est couverte, ce qui correspond à 400 % sur un écran de 1280 px.
