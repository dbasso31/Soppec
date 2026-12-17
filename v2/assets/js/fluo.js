/* Section « Fluo TP » — carrousel 3D repris du prototype soppec-carousel (three.js r1xx).
   Le cœur (bombes, matériaux, anneau, layout) est identique ; adaptations pour la page :
   - canvas dimensionné sur la section (et plus sur la fenêtre)
   - molette : seuls les gestes horizontaux (trackpad) tournent l'anneau, le scroll vertical reste libre
   - clavier ← → actif seulement quand la section est à l'écran
   - rendu en pause hors écran, intro au premier affichage
   - window.SoppecFluo.goTo(i) pour la recherche                               */
(() => {
'use strict';
const section = document.getElementById('fluo');
if (!section || !window.THREE) return;
try {
/* ---------- Data ---------- */
const FLUO = [
  {a:'Jaune',  b:'Fluo', hex:'#ffe600'},
  {a:'Orange', b:'Fluo', hex:'#ff5a00'},
  {a:'Rouge',  b:'Fluo', hex:'#e8141c'},
  {a:'Rose',   b:'Fluo', hex:'#ff1fa6'},
  {a:'Violet', b:'Fluo', hex:'#7a2cd6'},
  {a:'Bleu',   b:'Fluo', hex:'#1e63e8'},
  {a:'Bleu',   b:'Ciel', hex:'#27a9ef'},
  {a:'Vert',   b:'Fluo', hex:'#2ed44a'},
  {a:'Blanc',  b:'Fluo', hex:'#f2f2f2'},
  {a:'Noir',   b:'Fluo', hex:'#1a1a1d'},
];
const TRACING = [
  {a:'Bleu',  hex:'#3b52c8'},
  {a:'Jaune', hex:'#f0dc12'},
  {a:'Gris',  hex:'#a3a3a6'},
  {a:'Noir',  hex:'#1f1f22'},
  {a:'Rouge', hex:'#e2412b'},
  {a:'Blanc', hex:'#efefef'},
  {a:'Vert',  hex:'#1f9d55'},
];
let COLORS = FLUO, N = COLORS.length, STEP = Math.PI * 2 / N;

/* ---------- Renderer / scene ---------- */
const canvas = document.getElementById('fluo-gl');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping; /* v2 : rendu photo (couleurs moins « néon »), plus sombre */
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
camera.position.set(0, 8, 22);
const maxAniso = renderer.capabilities.getMaxAnisotropy();

/* ---------- Environment (studio softboxes drawn on a canvas) ---------- */
function makeEnv(){
  /* v2 : shooting studio en lumière latérale : grande boîte à lumière à gauche (reflet long et net sur le métal
     et le plastique), petite découpe à droite en contre-jour, face et dessus sombres pour le contraste */
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#141414'; g.fillRect(0,0,1024,512);
  g.filter = 'blur(14px)';
  g.fillStyle = '#ffffff'; g.fillRect(250,70,120,360);              // boîte principale, côté gauche
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(660,110,46,300); // découpe droite, plus fine
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(420,30,180,120); // très léger débouchage de face
  g.filter = 'none';
  return c;
}
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = new THREE.CanvasTexture(makeEnv());
envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.encoding = THREE.sRGBEncoding;
scene.environment = pmrem.fromEquirectangular(envTex).texture;

/* ---------- Lights ---------- */
/* v2 : éclairage latéral façon shooting studio : clé forte à gauche, découpe à droite, peu de face ; identique pour toutes */
const key = new THREE.DirectionalLight(0xfff4e8, 1.6);
key.position.set(-16, 6, 5); key.target.position.set(0,0,0);
scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xdfe8ff, .7); fill.position.set(14, 4, -2); scene.add(fill);   // découpe / contre-jour droite
const rim = new THREE.DirectionalLight(0xffffff, .35); rim.position.set(0,4,14); scene.add(rim);        // débouchage de face, faible
const accent = new THREE.PointLight(0xff5a00, 0, 28); /* conservée pour le code existant, éteinte */
scene.add(new THREE.HemisphereLight(0xffffff, 0x303030, .3));

/* ---------- v2 : modèle d'après la photo produit (proportions mesurées, rayon = 1) ----------
   fond métal roulé, corps imprimé (étiquette déroulée depuis la photo), épaulement métal,
   bague noire segmentée, bouchon : jupe + dôme haut avec grande fenêtre noire en creux et flèche */
const SKIRT = [[1.03,6.47],[1.03,6.55],[1.03,6.775],[.996,6.8]]; // bague colorée un peu plus épaisse que le dôme
/* d'après la vidéo : la coque colorée est ouverte au sommet (grand trou rond) et à l'avant (fenêtre) ;
   on y voit le bouchon intérieur noir et la buse */
const DOME = [[.985,6.85],[.97,6.92],[.945,7.0],[.915,7.08],[.885,7.15],[.84,7.22],[.785,7.29],[.72,7.35],[.65,7.4],[.58,7.44],[.51,7.47],[.47,7.48],[.445,7.47],[.435,7.43],[.435,7.36]];
const CAP_PTS = SKIRT.concat(DOME), CAP_LAST = CAP_PTS.length - 1;
const capVi = i => i / CAP_LAST;                       // v du i-ème point du profil
/* bruits partagés (créés une fois) : taches douces + grain fin */
const SMUDGE = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0,0,512,512); g.filter = 'blur(18px)';
  for (let i = 0; i < 140; i++){ const v = 60 + Math.random()*140 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`;
    g.beginPath(); g.ellipse(Math.random()*512, Math.random()*512, 10 + Math.random()*50, 6 + Math.random()*30, Math.random()*3, 0, 7); g.fill(); }
  g.filter = 'none'; return c; })();
const SMUDGE_FINE = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const im = g.createImageData(512,512); for (let i = 0; i < im.data.length; i += 4){ const v = 100 + Math.random()*56; im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=255; }
  g.putImageData(im,0,0); return c; })();
function makeCapTexture(hex){
  const W = 1024, H = 1024;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const [c, g] = mk(), [cb, b] = mk(), [cr, rg] = mk();
  const Y = v => H*(1 - v);
  /* plastique injecté satiné : rugosité ~.3 avec traces/variations douces, léger « peau d'orange » en relief,
     couleur un peu plus sombre dans les creux (bas de la jupe, autour de la fenêtre) */
  rg.fillStyle = 'rgb(78,78,78)'; rg.fillRect(0,0,W,H); rg.globalAlpha = .55; rg.drawImage(SMUDGE,0,0,W,H); rg.globalAlpha = 1;
  g.fillStyle = hex; g.fillRect(0,0,W,H);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = .1; g.drawImage(SMUDGE,0,0,W,H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const sh = g.createLinearGradient(0,H*(1-capVi(SKIRT.length-1)),0,H); sh.addColorStop(0,'rgba(0,0,0,0)'); sh.addColorStop(1,'rgba(0,0,0,.18)');
  g.fillStyle = sh; g.fillRect(0,H*(1-capVi(SKIRT.length-1)),W,H);
  b.fillStyle = '#808080'; b.fillRect(0,0,W,H);
  const cx = W/2;
  // fenêtre : ±41° autour de l'avant, du bas du dôme jusque près du sommet, coins arrondis
  const yTop = Y(capVi(SKIRT.length + 9.6)), yBot = Y(capVi(SKIRT.length - .5)), hw0 = W*.122;
  for (let y = Math.floor(yTop); y <= yBot; y++){
    const t = ((y - yTop)/(yBot - yTop))*2 - 1, k = Math.pow(1 - Math.pow(Math.abs(t),5), .2);
    const hw = hw0 * k, sh = .5 + .5*(y - yTop)/(yBot - yTop);   // un peu plus clair en bas (reflet du sol)
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(cx-hw-5, y, 2*hw+10, 1);
    g.fillStyle = `rgb(${40+12*sh|0},${40+12*sh|0},${43+12*sh|0})`; g.fillRect(cx-hw, y, 2*hw, 1);
    b.fillStyle = '#b8b8b8'; b.fillRect(cx-hw-7, y, 2*hw+14, 1);
    b.fillStyle = '#262626'; b.fillRect(cx-hw, y, 2*hw, 1);
    rg.fillStyle = 'rgb(165,165,165)'; rg.fillRect(cx-hw, y, 2*hw, 1);   // plastique noir satiné-mat (~.65)
  }
  // (v2 : plastique noir lisse et mat comme sur le modèle : plus de grain)
  // paroi intérieure du trou du sommet (2 derniers segments du profil) : anthracite mat
  { const yIn = Y(capVi(CAP_LAST - 2)); g.fillStyle = '#303033'; g.fillRect(0,0,W,yIn); b.fillStyle = '#808080'; b.fillRect(0,0,W,yIn); rg.fillStyle = 'rgb(160,160,160)'; rg.fillRect(0,0,W,yIn); }
  // flèche d'après le modèle : fine, ~63 % de la largeur de la fenêtre, légèrement décalée à droite, à mi-hauteur ;
  // pointe longue (la moitié de la flèche), tige fine ; en relief sombre (ombre dessous, arête claire dessus)
  const L = W*.154, x0 = cx - L*.5 + W*.012, xh = x0 + L*.5, x1 = x0 + L, my = yTop + (yBot - yTop)*.48, ah = 44, at = 11;
  const ar = new Path2D(); ar.moveTo(x0,my); ar.lineTo(xh,my-ah); ar.lineTo(xh,my-at); ar.lineTo(x1,my-at);
  ar.lineTo(x1,my+at); ar.lineTo(xh,my+at); ar.lineTo(xh,my+ah); ar.closePath();
  g.save(); g.translate(0,6); g.fillStyle = 'rgba(0,0,0,.55)'; g.fill(ar); g.restore();          // ombre portée
  g.fillStyle = '#1c1c1e'; g.fill(ar);
  g.save(); g.translate(0,-2); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; g.stroke(ar); g.restore();
  b.fillStyle = '#5a5a5a'; b.fill(ar);
  // (v2 : les nervures du dôme sont maintenant en relief, voir RIB_U plus bas)
  // jupe : crans + joint avec le dôme
  const yJ0 = Y(capVi(SKIRT.length - 1)), yJ1 = H;
  for (let i = 0; i < 20; i++){ const x = i/20*W;
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, yJ0, 3, yJ1-yJ0); b.fillStyle = '#404040'; b.fillRect(x, yJ0, 3, yJ1-yJ0); }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, yJ0-2, W, 4); b.fillStyle = '#383838'; b.fillRect(0, yJ0-2, W, 5);
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = maxAniso; t.wrapS = THREE.RepeatWrapping; t.offset.x = .5; return t; };
  const map = tex(c); map.encoding = THREE.sRGBEncoding;
  return {map, bump: tex(cb), rough: tex(cr)};
}
function makeCollarTexture(){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#2e2e31'; g.fillRect(0,0,1024,64);
  for (let i = 0; i < 16; i++){ const x = i/16*1024; g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x,0,2,64); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x+2,0,3,64); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso; t.wrapS = THREE.RepeatWrapping;
  return t;
}

const V = (x,y) => new THREE.Vector2(x,y);
// fond : jonc roulé, fond embouti
const baseGeo = new THREE.LatheGeometry([[.001,.09],[.55,.06],[.8,.02],[.86,0],[.9,.015],[.93,.05],[.945,.09],[.965,.12],[.975,.15],[.965,.17],[.985,.19],[.975,.21]].map(p=>V(...p)), 96);
/* étiquette sur un corps aux bords arrondis (haut et bas), v recalé sur la hauteur pour ne pas déformer l'image */
const LB0 = .21, LB1 = 5.82, labelPts = [];
for (let i = 0; i <= 6; i++){ const a = i/6*Math.PI/2; labelPts.push(V(.975 + .025*Math.sin(a), LB0 + .1*(1 - Math.cos(a)))); }
for (let i = 0; i <= 6; i++){ const a = i/6*Math.PI/2; labelPts.push(V(.975 + .025*Math.cos(a), LB1 - .1 + .1*Math.sin(a))); }
const labelGeo = new THREE.LatheGeometry(labelPts, 128);
{ const pos = labelGeo.attributes.position, uv = labelGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) - LB0)/(LB1 - LB0)); uv.needsUpdate = true; }
// épaulement : bande métal entre l'étiquette et la bague
const neckGeo = new THREE.LatheGeometry([[1.0,5.82],[1.0,5.95],[.99,5.99],[.975,6.02]].map(p=>V(...p)), 96);
const bandGeo = new THREE.LatheGeometry([[.975,6.02],[.995,6.04],[.998,6.45],[.98,6.47],[.001,6.47]].map(p=>V(...p)), 96);
const capGeo = new THREE.LatheGeometry(CAP_PTS.map(p=>V(...p)), 128);
const collarTex = makeCollarTexture();
/* nervures en relief sur le dôme (épaisseur réelle), de part et d'autre de la fenêtre et à l'arrière */
const RIB_U = [.2,.26,.32,.68,.74,.8,.04,.12,.88,.96];
const ribGeo = (() => {
  /* profil le long du dôme, échantillonné finement ; chaque nervure est une arête arrondie dont la hauteur
     part de l'épaisseur de la bague (affleurante en bas) et diminue progressivement jusqu'à 0 en haut */
  const prof = [SKIRT[SKIRT.length-1]].concat(DOME.slice(0,10)), S = 48, H0 = .034, HW = .028;
  const samp = []; for (let k = 0; k <= S; k++){ const f = k/S*(prof.length-1), i = Math.min(prof.length-2, Math.floor(f)), t = f - i;
    samp.push([prof[i][0]*(1-t) + prof[i+1][0]*t, prof[i][1]*(1-t) + prof[i+1][1]*t]); }
  const CS = [[-1,0],[-.6,.72],[-.25,.97],[0,1],[.25,.97],[.6,.72],[1,0]];   // section : arc
  const pos = [], idx = [];
  RIB_U.forEach(u => { const ph = (u - .5)*Math.PI*2, base = pos.length/3;
    samp.forEach(([rr,y], k) => {
      const a = samp[Math.max(0,k-1)], b = samp[Math.min(S,k+1)]; let tr = b[0]-a[0], ty = b[1]-a[1]; const l = Math.hypot(tr,ty); tr/=l; ty/=l;
      const nr = ty, ny = -tr, tt = k/S, h = H0*(1 - Math.pow(tt,1.4));              // normale sortante du profil, hauteur dégressive
      CS.forEach(([cx, cy]) => { const dph = cx*HW/Math.max(.2,rr), R = rr + nr*h*cy - .003, Yy = y + ny*h*cy;
        pos.push(R*Math.sin(ph+dph), Yy, R*Math.cos(ph+dph)); });
    });
    for (let k = 0; k < S; k++) for (let c = 0; c < CS.length-1; c++){
      const a = base + k*CS.length + c, b = a + CS.length; idx.push(a, b, a+1, a+1, b, b+1); }
  });
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); m.setIndex(idx); m.computeVertexNormals();
  return m; })();
/* bouchon intérieur noir visible par le trou du sommet + buse */
const innerGeo = new THREE.LatheGeometry([[.44,7.36],[.43,7.38],[.38,7.4],[.2,7.41],[.001,7.41]].map(p=>V(...p)), 64);
const nozGeo = new THREE.LatheGeometry([[.001,7.48],[.1,7.48],[.12,7.46],[.12,7.41]].map(p=>V(...p)), 32);
const grainTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const im = g.createImageData(256,256); for (let i = 0; i < im.data.length; i += 4){ const v = 30 + Math.random()*22; im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=255; }
  g.putImageData(im,0,0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3,3); return t; })();
const labelTex = new THREE.TextureLoader().load('assets/img/fluo-label.jpg', () => wake && wake());
labelTex.encoding = THREE.sRGBEncoding; labelTex.anisotropy = maxAniso; labelTex.wrapS = THREE.RepeatWrapping; labelTex.offset.x = .5;

function mat(Cls, opt, env=1){ const m = new Cls(Object.assign({side:THREE.DoubleSide}, opt)); m.userData.col = m.color.clone(); m.userData.env = env; m.userData.cc = m.clearcoat||0; m.userData.spec = m.specularIntensity!=null ? m.specularIntensity : null; return m; }
function buildCan(hex0){
  /* couleurs légèrement désaturées (-18 %) */
  const hsl = {}; new THREE.Color(hex0).getHSL(hsl); const hex = '#' + new THREE.Color().setHSL(hsl.h, hsl.s*.82, hsl.l).getHexString();
  /* métal gris clair comme sur le packshot : alu satiné qui garde de la lumière diffuse même devant un fond sombre */
  const metal = mat(THREE.MeshStandardMaterial,{color:0x5e6066,metalness:.6,roughness:.3}, 1.1); // métal gris foncé
  const label = mat(THREE.MeshPhysicalMaterial,{map:labelTex,roughness:.22,metalness:.55,clearcoat:1,clearcoatRoughness:.06}, .9); // impression sur métal : reflets métalliques brillants
  const band  = mat(THREE.MeshStandardMaterial,{map:collarTex,roughness:.62,metalness:0}, .6);
  const ct = makeCapTexture(hex);
  const cap   = mat(THREE.MeshPhysicalMaterial,{map:ct.map,bumpMap:ct.bump,bumpScale:2,roughnessMap:ct.rough,roughness:1,metalness:0,clearcoat:.35,clearcoatRoughness:.28,specularIntensity:.7}, .9);
  const g = new THREE.Group();
  /* intérieur du trou du sommet : même plastique gris anthracite lisse et mat que la fenêtre et la bague */
  const inner = mat(THREE.MeshStandardMaterial,{color:new THREE.Color(0x303033).convertSRGBToLinear(),roughness:.62,metalness:0}, .6);
  const noz = inner;
  const rib = mat(THREE.MeshPhysicalMaterial,{color:new THREE.Color(hex).convertSRGBToLinear(),roughness:.3,metalness:0,clearcoat:.35,clearcoatRoughness:.28,specularIntensity:.7}, .9);
  g.add(new THREE.Mesh(baseGeo,metal), new THREE.Mesh(labelGeo,label), new THREE.Mesh(neckGeo,metal), new THREE.Mesh(bandGeo,band), new THREE.Mesh(capGeo,cap),
        new THREE.Mesh(innerGeo,inner), new THREE.Mesh(nozGeo,noz), new THREE.Mesh(ribGeo,rib));
  g.scale.setScalar(.78); g.position.y = -2.95;
  return {obj:g, mats:[metal,label,band,cap,inner,rib]};
}
/* ---------- TRACING PRO : corps fin, étiquette déroulée depuis la photo produit, capot transparent ---------- */
const tracingTex = new THREE.TextureLoader().load('assets/img/tracing/label.jpg', () => wake && wake());
tracingTex.encoding = THREE.sRGBEncoding; tracingTex.anisotropy = maxAniso; tracingTex.wrapS = THREE.RepeatWrapping; tracingTex.offset.x = .5;
const tpBodyGeo  = new THREE.LatheGeometry([[0,.22],[.78,.22],[.9,.04],[.95,0],[.985,.04],[1.0,.14],[1.0,.2],[.99,.24],[1.0,.3],[1.0,8.4],[.96,8.48],[0,8.48]].map(p=>V(...p)), 96);
const tpLabelGeo = new THREE.CylinderGeometry(1.004,1.004,7.84,128,1,true); tpLabelGeo.translate(0,.61+7.84/2,0); // pied métal géré par tpBodyGeo
const tpRingGeo  = new THREE.CylinderGeometry(1.012,1.012,.17,64,1,true); tpRingGeo.translate(0,8.53,0);
const tpDomePts = [V(.001,8.6),V(.88,8.6),V(.88,8.7)]; for (let i=1;i<=16;i++){ const a=i/16*Math.PI/2; tpDomePts.push(V(Math.max(.001,.3+.58*Math.cos(a)), 8.7+.45*Math.sin(a))); }
const tpDomeGeo  = new THREE.LatheGeometry(tpDomePts, 64);
const tpNozGeo   = new THREE.LatheGeometry([[0,9.1],[.42,9.1],[.42,9.2],[.2,9.26],[.15,9.3],[.15,9.62],[.22,9.64],[.22,9.78],[0,9.78]].map(p=>V(...p)), 32);
const tpCapPts = [V(1.0,8.55),V(1.0,9.74)]; for (let i=1;i<=8;i++){ const a=i/8*Math.PI/2; tpCapPts.push(V(.88+.12*Math.cos(a), 9.74+.18*Math.sin(a))); } tpCapPts.push(V(.001,9.92));
const tpCapGeo   = new THREE.LatheGeometry(tpCapPts, 64);
function buildTracing(hex){
  const metal = mat(THREE.MeshStandardMaterial,{color:0xd6d8dc,metalness:1,roughness:.42}, 1);
  const label = mat(THREE.MeshPhysicalMaterial,{map:tracingTex,roughness:.56,metalness:.12,clearcoat:.2,clearcoatRoughness:.5}, .75);
  const dome  = mat(THREE.MeshPhysicalMaterial,{color:new THREE.Color(hex).multiplyScalar(.26),roughness:.45,metalness:0,specularIntensity:.25,clearcoat:.15,clearcoatRoughness:.3}, .25);
  const noz   = mat(THREE.MeshStandardMaterial,{color:0x3a3a3e,roughness:.5,metalness:.1}, .6);
  const cap   = mat(THREE.MeshPhysicalMaterial,{color:0x0e0e10,roughness:.04,metalness:0,clearcoat:1,clearcoatRoughness:.03,transparent:true,opacity:.16,depthWrite:false,side:THREE.FrontSide}, 2.2);
  const capMesh = new THREE.Mesh(tpCapGeo,cap); capMesh.renderOrder = 2;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(tpBodyGeo,metal), new THREE.Mesh(tpLabelGeo,label), new THREE.Mesh(tpRingGeo,metal), new THREE.Mesh(tpDomeGeo,dome), new THREE.Mesh(tpNozGeo,noz), capMesh);
  g.scale.setScalar(.6); g.position.y = -2.75;
  return {obj:g, mats:[metal,label,dome,noz,cap]};
}
function setBright(can, b){
  b = Math.pow(b, 2.2);   // b est perceptif (sRGB) ; les couleurs three.js sont linéaires
  for (const m of can.mats){
    m.color.copy(m.userData.col).multiplyScalar(b); m.envMapIntensity = m.userData.env * b;
    if (m.userData.cc) m.clearcoat = m.userData.cc * b;                 // reflets du vernis aussi
    if (m.userData.spec != null) m.specularIntensity = m.userData.spec * b; // et reflets spéculaires des lampes
  }
}

/* ---------- Ring of cans ---------- */
const ring = new THREE.Group(); ring.position.y = .95; scene.add(ring);
const ringOut = new THREE.Group(); ringOut.position.y = .95; scene.add(ringOut); // anneau sortant pendant un changement de gamme
function makeCans(colors, build){
  return colors.map((c,i) => {
    const can = build(c.hex);
    const pivot = new THREE.Group(), spin = new THREE.Group(), pos = new THREE.Group();
    spin.add(can.obj); pivot.add(spin); pos.add(pivot);
    pos.userData.i = i;
    return {...can, pos, pivot, spin, i};
  });
}
let cans = makeCans(FLUO, buildCan);
cans.forEach(c => ring.add(c.pos));

/* ---------- Carousel state ---------- */
let cur = 0, target = 0, active = -1, t0 = performance.now(), appearT0 = t0;
const wrap = d => ((d + N/2) % N + N) % N - N/2;
const smooth = (a,b,x) => { x = Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); };
const accentCol = new THREE.Color(COLORS[0].hex), accentTarget = new THREE.Color(COLORS[0].hex);

/* v2 : retour au cercle, plus serré que l'original ; toutes les bombes restent visibles et éclairées pareil,
   le glisser-déposer fait tourner le cercle */
const R_X = 4.6, R_Z = 3.4;
function layout(time, now){
  const intro = (now - appearT0)/1000 - .25;
  cans.forEach(c => {
    const d = wrap(c.i - cur), ad = Math.abs(d), th = d * Math.PI * 2 / N;
    const f = Math.exp(-d*d*3);                                  // 1 pour la bombe de devant, 0 ailleurs (transition douce)
    const x = Math.sin(th)*R_X, z = (Math.cos(th)-1)*R_Z + 3.6*f;  // celle de devant s'avance vers la caméra
    c.pos.position.set(x, .06*Math.sin(c.i*1.9 + time*.9) + 1.6*f, z);
    c.pivot.rotation.set(0, 0, -THREE.MathUtils.degToRad(10)*f);  // et s'incline de 10° (anti-trigo = sens horaire)
    c.spin.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z) + d*STEP*.9 + .04*Math.sin(time*.6 + c.i); // rotation sur elles-mêmes quand le cercle tourne
    setBright(c, 1 - .75*smooth(N/2 - 1.8, N/2 - 1, ad));         // les 3 du fond à ~25 % de luminosité
    const appear = Math.min(1, Math.max(0,(intro - ad*.12)/.9));
    const e = 1 - Math.pow(1-appear,3);
    c.pos.scale.setScalar(Math.max(.0001, e * (1 + .04*Math.exp(-d*d*2))));
    c.pos.visible = e > .002;
  });
}

/* ---------- UI : deux gammes, la flèche du pager passe de l'une à l'autre ---------- */
const nameOf = c => c.b ? `${c.a} ${c.b === 'Ciel' ? 'ciel' : 'fluo'}` : c.a;
const LINES = [
  { key:'fluo', title:'Fluo TP', product:'Traceurs de chantier fluorescent FLUO TP', colors:FLUO, build:buildCan,
    sub:c => `Le traceur iconique de Soppec — ${nameOf(c)}` },
  { key:'tracing', title:'TRACING PRO', product:'Peinture de marquage au sol TRACING PRO', colors:TRACING, build:buildTracing,
    sub:c => `Le traceur de lignes Soppec Line — ${nameOf(c)}` },
];
LINES[0].cans = cans;
let line = 0, swap = null, pending = null;
const $q = sel => section.querySelector(sel);
const sub = document.getElementById('fluo-sub');
function updateUI(idx){
  const c = COLORS[idx];
  accentTarget.set(c.hex === '#1a1a1d' || c.hex === '#1f1f22' ? '#8a8a96' : c.hex);
  sub.textContent = LINES[line].sub(c);
}
function updateLineUI(){
  const L = LINES[line], nx = LINES[(line+1) % LINES.length];
  $q('.fhead h2').textContent = L.title;
  $q('.fproduct h3').textContent = L.product;
  $q('.fnext').innerHTML = `<small>à suivre :</small>${nx.product.replace(/ (\S+ \S+)$/, '<br>$1')}`;
  $q('.fpager span').textContent = `${line+1}/${LINES.length}`;
  section.setAttribute('aria-label', 'Sélection de produits : ' + L.title);
  $q('#fluo-next').setAttribute('aria-label', 'Gamme suivante : ' + nx.title);
  $q('#fluo-prev').setAttribute('aria-label', 'Gamme précédente : ' + LINES[(line-1+LINES.length) % LINES.length].title);
}
/* Changement de gamme : translation horizontale. Le nouvel anneau arrive du côté de la flèche
   (→ : de la droite) pendant que l'ancien, figé, sort du côté opposé. */
const SWAP_MS = 950;
const easeIO = u => u < .5 ? 4*u*u*u : 1 - Math.pow(-2*u + 2, 3)/2;
function slideDist(){ const halfW = camera.position.z * Math.tan(camera.fov * Math.PI/360) * camera.aspect; return 2*halfW + R_X + 2; }
function switchLine(dir, toIdx){
  if (swap) return;
  const n = toIdx !== undefined ? toIdx : (line + dir + LINES.length) % LINES.length;
  if (n === line) return;
  // l'anneau actuel passe dans ringOut (avec son placement figé)
  ringOut.position.x = 0; cans.forEach(c => { ring.remove(c.pos); ringOut.add(c.pos); });
  const outCans = cans;
  line = n; const L = LINES[line];
  if (!L.cans) L.cans = makeCans(L.colors, L.build);
  cans = L.cans; COLORS = L.colors; N = COLORS.length; STEP = Math.PI * 2 / N;
  cans.forEach(c => ring.add(c.pos));
  cur = target = pending !== null ? pending : 0; pending = null; active = -1;
  appearT0 = -1e9;                                   // déjà « apparues » : elles arrivent en glissant
  const D = slideDist() * (dir >= 0 ? 1 : -1);
  ring.position.x = D;
  swap = { t: performance.now(), D, outCans, ui:false };
  section.classList.add('fswapping'); wake();
}
function stepSwap(now){
  const u = Math.min(1, (now - swap.t) / SWAP_MS), e = easeIO(u);
  ring.position.x = swap.D * (1 - e);
  ringOut.position.x = -swap.D * e;
  if (!swap.ui && u > .45){ swap.ui = true; updateLineUI(); section.classList.remove('fswapping'); }
  if (u >= 1){ swap.outCans.forEach(c => ringOut.remove(c.pos)); ring.position.x = 0; swap = null; }
}
function go(delta){ target = Math.round(target) + delta; wake(); }
function goTo(i, key){
  const n = key ? LINES.findIndex(L => L.key === key) : line;
  if (n > -1 && n !== line){ if (swap) { setTimeout(() => goTo(i, key), SWAP_MS); return; } pending = i; switchLine(n > line ? 1 : -1, n); return; }
  const d = wrap(i - (((Math.round(target)%N)+N)%N)); target = Math.round(target) + d; wake();
}
document.getElementById('fluo-next').onclick = () => switchLine(1);
document.getElementById('fluo-prev').onclick = () => switchLine(-1);
document.getElementById('fluo-details').addEventListener('click', e => {
  e.preventDefault();
  window.SoppecUI && SoppecUI.product(COLORS[active], LINES[line]);
});
updateLineUI();
let inView = false;
addEventListener('keydown', e => {
  if (!inView || /input|textarea|select/i.test(document.activeElement.tagName) || document.querySelector('.modal:not([hidden])')) return;
  if (e.key==='ArrowRight') { go(1); e.preventDefault(); }
  if (e.key==='ArrowLeft')  { go(-1); e.preventDefault(); }
});
let wheelLock = 0;
canvas.addEventListener('wheel', e => {
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) return; // vertical : on laisse défiler la page
  e.preventDefault();
  const now = performance.now(); if (now < wheelLock) return;
  go(e.deltaX>0?1:-1); wheelLock = now + 480;
}, {passive:false});

/* drag / swipe + clic sur une bombe */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null, vel = 0, mx = 0, my = 0;
const spacingPx = () => section.clientHeight * R_X * Math.sin(Math.PI*2/N) / (2*camera.position.z*Math.tan(camera.fov*Math.PI/360));
const local = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left)/r.width, (e.clientY - r.top)/r.height]; };
canvas.addEventListener('pointerdown', e => { drag = {last:e.clientX, t:performance.now(), moved:0}; vel = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); });
canvas.addEventListener('pointermove', e => {
  const [u,v] = local(e); mx = u*2-1; my = v*2-1;
  if (!drag) return;
  const dx = e.clientX - drag.last, now = performance.now(), dt = Math.max(1, now - drag.t);
  drag.moved += Math.abs(dx); drag.last = e.clientX; drag.t = now;
  cur -= dx / spacingPx(); target = cur; vel = .8*vel + .2*(-dx/spacingPx()/dt*1000);
});
canvas.addEventListener('pointerup', e => {
  canvas.classList.remove('drag');
  if (!drag) return;
  if (drag.moved < 6){
    const [u,v] = local(e);
    ndc.set(u*2-1, -(v*2-1)); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(cans.map(c=>c.pos), true)[0];
    if (hit){ let o = hit.object; while (o && o.userData.i === undefined) o = o.parent;
      if (o){ const dd = wrap(o.userData.i - Math.round(cur)); if (dd) target = Math.round(cur) + dd; else window.SoppecUI && SoppecUI.product(COLORS[o.userData.i], LINES[line]); } }
  } else {
    target = Math.round(cur + Math.max(-2,Math.min(2,vel*.25)));
  }
  drag = null;
});
canvas.addEventListener('pointercancel', () => { drag = null; canvas.classList.remove('drag'); });
canvas.addEventListener('pointerleave', () => { if (!drag) { mx = my = 0; } });

/* ---------- resize / loop ---------- */
function resize(){
  const w = section.clientWidth, h = section.clientHeight;
  section.style.setProperty('--u', (h/877) + 'px');
  renderer.setSize(w,h,false); camera.aspect = w/h;
  camera.position.z = w/h < .8 ? 30 : 22;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

let last = performance.now(), raf = 0, started = false;
function frame(now){
  const dt = Math.min(.05,(now-last)/1000); last = now;
  const time = (now - t0)/1000;
  if (swap) stepSwap(now);
  if (!drag) cur += (target - cur) * (1 - Math.exp(-dt*5.2));
  const idx = ((Math.round(cur)%N)+N)%N;
  if (idx !== active){ active = idx; updateUI(idx); }
  layout(time, now);
  accentCol.lerp(accentTarget, 1-Math.exp(-dt*5));
  accent.color.copy(accentCol);
  camera.position.x += (mx*.7 - camera.position.x)*.05;
  camera.position.y += (8 - my*.4 - camera.position.y)*.05; /* v2 : vue plongeante pour voir le cercle */
  camera.lookAt(0,-.2,-R_Z);
  renderer.render(scene,camera);
  raf = inView ? requestAnimationFrame(frame) : 0;
}
function wake(){ if (!raf && inView) { last = performance.now(); raf = requestAnimationFrame(frame); } }
new IntersectionObserver(([en]) => {
  inView = en.isIntersecting;
  if (inView && !started){ started = true; t0 = appearT0 = performance.now(); setTimeout(()=>document.getElementById('fluo-intro').classList.add('off'), 250); }
  wake();
}, {threshold:.05}).observe(section);

window.SoppecFluo = { goTo, switchLine, lines: LINES };
} catch (err) {
  console.warn('Carrousel 3D indisponible (WebGL) :', err);
  document.getElementById('fluo-intro').classList.add('off');
}
})();
