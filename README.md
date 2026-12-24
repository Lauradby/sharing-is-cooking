# Sharing is Cooking

Le livre de recettes de [@sharing_is_cooking_](https://www.instagram.com/sharing_is_cooking_/). Le français reste la langue d’accueil. Le sélecteur **FR / EN** de l’en-tête ouvre la même page dans l’autre langue. Chaque fiche conserve ses crédits et son lien Instagram quand ils existent.

[Version française locale](http://127.0.0.1:5173/sharing-is-cooking/) · [Local English version](http://127.0.0.1:5173/sharing-is-cooking/en/)

L’adresse indique la langue. Les liens français existants restent valables et les liens anglais commencent par `/en/` après le nom du projet. Les recherches, les filtres de la bibliothèque et les portions indiquées dans le lien suivent le changement de langue. Le site conserve les unités métriques et les températures en degrés Celsius. La recherche reconnaît les ingrédients dans les deux langues.

## Le lancer chez soi

Installe [Node.js 24 LTS](https://nodejs.org/) avec npm et [Git](https://git-scm.com/). Ouvre un terminal dans ce dossier.

```sh
npm ci
npm run dev
```

Ouvre [le livre local](http://localhost:5173/sharing-is-cooking/). Si ce port est occupé, suis le lien affiché par Vite. Arrête le serveur avec Ctrl+C.

| Commande | Utilité |
| --- | --- |
| `npm run validate` | Vérifie les deux traductions, les identifiants, les mesures et les deux fichiers WebP de chaque fiche. |
| `npm test` | Teste le calcul, les fractions, les critères, le tirage et le schéma. |
| `npm run build` | Valide, vérifie TypeScript, compile le site et génère le HTML. |
| `npm run preview` | Sert la dernière compilation, généralement sur [le port 4173](http://localhost:4173/sharing-is-cooking/). |
| `npx playwright install chromium --only-shell` | Installe une fois le navigateur des tests, uniquement pour le développement. |
| `npm run test:e2e` | Après compilation, teste le site sur ordinateur et mobile, avec axe pour l’accessibilité. Libérer le port 4175. |

Les tests utilisent notamment la tartiflette, le risotto, la panna cotta et le sorbet à la tomate du premier recueil. Si ces exemples changent, adapter les scénarios correspondants. Les tests de calcul et la compilation sont indépendants de ces plats.

## Dépôt privé et passage de relais

Le site n’est pas publié par le simple fait d’ouvrir ce dossier. Le workflow ignore les dépôts privés. Pour déposer la copie locale déjà validée dans un nouveau dépôt personnel privé, utiliser [GitHub CLI](https://cli.github.com/) depuis la racine du dépôt Git.

```sh
gh auth status
gh repo create sharing-is-cooking --private --source=. --remote=origin --push
```

Si nécessaire, utiliser `gh auth login` avant la création. Si le point de départ est l’archive ZIP sans historique, l’extraire puis exécuter `git init -b main`, `git add .` et `git commit -m "Créer le livre de recettes"` avant ces commandes. Autre possibilité, créer un dépôt privé vide dans GitHub, ajouter son URL via `git remote add origin URL_DU_DEPOT`, puis lancer `git push -u origin main`.

1. Au moment du transfert, dans **Settings → General → Danger Zone → Transfer ownership**, indiquer le nouveau compte. Il ne doit pas déjà avoir de dépôt du même nom. L’invitation envoyée par e-mail expire au bout de 24 h. [Guide du transfert](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository).
2. Après acceptation, mettre à jour l’adresse du clone local avec `git remote set-url origin https://github.com/NOUVEAU-COMPTE/sharing-is-cooking.git`. Vérifier les collaborateurs et la branche `main`.
3. Avant de rendre le dépôt public, relire les crédits, vérifier l’autorisation des contributeurs pour les photos et recettes et contrôler les fichiers et l’historique Git. Tout le dépôt sera visible. Conserver les originaux privés et documents personnels en dehors du dépôt.
4. La propriétaire choisit **Settings → General → Danger Zone → Change visibility → Public**, puis **Settings → Pages → Build and deployment → Source → GitHub Actions**. Si les workflows sont désactivés, les autoriser dans **Settings → Actions → General**.
5. Pour le premier envoi, ouvrir **Actions → Publier le site → Run workflow**, choisir `main` et confirmer. Le changement de visibilité ne déclenche pas à lui seul un envoi. Attendre la réussite des deux tâches puis suivre le lien dans le déploiement ou dans **Settings → Pages**.
6. L’adresse gratuite suit le modèle `https://TON-PSEUDO.github.io/sharing-is-cooking/`. Ensuite, chaque envoi sur `main` relance la publication. Un échec de validation ou de compilation bloque l’envoi de la nouvelle version. Voir le [guide GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

Pour corriger une mise à jour publiée, créer un commit correctif ou utiliser `git revert IDENTIFIANT_DU_COMMIT` sur un arbre propre, vérifier le résultat puis pousser la correction. Ne pas réécrire l’historique partagé.

## Ajouter une recette

Dans Codex, ouvrir le dossier cloné et joindre le texte, la photo, le rendement d’origine, les crédits et, si elle existe, l’URL Instagram. Exemple de demande courte pour une publication autorisée.

> Ajoute cette nouvelle recette à mon site Sharing is Cooking avec la photo jointe, puis publie la mise à jour sur GitHub.

[AGENTS.md](AGENTS.md) décrit aussi les modifications et retraits. Codex est facultatif. On peut tout faire avec un éditeur et Git. Aucune clé, base de données ou synchronisation Instagram n’est nécessaire.

1. Choisir un identifiant sans accent, en minuscules, avec des tirets. Produire deux images locales depuis une photo dont la diffusion est autorisée.

   ```sh
   npm run photo -- "chemin/vers/photo.jpg" mon-plat
   ```

   Le script corrige l’orientation, limite la largeur à 1 440 et 640 px, retire les métadonnées et crée `mon-plat.webp` et `mon-plat-sm.webp` dans `public/images/recipes/`. Pour remplacer explicitement les deux versions, ajouter `--replace`. Conserver l’original à part.

2. Créer `recipes/mon-plat.json` sur le modèle de [la tartiflette](recipes/tartiflette.json) pour des portions connues ou de [l’assiette de courgettes](recipes/courgettes-ricotta-feta.json) pour des proportions sans rendement. Retirer toutes les données du modèle qui ne viennent pas de la nouvelle recette. Remplir aussi les champs anglais décrits ci-dessous.
3. Vérifier `npm run validate`, `npm test`, `npm run build` puis la fiche avec `npm run preview`. Tester la recherche et les quantités. Valider uniquement les fichiers voulus dans Git et envoyer sur la branche autorisée.

### Une fiche, deux langues

Le texte principal est en français. Ajouter la traduction directement dans le même JSON. [Le risotto aux cèpes](recipes/risotto-aux-cepes.json) donne un exemple complet.

- À la racine, `en` contient `slug`, `title`, `alt` et `steps`. Conserver le même nombre d’étapes et les mêmes références comme `{9}` ou `{yield}` à chaque étape. Traduire également `description`, `timeNote`, `scalingNote` et `yieldUnit` si la version française les contient. Les deux slugs doivent rester stables après publication.
- Pour chaque ingrédient, ajouter `en.name` et traduire `note` et `group` quand ils existent. Les synonymes de recherche sont facultatifs dans `en.aliases`, par exemple `zucchini` pour `courgettes`.
- Les nombres, unités, durées, crédits, photos et règles de calcul sont partagés. Les unités se traduisent automatiquement dans [kitchen.ts](src/kitchen.ts). Utiliser `en.unit` uniquement pour une gousse de vanille (`pod`) ou une feuille de gélatine (`sheet`).
- Les catégories, tags et collections gardent une clé française commune aux deux versions. Pour un nouveau terme, ajouter sa traduction au dictionnaire dans [locale.ts](src/locale.ts). Les textes d’interface utilisent la fonction `t` de [data.ts](src/data.ts).
- La génération produit une page HTML par langue avec titres, descriptions, données Recipe et liens alternatifs. Vérifier les deux adresses dans le navigateur avant l’envoi.

### Champs de la fiche

Le [schéma Zod bilingue](src/schema.ts) est la référence. Un champ optionnel inconnu s’omet. Le seul champ nullable est `servings`.

| Champs | Règle |
| --- | --- |
| `id`, `slug`, `title` | Obligatoires. Conserver le même identifiant lors des corrections. Le slug correspond au nom de fichier sans extension et à l’adresse. |
| `image`, `alt` | Obligatoires. Chemin sans barre initiale, par exemple `images/recipes/mon-plat.webp`, puis description de la photo. `imagePosition` facultatif, par exemple `50% 80%`. |
| `source`, `published`, `credits`, `inspiration`, `description` | URL Instagram du post, date AAAA-MM-JJ, liste de signatures, inspiration et description lorsqu’elles sont fournies. |
| `categories`, `tags` | Tableaux de textes uniques. Au moins une catégorie. La première apparaît sur la vignette. |
| `servings` | Rendement original entre 1 et 100 ou `null` si la source ne donne aucune portion. `yieldUnit` au singulier pour une pièce, par exemple `cookie`. |
| `prepMin`, `cookMin`, `cookMax`, `totalMin`, `timeNote` | Minutes entières, borne haute si cuisson en plage et précision éventuelle sur le repos. Zéro cuisson signifie sans cuisson. Ne pas utiliser zéro pour une durée inconnue. |
| `ingredients` | Liste de noms `name`, avec si connus `quantity` numérique, `unit`, `note`, `group`, `aliases` et `scaling`. Une demi-unité s’écrit `0.5`. Omettre quantité et unité pour une mesure libre. |
| `steps` | Étapes dans l’ordre. `{0}` insère la quantité avec unité du premier ingrédient, `{1}` celle du deuxième, etc. `{yield}` insère le nombre choisi. Garder durées et températures en clair. Voir [le risotto](recipes/risotto-aux-cepes.json). |
| `scalingNote`, `locked` | Précision sur les proportions. `locked: true` empêche le recalcul de toute la fiche. Pour un seul ingrédient, `scaling: "fixed"` nécessite une note explicative. |

Les filtres apparaissent en fonction des catégories et durées disponibles. Les collections sont calculées dans [kitchen.ts](src/kitchen.ts) à partir des catégories, des tags, du nombre de parts et du temps total confirmé. Un nouveau fichier valide rejoint la bibliothèque, le tirage et la recherche sans inscription manuelle.

## Choix de mise en œuvre

- React, TypeScript et Vite. Le catalogue est assemblé par `import.meta.glob`. Après compilation, [render.tsx](src/render.tsx) rend chaque route dans son propre `index.html`, avec titre, description, données Open Graph, JSON-LD Recipe et page 404. Le navigateur active ces pages avec React. Un lien direct fonctionne sans redirection ni routeur côté serveur.
- [Le workflow](.github/workflows/pages.yml) utilise `configure-pages` pour obtenir le chemin et l’URL de la propriétaire. Seul `dist/` est envoyé. Les URL canoniques et le plan de site sont produits quand `SITE_URL` est définie. Pour tester une autre adresse, définir `BASE_PATH` avec des barres de part et d’autre et `SITE_URL` avec l’adresse complète du projet avant de compiler. La base par défaut est `/sharing-is-cooking/`.
- Aucun compte visiteur. Seul le nombre préféré de personnes est conservé dans le navigateur. Les cases cochées sont propres à la fiche ouverte. Les choix du frigo et le tirage sont locaux. Les données restent sur l’appareil et peuvent être effacées avec le stockage du site. Le partage natif, le presse-papiers et le maintien de l’écran allumé dépendent du navigateur et d’un contexte sécurisé, comme localhost ou HTTPS.
- Le jaune `#ffc815`, le logo et les photos proviennent du compte. L’œuf, la poêle et les croquis sont des illustrations originales inspirées de la présentation [Food for Friends](https://www.instagram.com/sharing_is_cooking_/p/CsZOJ4prCuN/). Le lettrage additionnel est une interprétation. Les polices et [licences](public/credits/) sont locales. Aucun suivi d’audience. Seuls les liens Instagram ouvrent Instagram.
- Les recettes publiées ici sont des traductions adaptées de légendes, avec crédits des contributeurs. Elles n’ont pas fait l’objet d’un essai culinaire. La diffusion publique des images et textes reste à confirmer avec leurs auteurs.

## Notes de reprise du catalogue

Sur les 23 publications culinaires consultées, 16 ont une fiche. Seuls la tartiflette, le risotto et la panna cotta indiquent un nombre de personnes pour toute la recette. Les cookies se règlent en pièces. Les autres recettes conservent leurs quantités source avec un multiplicateur de préparation si possible. Le sélecteur de personnes du tirage ne retient que les rendements confirmés en personnes. Les durées partielles restent des notes. Le filtre de cuisson ne promet pas un temps total. Vérifier notamment l’unité d’ail de la soupe et le type de champignons frais du risotto avant de préciser ces termes.

Les sept autres posts demandent des précisions avant création d’une fiche.

| Publication | À obtenir |
| --- | --- |
| [Gâteau invisible](https://www.instagram.com/sharing_is_cooking_/p/DT8useJjeBV/) | Nature et poids des deux sachets de « baking soda ». |
| [Tofu caramélisé](https://www.instagram.com/sharing_is_cooking_/p/DPb9O8NjWQn/) | Méthode de cuisson du tofu mentionnée en story. |
| [Gratin d’automne](https://www.instagram.com/sharing_is_cooking_/p/DPYodG1jbtQ/) | Unités de la crème et du lait pour les fractions 1/3 et 1/2. |
| [Focaccia](https://www.instagram.com/sharing_is_cooking_/p/DJUjeBoo8mB/) | Confirmation des trois cuillères à soupe de sel pour 500 g de farine. |
| [Riz à la menthe](https://www.instagram.com/sharing_is_cooking_/p/DE4kne9IPo4/) | Étapes autorisées de la recette attribuée à Ottolenghi. |
| [Saint-Jacques](https://www.instagram.com/sharing_is_cooking_/p/DEQIY6hIAwg/) | Étapes de la vidéo de préparation. |
| [Moules au chorizo](https://www.instagram.com/sharing_is_cooking_/p/C--pDA-Ibll/) | Étapes et autorisation de reprise de la recette créditée. |

Pour les publications plus anciennes, fournir les légendes, photos autorisées et liens directs, ou un export des seuls posts culinaires.
