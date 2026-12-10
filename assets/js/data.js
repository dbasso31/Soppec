/* Contenus de la homepage (prototype) : actualités, univers, index de recherche. */
window.SOPPEC = (() => {
  const news = [
    { id:'nouvelle-generation', tag:'Innovation',
      title:'Une nouvelle génération de traceurs pensée pour le terrain',
      excerpt:'Le marquage au sol est une opération cruciale dans de nombreux secteurs d’activités. Toutefois, garantir un tracé net, durable et efficace dans un entrepôt, un parking, sur un terrain de sport ou sur une zone industrielle peut se révéler complexe.',
      body:['Le marquage au sol est une opération cruciale dans de nombreux secteurs d’activités. Toutefois, garantir un tracé net, durable et efficace dans un entrepôt, un parking, sur un terrain de sport ou sur une zone industrielle peut se révéler complexe.',
            'Notre nouvelle génération de traceurs combine une formulation plus couvrante, une valve 360° qui fonctionne tête en bas et un diffuseur anti-colmatage, pour des tracés précis du premier au dernier jet.',
            'Les premiers essais sur chantier montrent une meilleure tenue sur sols humides et une visibilité prolongée jusqu’à 12 mois en extérieur.'] },
    { id:'guide-traceur', tag:'Produits',
      title:'Traceur de Chantier : Comment faire le bon choix ? Le Guide Complet !',
      excerpt:'Venez et laissez-nous vous guider dans le choix du Traceur de Chantier le plus adapté à vos besoins. Un guide Technima, leader du marquage en aérosol.',
      body:['Venez et laissez-nous vous guider dans le choix du Traceur de Chantier le plus adapté à vos besoins.',
            'Durée de visibilité, nature du support (terre, gravier, enrobé, béton), conditions météo, besoin de fluorescence ou de couleurs normées pour les réseaux : chaque critère oriente vers une référence précise de la gamme.',
            'Ce guide passe en revue les familles FLUO TP, GEO TP et les peintures temporaires pour vous aider à choisir en quelques minutes.'] },
    { id:'production-responsable', tag:'Entreprise', img:'assets/img/c2.jpg',
      title:'SOPPEC renforce son engagement pour une production responsable',
      excerpt:'Réduction des solvants, gaz propulseurs à faible impact et recyclage des emballages : SOPPEC poursuit sa démarche RSE sur son site de production.',
      body:['SOPPEC poursuit sa démarche de responsabilité sociétale et environnementale sur son site de production.',
            'Réduction des COV dans nos formulations, gaz propulseurs à faible impact, optimisation énergétique de l’usine et filière de recyclage des aérosols vides : autant d’actions concrètes engagées cette année.',
            'Une démarche qui s’inscrit dans notre promesse : performance au juste coût et respect de l’homme et de l’environnement.'] },
    { id:'geo-tp', tag:'Produit du mois', featured:true,
      title:'GEO TP<br>les traceurs pensée pour le terrain',
      excerpt:'Le marquage au sol est une opération cruciale dans de nombreux secteurs d’activités. Toutefois, garantir un tracé net, durable et efficace dans un entrepôt, un parking, sur un terrain de sport ou sur une zone industrielle peut se révéler complexe.',
      body:['GEO TP est le traceur de référence pour les géomètres et les équipes de topographie.',
            'Sa formulation haute opacité adhère sur tous les supports de chantier et reste visible plusieurs mois, même sous trafic. Disponible en 8 couleurs normées réseaux.',
            'Le marquage au sol est une opération cruciale dans de nombreux secteurs d’activités : GEO TP garantit un tracé net, durable et efficace.'] },
  ];

  const univers = [
    { name:'Marquage BTP & Construction', img:'assets/img/c1.jpg', color:'#ff7504' },
    { name:'Marquage secteur forestier', img:'assets/img/c2.jpg', color:'#77c860' },
    { name:'Ligne et signalisation', img:'assets/img/c3.jpg', color:'#6584fe' },
    { name:'Marquage événementiel', img:'assets/img/c4.jpg', color:'#a041cc' },
    { name:'Produits techniques', img:'assets/img/c5.jpg', color:'#bba55a' },
    { name:'Soppec Colors', img:'assets/img/c6.jpg', color:'#d99ff4' },
  ];

  const fluoColors = ['Jaune','Orange','Rouge','Rose','Violet','Bleu','Bleu ciel','Vert','Blanc','Noir'];
  const tracingColors = ['Bleu','Jaune','Gris','Noir','Rouge','Blanc','Vert'];

  /* index de recherche : type, libellé, mots-clés, action */
  const index = [
    ...fluoColors.map((c,i) => ({ type:'Produit', label:`FLUO TP ${c} fluo — traceur de chantier`, kw:'traceur chantier fluo tp aérosol btp '+c, act:{fluo:i, line:'fluo'} })),
    ...tracingColors.map((c,i) => ({ type:'Produit', label:`TRACING PRO ${c} — peinture de marquage au sol`, kw:'tracing pro peinture marquage sol ligne traçage line '+c, act:{fluo:i, line:'tracing'} })),
    { type:'Produit', label:'GEO TP — traceur pour géomètres', kw:'geo tp traceur géomètre topographie réseaux', act:{news:'geo-tp'} },
    { type:'Produit', label:'Peinture de traçage pour gazon', kw:'gazon sport terrain ligne traçage peinture', act:{section:'univers'} },
    { type:'Produit', label:'Poignées de marquage', kw:'poignée canne accessoire marquage', act:{section:'catalogue'} },
    { type:'Produit', label:'Pochoirs de marquage', kw:'pochoir lettre chiffre accessoire', act:{section:'catalogue'} },
    { type:'Produit', label:'Marqueurs forestiers', kw:'forêt bois arbre forestier marquage', act:{section:'univers'} },
    { type:'Fiche technique', label:'Fiche technique FLUO TP (PDF)', kw:'fiche technique fds sécurité fluo tp pdf', act:{toast:'Fiche technique FLUO TP : téléchargement disponible dans la version finale.'} },
    { type:'Fiche technique', label:'Fiche de données de sécurité GEO TP (PDF)', kw:'fiche technique fds sécurité geo tp pdf', act:{toast:'FDS GEO TP : téléchargement disponible dans la version finale.'} },
    { type:'Fiche technique', label:'Catalogue produits 2026 (PDF)', kw:'catalogue pdf gamme produits', act:{download:true} },
    ...news.map(n => ({ type:'Article', label:n.title.replace('<br>',' — '), kw:n.tag+' '+n.excerpt, act:{news:n.id} })),
    ...univers.map(u => ({ type:'Métier', label:u.name, kw:'métier univers secteur '+u.name, act:{section:'univers'} })),
    { type:'Page', label:'À propos — notre savoir-faire depuis 1962', kw:'à propos histoire entreprise 1962 chiffres', act:{section:'savoir-faire'} },
    { type:'Page', label:'Devenir distributeur', kw:'distributeur revendeur partenaire', act:{modal:'distributeur'} },
    { type:'Page', label:'Contact', kw:'contact expert devis téléphone', act:{modal:'contact'} },
  ];

  return { news, univers, fluoColors, index };
})();
