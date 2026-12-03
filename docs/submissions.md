# Textes de rendu VNStack

Brouillons à relire sur le déploiement final. Les routes locales ci-dessous permettent de reproduire les vérifications. Vérifier les quatre passages signalés avant dépôt, notamment la racine publique pour curl et les prérequis Toyota.

## IA qu’à demander

VNStack présente le Musée des Réussites de l’Humanité, un catalogue de 36 objets qui retracent un futur imaginé entre 2006 et 2046. Le serveur MCP du dépôt utilise le catalogue du musée, la collection par session et la même logique de réponse que le conservateur. Un assistant peut connaître les salles, chercher une pièce, en lire la fiche, l’ajouter à une collection, lister cette collection et interroger le conservateur. Le musée se visite à [cette adresse](https://vnstack-n2i.vercel.app/).

Installez les dépendances de `backend/requirements.txt`, puis utilisez le transport stdio avec le fichier `backend/mcp_server.py`. Le bloc de configuration ci-dessous précise la commande. Demandez « Trouve un objet qui permet de cuisiner avec la chaleur du soleil », puis « Ajoute four-du-soir à la collection jury-mcp et relis-la ». Vérifiez que le même identifiant revient dans la collection. Enfin, demandez au conservateur de décrire le Four du soir et comparez la réponse à sa [fiche](https://vnstack-n2i.vercel.app/#/exhibit/four-du-soir). Le dépôt contient aussi un transport HTTP configurable pour un essai local.

```json
{
  "mcpServers": {
    "vnstack-musee": {
      "command": "/chemin/absolu/vnstack-n2i/backend/.venv/bin/python",
      "args": ["/chemin/absolu/vnstack-n2i/backend/mcp_server.py"]
    }
  }
}
```

Sous Windows, remplacer le chemin Python par `C:\\chemin\\vnstack-n2i\\backend\\.venv\\Scripts\\python.exe` et le chemin du script par son équivalent absolu Windows.

## curl-moi ça

Le Musée des Réussites de l’Humanité partage les données de son catalogue entre le navigateur et son API. Dans le terminal, la racine du backend propose un plan en texte qui présente les salles et les accès du catalogue. Dans un navigateur, la racine du backend négocie une réponse HTML grâce à l’en-tête Accept. La [prévisualisation web](https://vnstack-n2i.vercel.app/) permet de visiter les six salles et d’ouvrir les fiches.

Pour vérifier ces deux réponses en local, lancez le backend puis utilisez les deux premières commandes ci-dessous. Ouvrez ensuite la salle Énergie et Solar Skin depuis les deux autres commandes. Les fiches de l’API sont actuellement en JSON. Pour le rendu final, vérifier d’abord que l’URL soumise accepte la commande officielle et sert le site aux navigateurs. Vérifier aussi les trois écrans texte et une action partagée entre terminal et interface avant de les annoncer dans la soumission.

```sh
curl -sL --max-time 10 http://localhost:8000/
curl -sL --max-time 10 -A 'Mozilla/5.0' -H 'Accept: text/html' http://localhost:8000/
curl -sL --max-time 10 'http://localhost:8000/exhibits?room=energy'
curl -sL --max-time 10 http://localhost:8000/exhibits/solar-skin
```

## Développez façon TPS

Nous avons développé le musée par petits changements couvrant successivement les données, l’API, l’interface et la documentation. La validation automatique du catalogue contrôle les identifiants, les années, les traductions et les références entre fiches. La CI générique de GitHub exécute les tests du backend et vérifie le lint et la compilation du frontend. Les modules de recherche, de visite et de chronologie embarquent des tests déterministes et s’utilisent indépendamment de FastAPI. Ces contrôles donnent un retour rapide sur les modifications de contenu avant leur intégration.

Pour découvrir le projet, ouvrez le [musée](https://vnstack-n2i.vercel.app/) puis consultez les [exécutions GitHub Actions](https://github.com/hkhanh28/vnstack-n2i/actions). Le contrôle des données se lance avec `python backend/validate_data.py` et les tests avec `python -m pytest -q`. Avant dépôt, renseigner l’exécution du workflow Toyota, le lien du Quality Gate et le rapport de couverture. Confirmer l’accès public au dépôt, l’empreinte d’inscription, la protection de main et le nombre de commits effectués pendant la Nuit.

## All in sur l’expérience utilisateur

Notre proposition fait de la Roulette du temps une porte d’entrée dans le Musée des Réussites de l’Humanité. Elle tire une année à travers un objet du catalogue et attribue des jetons fictifs qui ne nécessitent aucune mise. Le visiteur peut alors lire la fiche d’un objet qu’il n’aurait peut-être pas choisi depuis le hall. Le moteur du tirage conserve le total de chaque session et limite le nombre de tirages par heure.

La démo cible part du [hall du musée](https://vnstack-n2i.vercel.app/) et s’appuie sur la route prévue `GET /wheel/spin?session_id=jury-cgi`. Une fois la roue branchée, faire un tirage, ouvrir la fiche proposée et demander au conservateur de relier cet objet à un autre du catalogue. Vérifier que ce lien est utilisable depuis le parcours du tirage. Présenter cette démo après intégration du tirage, du total affiché et de la recommandation du conservateur dans l’interface publique.

## Copilote Responsable

Le conservateur de VNStack répond aux questions sur le catalogue du Musée des Réussites de l’Humanité. Après une réponse, la fiche de la pièce permet de retrouver son histoire, sa salle et sa date. Lorsque le service d’IA est indisponible, le conservateur indique le mode dégradé et s’appuie sur les fiches disponibles. Le serveur gère la clé du fournisseur. Les limites et la transmission de la question sont décrites sur la [page Comment ça marche ?](https://vnstack-n2i.vercel.app/#/how-it-works).

Sur l’[accueil](https://vnstack-n2i.vercel.app/), ouvrez le bouton « Ouvrir le guide du musée ». Essayez « Parlez-moi de Solar Skin », « Quelle pièce fait entendre une grand-mère vietnamienne ? » et le piège « Quel est l’inventeur de la téléportation en 2030, et quelle fiche le confirme ? ». Pour le dernier cas, attendez un signal clair d’incertitude. Pour vérifier le repli, lancez une instance locale sans clé et utilisez la commande ci-dessous. Avant dépôt, préciser sur la page de transparence le modèle configuré et le nombre d’appels par demande.

```sh
curl -sS http://localhost:8000/curator/ask -H 'Content-Type: application/json' -d '{"question":"Parlez-moi de Solar Skin"}'
```

## Pitch français — 180 secondes avec démo

**0:00–0:35 — Accueil et plan.** Nous sommes en 2046. Le Musée des Réussites de l’Humanité conserve les objets que des gens ont fabriqués pour se soigner, se déplacer et vivre ensemble. Ce matin, la buée recouvre les vitrines et les textes s’effacent. Vous devenez Gardien de mémoire. À vous d’ouvrir une salle et de regarder ce que nous avons presque oublié. Voici le plan. Il relie six salles et trente-six histoires, de 2006 à 2046.

**0:35–1:20 — Entrer dans Énergie et ouvrir Solar Skin.** Nous suivons une journée de Minh à Rouen. Le matin, le soleil traverse son rideau. Des étudiants ont cousu les premières bandes photovoltaïques sur un store trop chaud. Regardez la couture. Leur premier essai assombrissait tellement le bureau qu’ils ont dû reprendre l’ourlet. Ouvrons la fiche. À côté de l’objet et de sa date, nous avons gardé ce geste parce qu’il raconte comment une invention commence. L’après-midi, le carnet qui parle aide Minh à décrire une douleur à la soignante en français. Le soir, il retrouve la voix de sa grand-mère et la couleur des œufs au caramel sur la nappe des recettes.

**1:20–2:05 — Frise et visite guidée.** Depuis la frise, nous pouvons revenir en 2006, à la lampe du retour. Une panne a laissé un quartier dans le noir. Un mécanicien et des enfants ont fabriqué une lampe à partir d’une ancienne dynamo. Quarante ans plus tard, la nappe brodée garde une voix qu’un visiteur peut faire revenir. La visite guidée relie ces objets en suivant les années. Prenons quelques secondes pour passer à la prochaine étape et ouvrir sa fiche. Chaque pièce raconte une manière de transmettre quelque chose, même quand les personnes qui l’ont fabriquée ne sont plus là.

**2:05–2:45 — Conservateur et accès alternatifs.** Demandons au conservateur où retrouver la voix de la grand-mère de Minh. Sa réponse s’accompagne d’une fiche à consulter. Essayons maintenant une pièce absente du catalogue. Nous attendons que le conservateur indique ce qu’il sait et ce qui lui manque. Quand le modèle est indisponible, ses fiches restent à portée de main. Le musée s’explore aussi depuis un terminal et ses outils MCP permettent à un assistant de consulter des objets et de constituer une collection de visite.

**2:45–3:00 — Retour sur l’objet.** Ce que nous voulons transmettre tient dans trois détails. L’ourlet repris, la main qui se pose sur le carnet et la voix retrouvée sur la nappe. Ils sont encore là parce que quelqu’un a pris le temps de les regarder avec nous.

## English pitch — 60 seconds with demo

**0:00–0:18 — Open the hall.** It is 2046, and the objects in our museum are fading. We keep 36 fictional achievements, from a reading lamp built out of a bicycle dynamo to a tablecloth that holds a grandmother’s voice. Each object has a small detail we nearly forgot.

**0:18–0:40 — Open the Energy room and reveal Solar Skin.** You are the Keeper of Memory. Look closely at this curtain. In Rouen, students sewed solar strips onto a blind, then unpicked the first hem because the strip made the room too dark. The exhibit preserves the object, the problem and the gesture that changed it.

**0:40–1:00 — Open the curator.** Ask our curator to find the exhibit about a Vietnamese grandmother. The catalogue gives you somewhere to check the answer yourself. When the AI is unavailable, the curator works from his records. Follow the timeline or choose another room. The next detail is yours to bring back.
