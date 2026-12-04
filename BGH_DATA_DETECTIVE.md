# 🔍 Défi BGH Experts & Conseils — Data Detective : peut-on faire confiance à ce résultat ?

**Projet national :** Le Musée du Futur (2006–2046)  
**Thème :** Qualité des données, contrôle de cohérence, Agent Inspecteur IA outillé (Groq) et traçabilité des décisions.

## En bref (pour le jury)

| | |
| --- | --- |
| **Application en ligne** (sans compte) | <https://www.gitpushnpray.eu/data-detective> |
| **Cas phare, sur la fiche de l'œuvre** | <https://www.gitpushnpray.eu/expo/crispr-2012#data-detective> |
| **Code source** (dépôt public) | <https://github.com/GIT-PUSH-n-PRAY/nuit-de-linfo-2026> |
| **Le contrôle dans le code** | `src/features/bgh/` : moteur de contrôle et scénarios (`engine.ts`), registre des décisions (`decisionStore.ts`), interface (`components/`, `pages/`) |
| **L'Agent Inspecteur IA** | `server/bghAgent.mjs`, servi par la fonction `api/bgh-agent.js` (Groq `openai/gpt-oss-120b` puis `gpt-oss-20b` ; repli déterministe si Groq ne répond pas) |
| **Le résultat contrôlé** | le Top 3 « Dans la même veine », calculé dans `src/lib/exhibits.ts` |
| **Tests** | `src/features/bgh/bgh.test.tsx`, `src/features/bgh/bghAgentServer.test.ts` (`npm test`) |

L'humain garde toujours la décision finale : l'Agent propose, explique et chiffre ; c'est le visiteur qui accepte la correction ou laisse l'anomalie à vérifier, avec un motif obligatoire, horodaté dans le registre.

---

## 1. Où trouver le contrôle et l'Agent Inspecteur BGH ?

Deux points d'accès directs et synchronisés sont intégrés au projet national :

1. **En situation réelle sur chaque fiche d'œuvre (cas phare : `/expo/crispr-2012#data-detective`) :**
   - Ouvrez l'œuvre **CRISPR-Cas9, les ciseaux génétiques** (`/expo/crispr-2012`).
   - En bas de la fiche, juste au-dessus du classement **« Dans la même veine »**, cliquez sur le badge **« 🔍 Anomalie détectée — Peut-on s'y fier ? »** ou sur **« Contrôler la fiabilité »**.
2. **Depuis la barre de navigation principale (`/data-detective`) :**
   - Cliquez sur **« Data Detective »** dans le bandeau supérieur du musée pour ouvrir le **Poste de Contrôle, l'Agent Inspecteur IA et le Registre de Traçabilité**.

---

## 2. Quel résultat est contrôlé et quelle valeur ajoute l'Agent IA (Groq) ?

Le musée affiche sur chaque page d'œuvre un classement Top 3 intitulé **« Dans la même veine »**, calculé selon la règle déterministe (`src/lib/exhibits.ts`) :

$$\text{Score}(A, B) = +2 \text{ (si même salle)} + 3 \times (\text{nombre de tags partagés}) - \frac{|\text{année}_A - \text{année}_B|}{40}$$

### Preuve déterministe sur le cas phare (`crispr-2012`)
- **Anomalie par défaut (Doublon de données) :** Dans le flux brut `2046 → 2026`, la fiche *L'enzyme qui mange le plastique* (`enzyme-plastique-2018`, salle *Inventions*) contient le tag `"biologie"` **3 fois en doublon**. Sans dédoublonnage, elle reçoit `+9 pts` de tags au lieu de `+3 pts`, atteignant **8,85 pts (rang #2)** devant *Le premier rein imprimé* (`organes-imprimes-2034`, salle *Santé*, relégué au **rang #3** avec **4,45 pts**).
- **Après correction (dédoublonnage) :** *L'enzyme qui mange le plastique* revient à **2,85 pts (rang #3)** et *Le premier rein imprimé* retrouve sa **2ᵉ place (4,45 pts)** avec **1,60 pt** de marge de sécurité.

### Valeur ajoutée de l'Agent Inspecteur BGH (Architecture Neuro-Symbolique Groq `/api/bgh-agent`)
Contrairement à un LLM seul qui pourrait halluciner des calculs, l'**Agent Inspecteur BGH** (`openai/gpt-oss-120b` / `openai/gpt-oss-20b` côté serveur via `GROQ_API_KEY`, avec repli déterministe automatique hors-ligne) appelle **4 outils déterministes** avant de formuler son avis :
1. **`inspect_anomaly_math` :** vérifie au centième près les scores avant/après et les marges de stabilité.
2. **`audit_story_vs_metadata` :** recoupe le texte historique libre (`story`, `summary`) avec les champs structurés (`year`, `real`, `room`, `tags`).
3. **`sensitivity_counterfactual` :** teste la robustesse du classement corrigé face aux variations de pondération.
4. **`inspect_governance_history` :** vérifie la cohérence avec les décisions déjà enregistrées dans le registre.

L'utilisateur dispose ainsi de **4 capacités agentiques** à haute valeur ajoutée :
- **⚡ Enquête autonome avec trace d'outils visible :** affiche la liste des outils exécutés, le score de confiance, le croisement récit ↔ JSON et un **copilote de motif en 1 clic** (l'humain garde toujours la décision finale).
- **🧪 Générateur de cas piège IA (`ai_custom`) :** invente à la volée une corruption réaliste (inversion OCR d'année, confusion de salle, synonymes non normalisés), l'injecte dans le moteur exact et met à jour le comparateur en direct.
- **💬 Contre-interrogatoire de l'Agent :** répond aux questions libres en citant les chiffres exacts du catalogue.
- **📄 Procès-Verbal d'Audit IA :** synthétise l'ensemble du registre de traçabilité en un mémo exécutif exportable en Markdown sur `/data-detective`.

---

## 3. Comment rejouer le cas (en 3 clics) ?

1. Ouvrez <https://www.gitpushnpray.eu/expo/crispr-2012#data-detective> (ou <https://www.gitpushnpray.eu/data-detective>).
2. Testez les scénarios **Doublon de données**, **Donnée manquante**, **Donnée incohérente**, ou cliquez sur **« ⚡ Lancer l'enquête de l'Agent BGH »** / **« 🧪 Générer un cas piège IA »**. Cliquez à tout moment sur **« ↻ Rejouer le cas »** pour revenir à l'état brut initial sans perdre l'historique.
3. Saisissez un **motif** (ou cliquez sur **« Utiliser ce motif d'audit »** proposé par l'Agent), puis choisissez **« Accepter la correction proposée »** (réordonne les cartes en direct) ou **« Laisser l'anomalie à vérifier »** (conserve le résultat brut avec badge `⚠ Anomalie à vérifier`).

---

## 4. Démo vidéo (≤ 90 secondes) et trois captures légendées

Démo vidéo (89 s) : déposée sur la plateforme avec le rendu. Elle rejoue le cas phare sur le site en ligne, de la preuve au registre.

1. **Capture 1 : le résultat et sa preuve.** Sur la fiche CRISPR-Cas9, la règle de calcul et la donnée brute : le tag « biologie » apparaît 3 fois sur « L'enzyme qui mange le plastique ». Chaque tag partagé valant +3 pts, elle obtient 8,85 pts et passe au rang #2.

   ![Capture 1 : règle de calcul, donnée brute et tableau des scores](docs/media/bgh/capture-1-resultat-et-preuve.jpg)

2. **Capture 2 : l'incohérence rejouée, avant / après.** Après dédoublonnage, « Le premier rein imprimé » retrouve la 2ᵉ place (4,45 pts) et l'enzyme tombe à 2,85 pts (rang #3), avec 1,60 pt de marge.

   ![Capture 2 : classement initial et classement estimé après correction](docs/media/bgh/capture-2-avant-apres.jpg)

3. **Capture 3 : la décision enregistrée.** La correction est acceptée avec son motif ; le registre de `/data-detective` garde le choix, le motif, l'horodatage et les classements avant / après.

   ![Capture 3 : registre de traçabilité avec la décision et son motif](docs/media/bgh/capture-3-decision-registre.jpg)
