# Levain — Le pain, à la minute près.

Projet vitrine : l'application d'une boulangerie-pâtisserie artisanale (boulangerie, clients et chiffres fictifs). Labo du boulanger interactif, planning des fournées au glisser-déposer, silos de farine, vitrine en click & collect, comptoir des commandes et chiffres de la journée, réunis sur une seule page.

## Ouvrir
Double-cliquez sur `index.html`. Aucun serveur, aucune connexion ni clé API n'est nécessaire : les polices (Fraunces et Manrope, licence SIL OFL) sont intégrées dans `fonts.css` et toutes les illustrations (four, pains, viennoiseries, silos) sont dessinées en SVG.

## Fonctions
- **Labo du boulanger** : choisissez une recette (baguette tradition, campagne au levain, pain complet T80) puis réglez l'hydratation, le temps de pousse, la température du four, la durée de cuisson et la buée. Le pain dessiné en SVG change en direct : volume, affaissement en cas de sur-pousse, ouverture des grignes, couleur de la croûte (réaction de Maillard), farine ou graines sur le dessus.
- **Coupe de la mie** : les alvéoles grossissent avec l'hydratation et une pousse réussie ; une mie pas cuite devient grise et collante.
- **Enfourner** : animation de cuisson avec la lueur du four, un minuteur, la croûte qui dore progressivement et la courbe de température à cœur et de croûte (seuil de 96 °C pour une mie cuite). Note sur 100, verdict du chef et bouton « Réglage du chef ».
- **Planning des fournées** : 3 fours (deux fours à sole pour les pains, un four ventilé pour les viennoiseries et pâtisseries) de 4 h à 11 h. Les fournées se glissent du bac vers la grille (souris, doigt, ou clavier) ; un créneau occupé, un mauvais four ou un stock insuffisant refusent la fournée. Une fournée placée peut être déplacée ou retirée.
- **Silos et chambre froide** : farine T65, farine T80 et beurre se vident à chaque fournée planifiée et se remplissent quand on la retire ; alerte quand un stock passe sous 20 %.
- **Vitrine & click & collect** : 9 produits (pains, viennoiseries, pâtisseries, douceurs tunisiennes comme la tabouna, le bambalouni ou le makroudh), filtres par catégorie, stock en direct, panier avec quantités, créneaux de retrait limités à 3 commandes (les créneaux complets sont bloqués), contrôle du téléphone à 8 chiffres et code de retrait.
- **Comptoir** : commandes du jour triées par état (à préparer, prête, remise), recherche par code ou nom, barre de progression.
- **Chiffres** : ventes heure par heure avec info-bulles (souris, toucher, clavier), répartition par catégorie, panier moyen, pièce la plus vendue, invendus estimés.
- **Confort** : thème sombre / clair mémorisé, menu mobile, lien d'évitement, modale accessible, animations réduites si le système le demande. Réglages du labo, planning, stocks, panier, commandes et brouillon sont enregistrés dans le navigateur (`localStorage`), avec un bouton pour réinitialiser la démo.

## Structure
```
index.html   structure de la page
style.css    design, thèmes et responsive
app.js       logique (modèle de cuisson, dessin du pain, fournées, vitrine, comptoir, graphiques)
fonts.css    polices intégrées en base64
tests/       tests de bout en bout Playwright et résultats
```

## Tests
```
pip install playwright
python -m playwright install chromium
python tests/test_e2e.py
```
17 scénarios lancés en desktop (1440×900) et en mobile (390×844). Résultats : `tests/RESULTATS.md`.

---
Conçu et développé par **Rayen Ayed** — @rayen_ayed_ranos
