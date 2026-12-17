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
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
camera.position.set(0, 2.2, 22);
const maxAniso = renderer.capabilities.getMaxAnisotropy();

/* ---------- Environment (studio softboxes drawn on a canvas) ---------- */
function makeEnv(){
  /* v2 : lumière du jour douce comme sur les photos produit : ciel clair et chaud, grande source floue
     à gauche, sol gris ; plus de bandes de studio qui faisaient des reflets durs */
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0,0,0,512);
  gr.addColorStop(0,'#d9d4cc'); gr.addColorStop(.45,'#a8a39b'); gr.addColorStop(.52,'#6d6a66'); gr.addColorStop(1,'#3a3937');
  g.fillStyle = gr; g.fillRect(0,0,1024,512);
  g.filter = 'blur(40px)';
  g.fillStyle = 'rgba(255,248,236,.9)'; g.beginPath(); g.ellipse(330,150,200,120,0,0,Math.PI*2); g.fill(); // soleil voilé, avant-gauche
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(700,60,260,160);                                       // contre-jour doux à droite
  g.filter = 'none';
  return c;
}
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = new THREE.CanvasTexture(makeEnv());
envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.encoding = THREE.sRGBEncoding;
scene.environment = pmrem.fromEquirectangular(envTex).texture;

/* ---------- Lights ---------- */
/* v2 : éclairage façon photo produit : lumière du jour douce venant d'en haut à gauche, même lumière pour toutes */
const key = new THREE.DirectionalLight(0xfff3e2, 1.5);
key.position.set(-10, 12, 14); key.target.position.set(0,0,0);
scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xdfe6ff, .45); fill.position.set(10, 3, 10); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, .5); rim.position.set(6,6,-8); scene.add(rim);
const accent = new THREE.PointLight(0xff5a00, 0, 28); /* conservée pour le code existant, éteinte */
scene.add(new THREE.HemisphereLight(0xf4efe6, 0x55524e, .55));

/* ---------- Label texture (SOPPEC FLUO TP) ---------- */
function makeLabel(){
  const W = 2048, H = 1656; /* v2 : étiquette plus haute, le dessin d'origine (1360 px) est centré */
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#111113'); bg.addColorStop(.5,'#060607'); bg.addColorStop(1,'#101012');
  g.fillStyle = bg; g.fillRect(0,0,W,H);
  g.translate(0,(H-1360)/2);
  const fit = (txt, maxW) => { const w = g.measureText(txt).width; return w > maxW ? maxW / w : 1; };

  function front(cx){
    // orange disc
    const og = g.createRadialGradient(cx+330,640,40,cx+330,640,440);
    og.addColorStop(0,'#ff9a2e'); og.addColorStop(1,'#f06a00');
    g.fillStyle = og; g.beginPath(); g.arc(cx+330,640,440,0,Math.PI*2); g.fill();
    // asphalt / marking lines, bottom-left
    g.save(); g.beginPath(); g.rect(cx-560,820,1120,540); g.clip();
    const fade = g.createLinearGradient(0,780,0,H);
    fade.addColorStop(0,'rgba(6,6,7,.0)'); fade.addColorStop(.35,'rgba(6,6,7,.8)'); fade.addColorStop(1,'rgba(10,10,11,.97)');
    g.fillStyle = fade; g.fillRect(cx-560,780,1120,580);
    g.strokeStyle = 'rgba(255,140,30,.55)'; g.lineWidth = 12;
    for (let i=0;i<5;i++){ g.beginPath(); g.moveTo(cx-520+i*70,1280); g.lineTo(cx-240+i*70,960); g.stroke(); }
    g.lineWidth = 8; g.beginPath(); g.moveTo(cx-540,1120); g.lineTo(cx-120,1080); g.stroke();
    g.restore();

    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    // logo
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx-20,185,60,0,Math.PI*2); g.fill();
    g.fillStyle = '#0a0a0b'; g.font = 'italic 900 92px "Arial Black",Arial,sans-serif'; g.fillText('S',cx-22,218);
    g.strokeStyle = '#0a0a0b'; g.lineWidth = 7; g.beginPath(); g.arc(cx-20,185,46,.25*Math.PI,1.1*Math.PI); g.stroke();
    // SOPPEC
    g.font = '900 150px "Arial Black",Arial,sans-serif'; g.letterSpacing = '4px';
    let s = fit('SOPPEC',640); g.save(); g.translate(cx-20,385); g.scale(s,1);
    g.fillStyle = '#fff'; g.fillText('SOPPEC',0,0); g.restore();
    g.font = '700 38px Arial,sans-serif'; g.letterSpacing = '12px'; g.fillStyle = '#e8e8e8';
    g.fillText('CONSTRUCTION',cx-20,442);
    // FLUO TP
    g.letterSpacing = '-6px'; g.font = '900 220px "Arial Black",Arial,sans-serif';
    const sg = g.createLinearGradient(0,540,0,720); sg.addColorStop(0,'#f2f2f2'); sg.addColorStop(1,'#8c8c8c');
    s = fit('FLUO TP',700); g.save(); g.translate(cx-30,720); g.scale(s,1); g.fillStyle = sg; g.fillText('FLUO TP',0,0); g.restore();
    g.letterSpacing = '0px';
    // 12 months box
    const bx = cx+20, by = 805;
    g.fillStyle = '#ff7a12'; rr(g,bx-130,by,260,165,16); g.fill();
    g.fillStyle = '#fff'; g.font = '900 140px "Arial Black",Arial,sans-serif'; g.fillText('12',bx,by+118);
    g.font = '700 38px Arial,sans-serif'; g.fillText('months*',bx,by+155);
    // FLUO outline box
    g.strokeStyle = '#ff7a12'; g.lineWidth = 5; rr(g,bx-95,985,190,66,10); g.stroke();
    g.fillStyle = '#ffb066'; g.font = '800 46px Arial,sans-serif'; g.fillText('FLUO',bx,1036);
    // texts
    g.fillStyle = '#fff'; g.font = '800 54px Arial,sans-serif';
    s = fit('CONSTRUCTION',560); g.save(); g.translate(cx+20,1118); g.scale(s,1); g.fillText('CONSTRUCTION',0,0); g.restore();
    g.fillText('MARKING SPRAY',cx+20,1176);
    g.fillStyle = '#e8e8e8'; g.font = '600 50px Arial,sans-serif'; g.fillText('TRACEUR CHANTIER',cx+20,1240);
    g.font = '600 44px Arial,sans-serif'; s = fit('BAUSTELLENMARKIEREER',640);
    g.save(); g.translate(cx+20,1296); g.scale(s,1); g.fillText('BAUSTELLENMARKIEREER',0,0); g.restore();
    // Technima
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '700 40px Arial,sans-serif'; g.fillText('Technima',cx-60,1346);
    g.fillStyle = '#ff7a12'; [[0,0],[16,0],[0,16],[16,16]].forEach(([x,y],i)=>{ g.globalAlpha = i==3?.5:1; g.fillRect(cx+120+x,1316+y,13,13); }); g.globalAlpha = 1;
  }
  function back(cx){
    g.textAlign = 'center';
    g.fillStyle = '#ff7a12'; g.fillRect(cx-4,110,8,1140);
    // barcode
    g.fillStyle = '#e8e8e8'; g.fillRect(cx+40,520,200,170);
    g.fillStyle = '#0a0a0b'; let x = cx+50; for (let i=0;i<26;i++){ const w = 2 + (i*7%5); g.fillRect(x,530,w,150); x += w + 3 + (i%3); if (x>cx+232) break; }
    g.fillStyle = '#777'; g.font = '600 26px Arial,sans-serif';
    ['SOPPEC CONSTRUCTION','TRACEUR DE CHANTIER','FLUO TP — 500 ml','12 months','Technima'].forEach((t,i)=>g.fillText(t,cx-190,240+i*40));
    g.strokeStyle = '#444'; g.lineWidth = 3; g.beginPath(); g.arc(cx-160,640,40,0,Math.PI*2); g.stroke();
  }
  function rr(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  front(W/2); back(0); back(W);
  g.setTransform(1,0,0,1,0,0);
  // sleeve edges
  g.fillStyle = '#2a2a2d'; g.fillRect(0,0,W,6); g.fillRect(0,H-6,W,6);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso; t.wrapS = THREE.RepeatWrapping; t.offset.x = .5;
  return t;
}

/* ---------- v2 : bouchon d'après les photos produit ----------
   jupe crantée, dôme haut rainuré, grande fenêtre noire en creux avec la flèche, ouverture ronde au sommet,
   bague noire segmentée entre le bouchon et la bombe. Couleur + relief (bumpMap) dessinés sur canvas. */
const CAP_A = 1.22, CAP_N = 18;                 // dôme : angle final (ouverture au sommet) et nombre de pas
const capV = a => (2 + a/CAP_A*CAP_N) / (CAP_N + 5);   // position v sur le profil pour un angle du dôme
function makeCapTexture(hex){
  const W = 1024, H = 1024;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const [c, g] = mk(), [cb, b] = mk();
  const Y = v => H*(1 - v);                      // la texture est retournée : v=0 en bas
  g.fillStyle = hex; g.fillRect(0,0,W,H);
  b.fillStyle = '#808080'; b.fillRect(0,0,W,H);
  const cx = W/2;
  // fenêtre : largeur corrigée par le rayon du dôme pour rester « carrée » vue de face, coins arrondis (super-ellipse)
  const a0 = .3, a1 = 1.0, yTop = Y(capV(a1)), yBot = Y(capV(a0));
  for (let y = Math.floor(yTop); y <= yBot; y++){
    const v = 1 - y/H, a = (v*(CAP_N+5) - 2)/CAP_N*CAP_A;
    const t = ((y - yTop)/(yBot - yTop))*2 - 1, k = Math.pow(1 - Math.pow(Math.abs(t),4), .25);
    const hw = W*.135/Math.max(.35, Math.cos(a)) * k;
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(cx-hw-6, y, 2*hw+12, 1);   // arête claire autour du creux
    g.fillStyle = '#121214'; g.fillRect(cx-hw, y, 2*hw, 1);
    b.fillStyle = '#c0c0c0'; b.fillRect(cx-hw-8, y, 2*hw+16, 1);
    b.fillStyle = '#202020'; b.fillRect(cx-hw, y, 2*hw, 1);
  }
  // flèche vers la gauche, en léger relief
  const my = Y(capV(.5)), aw = W*.24, ah = 26;
  const arrow = ctx => { ctx.beginPath(); ctx.moveTo(cx-aw*.55,my); ctx.lineTo(cx-aw*.15,my-ah); ctx.lineTo(cx-aw*.15,my-9); ctx.lineTo(cx+aw*.55,my-9);
    ctx.lineTo(cx+aw*.55,my+9); ctx.lineTo(cx-aw*.15,my+9); ctx.lineTo(cx-aw*.15,my+ah); ctx.closePath(); ctx.fill(); };
  g.fillStyle = '#3c3c40'; arrow(g); b.fillStyle = '#707070'; arrow(b);
  // rainures verticales du dôme, de part et d'autre de la fenêtre et à l'arrière
  const ySk = Y(capV(0)), yG = Y(capV(.95));
  [.2,.27,.34,.66,.73,.8,.05,.95].forEach(u => {
    const x = u*W;
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, yG, 4, ySk-yG);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x+4, yG, 3, ySk-yG);
    b.fillStyle = '#3a3a3a'; b.fillRect(x, yG, 5, ySk-yG);
  });
  // jupe : crans verticaux + joint horizontal avec le dôme
  const yS0 = Y(capV(0)), yS1 = Y(0);
  for (let i = 0; i < 18; i++){ const x = i/18*W;
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, yS0, 3, yS1-yS0);
    b.fillStyle = '#303030'; b.fillRect(x, yS0, 4, yS1-yS0); }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, yS0-3, W, 5);
  b.fillStyle = '#2a2a2a'; b.fillRect(0, yS0-3, W, 6);
  // ouverture au sommet : intérieur sombre
  g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, W, Y(capV(CAP_A)) + 4);
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = maxAniso; t.wrapS = THREE.RepeatWrapping; t.offset.x = .5; return t; };
  const map = tex(c); map.encoding = THREE.sRGBEncoding;
  return {map, bump: tex(cb)};
}
function makeCollarTexture(){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#2b2b2e'; g.fillRect(0,0,1024,64);
  for (let i = 0; i < 14; i++){ const x = i/14*1024; g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x,0,3,64); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x+3,0,3,64); }
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0,0,1024,3);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso; t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* ---------- Can geometry (shared) ---------- */
const V = (x,y) => new THREE.Vector2(x,y);
/* v2 : bombe plus élancée (comme la photo), bague noire, bouchon redessiné */
const bodyGeo = new THREE.LatheGeometry([[0,.28],[.72,.28],[.86,.06],[.96,0],[.99,.14],[.99,5.48],[.97,5.56],[.95,5.62],[0,5.62]].map(p=>V(...p)), 96);
const labelGeo = new THREE.CylinderGeometry(1.004,1.004,5.1,128,1,true); labelGeo.translate(0,.25+5.1/2,0);
const bandGeo = new THREE.CylinderGeometry(1.0,1.0,.5,96,1,true); bandGeo.translate(0,5.62+.25,0);
const capPts = [V(1.0,6.12),V(1.005,6.25),V(1.0,6.38)];
for (let i=1;i<=CAP_N;i++){ const a = i/CAP_N*CAP_A; capPts.push(V(.99*Math.cos(a), 6.38+1.08*Math.sin(a))); }
capPts.push(V(.27,7.42), V(.25,7.3), V(.0001,7.3));
const capGeo = new THREE.LatheGeometry(capPts, 128);
const collarTex = makeCollarTexture();
const labelTex = makeLabel();

function mat(Cls, opt, env=1){ const m = new Cls(Object.assign({side:THREE.DoubleSide}, opt)); m.userData.col = m.color.clone(); m.userData.env = env; return m; }
function buildCan(hex){
  const metal = mat(THREE.MeshStandardMaterial,{color:0xd9dbdf,metalness:1,roughness:.42}, 1);
  const label = mat(THREE.MeshPhysicalMaterial,{map:labelTex,roughness:.58,metalness:.25,clearcoat:.2,clearcoatRoughness:.5}, .85);
  const band  = mat(THREE.MeshStandardMaterial,{map:collarTex,roughness:.55,metalness:.1}, .8);
  const ct = makeCapTexture(hex);
  const cap   = mat(THREE.MeshPhysicalMaterial,{map:ct.map,bumpMap:ct.bump,bumpScale:2.2,roughness:.5,metalness:0,clearcoat:.3,clearcoatRoughness:.45}, .85);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(bodyGeo,metal), new THREE.Mesh(labelGeo,label), new THREE.Mesh(bandGeo,band), new THREE.Mesh(capGeo,cap));
  g.scale.setScalar(.8); g.position.y = -2.9; /* v2 : bombe plus haute, réduite pour tenir sous le titre */
  return {obj:g, mats:[metal,label,band,cap]};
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
  for (const m of can.mats){ m.color.copy(m.userData.col).multiplyScalar(b); m.envMapIntensity = m.userData.env * b; }
}

/* ---------- Ring of cans ---------- */
const ring = new THREE.Group(); ring.position.y = .23; scene.add(ring);
const ringOut = new THREE.Group(); ringOut.position.y = .23; scene.add(ringOut); // anneau sortant pendant un changement de gamme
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

/* v2 : bombes en V comme sur la photo de référence : la sélectionnée devant au centre,
   les autres droites, posées au même sol, qui reculent en diagonale de chaque côté */
const SP = 1.6, DZ = 1.7; // décalage latéral et recul par bombe
function layout(time, now){
  const intro = (now - appearT0)/1000 - .25;
  cans.forEach(c => {
    const d = wrap(c.i - cur), ad = Math.abs(d), sd = Math.sqrt(d*d + .08) - Math.sqrt(.08); // |d| adouci au centre
    const x = d*SP, z = -sd*DZ;
    c.pos.position.set(x, 0, z);
    c.pivot.rotation.set(0, 0, 0);
    c.spin.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z) + .03*Math.sin(time*.6 + c.i);
    setBright(c, 1);
    const appear = Math.min(1, Math.max(0,(intro - ad*.12)/.9));
    const edge = 1 - smooth(N/2 - 1, N/2 - .5, ad);   // la bombe qui passe d'un bout à l'autre s'efface
    const e = 1 - Math.pow(1-appear,3);
    c.pos.scale.setScalar(Math.max(.0001, e * edge));
    c.pos.visible = e*edge > .002;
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
function slideDist(){ const halfW = camera.position.z * Math.tan(camera.fov * Math.PI/360) * camera.aspect; return 2*halfW + SP + 2; }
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
const spacingPx = () => section.clientHeight * SP / (2*camera.position.z*Math.tan(camera.fov*Math.PI/360));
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
  camera.position.y += (2.2 - my*.4 - camera.position.y)*.05; /* v2 : vue un peu plongeante */
  camera.lookAt(0,-.4,-3);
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
