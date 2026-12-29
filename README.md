# Devises

Convertisseur de devises hors ligne (PWA, sans dépendance ni build).

- Glisser à gauche / droite : montants ×10 / ÷10.
- Champs en bas : conversion exacte dans les deux sens, avec + − × ÷ (touches au-dessus du champ).
- Toucher une ligne : montants intermédiaires (toucher à nouveau pour revenir).
- Toucher l'en-tête : taux, taux personnalisé, intervertir, choisir les devises (★ pour garder une favorite en tête de liste).
- Taux : [Exchange Rate API](https://www.exchangerate-api.com) (gratuit, sans clé, mise à jour quotidienne), conservés sur l'appareil.

Hébergement : tout serveur HTTPS statique (GitHub Pages par exemple). En local : `python3 -m http.server`.
Test : `node test.mjs`.
