# Accessibilité et performance du musée

Vérification du 3 décembre 2026 sur la [version Vercel](https://vnstack-n2i.vercel.app/). Le contrôle manuel couvre des interactions au clavier et les noms accessibles dans Edge. Le score automatique concerne seulement l’accueil publié.

| Page | Observation | Critère | Sévérité | Correction suggérée |
| --- | --- | --- | --- | --- |
| Accueil et navigation commune | Le premier Tab atteint « Aller au contenu principal ». Entrée ouvre `/#main` et affiche « Page introuvable ». | [WCAG 2.4.1 Contourner des blocs](https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html) | Élevée | Donner `tabIndex={-1}` à `main` et basculer le focus sur cet élément sans changer le hash du routeur. Vérifier également l’accès depuis une salle. |
| Salle Énergie | Espace fait passer « Découvrir : Solar Skin » à l’état coché. Le nom accessible de l’image de remplacement annonce une photographie avant qu’une illustration correspondante soit disponible. | [WCAG 1.1.1 Contenu non textuel](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html) | Moyenne | Utiliser le nom de l’objet pour le visuel de remplacement et le texte d’`alts.json` pour l’illustration chargée. |
| Accueil | Lighthouse attribue le principal décalage sur ordinateur à la zone `main#main`. | Performance, CLS | Moyenne | Réserver la hauteur des sections et de la carte pendant le chargement. Relancer Lighthouse après déploiement. |
| Ensemble du site | Les raccourcis clavier ont laissé la largeur CSS et le facteur d’échelle identiques. Le rendu à 200 % reste à vérifier dans le navigateur. | [WCAG 1.4.4 Redimensionnement du texte](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) | À vérifier | Passer à un zoom navigateur de 200 % et parcourir l’accueil, une salle, une fiche, la visite et le chat. |
| Ensemble du site | Les noms et les états de plusieurs contrôles ont été inspectés dans l’arbre d’accessibilité d’Edge. Test avec lecteur d’écran dédié à faire. | [WCAG 4.1.2 Nom, rôle et valeur](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) | À vérifier | Vérifier les changements de route, l’annonce d’un objet révélé et la réponse du chat avec NVDA ou Narrateur. |

## Lighthouse sur l’accueil

| Profil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile, Moto G Power / 4G lente | 99 | 100 | 100 | 100 | 2,0 s | 0 |
| Ordinateur | 77 | 100 | 100 | 100 | 0,5 s | 0,669 |

Mesure de laboratoire, Lighthouse 13.6.0, le 3 décembre vers 20 h 00 à Paris. [Rapport PageSpeed Insights](https://pagespeed.web.dev/analysis/https-vnstack-n2i-vercel-app/qsqarwmhtphm03b7ndxcvy?form_factor=mobile)
