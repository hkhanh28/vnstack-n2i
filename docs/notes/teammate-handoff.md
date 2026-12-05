# Intégration du catalogue — Eddie

## Visuels et données

- Dans `ExhibitVisual.jsx`, charger `${import.meta.env.BASE_URL}exhibits/${exhibit.id}.webp`. Les fichiers sont servis par Vite, et le composant peut conserver son repli visuel. Le champ API `image` garde la valeur du contrat actuel.
- Les couvertures sont sous `rooms/<room-id>.webp` et le hall sous `hero.webp`, avec le même préfixe Vite. Conserver le chargement différé et des dimensions connues pour les vignettes.
- `frontend/public/exhibits/alts.json` existe aussi sur le main distant. Au rapprochement, utiliser les descriptions de cette série d’illustrations et conserver les autres changements distants.
- `backend/data/narration.json` expose les mêmes clés dans `fr` et `en`. `tour.json` fournit dix arrêts datés avec `narration_fr` et `narration_en`. Pour les panneaux de brouillard, afficher `exhibit.fragment` après localisation.
- `frontend/public/i18n/{fr,en}.json` fournit les textes de navigation et d’interface. Les variables à remplacer sont entourées d’accolades.

## Modules à appeler depuis le backend

Depuis `main.py` dans le dossier `backend`, utiliser les imports ci-dessous. `catalogue` désigne la liste des expositions du store.

| Import | Signature et appel d’exemple |
| --- | --- |
| `from i18n import pick_language, localize` | `pick_language(accept_language_header, explicit_lang=None)`. `localize(obj, lang)`. Exemple `localize(exhibit, pick_language(request.headers.get("Accept-Language"), lang))`. |
| `from search import normalize, search, suggest` | `normalize(text)`. `search(query, exhibits, lang="fr", room=None, limit=20)`. `suggest(prefix, exhibits, limit=8)`. Exemple `search("2030-2035", catalogue, room="energy")`. Pour une requête sans texte, garder la réponse de listing actuelle. |
| `from recommend import related` | `related(exhibit_id, exhibits, limit=3)`. Exemple `related("solar-skin", catalogue)`, qui renvoie des objets `{exhibit_id, reason}`. |
| `from timeline import build_timeline, decade_buckets` | `build_timeline(exhibits)` et `decade_buckets(exhibits)`. Exemple `build_timeline(catalogue)["gaps"]` pour afficher les années perdues. |
| `from exports import to_csv, to_markdown, to_rss, to_sitemap, to_json_ld, to_ics` | `to_csv(exhibits)`, `to_markdown(exhibits, rooms=())`, `to_rss(exhibits, site_url)`, `to_sitemap(exhibits, rooms, site_url)`, `to_json_ld(exhibit, site_url)` et `to_ics(exhibits)`. Exemple `to_rss(catalogue, "https://vnstack-n2i.vercel.app")`. Le sitemap publie l’URL racine puisque les fiches sont des routes à fragment. |
| `from glossary import annotate` | `annotate(text, glossary)`. Exemple `annotate(exhibit["story"], glossary_data)`, à rendre sous forme de texte avec infobulles pour les segments où `term` contient un identifiant. |
| `from validate_data import validate_data` | `validate_data(data_dir=..., public_dir=...)`. Exemple `errors, warnings = validate_data()`. Le test de données l’exécute dans le workflow pytest existant. |
| `from wheel_logic import spin` | `spin(session_id, exhibits, rng=random)`. Exemple `spin("jury-cgi", catalogue)`. Traduire `ValueError("spin limit reached")` en HTTP 429. Le total est en mémoire dans le processus qui sert la roue. Raccorder le total à la collection si les deux écrans doivent afficher le même solde. |
| `from quiz_logic import next_question, check_answer` | `next_question(rng, asked_ids=(), lang="fr")` et `check_answer(id, answer, lang="fr")`. Exemple `next_question(random, ("q1",), lang="en")`. Traiter `None` quand toutes les questions ont été posées et `KeyError` quand l’identifiant est inconnu. |

En mode dégradé, charger `backend/data/fallback_answers.json`. Les clés `degraded_notice`, `no_match`, `rooms` et `faq` fournissent les textes en français et en anglais.

## Points jury

La [checklist](jury-checklist-2026-12-03.md) classe les points à traiter et indique les références officielles. L’[audit Vercel](a11y-audit-2026-12-03.md) reproduit le lien d’évitement qui ouvre une 404 et le décalage d’affichage de l’accueil sur ordinateur.
