/* Section « Nos univers » (v2, d'après les maquettes Figma « UI/univers »).
   - liste des six métiers en accordéon : au survol (ou clic / focus), le titre prend la couleur du métier (aligné à gauche), la description et le bouton « À propos » se déplient
   - le grand visuel change avec la même transition que le diaporama du hero
     (masque oblique qui balaie + légère translation), et prend un cadre de 20 px
     dans la couleur du métier                                                   */
(() => {
'use strict';
const list = document.getElementById('uv-list'), vis = document.getElementById('uv-visual');
if (!list || !vis) return;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GRAD = 'linear-gradient(90deg,#d99ff4,#6584fe 30%,#77c860 70%,#bfffa4)';

/* Textes et visuels : Ligne et Forestier viennent des maquettes, les autres sont provisoires. */
const DEFAULT_IMG = 'assets/img/univers-default.jpg';
const JOBS = [
  { name:'BTP & Construction',      color:'#ff7504', img:'assets/img/univers-btp.jpg',
    text:'Traceurs de chantier et peintures de marquage.' },
  { name:'Forestier',               color:'#2e8714', img:'assets/img/univers-forestier.jpg',
    text:'Marquage, de la production du bois à sa transformation.' },
  { name:'Ligne et signalisation',  color:'#a041cc', img:'assets/img/univers-ligne.jpg',
    text:'Des aérosols pour le balisage, la délimitation et la signalisation.' },
  { name:'Évènementiel',            color:'#6584fe', img:'assets/img/univers-evenementiel.jpg',
    text:'Baliser, délimiter et guider le public le temps d’un évènement.' },
  { name:'Produits techniques',     color:'#bba55a', img:'assets/img/univers-techniques.jpg',
    text:'Des aérosols techniques pour l’entretien et la maintenance.' },
  { name:'Colors',                  color:GRAD, grad:true, img:'assets/img/univers-colors.jpg',
    text:'Des couleurs pour le balisage, la délimitation et la signalisation.' },
];

/* ----- liste ----- */
let lastX = -1, lastY = -1;
const items = JOBS.map((J, i) => {
  const li = document.createElement('li');
  li.className = 'uv-item';
  li.style.setProperty('--c', J.color);
  if (!J.grad) li.style.setProperty('--c-btn', J.color);
  li.innerHTML = `
    <button class="uv-head" type="button" aria-expanded="false" aria-controls="uv-more-${i}">
      <span class="uv-ttl${J.grad ? ' grad' : ''}">${J.name}</span>
    </button>
    <div class="uv-more" id="uv-more-${i}"><div>
      <p>${J.text}</p>
      <a class="btn btn-line" href="#" tabindex="-1" data-toast="Page « ${J.name} » : à venir dans le prototype.">À propos <svg><use href="#i-arrow"/></svg></a>
    </div></div>`;
  list.appendChild(li);
  const head = li.querySelector('.uv-head');
  /* survol : seulement quand la souris bouge vraiment, pour que l'accordion qui se replie
     sous un curseur immobile ne déclenche pas le métier voisin */
  li.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || (e.clientX === lastX && e.clientY === lastY)) return;
    lastX = e.clientX; lastY = e.clientY; activate(i);
  });
  head.addEventListener('click', () => activate(i));
  head.addEventListener('focus', () => activate(i));
  return { li, head, ttl: li.querySelector('.uv-ttl'), btn: li.querySelector('.btn') };
});

/* ----- visuels ----- */
function makeSlide(src){
  const s = document.createElement('div'); s.className = 'uv-slide';
  const im = new Image(); im.src = src; im.alt = ''; im.decoding = 'async';
  s.appendChild(im); vis.insertBefore(s, vis.querySelector('.uv-frame'));
  if (im.decode) im.decode().then(() => im.dataset.ready = 1).catch(() => {});   // décodage anticipé
  return s;
}
const slides = JOBS.map(J => makeSlide(J.img));
const defSlide = makeSlide(DEFAULT_IMG);
defSlide.classList.add('on');
let curSlide = defSlide, active = -1, busy = false, pending = null;

/* masque à bords inclinés de 15 % (identique au hero) */
const poly = (l, r) => `polygon(${l+15}% 0%, ${r+15}% 0%, ${r}% 100%, ${l}% 100%)`;
function showSlide(inc, dir){
  if (busy){ pending = inc === curSlide ? null : [inc, dir]; return; }  // retour sur l'image en cours : on annule l'attente
  if (inc === curSlide) return;
  const img = inc.querySelector('img');
  if (!img.complete || !img.dataset.ready){                  // image pas encore décodée : on attend pour éviter un flash
    busy = true;
    (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => {
      img.dataset.ready = 1; busy = false;
      pending = null; sync(dir);
    });
    return;
  }
  const out = curSlide, im = inc.querySelector('img'), om = out.querySelector('img');
  curSlide = inc;
  if (reduce){ out.classList.remove('on'); inc.classList.add('on'); return; }
  busy = true;
  inc.classList.remove('anim'); inc.style.clipPath = dir > 0 ? poly(100, 130) : poly(-45, -15);
  im.style.transform = `translateX(${dir*22}%) scale(1.08)`;
  inc.classList.add('on'); out.classList.remove('on'); out.classList.add('out', 'anim');
  inc.getBoundingClientRect();
  inc.classList.add('anim'); inc.style.clipPath = poly(-15, 100);
  im.style.transform = 'translateX(0) scale(1)';
  om.style.transform = `translateX(${-dir*14}%) scale(1.02)`; om.style.filter = 'brightness(.75)';
  setTimeout(() => {
    out.classList.remove('out', 'anim'); om.style.transform = ''; om.style.filter = '';
    inc.classList.remove('anim'); inc.style.clipPath = ''; busy = false;
    if (pending){ const d = pending[1]; pending = null; sync(d); }
  }, 900);
}

/* affiche l'image qui correspond à l'état actuel (après une transition ou un décodage) */
function sync(dir){ showSlide(active >= 0 ? slides[active] : defSlide, dir); }

function activate(i){
  if (i === active) return;
  const prev = active; active = i;
  items.forEach((it, k) => {
    const on = k === i;
    it.li.classList.toggle('on', on);
    it.head.setAttribute('aria-expanded', on);
    it.btn.tabIndex = on ? 0 : -1;
  });
  setFrame(JOBS[i].color);
  showSlide(slides[i], prev < 0 || i > prev ? 1 : -1);
}

/* retour à l'état initial (aucun métier, visuel par défaut sans cadre) */
function reset(){
  if (active < 0) return;
  active = -1;
  items.forEach(it => { it.li.classList.remove('on'); it.head.setAttribute('aria-expanded', false); it.btn.tabIndex = -1; });
  setFrame(null);
  showSlide(defSlide, -1);
}

/* ----- cadre : la bordure revient à 0, puis repart de 0 à 20 px dans la nouvelle couleur ----- */
const frame = vis.querySelector('.uv-frame');
const HIDE = 400;
let frameCol = null, frameT = 0, wanted = null;
function setFrame(col){
  wanted = col;
  clearTimeout(frameT);
  if (reduce){ frameCol = col; if (col) frame.style.setProperty('--c', col); frame.classList.toggle('on', !!col); return; }
  if (frame.classList.contains('on') && frameCol !== col){
    frame.classList.remove('on');                        // retrait
    frameT = setTimeout(() => apply(wanted), HIDE);
  } else apply(col);
}
function apply(col){
  frameCol = col;
  if (!col) return;
  frame.style.setProperty('--c', col);
  frame.getBoundingClientRect();
  frame.classList.add('on');                             // propagation
}

/* survol hors de la liste et du visuel : état initial (petit délai pour traverser l'espace entre les deux) */
let leaveT = 0;
[list, vis].forEach(el => {
  el.addEventListener('mouseenter', () => clearTimeout(leaveT));
  el.addEventListener('mouseleave', () => { clearTimeout(leaveT); leaveT = setTimeout(reset, 120); });
});
})();
