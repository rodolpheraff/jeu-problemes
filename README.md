# Le Jeu des Problemes 🔥

Party game entre amis, inspire du "jeu des problemes" des Marseillais, melange avec un trivial poursuite drole. PWA jouable sur un seul telephone qu'on se passe.

**Jouer en ligne :** https://rodolpheraff.github.io/jeu-problemes/

## Principe

A chaque tour, le joueur actif tire une carte parmi 5 categories. Chaque carte distribue un 🔥 a quelqu'un :

| Categorie | Regle |
|---|---|
| 💣 J'ai un probleme | Lis la phrase et designe la personne qui colle le mieux : elle prend le 🔥 |
| 👉 Le plus susceptible | Tout le monde pointe quelqu'un a 3 : le plus pointe prend le 🔥 |
| 🧠 Culture inutile | QCM. Bonne reponse : tu donnes le 🔥. Mauvaise : tu le prends |
| 🎭 Cap ou pas cap | Defi reussi : tu donnes le 🔥. Rate ou refuse : tu le prends |
| 💬 Cash ou esquive | Reponse cash : tu donnes le 🔥. Esquive : tu le prends |

A la fin : celui qui a le **moins** de 🔥 gagne ("Zero probleme"), celui qui en a le **plus** est **LE probleme de la soiree**.

- 2 a 10 joueurs (3+ conseille), 1 / 2 / 3 tours par joueur.
- Anti-repetition : les cartes deja jouees sont memorisees (localStorage), bouton "remettre a zero" sur l'accueil.

## Structure

- `cards.js` : **LA banque de cartes** (a editer pour en ajouter). Pour le trivia, la bonne reponse est toujours la premiere, le jeu melange a l'affichage.
- `app.js` : logique du jeu.
- `style.css` : design neon apero.
- `index.html`, `manifest.json`, `service-worker.js`, `icons/` : PWA.

⚠️ Apres modification, incrementer `VERSION` dans `service-worker.js` pour forcer la mise a jour hors-ligne.
