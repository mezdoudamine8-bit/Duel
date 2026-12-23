# DUEL
Jeu 1v1 : devine ton personnage avant l’adversaire. Premier à 3 points. Pas de compte.

## Local
Node 20+. `npm install`, puis `npm start` (ou `npm run dev`), et ouvre http://localhost:3000 dans deux onglets. Tests : `npm test` (logic.test.js : règles ; duel.test.js : deux clients réseau, pas encore exécuté). Aucune étape de compilation.
Variables : voir `.env.example` (`node --env-file=.env server/index.js`).

## Production
1. Héberge sur un service Node avec WebSocket (Render, Railway, Fly.io) ou via le Dockerfile. Commande : `npm start`.
2. HTTPS obligatoire, sinon le micro est bloqué (sauf sur localhost).
3. Configure un TURN (coturn ou service géré) avec les trois variables TURN. Ces identifiants sont visibles des navigateurs : utilise des identifiants limités et renouvelés.
4. Une seule instance : les salons sont en mémoire et perdus au redémarrage.

## Équité et limites
- Ton personnage n’est jamais envoyé à ton navigateur avant la fin de la manche.
- Mode Écrit : les propositions sont vérifiées par le serveur. Les réponses Oui/Non ne peuvent pas l’être (question libre) : un joueur peut mentir. Le personnage est verrouillé et l’historique reste visible à la révélation.
- Mode Voix : orthographe exacte acceptée automatiquement, sinon l’adversaire confirme (refus après 30 s sans réponse). Il peut refuser à tort.
- Déconnexion : 15 s pour revenir (rafraîchissement du même onglet), ensuite forfait.
- Pas de protection contre un joueur qui ouvre deux sessions ni de limite par adresse IP.
