# Fonctionnalité : Prédiction Montée / Descente

## Présentation

L'onglet **"Prédiction Montée / Descente"** permet de simuler l'issue de la fin de saison pour une équipe d'un club, et de visualiser les probabilités de terminer premier (montée), de se maintenir ou de descendre.

La simulation combine :
1. **Les résultats que vous choisissez** pour les matchs restants de votre équipe (victoire / nul / défaite, avec score personnalisé optionnel).
2. **Une simulation Monte Carlo** sur tous les autres matchs restants de la division, selon le mode sélectionné (**Élo** ou **Neutre 50/50**).

## Principe de fonctionnement

### Étape 1 — Sélection de l'équipe

Dès l'ouverture de l'onglet, la liste des équipes du club sélectionné s'affiche. Chaque équipe appartient à une division spécifique (ex: Division 3C, Division 4F, etc.). Cliquez sur une équipe pour charger sa division et ses matchs restants.

### Étape 2 — Simulation de vos matchs

Pour chaque match restant de votre équipe, vous pouvez choisir :
- **V** — Victoire de votre équipe
- **N** — Match nul
- **D** — Défaite de votre équipe
- **⚙** — Score personnalisé (ex: 5.5 - 4.5), avec un total limité au nombre d'échiquiers de la division

Les résultats sont persistés dans le `localStorage` (clé `interclub_predictions_{clubId}`), donc conservés d'une session à l'autre.

### Étape 3 — Monte Carlo sur les autres matchs

Une fois vos résultats saisis, les matchs restants **des autres équipes** de la division sont simulés 2 500 fois (Monte Carlo) selon le mode choisi :

| Mode | Principe |
|------|----------|
| **Élo** | Chaque équipe a un Elo de saison. La probabilité de gagner un match dépend de la différence d'Elo entre les deux équipes. Un léger bruit de forme (±35 Elo) est ajouté à chaque simulation. |
| **Neutre (50/50)** | Chaque match a 50 % de chances d'être gagné par l'une ou l'autre équipe, et un taux de nul faible. Utile quand on ne veut pas pénaliser les outsiders. |

Les probabilités de montée, de maintien et de descente sont calculées à partir de la distribution des rangs obtenus sur les 2 500 simulations.

## Règles de calcul

### Nombre d'échiquiers par division

| Division | Échiquiers |
|----------|------------|
| Division 1 & 2 | 8 |
| Division 3 | 6 |
| Division 4, 5, 6 | 4 |

### Points

- Victoire d'équipe : 2 points de match
- Nul d'équipe : 1 point de match
- Défaite d'équipe : 0 point de match

Les points de tableau (échiquiers) servent de critère de départage.

### Seuils de montée / maintien / descente

Ces seuils dépendent de la division et du nombre d'équipes (règles officielles FRBE). Ils sont affichés dans le bandeau "Règles division X" sous le tableau de projections.

## Persistance

Les simulations sont enregistrées automatiquement dans le navigateur :

```
localStorage key: interclub_predictions_{clubId}
```

Elles survivent au rafraîchissement de la page. Pour les réinitialiser, cliquez sur le bouton **"Réinitialiser"** en haut de l'onglet.

## Prérequis techniques

- **Frontend uniquement** : Les données des clubs, équipes et divisions proviennent de l'API FRBE (via proxy Vite en dev, rewrites Vercel en prod). Aucun appel au backend Express n'est requis pour utiliser cette feature.
- **Backend** : Optionnel. Sert uniquement aux fonctionnalités de directeur (compositions sauvegardées, présences, authentification). Si le backend est indisponible, l'onglet Prédiction fonctionne normalement.

## Fichiers clés

| Fichier | Rôle |
|---------|------|
| `interclub-dashboard/src/components/prediction/PredictionTab.tsx` | Composant UI : sélection d'équipe, saisie des simulations, affichage des projections |
| `interclub-dashboard/src/domain/prediction.ts` | Logique métier : application des simulations sur la division, orchestration du Monte Carlo |
| `interclub-dashboard/src/domain/projections.ts` | Moteur Monte Carlo (`runMonteCarloSimulation`), calcul des projections et probabilités |
| `interclub-dashboard/src/domain/__tests__/prediction.test.ts` | 13 tests unitaires sur la logique de prédiction |
| `interclub-dashboard/src/components/layout/Navbar.tsx` | Ajout de l'onglet "Prédiction Montée/Descente" |
| `interclub-dashboard/src/App.tsx` | Intégration du composant `PredictionTab` dans le routeur d'onglets |

## Limites connues

- Les probabilités reflètent l'état actuel du classement et le nombre de matchs restants. Si les leaders ont déjà une avance importante, leur probabilité de montée restera élevée même après quelques défaites simulées de votre part — c'est mathématiquement attendu.
- Le Monte Carlo ne simule que les matchs **restants** de la division. Les matchs déjà joués sont figés avec leurs résultats réels.
- En mode Élo, les différences d'Elo peuvent être faibles entre équipes de même division, rendant les prédictions proches du 50/50.
