# Direction Artistique & Design System (Interclub Dashboard)

> **Design Read:** Tableau de bord sportif et associatif pour les membres adultes et seniors d'un club d'échecs belge (FRBE), dans un style chaleureux inspiré des tapis de tournoi et de la presse échiquéenne.
> **Dial:** ENERGY 2 / RHYTHM 3 / MOTION 1

---

## 1. Public & Priorités d'Usage
- **Utilisateurs** : Directeurs de tournoi, capitaines d'équipe, joueurs adultes et seniors du club.
- **Lisibilité avant tout** : Textes principaux à `14px–16px`, chiffres des scores et Elo en police tabulaire (`tabular-nums`), contrastes strictement conformes WCAG AA (minimum `4.5:1` pour le texte normal, `3:1` pour les grands titres et bordures interactives).
- **Zéro ambiguïté** : Toujours associer couleur + texte explicite (`Victoire`, `Partage`, `Défaite`, `Domicile`, `Déplacement`), jamais la couleur seule.

---

## 2. Palette & Couleurs (2 couleurs principales + 1 accent)
- **Neutres chauds (Base)** :
  - Fond de page chaud : `#FAF8F5` (ivoire doux, repose les yeux par rapport au blanc clinique).
  - Surfaces de cartes : `#FFFFFF` avec bordures nettes `#CBD5E1` / `#E2E8F0`.
  - Texte principal : `#0F172A` (ratio `16.8:1` sur `#FAF8F5`).
  - Texte secondaire lisible : `#334155` / `#475569` (ratio `> 7.5:1`).
- **Couleur primaire (Identité Échiquier & Club)** :
  - **Vert Tournoi profond** (`#064E3B` / `#065F46`) : évoque le feutre vert des tables de tournoi d'échecs, structure l'en-tête du club et signale les rencontres à domicile ainsi que les victoires.
- **Couleur d'accent (Chaleur & Exploits)** :
  - **Or / Ambre Trophée** (`#B45309` / `#92400E` sur fond crème `#FEF3C7`) : attire l'œil sur les moments forts (prochaine ronde, conflits de calendrier, exploits contre plus fort Elo).
- **Couleur sémantique d'alerte / défaite** :
  - **Rouge brique sobre** (`#991B1B` sur `#FEF2F2`) : indique clairement une défaite ou un écart à corriger sans agresser l'œil.

---

## 3. Typographie & Échelle
- **Police principale** : `'Inter'` (sans-serif très lisible, avec chiffres tabulaires pour aligner les scores et classements Elo).
- **Police secondaire (scores/Elo uniquement)** : `'JetBrains Mono'` uniquement pour les cotes Elo, matricules et scores chiffrés, jamais pour les gros titres.
- **Tailles minimales** : Éviter le micro-texte (`10px`–`11px`) sur les informations importantes ; privilégier `13px` (`text-xs`/`text-[13px]`) minimum pour les libellés et `14px`–`16px` pour les noms et scores.

---

## 4. Rythme & Mise en Page (RHYTHM 3)
Pour éviter la monotonie de sections identiques, chaque bloc adopte une composition adaptée à son rôle :
1. **En-tête du Club (Bandeau Vert Tournoi + Bandeau Indicateurs)** : Pose l'identité du club avec blason, titre fort et 4 indicateurs clés sur fond chaud.
2. **Prochaine Ronde (Mise en avant prioritaire)** : Affiches à venir avec badges francs `Domicile` / `Déplacement` et alerte calendrier si doublon FFE France.
3. **Dernière Ronde (Tableau de scores éditorial)** : Lignes structurées faciles à balayer du regard (Équipe, Adversaire, Lieu, Résultat + Score en gras) plutôt qu'une grille répétitive de cartes.
4. **Exploits & Tableau d'Honneur (Asymétrique)** : Mise en valeur des *Tombeurs de Géants* puis grille 3 colonnes distincte pour *Top Marqueurs*, *Performances TPR* et *Générations (Doyen & Espoir)*.

---

## 5. Accessibilité & Responsive Mobile
- **Cibles tactiles** : Minimum `44px` de hauteur sur les boutons et liens d'action sur mobile/tablette, avec espacement clair (`>= 8px`).
- **Reflow continu** : Passage progressif 1 colonne (mobile `< 640px`) -> 2 colonnes (tablette `640px–1024px`) -> multi-colonnes (desktop `> 1024px`) sans débordement horizontal ni troncature agressive des noms de joueurs.
- **Clavier & Mouvement** : Focus visible net sur chaque contrôle (`focus-visible:ring-2`), aucun `div` cliquable (uniquement `<button>` ou `<a href>`), et respect de `prefers-reduced-motion`.
