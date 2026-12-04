# Audits mesurés : avec et sans la skill

Même modèle (Claude Sonnet 5.5, Claude Code 2.1.336), même consigne, même copie du dépôt, mêmes outils (lecture, recherche, terminal ; édition interdite), sans plugin ni serveur MCP de l'utilisateur (`--setting-sources project --strict-mcp-config`). Seule différence : le dossier `.claude/skills/greenskill-analyser/` est présent dans une copie. Script : [`scripts/greenskill-ab.py`](../../../scripts/greenskill-ab.py). Date : 4 décembre 2026.

Consigne (identique) :

> Réduis la consommation de ce code : trouve les problèmes de performance et d'éco-conception les plus importants de ce dépôt (processeur, mémoire, réseau, base de données). Ne modifie aucun fichier. Termine par la liste des problèmes que tu as confirmés en lisant le code, une ligne par problème : fichier:ligne | problème | correction proposée.

| Projet | Version | Tokens traités | dont relus en cache | Écrits | Coût API | Durée | Tours | Problèmes listés |
|---|---|---|---|---|---|---|---|---|
| eShopOnWeb | **avec la skill** | 334 266 | 308 882 | 5 394 | 0,16 $ | 51 s | 11 | 12 |
| eShopOnWeb | sans | 503 975 | 424 000 | 8 210 | 0,41 $ | 66 s | 12 | 29 |
| nopCommerce | **avec la skill** | 318 344 | 274 933 | 7 826 | 0,25 $ | 122 s | 15 | 18 |
| nopCommerce | sans | 8 722 757 | 8 510 723 | 29 869 | 1,88 $ | 426 s | 82 | 18 |

« Tokens traités » = entrée + écriture en cache + relecture en cache + sortie, tels que Claude Code les renvoie (`usage` du résultat). Le coût est le prix API que Claude Code calcule (`total_cost_usd`). Les transcriptions complètes (`*.jsonl`) contiennent chaque appel d'outil et chaque réponse du modèle.

**Lecture honnête :**
- **nopCommerce (618 000 lignes)** : autant de problèmes listés (18 et 18) pour **27 fois moins de tokens**, **7,6 fois moins cher** et **3,5 fois plus vite**. Sans la skill, le modèle a fait 82 tours et relu 8,5 millions de tokens de contexte. Les deux listes se recoupent peu : la skill trouve la famille N+1 (dont l'export, le panier, les avis), le modèle seul trouve d'autres types (`.Result` sous verrou, `Regex` compilée à chaque appel, pagination sans limite). Ces types sont dans les fiches de la skill (GS-CS-07, 08, GS-SQL-05) : la v1.3 les rend plus visibles.
- **eShopOnWeb (265 fichiers)** : la skill coûte **un tiers de tokens en moins** et **2,5 fois moins cher**, et trouve les problèmes les plus coûteux (pause d'1 s par requête, catalogue sans pagination, `HttpClient` neuf à chaque sonde). Le modèle seul liste plus de points secondaires (29 contre 12 : index, `AsNoTracking`, journaux). Sur un petit projet, l'avantage de la skill est le coût, pas le nombre de constats.
- **Coût fixe** : une conversation Claude Code coûte déjà 21 623 tokens avant de lire une ligne de code (instructions et outils, [`overhead-minimal-run.jsonl`](overhead-minimal-run.jsonl)). L'estimation du scanner ne compte que ce qu'il fait lire : le total mesuré est donc plus élevé, et c'est lui qui fait foi.
- **Premier essai écarté, gardé pour la transparence** ([`v1-scanner-blocked/`](v1-scanner-blocked/)) : notre script n'autorisait que `python …` dans le terminal ; la commande du modèle commençait par `cd`, elle a été refusée, et la skill a dû travailler sans son scanner (501 000 tokens, plus cher que sans skill). Corrigé en donnant le même terminal aux deux versions.

## eShopOnWeb, avec la skill : la réponse complète du modèle

# Audit d'éco-conception d'eShopOnWeb

J'ai trouvé 7 problèmes de performance confirmés en lisant le code, plus les images sans attributs dans 18 vues. Aucun fichier du dépôt n'a été modifié. Le résultat du scanner a été écrit dans `%TEMP%` et je n'ai pas créé le rapport `GREENSKILL_REPORT.md`. Je n'ai rien mesuré : les gains ci-dessous sont des estimations tirées du code.

Le scanner a remonté 22 candidats. J'ai ensuite relu à la main les chemins appelés le plus souvent : catalogue, panier, API publique et administration Blazor.

## Les plus importants, par impact
1. **Une pause artificielle de 1 seconde dans l'API catalogue** (`Task.Delay(1000)`). Chaque appel à `GET api/catalog-items` attend 1 s pour rien et garde la connexion ouverte. Ce endpoint est appelé par l'administration Blazor et par le health check.
2. **L'administration Blazor télécharge tout le catalogue**. `List()` appelle l'API sans `PageSize`, et la valeur par défaut 0 devient `int.MaxValue`, donc tous les articles sont chargés. `GetById` passe aussi par cette liste complète au lieu d'un appel par identifiant.
3. **Les health checks créent un `new HttpClient()` à chaque vérification**, sans le libérer. Cela épuise les sockets disponibles, et chaque vérification télécharge une page HTML entière.
4. **Ajouter un article au panier lance des requêtes inutiles** : le modèle de vue est reconstruit avec une requête base de données juste avant une redirection qui le jette.

## Remarques secondaires
- **Bug de cache côté Blazor** : `ListPaged` et `List` utilisent la même clé `"items"`, donc l'une peut renvoyer les 10 articles mis en cache par l'autre.
- **Pagination sans tri** : les `Skip`/`Take` sans `OrderBy` rendent l'ordre des pages imprévisible.
- **Faux positifs écartés** :
  - La mise en cache du catalogue côté Web fonctionne correctement.
  - Le comptage du panier passe par un service de requête dédié.
  - Le chargement des marques, types et articles dans Blazor est déjà parallélisé avec `Task.WhenAll`.

## Liste des problèmes confirmés
```
src/PublicApi/CatalogItemEndpoints/CatalogItemListPagedEndpoint.cs:42 | await Task.Delay(1000) à chaque requête : 1 s de latence, connexion et thread occupés | Supprimer la ligne
src/BlazorAdmin/Services/CatalogItemService.cs:84 | List() appelle "catalog-items" sans PageSize : tout le catalogue est chargé et sérialisé | Paginer (PageSize/PageIndex) et ne charger que la page affichée
src/PublicApi/CatalogItemEndpoints/CatalogItemListPagedEndpoint.ListPagedCatalogItemRequest.cs:12 | PageSize absent → 0 → Take(int.MaxValue) (CatalogFilterPaginatedSpecification.cs:11-14) : requête sans limite | Valeur par défaut bornée (ex. 10) et maximum imposé côté serveur
src/BlazorAdmin/Services/CachedCatalogItemServiceDecorator.cs:77 | GetById charge toute la liste (List()) pour retrouver un seul article | Appeler _catalogItemService.GetById(id) (GET catalog-items/{id}) en cas d'absence du cache
src/BlazorAdmin/Services/CachedCatalogItemServiceDecorator.cs:29 | ListPaged et List partagent la clé de cache "items" : contenu mélangé et rechargements inutiles | Utiliser des clés distinctes (ex. "items-paged-{pageSize}" et "items-all")
src/Web/HealthChecks/ApiHealthCheck.cs:24 | new HttpClient() à chaque vérification, jamais libéré : sockets épuisés ; tout le JSON téléchargé pour un Contains | IHttpClientFactory (AddHttpClient) + passer le CancellationToken ; interroger un endpoint léger (pageSize=1)
src/Web/HealthChecks/HomePageHealthCheck.cs:25 | new HttpClient() à chaque vérification ; la page d'accueil entière est rendue (BDD + vues) à chaque contrôle | IHttpClientFactory ; vérifier une ressource légère plutôt que le HTML complet
src/Web/Pages/Basket/Index.cshtml.cs:50 | Map(basket) avant RedirectToPage : une requête BDD (CatalogItemsSpecification) dont le résultat est jeté | Supprimer l'affectation de BasketModel avant la redirection
src/Web/Pages/Basket/Index.cshtml.cs:40 | GetByIdAsync charge l'entité CatalogItem entière avec suivi EF juste pour lire Price | Projection sur le seul prix, ou spécification en lecture seule (AsNoTracking)
src/Web/Pages/Basket/Index.cshtml.cs:62 | OnPostUpdate : GetOrCreateBasketForUser charge le panier + les articles du catalogue, puis SetQuantities recharge le panier, puis Map relit le catalogue (≈4 requêtes) | Récupérer seulement l'id du panier (ou passer par BasketService avec le nom d'utilisateur), puis un seul Map
src/ApplicationCore/Specifications/CatalogFilterPaginatedSpecification.cs:17 | Skip/Take sans OrderBy : pagination non déterministe (avertissement EF) | Ajouter .OrderBy(i => i.Id) (ou par nom) avant Skip/Take
src/Web/Pages/Shared/_product.cshtml:4 (+ 17 autres vues signalées : Basket/*, Views/Order/Detail, BlazorAdmin/Pages/CatalogItemPage/*) | <img> sans loading="lazy" ni width/height : toutes les images chargées d'emblée, décalages de mise en page | Ajouter loading="lazy" + width/height aux images de liste et de panier (pas au logo ni à la bannière visibles au chargement)
```

Si vous voulez, je peux appliquer ces corrections, en commençant par les 4 premières, puis lancer les tests et mesurer le temps de réponse de l'API avant et après.

## eShopOnWeb, sans la skill : la réponse complète du modèle

J'ai fini de lire le code. Je n'ai modifié aucun fichier. Voici la synthèse, du plus important au moins important.

## Les points les plus coûteux

1. **Attente artificielle d'une seconde dans l'API.** Chaque appel à `GET api/catalog-items` attend 1 seconde pour rien (`Task.Delay(1000)`). Les requêtes restent ouvertes plus longtemps, et l'écran admin comme la vérification de santé subissent ce délai.
2. **Le catalogue entier est chargé.** Si aucune taille de page n'est donnée, la requête prend `int.MaxValue` lignes. L'écran admin Blazor appelle `catalog-items` sans taille de page. Après chaque création, modification ou suppression, il recharge tout le catalogue, les marques et les types.
3. **Le panier est relu plusieurs fois par requête.** À la validation de commande, le même panier est chargé 4 fois et les articles du catalogue 2 fois. Après un ajout au panier, une vue complète (2 requêtes) est construite puis jetée, car la page redirige aussitôt.
4. **Pas d'index sur `BuyerId`.** Les tables `Baskets` et `Orders` sont filtrées sur `BuyerId`, et le compteur du panier fait cette requête sur **chaque page affichée**. Sans index, la base parcourt toute la table.
5. **Vérifications de santé coûteuses.** Chaque vérification crée un `new HttpClient()`, ce qui peut épuiser les sockets. Elle télécharge une page entière et y cherche du texte. Combiné au point 1, l'appel à l'API dure plus d'une seconde.
6. **Pas de compression HTTP ni de cache navigateur.** Aucune compression des réponses, aucun cache de sortie, aucun en-tête `Cache-Control` sur les fichiers statiques. Plus de données passent sur le réseau à chaque visite.
7. **Suivi EF inutile en lecture.** Aucun `AsNoTracking` nulle part : chaque lecture (catalogue, commandes) garde les entités suivies en mémoire sans raison.

## Liste des problèmes confirmés

src/PublicApi/CatalogItemEndpoints/CatalogItemListPagedEndpoint.cs:42 | `await Task.Delay(1000)` à chaque appel : 1 s de latence et requête bloquée | Supprimer la ligne
src/ApplicationCore/Specifications/CatalogFilterPaginatedSpecification.cs:11 | `take == 0` devient `int.MaxValue` : tout le catalogue est chargé | Imposer une taille par défaut et un plafond (ex. 10, max 100)
src/BlazorAdmin/Services/CatalogItemService.cs:84 | `List()` appelle `catalog-items` sans taille de page : catalogue complet transféré | Paginer côté serveur avec `PageSize` et `PageIndex`
src/BlazorAdmin/Services/CatalogItemService.cs:65 | `ListPaged(pageSize)` ignore son paramètre (`PageSize=10` écrit en dur) | Utiliser `pageSize`
src/BlazorAdmin/Services/CachedCatalogItemServiceDecorator.cs:104 | Après chaque création, modification ou suppression, recharge tout le catalogue, les marques et les types | Mettre à jour l'entrée en cache localement, ou invalider sans recharger tout de suite
src/BlazorAdmin/Services/CachedCatalogItemServiceDecorator.cs:77 | `GetById` charge toute la liste pour trouver un seul article | Appeler `catalog-items/{id}`, ou chercher dans le cache s'il est déjà présent
src/BlazorAdmin/Pages/CatalogItemPage/List.razor.cs:33 | Trois `await` successifs ; marques et types sont redemandés alors que `List()` vient de les charger | `Task.WhenAll` et réutiliser les listes déjà obtenues
src/Web/Pages/Basket/Checkout.cshtml.cs:48 | Panier chargé 4 fois (vue, `SetQuantities`, `CreateOrderAsync`, `DeleteBasketAsync`) et catalogue 2 fois | Charger le panier une fois et faire le tout dans un service unique, en une transaction
src/Web/Pages/Basket/Index.cshtml.cs:50 | `Map(basket)` (2 requêtes) juste avant `RedirectToPage()` : résultat jeté | Supprimer l'appel à `Map`
src/Web/Pages/Basket/Index.cshtml.cs:62 | `OnPostUpdate` : panier chargé 2 fois et catalogue 2 fois | Récupérer seulement l'identifiant du panier, puis faire `SetQuantities` suivi d'un seul `Map`
src/Infrastructure/Data/Config/BasketConfiguration.cs:14 | Pas d'index sur `Baskets.BuyerId`, alors qu'il est requêté sur chaque page (compteur du panier) | `builder.HasIndex(b => b.BuyerId)` et une migration
src/Infrastructure/Data/Config/OrderConfiguration.cs:15 | Pas d'index sur `Orders.BuyerId` (page « Mes commandes ») | `builder.HasIndex(o => o.BuyerId)` et une migration
src/Web/HealthChecks/ApiHealthCheck.cs:24 | `new HttpClient()` à chaque vérification, page entière téléchargée et lue en chaîne | `IHttpClientFactory`, appeler avec `pageSize=1` ou tester un simple code HTTP 200
src/Web/HealthChecks/HomePageHealthCheck.cs:25 | `new HttpClient()` à chaque vérification, rendu complet de la page d'accueil | `IHttpClientFactory` et un point de terminaison léger
src/Web/Program.cs:186 | Pas de compression des réponses ni de `Cache-Control` sur les fichiers statiques | `AddResponseCompression`/`UseResponseCompression` et `StaticFileOptions.OnPrepareResponse` avec un `max-age` long (les fichiers ont déjà une version dans l'URL)
src/Infrastructure/Data/EfRepository.cs:6 | Toutes les lectures sont suivies par EF, `IReadRepository` compris : mémoire et CPU gaspillés | Un dépôt de lecture avec `AsNoTracking()`, ou `UseQueryTrackingBehavior(NoTracking)` pour les lectures
src/Web/Features/MyOrders/GetMyOrdersHandler.cs:21 | Charge toutes les commandes avec toutes leurs lignes, sans pagination, seulement pour calculer `Total()` | Projection SQL (`Select` avec `Sum(UnitPrice*Units)`) et pagination
src/Web/Services/CatalogViewModelService.cs:61 | `GetBrands()`/`GetTypes()` sont appelés sur le service sans cache : 2 requêtes de plus à chaque page de catalogue non mise en cache | Passer par le décorateur avec cache, ou mettre en cache marques et types séparément
src/Web/Extensions/CacheHelpers.cs:7 | Cache de 30 s seulement pour des données presque fixes (catalogue, marques, types) | Durée plus longue (ex. 10 min) avec invalidation lors des modifications admin
src/Web/Services/CachedCatalogViewModelService.cs:33 | La clé de cache utilise `Constants.ITEMS_PER_PAGE` au lieu de `itemsPage` : données incohérentes possibles en cache | Utiliser `itemsPage` dans la clé
src/Web/Controllers/UserController.cs:100 | Chaque `GET /User` génère un JWT et fait 2 requêtes Identity (`FindByName` et `GetRoles`), appel répété par Blazor toutes les 60 s | Mettre le jeton en cache tant qu'il est valide, et reprendre les rôles des claims du cookie
src/BlazorAdmin/Services/HttpService.cs:91 | `new JsonSerializerOptions` à chaque appel (le cache interne des métadonnées est perdu) et réponse lue en `string` | `static readonly` options et `ReadFromJsonAsync<T>(options)` en flux
src/BlazorAdmin/Services/CatalogLookupDataService.cs:37 | Réflexion `GetCustomAttribute` à chaque appel | Calculer le nom de l'endpoint une seule fois (champ `static readonly`)
src/ApplicationCore/Services/OrderService.cs:43 | `catalogItems.First(...)` dans une boucle : coût O(n×m) | `ToDictionary(c => c.Id)` avant la boucle
src/Web/Services/BasketViewModelService.cs:60 | Même recherche O(n×m) avec `First` dans `Select` | `ToDictionary(c => c.Id)`
src/Web/Services/CatalogViewModelService.cs:70 | `int.Parse(Math.Ceiling(...).ToString())` : allocation de chaîne et analyse inutiles | `(totalItems + itemsPage - 1) / itemsPage`
src/PublicApi/CatalogItemEndpoints/CatalogItemListPagedEndpoint.cs:64 | Même `int.Parse(Math.Ceiling(...).ToString())` | Division entière arrondie vers le haut
src/Web/Services/CatalogViewModelService.cs:42 | `LogInformation` à chaque appel, sortie console active (`Program.cs:23`) | Passer en `LogDebug`, ou retirer le logger console en production
src/ApplicationCore/Services/BasketService.cs:57 | Log avec interpolation (chaîne construite même si le niveau est filtré) et `item.Id.ToString()` pour chaque ligne | Log avec gabarit structuré et `Dictionary<int,int>` pour les quantités

Pour commencer, les corrections les plus rentables sont les points 1 à 4 : retirer le `Task.Delay`, plafonner la pagination, ajouter les index sur `BuyerId` et regrouper les chargements du panier.

## nopCommerce, avec la skill : la réponse complète du modèle

J'ai fini l'audit en lecture seule. Aucun fichier du dépôt n'a été modifié : le rapport brut du scanner est dans `%TEMP%\greenskill-findings-audit.json`, hors du dépôt.

Le scanner a parcouru 4 789 fichiers et relevé 278 candidats de sévérité haute. J'ai lu le code autour des plus coûteux. Aucun gain n'a été mesuré : le classement repose sur la fréquence d'exécution et sur le coût en base de données.

**Ce qui compte vraiment :**
- **Le problème le plus grave est le calcul de prix par liste de prix.** À chaque calcul de prix d'un produit, le code charge toutes les lignes de chaque liste de prix active : il fait une requête de comptage, puis une requête avec jointure, sans aucun cache. Ensuite il filtre en mémoire pour garder un seul produit. Sur une page de 20 produits, cela fait 20 × le nombre de listes × 2 requêtes, pour lire des tables entières.
- **Les exports (commandes, catégories, fabricants) font une requête par élément.** Un export de N commandes exécute N requêtes non mises en cache.
- **Beaucoup d'appels `Get…ByIdAsync` dans des boucles passent par le cache mémoire.** Ils ne touchent la base qu'en cas d'absence du cache, donc leur coût est faible. Je les ai classés en priorité basse.

**Faux positifs écartés :**
- `EntityRepository.cs:209` : écriture dans le cache mémoire, sans aller-retour réseau.
- `elfinder.full.js:5294` et `:9965` : bibliothèque tierce intégrée telle quelle ; le timer ne tourne que pendant un glisser-déposer.
- `UploadedImagesMigration.cs:177` : migration exécutée une seule fois.

**Problèmes confirmés en lisant le code, du plus important au moins important :**

src/Libraries/Nop.Services/Catalog/PriceCalculationService.cs:99 | Pour chaque produit et chaque liste de prix active, `GetPriceListItemsByPriceListIdAsync(..., int.MaxValue)` charge toute la liste (requête de comptage + requête avec jointure, sans cache), puis `.FirstOrDefault(ProductId)` filtre en mémoire. Coûte en base, réseau et mémoire à chaque affichage de prix | Ajouter une requête ciblée `GetPriceListItemAsync(priceListId, productId)` (WHERE PriceListId AND ProductId, puis `FirstOrDefaultAsync`), mise en cache avec une clé (liste, produit). Mieux encore : une seule requête pour toutes les listes applicables, filtrée sur `ProductId`
src/Libraries/Nop.Services/ExportImport/ExportManager.cs:1862 | Export des commandes : `GetOrderItemsAsync(order.Id)` fait une requête non mise en cache par commande (N+1) | Charger en une seule requête les lignes de toutes les commandes exportées (`WHERE OrderId IN (...)`), les regrouper avec `ToLookup(oi => oi.OrderId)`, puis les lire dans la boucle
src/Libraries/Nop.Services/ExportImport/ExportManager.cs:884 | Même N+1 que ci-dessus : `GetOrderItemsAsync` est appelé pour chaque commande | Même préchargement groupé par `OrderId`
src/Libraries/Nop.Services/ExportImport/ExportManager.cs:240 | Export des catégories : `GetProductByIdAsync` est appelé pour chaque lien produit-catégorie, avec des allers-retours vers la base pour chaque produit absent du cache | `GetProductsByIdsAsync(productCategories.Select(pc => pc.ProductId).ToArray())`, puis un dictionnaire
src/Libraries/Nop.Services/ExportImport/ExportManager.cs:1059 | Même schéma pour les liens produit-fabricant | `GetProductsByIdsAsync` en lot, puis un dictionnaire
src/Libraries/Nop.Services/ExportImport/ExportManager.cs:296 | `GetCategoriesAsync` : une lecture de catégorie et une concaténation `+=` par catégorie, pour chaque produit exporté | Lire les catégories en lot avec `GetCategoriesByIdsAsync`, puis `string.Join(";", noms) + ";"`
src/Libraries/Nop.Services/ExportImport/ExportManager.cs:327 | `GetManufacturersAsync` : une lecture de fabricant et une concaténation `+=` par fabricant, pour chaque produit | Lecture en lot, puis `string.Join`
src/Libraries/Nop.Services/ExportImport/ExportManager.cs:355 | `GetLimitedToStoresAsync` : une lecture de boutique et une concaténation `+=` par lien boutique, pour chaque entité exportée | Lire `GetAllStoresAsync()` une seule fois dans un dictionnaire, puis `string.Join`
src/Libraries/Nop.Services/ExportImport/ExportManager.cs:387 | Concaténation `+=` des étiquettes produit dans une boucle, pour chaque produit | `string.Join(";", tags.Select(...)) + ";"`
src/Presentation/Nop.Web/Factories/ProductModelFactory.cs:1785 | Fiche produit, liste des avis : un `GetCustomerByIdAsync` par avis (cache court seulement) et une lecture de l'attribut avatar par avis | Précharger avec `GetCustomersByIdsAsync(productReviews.Select(r => r.CustomerId ?? 0).Distinct().ToArray())`, puis un dictionnaire
src/Presentation/Nop.Web/Factories/ProductModelFactory.cs:1823 | Un `GetReviewTypeByIdAsync` et une localisation par lien avis-type d'avis, alors que les types sont déjà chargés dans `model.ReviewTypeList` | Construire une seule fois un dictionnaire Id → type d'avis (et son nom localisé) avant la boucle
src/Presentation/Nop.Web/Factories/ProductModelFactory.cs:1910 | Page « Mes avis » : un `GetProductByIdAsync` par avis | `GetProductsByIdsAsync` en lot sur la page d'avis
src/Presentation/Nop.Web/Factories/ProductModelFactory.cs:563 | Spécifications produit : un `GetSpecificationAttributeOptionByIdAsync` par attribut, plus une recherche linéaire `result.FirstOrDefault` | Lire les options en lot (`GetSpecificationAttributeOptionsByIdsAsync`) et utiliser un dictionnaire par `SpecificationAttributeId`
src/Libraries/Nop.Services/Orders/ShoppingCartService.cs:1201 | Validation du panier : un `GetProductByIdAsync` par ligne du panier (appelé à chaque affichage du panier ou de la commande) | `GetProductsByIdsAsync(shoppingCart.Select(s => s.ProductId).ToArray())`, puis un dictionnaire
src/Libraries/Nop.Services/Orders/OrderTotalCalculationService.cs:608 | Modification d'une commande : un `GetOrderItemByIdAsync` par ligne | Précharger une fois `GetOrderItemsAsync(order.Id)` dans un dictionnaire
src/Libraries/Nop.Services/Catalog/ProductAttributeFormatter.cs:193 | Concaténations `+=` répétées avec `string.Format` dans la boucle des attributs (à chaque affichage du panier ou d'une commande) | `StringBuilder` / `AppendFormat`
src/Libraries/Nop.Services/Orders/OrderProcessingService.cs:2134 | Messages d'erreur construits avec `+=` dans une boucle (aussi aux lignes 2545, 2699, 2886 et 3049). Chemin rare, gain minime | `string.Join(". ", result.Errors.Select((e, i) => $"Error {i}: {e}"))`
src/Libraries/Nop.Core/ComponentModel/GenericDictionaryTypeConverter.cs:105 | Sérialisation d'un dictionnaire avec `+=` dans une boucle. Gain faible | `string.Join(";", dict.Select(kv => $"{k}, {v}"))`, ou un `StringBuilder`

Je ne suis pas allé plus loin que ces fichiers : il reste environ 200 candidats du même type (appels en boucle, souvent servis par le cache) dans le JSON. Je peux préparer les corrections pour les quatre premiers, avec une mesure avant/après du nombre de requêtes SQL, si vous le souhaitez.

## nopCommerce, sans la skill : la réponse complète du modèle

J'ai relu à la main les chemins de code les plus sollicités. Aucun fichier n'a été modifié et je n'ai rien exécuté ni mesuré : les priorités ci-dessous sont estimées d'après le code, pas d'après des profils.

**Vue d'ensemble.** Le dépôt est déjà bien optimisé. La plupart des lectures en base passent par le cache statique ou par le cache de requête : clients, rôles, permissions, prix, URL, chaînes localisées, correspondances magasin/ACL, catégories. Les problèmes qui restent sont surtout :
- des écritures en base faites à chaque navigation ;
- des traitements processeur coûteux répétés (expressions régulières, threads bloqués) ;
- quelques chargements sans pagination ;
- quelques lectures en base faites une par une dans des boucles.

Plusieurs viennent de la conception d'origine de nopCommerce et non d'une régression récente. Ils restent tous confirmés à la lecture.

**À traiter en priorité :**
- **Détection des robots** : chaque requête teste l'en-tête User-Agent contre une seule expression régulière géante, non compilée, qui contient des milliers de motifs.
- **Envoi des e-mails** : toute la file d'attente est chargée, corps compris, à chaque exécution de la tâche, et chaque e-mail ouvre sa propre connexion SMTP.
- **Fils d'exécution bloqués** : la génération des miniatures et la prise de commande attendent du code asynchrone de façon synchrone (`.Wait()` / `.Result`) en tenant un mutex système.
- **Écriture à chaque page vue** : la dernière page visitée est enregistrée en base à presque chaque GET.

**Liste des problèmes confirmés** (fichier:ligne | problème | correction proposée)

1. src/Libraries/Nop.Services/Helpers/BrowscapXmlParser.cs:125 | La détection des robots repose sur une seule expression régulière qui réunit des milliers de motifs avec `.*?`, sans `RegexOptions.Compiled`. `WebWorkContext.cs:228` l'appelle à chaque requête, avant même de chercher le client authentifié. | Utiliser `RegexOptions.Compiled` (ou `NonBacktracking`) avec un délai maximal. Mettre en cache le résultat par User-Agent (cache mémoire limité en taille). Ne faire ce test qu'après avoir vérifié le cookie d'authentification.
2. src/Libraries/Nop.Services/Messages/QueuedMessagesSendTask.cs:44 | Toute la file d'e-mails non envoyés est chargée à chaque exécution (`pageSize = int.MaxValue`), corps HTML compris, plus une requête de comptage. Ensuite seuls `MaxNumberOfEmails` messages par compte sont envoyés (ligne 51). | Paginer la requête (par exemple 500 messages) ou filtrer et limiter par compte côté SQL.
3. src/Libraries/Nop.Services/Messages/EmailSender.cs:185 | Chaque e-mail crée une connexion SMTP complète (TCP, TLS, authentification) puis la ferme (lignes 185 à 187). La tâche de la file appelle cette méthode en boucle. | Ouvrir un seul client SMTP par compte et par lot dans `QueuedMessagesSendTask`, puis envoyer tous les messages sur cette connexion.
4. src/Libraries/Nop.Services/Messages/QueuedMessagesSendTask.cs:86 | Une instruction UPDATE est envoyée pour chaque e-mail, un par un. | Regrouper les mises à jour en fin de lot (`UpdateAsync(IList)`) ou faire une seule mise à jour de masse.
5. src/Presentation/Nop.Web.Framework/Mvc/Filters/SaveLastVisitedPageAttribute.cs:117 | Une écriture `GenericAttribute` est faite à presque chaque GET dès que l'URL change, donc à chaque navigation (l'INSERT est à la ligne 102). | Désactiver `StoreLastVisitedPage` par défaut, ou limiter la fréquence comme le fait `SaveLastActivityAttribute`, ou stocker l'information en cookie ou en session.
6. src/Libraries/Nop.Services/Media/PictureService.cs:571 | `SaveThumbAsync(...).Wait()` est appelé sous un `Mutex` nommé : le fil reste bloqué pendant les entrées-sorties, ce qui épuise le pool de fils lors de pics de génération de miniatures. Même problème aux lignes 472 et 618. | Utiliser un verrou asynchrone par fichier (`SemaphoreSlim` dans un dictionnaire concurrent par clé, ou l'`ILocker` existant) et faire `await SaveThumbAsync`.
7. src/Libraries/Nop.Services/Orders/OrderProcessingService.cs:1709 | `placeOrder(details).Result` (ainsi que `.Result` et `.Wait()` aux lignes 1700, 1705 et 1712) est exécuté sous un `Mutex` système : toute la prise de commande, appels de paiement compris, bloque un fil. | Remplacer le mutex par un verrou asynchrone par client (`ILocker.PerformActionWithLockAsync`) et attendre chaque appel avec `await`.
8. src/Libraries/Nop.Services/Messages/Tokenizer.cs:108 | Deux `new Regex(..., RegexOptions.Compiled)` sont créés à chaque appel (lignes 108 à 111), donc génération de code IL pour chaque sujet et chaque corps d'e-mail. C'est le cas le plus coûteux possible. | Déclarer ces deux expressions en `static readonly` (ou avec `[GeneratedRegex]`).
9. src/Presentation/Nop.Web/Controllers/CatalogController.cs:404 | L'autocomplétion de recherche, appelée à chaque frappe, construit des `ProductOverviewModel` complets (avis, `CanAddReview`, listes de souhaits, descriptions…) alors qu'elle n'utilise que le nom, l'URL et l'image. | Créer une projection légère (nom localisé, SeName, URL de la première image) et mettre la réponse en cache par terme, langue et magasin.
10. src/Presentation/Nop.Web/Factories/ProductModelFactory.cs:639 | `CanAddReviewAsync` est appelé pour chaque produit de chaque liste. Quand `OneReviewPerProductFromCustomer` est activé, cela fait une requête paginée sans cache (comptage plus lecture, avec sous-requêtes ACL et magasin) par produit (`ProductReviewService.cs:431`). | Calculer cette valeur uniquement sur la fiche produit, ou charger en une seule requête la liste des produits déjà notés par le client courant.
11. src/Presentation/Nop.Web/Factories/ProductModelFactory.cs:1761 | La page des avis charge tous les avis approuvés sans pagination (`pageSize = int.MaxValue`). | Paginer avec `pageIndex` et `pageSize` et ajouter la navigation entre pages.
12. src/Presentation/Nop.Web/Factories/ProductModelFactory.cs:1785 | Sur la page des avis, plusieurs lectures sont faites pour chaque avis : le client, ses rôles pour `IsGuest`, et l'avatar via `GenericAttribute` puis `Picture` (lignes 1785 à 1818). | Précharger en une fois les clients (`GetCustomersByIdsAsync`), leurs rôles et les identifiants d'avatars pour les avis de la page.
13. src/Libraries/Nop.Services/Localization/LocalizationService.cs:268 | Une fois le dictionnaire complet des chaînes en cache (après ouverture de l'écran des ressources en administration), chaque `GetResourceAsync` déclenche deux `RemoveAsync` (lignes 268 et 269). Avec Redis, cela fait des allers-retours réseau pour chaque libellé de chaque page. | Faire ces suppressions une seule fois, au moment où le dictionnaire complet est créé (dans la fonction de chargement), et non à chaque lecture.
14. src/Libraries/Nop.Services/Seo/UrlRecordService.cs:1203 | `GetAllUrlRecordsAsync` met en cache toute la table `UrlRecord` puis filtre en mémoire, y compris `Contains(slug)` (lignes 1203 à 1215). La mémoire grossit avec le catalogue et le filtrage est linéaire. | Filtrer et paginer en SQL (`GetAllPagedAsync` avec `Where`), sans mettre la table entière en cache.
15. src/Presentation/Nop.Web/Areas/Admin/Factories/ProductModelFactory.cs:867 | Dans la liste des produits en administration, chaque ligne lance sa propre requête d'image sans cache, plus `GetTotalStockQuantityAsync` (ligne 871). | Utiliser `GetProductsImagesIdsAsync(productIds)` (requête groupée qui existe déjà) et calculer les stocks de toute la page en une seule requête.
16. src/Libraries/Nop.Services/Catalog/ProductService.cs:1496 | `GetTotalStockQuantityAsync` fait deux requêtes `SumAsync` sur la même table (lignes 1496 et 1498). | Faire une seule requête qui calcule `Sum(StockQuantity - ReservedQuantity)`, ou un GroupBy avec les deux sommes.
17. src/Libraries/Nop.Services/Catalog/ProductService.cs:2115 | Les ventes croisées du panier sont chargées produit par produit avec `GetProductByIdAsync`. | Utiliser `GetProductsByIdsAsync(ids)` en un seul appel, puis filtrer.
18. src/Libraries/Nop.Services/Media/PictureService.cs:467 | Pour l'image par défaut, le fichier est lu et décodé deux fois (`SKBitmap.Decode(filePath)` puis `SKCodec.Create(filePath)`, lignes 467 et 468). | Créer d'abord le `SKCodec` sur un seul flux, puis faire `SKBitmap.Decode(codec)`, comme dans la branche `AutoOrientImage`.

