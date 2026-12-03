# 🔍 Défi BGH Experts & Conseils — Data Detective : peut-on faire confiance à ce résultat ?

**Projet national :** Le Musée du Futur (2006–2046)  
**Thème :** Qualité des données, contrôle de cohérence et traçabilité des décisions.

---

## 1. Où trouver le contrôle dans l'application ?

Deux points d'accès directs et synchronisés sont intégrés au projet national :

1. **En situation réelle sur chaque fiche d'œuvre (cas phare : `/expo/crispr-2012#data-detective`) :**
   - Ouvrez l'œuvre **CRISPR-Cas9, les ciseaux génétiques** (`/expo/crispr-2012`).
   - En bas de la fiche, juste au-dessus du classement de recommandation **« Dans la même veine »**, cliquez sur le bouton **« Contrôler la fiabilité »** (ou sur le badge **« 🔍 Anomalie détectée — Peut-on s'y fier ? »**).
2. **Depuis la barre de navigation principale (`/data-detective`) :**
   - Cliquez sur **« Data Detective »** dans le bandeau supérieur du musée pour ouvrir le **Poste de Contrôle & Registre de Traçabilité** global.

---

## 2. Quel résultat est contrôlé et pourquoi ?

Le musée affiche sur chaque page d'œuvre un classement Top 3 de recommandations intitulé **« Dans la même veine »**, calculé selon la règle déterministe du moteur (`src/lib/exhibits.ts`) :

$$\text{Score}(A, B) = +2 \text{ (si même salle)} + 3 \times (\text{nombre de tags partagés}) - \frac{|\text{année}_A - \text{année}_B|}{40}$$

Dans le cas phare de **CRISPR-Cas9 (`crispr-2012`, salle Santé & Vivant)** :
- **Anomalie par défaut (Doublon de données) :** Dans le flux brut `2046 → 2026`, la fiche *L'enzyme qui mange le plastique* (`enzyme-plastique-2018`, salle *Inventions*) contient le tag `"biologie"` **3 fois en doublon**. Sans dédoublonnage préalable, elle reçoit `+9 pts` de tags au lieu de `+3 pts`, atteignant **8,85 pts (rang #2)** devant *Le premier rein imprimé* (`organes-imprimes-2034`, pourtant dans la même salle *Santé*, relégué au **rang #3** avec **4,45 pts**).
- **Après correction (dédoublonnage) :** *L'enzyme qui mange le plastique* revient à son score réel de **2,85 pts (rang #3)** et *Le premier rein imprimé* retrouve légitimement sa **2ᵉ place (4,45 pts)**.

---

## 3. Comment rejouer le cas (en 3 clics) ?

1. Rendez-vous sur `/expo/crispr-2012#data-detective` (ou `/data-detective`).
2. Dans le panneau **Data Detective** :
   - Consultez la **règle de calcul**, la **donnée brute vs donnée corrigée** et le **tableau de décomposition des scores**.
   - Utilisez les boutons de scénario pour rejouer au choix :
     - **Doublon de données** (`tags[]` triplé : `8,85 pts` → `2,85 pts`, inversion des rangs `#2` et `#3`),
     - **Donnée manquante** (`room: null` et `tags: []` sur *Les vaccins à ARN messager*, qui chute hors du Top 3 de `10,80 pts` à `-0,20 pts`),
     - **Donnée incohérente** (`year: 2194` hors bornes `2006–2046` sur *Le premier rein imprimé*, infligeant `-4,55 pts` de pénalité).
   - Cliquez à tout moment sur **« ↻ Rejouer le cas »** pour revenir à l'état brut initial sans effacer l'historique d'audit.
3. Saisissez un **motif** (ou cliquez sur une suggestion rapide), puis choisissez :
   - **« Accepter la correction proposée »** → recalcule et réordonne immédiatement les vraies cartes **« Dans la même veine »** de la page,
   - **« Laisser l'anomalie à vérifier »** → conserve le résultat brut avec un badge d'alerte **« ⚠ Anomalie à vérifier »**.
4. Rechargez la page ou ouvrez `/data-detective` : le choix retenu, son motif, l'horodatage et le comparatif avant/après restent intégralement consultables.

---

## 4. Script de démo vidéo (≤ 90 secondes) ou légendes des 3 captures

### Option A — Trois captures légendées prêtes à déposer
1. **Capture 1 — Résultat affiché et preuve de l'incohérence :** *Sur la fiche `/expo/crispr-2012`, la recommandation « Dans la même veine » place « L'enzyme qui mange le plastique » en #2 (8,85 pts) à cause d'un triplon du mot-clé « biologie » mis en évidence dans la règle de calcul et les données sources.*
2. **Capture 2 — Rejeu d'anomalie et comparaison Avant / Après :** *Le comparateur Data Detective confronte le classement brut biaisé au classement estimé après dédoublonnage (retour de « Le premier rein imprimé » au rang #2 avec 4,45 pts contre 2,85 pts pour l'enzyme).*
3. **Capture 3 — Décision utilisateur appliquée et traçabilité :** *Après validation avec motif justifié, les cartes « Dans la même veine » sont réordonnées en direct et la décision horodatée reste consultable sur l'œuvre ainsi que dans le registre global `/data-detective`.*

### Option B — Trame chrono pour vidéo de 75 secondes
- **0:00 – 0:20 :** Ouverture de `/expo/crispr-2012`, descente vers *« Dans la même veine »* : pourquoi une œuvre de la salle *Inventions* devance-t-elle une œuvre médicale de la salle *Santé* ?
- **0:20 – 0:45 :** Clic sur **« Contrôler la fiabilité »** : lecture de la formule, mise en évidence du triplon `"biologie"` dans les sources et comparaison côte à côte Avant / Après (+ démonstration rapide du bouton *Donnée incohérente 2194*).
- **0:45 – 1:15 :** Saisie du motif, clic sur **« Accepter la correction proposée »** (les 3 cartes se réordonnent en direct sous les yeux du visiteur), puis clic sur **« Registre d'audit »** (`/data-detective`) et **« Rejouer le cas »** pour prouver la persistance et la traçabilité complète.
