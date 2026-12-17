# SOPPEC — prototype de homepage

Homepage HTML/CSS/JS statique, fidèle à la maquette `HP.png`.

- **Hero** : diaporama, recherche instantanée (produits, fiches techniques, articles, pages)
- **Nos univers** : cartes 3D et formes animées au survol (repris de `soppec-proto/v2`)
- **Savoir-faire** : chiffres animés
- **Fluo TP** : carrousel 3D three.js des 10 coloris (repris de `soppec-carousel`)
- **Catalogue, Actualités (articles en modale), En bref, CTA, footer**
- Formulaires Contact / Distributeur validés localement (aucun envoi)

Ouvrir `index.html` via un serveur local (`python3 -m http.server`) ou la page GitHub Pages.
`tools/build_assets.py` régénère `assets/js/masks.js` et les photos extraites de la maquette.

## v2 (`/v2/`)

Copie indépendante de la v1, à faire évoluer sans toucher à la racine.
- **Sélection de produits** : bombes alignées côte à côte, toutes éclairées pareil (lumière directionnelle, plus de spot ni de lumière colorée au centre), matériaux plus mats.
- **Nos univers** : plus de formes colorées au survol. La carte s'agrandit de 30 px à gauche, à droite et en haut (masque), le titre prend la couleur du métier et la description s'affiche dessous.
