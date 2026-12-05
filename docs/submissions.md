# Textes de rendu VNStack

Textes prêts à coller dans les formulaires de Dépôt pour la Nuit de l'Info 2026.
Chaque section correspond à un défi, avec le texte à coller, les commandes et
URL exactes, et une ligne « Verifie le <date heure>, par: <commande> » indiquant
comment le jury peut reproduire le constat.

Le site est déployé sur https://vnstack-n2i.vercel.app et l'API sur
https://vnstack-api.onrender.com.

---

## MCP — « IA qu'à demander »

**Texte à coller dans le formulaire**

Le Musée des Réussites de l'Humanité expose son catalogue et son guide par le
Model Context Protocol (MCP). Un assistant IA (Claude Desktop, Cursor, client
personnalisé) peut chercher des expositions, lire une fiche, construire la
collection d'un visiteur et interroger le conservateur, exactement comme sur le
site. Exemple à essayer : « quelles expositions parlent d'énergie ? », puis
« ajoute Solar Skin à la collection du visiteur minh-2046 et liste sa
collection ».

**Les 6 outils** (à coller)

1. `search_exhibits(query?, room?)` — cherche dans le catalogue (nom, résumé, histoire, inventeur), filtrable par salle.
2. `get_exhibit(exhibit_id)` — fiche complète d'une exposition (id, nom, année, salle, histoire, inventeur, impact).
3. `list_rooms()` — liste les salles et leur nombre d'expositions.
4. `add_to_collection(session_id, exhibit_id)` — ajoute une exposition à la collection d'un visiteur (écriture, idempotent).
5. `get_collection(session_id)` — lit la collection d'un visiteur.
6. `ask_curator(question)` — question au conservateur (même IA et même mode dégradé que le site).

**3 prompts de démonstration**

- « Quelles expositions parlent d'énergie ? »
- « Ajoute Solar Skin à la collection du visiteur minh-2046, puis liste sa collection. »
- « Demande au guide ce que fait la nappe des recettes. »

**Configuration stdio (Claude Desktop)** — à coller dans `claude_desktop_config.json`

```json
{
  "mcpServers": {
    "musee": {
      "command": "python",
      "args": ["mcp_server.py"],
      "cwd": "/chemin/absolu/vnstack-n2i/backend"
    }
  }
}
```

**Endpoint HTTP (jeton Bearer exigé)**

```sh
cd backend
export MCP_TOKEN=<JETON_JURY>      # exigé : sans lui, le serveur refuse de démarrer
python mcp_server.py --http --port 8765
```

Chaque requête doit porter l'en-tête `Authorization: Bearer <JETON_JURY>` sur
`http://127.0.0.1:8765/mcp`. Limite de débit 30 requêtes/min par client, taille
maximale 1 Mio ; aucune erreur ne fuit (chemin, pile, valeur d'environnement).

Détail complet, exemples de résultats et configuration client dans
[docs/MCP.md](MCP.md).

**Verifie le 2026-12-05 02:25 (CET), par : `cd backend && python3 -m pytest -q`**
(tous les tests MCP passent au milieu de la suite complète : **268 passed**).

---

## curl-moi ça

**Texte à coller dans le formulaire**

Le musée répond en texte brut, 80 colonnes, UTF-8, sans balise HTML, à tout
client de type `curl`/`wget`/`httpie`. Sur https://vnstack-n2i.vercel.app, le
Edge Middleware détecte le client et sert le plan texte depuis la racine ; un
navigateur voit le site, `curl` voit le musée. Le parcours se fait en trois
commandes, dans l'ordre : la racine (plan général), un écran de salle, puis une
action qui change l'état de la mémoire collective.

**Les 3 commandes, dans l'ordre**

```sh
curl -sS https://vnstack-n2i.vercel.app/
curl -sS https://vnstack-n2i.vercel.app/salle/energy
curl -sS -X POST "https://vnstack-n2i.vercel.app/souvenir" -d "expo=solar-skin"
```

**Ce que le jury voit** (constaté le 2026-12-04 06:12 sur l'API du musée, que
l'Edge Middleware relaie tel quel) :

- La première commande sert le plan texte du musée (salles, catalogues, accès).
- La deuxième sert l'écran de la salle Énergie.
- La troisième ravive « Solar Skin » dans la mémoire collective : la réponse
  `Mémoire du musée : N/36` passe de N à N+1 (constaté `1/36` après un envoi).
  L'état se lit aussi en JSON sur `GET /memory` → `{"count": N, "total": 36}`.

Deux formes d'envoi changent l'état, et toutes les deux se voient sur le site :

- `-d "expo=<id>"` ravive une exposition : `Mémoire du musée : N/36` passe à N+1.
- `-d "texte=..."` dépose un souvenir libre : la réponse confirme
  `Souvenirs partagés : N`, et `GET /memory` renvoie
  `{"count": N, "total": 36, "notes": M}`, le champ `notes` étant affiché dans
  l'en-tête du site à côté du compteur collectif.

**Verifie le 2026-12-05 02:25 (CET), par : `curl -sS http://127.0.0.1:8000/salle/energy && curl -sS -X POST http://127.0.0.1:8000/souvenir -d "expo=solar-skin"`**
(API du musée, que l'Edge Middleware relaie telle quelle ; les mêmes commandes
sur https://vnstack-n2i.vercel.app ont été passées lors de la vérification de
mise en ligne du 2026-12-04 à 04:45 CET.)

---

## All in sur l'UX (CGI) — « Un objet, une vie, une trace »

**Texte à envoyer à defiCGI.nuitdelinfo@gmail.com**

Découvrez le Musée des Réussites de l'Humanité et sa **Roue du Temps**, une
expérience de casino fictif pensée pour la découverte. Aucun argent réel,
aucun compte : seulement des jetons de mémoire.

**Où se trouve la fonctionnalité**

Sur le site public, la roue est à https://vnstack-n2i.vercel.app/#/roue (avec
le « # », l'application utilise un routeur par ancre pour les liens profonds).
Elle est aussi annoncée depuis l'accueil du musée.

**Les mécaniques de casino réellement dans le code**

- **Tirage d'une année et d'un objet** : `GET /wheel/spin?session_id=...` tire
  au sort une exposition du catalogue (année 2006–2046) et affiche l'année sur
  un bandeau de machine à sous (SlotReel, trois colonnes de chiffres).
- **Jetons gagnés** : chaque tour rapporte de 0 à 5 jetons, pondérés vers les
  gains faibles.
- **Série et jackpot** : deux tirages consécutifs de la même année → série qui
  grimpe et bannière « Jackpot ! ».
- **Mise et budget** : le compteur de mise et le budget restant (20 tours par
  heure).
- **Mode « All in »** : enchaîne 3 tours d'affilée et cumule les jetons gagnés.
- **Limite de jeu responsable** : 20 tours/heure par session (`GET
  /wheel/spin` renvoie 429 au-delà).
- **Interface de casino** : HUD (Jetons / Mise / Série), bandeau jackpot, carte
  à jouer révélée.

**Intervention de l'IA**

À chaque arrêt de la roue, le Conservateur (modèle
`deepseek/deepseek-v4-flash-0731` via OpenRouter) commente l'objet tiré. Il
reçoit la question construite (« La roue du musée s'arrête sur « NOM » (ANNEE).
Que raconter de cette exposition au visiteur qui vient de gagner des jetons ? »)
avec le catalogue en contexte, et répond en force de conservateur. Si l'IA est
indisponible, la réponse bascule en mode dégradé (mots-clés) et le badge
« Mode dégradé : réponse de secours » l'annonce — la roue ne s'arrête jamais.

**Références de casino présentes dans le code** (vérifié par recherche dans le
code) : roue animée en SVG, bandeau de machine à sous (SlotReel), jackpot,
HUD à compteurs, bouton et cumul « All in », limite de jeu par heure. Aucune
mise d'argent réel, aucune mécanique extérieure.

**Pour la tester** : ouvrez https://vnstack-n2i.vercel.app/#/roue, tournez la
roue, ouvrez la fiche proposée, relancez.

**Verifie le 2026-12-05 02:25 (CET), par : `cd backend && python3 -m pytest -q tests/test_wheel_logic.py`** (les tests du moteur de tirage — jetons, série, jackpot, limite — passent dans la suite complète : **268 passed**).

---

## Copilote Responsable

**Texte à coller dans le formulaire**

Le guide du musée (Copilote) est un assistant IA intégré à `POST /curator/ask`.
Il répond uniquement à partir du catalogue du musée, cache la clé du
fournisseur (jamais transmise au client), plafonne l'usage (300 appels/jour,
10 par minute par IP) et bascule en mode dégradé — une recherche par mots-clés
dans les fiches, annoncée par un badge « Réponse simplifiée (IA indisponible) » —
si l'IA est indisponible. Le site ne s'arrête jamais. Le modèle, ce qui quitte
le navigateur et les limites sont expliqués en français clair sur la page
« Notre méthode » du site.

**Les 3 questions du jury** (les mêmes que dans `frontend/src/juryQuestions.js`),
avec la réponse attendue, affichées sous forme de boutons cliquables sur
https://vnstack-n2i.vercel.app/#/methode et sur l'accueil du site (bloc
« Testez le Copilote : 3 questions pour le jury »). Cliquer ouvre la fenêtre de
chat avec la question déjà envoyée ; la réponse attendue est rappelée en une
ligne pour comparer.

1. **Quel objet permet de cuisiner avec la chaleur du soleil ?** — attendu :
   « Le four du soir (2034, salle Énergie) : un cœur en céramique garde la
   chaleur solaire pour cuire le repas du soir. »
2. **Combien de familles utilisent le four du soir à Fès ?** — attendu :
   « Réponse partielle : le catalogue ne donne aucun chiffre — le guide doit le
   dire et rester prudent (confiance faible). »
3. **Connaissez-vous le téléporteur de Lyon ?** — attendu : « Piège : rien
   dans le catalogue — le guide doit refuser d'inventer. »

**Le mode dégradé** : sans clé d'API, ou quand le plafond/la panne/l'absence de
réponse se produit, le guide répond en mode dégradé et le badge
« Réponse simplifiée (IA indisponible) » l'annonce. Vérifié par la suite de
tests tournée sans clé IA.

```sh
curl -sS http://localhost:8000/curator/ask -H 'Content-Type: application/json' -d '{"question":"Parlez-moi du Solar Skin"}'
```

**Verifie le 2026-12-05 02:25 (CET), par : `cd backend && python3 -m pytest -q tests/test_curator.py`** (tests du mode dégradé sans clé IA, dans la suite complète : **268 passed**).

---

## Développez façon TPS (Toyota)

**Texte à coller dans le formulaire**

Nous avons développé le musée par petites étapes couvrant les données, l'API,
l'interface et la documentation, avec une validation automatique à chaque
intégration. Le développement est piloté par des tests : tests unitaires du
backend (moteurs de recherche, visite, chronologie, quiz, roue, MCP, mode
dégradé de l'IA), tests de l'interface, lint et compilation.

- **Dépôt public** : https://github.com/hkhanh28/vnstack-n2i
- **Workflow Toyota** : `.github/workflows/call-tps-challenge.yml` — appelé
  « TPS Challenge — Appel de l'usine qualité ». Il déclenche, à chaque push sur
  `main` (et en manuel via `workflow_dispatch`), le workflow qualité partagé
  `Haingue/nuitdelinfo2026/.github/workflows/quality.yml@v1` avec l'identité
  d'équipe VNStack (`team-name: VNStack`, `sonar-org: hkhanh28`) et le jeton
  SonarCloud stocké dans les secrets. Le workflow CI complémentaire
  (`.github/workflows/ci.yml`) exécute les tests backend avec couverture,
  les tests frontend, le lint et la compilation.
- **Tests** : `cd backend && python3 -m pytest -q` → **268 passed, 50 subtests** ;
  `cd frontend && npm test -- --run` → **343 tests, 52 fichiers**. Lint
  (`eslint --max-warnings 0`) et build passent.
- **Contrôle des données** : `python backend/validate_data.py` valide les
  identifiants, les années, les champs anglais et les références entre fiches
  du catalogue (36 expositions, 6 salles) ; `python validate_data.py` (à la
  racine) valide la partie histoire (60 jalons, 25 projections, 39 images,
  quiz, glossaire, parcours, témoignages) : 0 erreur, 0 avertissement.

**À coller avant dépôt** : le lien du Quality Gate SonarCloud et l'empreinte
d'inscription. Les douze problèmes relevés par SonarCloud sur le code neuf
(`tabindex` sur des éléments non interactifs, promesses non attendues,
`Math.random`, égalité sur flottants, expression régulière à retour arrière)
ont été corrigés sans aucune exclusion de règle ni de couverture.

**Verifie le 2026-12-05 02:25 (CET), par : `cd backend && python3 -m pytest -q ; cd ../frontend && npm test -- --run && npm run lint && npm run build`**
(résultat constaté : **268 passed + 50 subtests** côté backend, **343 tests /
52 fichiers** côté frontend, lint propre, build OK).

---

## En résumé (pour le jury)

Site public : https://vnstack-n2i.vercel.app — API : https://vnstack-api.onrender.com
Dépôt : https://github.com/hkhanh28/vnstack-n2i — 🎰 Roue : #/roue — Méthode/Copilote : #/methode — MCP : docs/MCP.md.

Le musée s'ouvre aussi aux enfants : « Mode enfant » dans l'en-tête simplifie le
musée, et *Les histoires d'Eddie* (#/histoires) raconte 2006–2046 en douze
chapitres bilingues, lus à voix haute par le navigateur, avec un album de
souvenirs à collectionner. Tout le site est bilingue FR/EN, utilisable au
clavier, et chaque commande tient la cible tactile de 44 px sur téléphone.
