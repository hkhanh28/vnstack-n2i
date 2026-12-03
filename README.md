# Le Musée des Réussites de l’Humanité

Musée virtuel créé par VNStack pour la Nuit de l’Info 2026. Ses 36 objets racontent des inventions imaginées entre 2006 et 2046, réparties dans six salles : Énergie, Santé, Espace, Société, Nature et Culture.

Pour une première visite, suivez une journée de Minh à Rouen en 2046. Le matin, son rideau *Solar Skin* alimente une lampe. L’après-midi, *Le carnet qui parle* l’aide à décrire une douleur en français. Le soir, *La nappe des recettes* lui fait entendre la voix de sa grand-mère pendant qu’il cuisine.

## Lancer le musée en local

Utilisez Python 3.11 et Node.js 20 avec npm, les versions utilisées en intégration continue. Ouvrez deux terminaux à la racine du dépôt.

**Terminal 1 — API FastAPI.** Créez un environnement virtuel :

```sh
cd backend
python -m venv .venv
```

Activez-le avec `source .venv/bin/activate` sous Linux/macOS ou `.\.venv\Scripts\Activate.ps1` sous PowerShell. Puis lancez :

```sh
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

Ouvrez [le contrôle de santé](http://localhost:8000/health). La réponse attendue est `{"status":"ok"}`. Les routes peuvent aussi être essayées dans la [documentation interactive de l’API](http://localhost:8000/docs).

**Terminal 2 — interface React.**

```sh
cd frontend
npm ci
npm run dev
```

Ouvrez [le musée](http://localhost:5173), choisissez une salle, puis une fiche. Pour suivre Minh directement : [Solar Skin](http://localhost:5173/#/exhibit/solar-skin), [Le carnet qui parle](http://localhost:5173/#/exhibit/carnet-qui-parle) et [La nappe des recettes](http://localhost:5173/#/exhibit/nappe-des-recettes).

Par défaut, le frontend appelle `http://localhost:8000`. Pour utiliser une autre API, définissez `VITE_API_URL` dans `frontend/.env.local` avant de lancer Vite ou de compiler. Si l’interface utilise une autre origine, définissez `CORS_ORIGINS` dans l’environnement du backend avant de le lancer. Cette variable accepte plusieurs origines séparées par des virgules.

## Visiter avec curl

Avec le backend en cours d’exécution, ces trois commandes affichent le plan du musée, la liste des objets de la salle Énergie, puis la fiche détaillée de Solar Skin. Sous Windows PowerShell, utilisez `curl.exe` si `curl` est un alias.

```sh
curl -sS http://localhost:8000/
curl -sS "http://localhost:8000/exhibits?room=energy"
curl -sS http://localhost:8000/exhibits/solar-skin
```

Le plan est en texte UTF-8, avec des lignes de 80 caractères maximum. Les fiches sont en JSON. Pour consulter les autres salles et leurs identifiants, ouvrez [la liste des salles](http://localhost:8000/rooms).

Le backend choisit le texte si le `User-Agent` contient `curl` ou si `Accept` ne contient pas `text/html`. Pour vérifier la variante HTML sur la même adresse :

```sh
curl -sS -A "Mozilla/5.0" -H "Accept: text/html" http://localhost:8000/
```

La version française du plan est disponible dans [curl_text.py](backend/curl_text.py). La route `GET /` utilise encore le premier rendu défini dans [main.py](backend/main.py).

## Vérifier le projet

Depuis la racine du dépôt, avec l’environnement Python du backend activé :

```sh
python -m pytest -q backend/tests
```

Pour vérifier le frontend après `npm ci`, depuis le dossier `frontend` :

```sh
npm run lint
npm run build
```

GitHub Actions exécute les tests Python, le lint et la compilation du frontend à chaque pull request et à chaque push sur `main`. Voir le [workflow CI](.github/workflows/ci.yml).

## Équipe et contributions

VNStack réunit Eddie et Khoa. Eddie développe l’interface et intègre les routes de l’API. Khoa prépare le catalogue, le rendu texte et leurs tests. Le catalogue est partagé entre la visite web et les outils de lecture du musée. Nous intégrons les changements par petites pull requests, après vérification de la CI. [Catalogue](backend/data/exhibits.json) · [Contrat de l’API](API.md)
