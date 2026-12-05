# Serveur MCP — « IA qu'à demander »

Le site du Musée de demain expose son catalogue et son guide à travers le
**Model Context Protocol (MCP)** : n'importe quel assistant IA (Claude Desktop,
Cursor, un client personnalisé) peut chercher des expositions, lire une fiche,
construire la collection d'un visiteur et interroger le conservateur — comme
s'il utilisait le site lui-même.

Le serveur expose **6 outils**. 5 d'entre eux tournent sur le strict même code
que l'API REST ; `ask_curator` appelle exactement la même logique que
`POST /curator/ask` (IA avec repli « mode dégradé » et quota). Tous valident
leurs entrées et traitent leurs arguments comme de la **donnée** : rien n'est
jamais exécuté, les ids d'expositions sont vérifiés contre le catalogue et le
prompt IA est blindé contre l'injection.

> Ce document ne décrit que ce que la suite de tests (`cd backend && pytest -q`)
> prouve réellement. Tout se teste à travers le **client MCP officiel** (SDK
> Python `mcp>=2.0`) sur une vraie session stdio, et sur une vraie session HTTP.

---

## Les 6 outils

| Outil | Action | Description |
|---|---|---|
| `search_exhibits(query?, room?)` | lecture | Cherche dans le catalogue (nom, résumé, histoire, inventeur), filtrable par salle. |
| `get_exhibit(exhibit_id)` | lecture | Fiche complète d'une exposition. |
| `list_rooms()` | lecture | Liste les salles et leur nombre d'expositions. |
| `add_to_collection(session_id, exhibit_id)` | **écriture** | Ajoute une exposition à la collection d'un visiteur (idempotent). |
| `get_collection(session_id)` | lecture | Lit la collection d'un visiteur. |
| `ask_curator(question)` | IA | Pose une question au conservateur (même IA et même mode dégradé que le site). |

### Exemples d'appel (argument → résultat)

**search_exhibits**
```json
{"query": "solar"}
```
→ liste de fiches, dont `solar-skin` et `solar-glider`.

**get_exhibit**
```json
{"exhibit_id": "solar-skin"}
```
→ fiche complète : `id`, `name`, `year`, `room`, `summary`, `story`, `inventor`, `impact`, etc.

**list_rooms**
```json
{}
```
→ 6 salles : `energy`, `health`, `space`, `society`, `nature`, `culture`, chacune avec `exhibit_count`.

**add_to_collection — c'est l'outil qui AGIT (écriture)**
```json
{"session_id": "minh-2046", "exhibit_id": "solar-skin"}
```
→ `{"saved": true, "count": 1}`

**get_collection — lit l'effet de l'écriture précédente**
```json
{"session_id": "minh-2046"}
```
→ `{"exhibit_ids": ["solar-skin"], "tokens": 0}`

**ask_curator**
```json
{"question": "Parlez-moi du Solar Skin"}
```
→ `{answer, confidence, exhibit_ids}` (+ `degraded`). Sans clé d'API, la réponse
est garantie en **mode dégradé** : recherche par mots-clés dans le catalogue,
aucune requête réseau n'est émise (prouvé par les tests avec zéro capacité IA).

---

## Lancer le serveur

### Mode stdio (recommandé pour les clients de bureau)

```sh
cd backend
python mcp_server.py
```

### Mode HTTP sécurisé

```sh
cd backend
export MCP_TOKEN=votre-jeton-secret   # exigé : sans lui, le serveur refuse de démarrer
python mcp_server.py --http --port 8765
```

Le serveur HTTP répond sur `http://127.0.0.1:8765/mcp`. **Toute** requête doit
porter l'en-tête `Authorization: Bearer <MCP_TOKEN>`. Sans `MCP_TOKEN` dans
l'environnement, `--http` refuse de démarrer (message clair, code de sortie 1).

---

## Se connecter depuis Claude Desktop

Ajoutez ce bloc à `claude_desktop_config.json` (mode stdio) :

```json
{
  "mcpServers": {
    "musee": {
      "command": "python",
      "args": ["mcp_server.py"],
      "cwd": "/chemin/absolu/vers/vnstack-mcp/backend"
    }
  }
}
```

Remplacez `/chemin/absolu/vers/vnstack-mcp` par le chemin réel du dépôt.
Pour un serveur HTTP distant, utilisez
`{"url": "http://hote:8765/mcp"}` avec votre token en en-tête d'authorisation.

---

## Sécurité (mode HTTP)

- **Authentification Bearer** : `Authorization: Bearer <token>` exigé sur
  chaque requête ; jeton manquant ou erroné → `401 {"error": "unauthorized"}`.
  Le jeton vient de la variable d'environnement `MCP_TOKEN` ; sa valeur n'est
  jamais divulguée.
- **Limite de débit par client** : 30 requêtes/minute (fenêtre glissante,
  clé = IP du client), dépassement → `429 {"error": "rate limit exceeded"}`
  avec `Retry-After: 60`.
- **Taille maximale de requête** : 1 Mio (configurable via `MCP_MAX_BODY_BYTES`),
  dépassement → `413 {"error": "request too large"}`.
- **Pas de fuite** : chaque erreur renvoyée au client est un court JSON sans
  chemin de fichier, sans trace de pile, sans valeur d'environnement.
- **Refus de démarrage** : `--http` ne démarre pas sans `MCP_TOKEN`.
- **Arguments = données** : les entrées des outils ne sont jamais exécutées ;
  les ids sont validés (forme et existence) avant tout traitement.

---

## Essayez-le en 2 minutes

1. `cd backend && pip install -r requirements.txt`
2. `python mcp_server.py` (stdio) — ou pour le HTTP :
   `export MCP_TOKEN=cle && python mcp_server.py --http --port 8765`
3. Depuis Claude Desktop, ajoutez le bloc `mcpServers` ci-dessus, redémarrez.
4. Demandez : « quelles expositions parlent d'énergie ? » puis
   « ajoute Solar Skin à la collection du visiteur minh-2046, et liste sa collection ».
5. Vérifications : `cd backend && pytest -q` → 273 tests OK, couverture ≥ 97 %.