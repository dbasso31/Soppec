/* Comportements de la page : header, hero, recherche, actualités, modales, animations. */
(() => {
'use strict';
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const D = window.SOPPEC;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- toast ---------- */
const toastEl = $('#toast'); let toastT;
function toast(msg){ toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200); }
document.addEventListener('click', e => {
  const t = e.target.closest('[data-toast]'); if (t){ e.preventDefault(); toast(t.dataset.toast); }
  const m = e.target.closest('[data-modal]'); if (m){ e.preventDefault(); openForm(m.dataset.modal); }
  const d = e.target.closest('[data-download]'); if (d){ e.preventDefault(); download(); }
});
function download(){ toast('Le catalogue PDF sera téléchargeable dans la version finale du site.'); }

/* ---------- header ---------- */
const header = $('#top-header');
/* Le header se cache dès qu'on descend, réapparaît dès qu'on remonte (ou en haut de page).
   Avant : l'état était recalculé à chaque événement avec un seuil de 4 px, si bien que les
   petits pas de scroll (trackpad, scroll fluide) le faisaient clignoter / réapparaître. */
let lastY = scrollY, travel = 0, ticking = false;
function onScroll(){
  ticking = false;
  const y = Math.max(0, scrollY), dy = y - lastY; lastY = y;
  header.classList.toggle('scrolled', y > 30);
  if (y < 120 || nav.classList.contains('open')) { header.classList.remove('hidden'); travel = 0; return; }
  travel = (Math.sign(dy) === Math.sign(travel) ? travel : 0) + dy;  // distance parcourue dans le même sens
  if (travel > 24) header.classList.add('hidden');
  else if (travel < -24) header.classList.remove('hidden');
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, {passive:true});
/* la navigation clavier dans le header le fait réapparaître */
header.addEventListener('focusin', () => header.classList.remove('hidden'));
const nav = $('#main-nav'), burger = $('#burger');
onScroll();
burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });

/* lien actif selon la section visible */
const sections = ['hero','fluo','univers','savoir-faire','actualites'].map(id => document.getElementById(id));
const navIO = new IntersectionObserver(ens => ens.forEach(en => {
  if (en.isIntersecting) $$('.main-nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
}), {rootMargin:'-45% 0px -50% 0px'});
sections.forEach(s => s && navIO.observe(s));

/* langue */
const lang = $('.lang'), langBtn = $('#lang-btn');
langBtn.addEventListener('click', e => { e.stopPropagation(); const o = lang.classList.toggle('open'); langBtn.setAttribute('aria-expanded', o); });
document.addEventListener('click', () => { lang.classList.remove('open'); langBtn.setAttribute('aria-expanded', false); });
$$('[data-lang]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.lang !== 'FR') toast(`Version ${b.textContent} : à venir. Le prototype est en français.`);
}));

/* recherche depuis le header */
$('#header-search').addEventListener('click', () => {
  scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'});
  setTimeout(() => $('#search-input').focus({preventScroll:true}), reduce ? 0 : 450);
});

/* ---------- hero : diaporama (translation horizontale + masque oblique) ---------- */
const slides = $$('.hero-slide');
let slide = 0, slideT, busy = false;
/* masque à bords inclinés de 15 % : l / r = position en bas du bord gauche / droit */
const poly = (l, r) => `polygon(${l+15}% 0%, ${r+15}% 0%, ${r}% 100%, ${l}% 100%)`;
function show(i, dir = 1){
  i = (i + slides.length) % slides.length;
  if (i === slide || busy) return;
  const inc = slides[i], out = slides[slide], im = inc.querySelector('img'), om = out.querySelector('img');
  if (reduce){ out.classList.remove('on'); inc.classList.add('on'); }
  else {
    busy = true;
    // départ, sans transition : la nouvelle image est masquée hors champ et décalée
    inc.classList.remove('anim'); inc.style.clipPath = dir > 0 ? poly(100, 130) : poly(-45, -15);
    im.style.transform = `translateX(${dir*22}%) scale(1.08)`;
    inc.classList.add('on'); out.classList.remove('on'); out.classList.add('out', 'anim');
    inc.getBoundingClientRect();
    // arrivée : le masque balaie l'écran, l'image glisse en place, l'ancienne recule
    inc.classList.add('anim'); inc.style.clipPath = poly(-15, 100);
    im.style.transform = 'translateX(0) scale(1)';
    om.style.transform = `translateX(${-dir*14}%) scale(1.02)`; om.style.filter = 'brightness(.75)';
    setTimeout(() => {
      out.classList.remove('out', 'anim'); om.style.transform = ''; om.style.filter = '';
      inc.classList.remove('anim'); inc.style.clipPath = ''; busy = false;
    }, 900);
  }
  slide = i;
  $('#hero-count').textContent = `${slide+1}/${slides.length}`;
  restart();
}
function restart(){ clearInterval(slideT); if (!reduce) slideT = setInterval(() => show(slide+1, 1), 7000); }
$('#hero-prev').onclick = () => show(slide-1, -1);
$('#hero-next').onclick = () => show(slide+1, 1);
/* swipe sur mobile */
let sx = null;
$('#hero').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, {passive:true});
$('#hero').addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) dx < 0 ? show(slide+1, 1) : show(slide-1, -1); sx = null; });
restart();

/* ---------- recherche ---------- */
const form = $('#search'), input = $('#search-input'), list = $('#search-results');
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let results = [], sel = -1;
function search(q){
  const words = norm(q).split(/\s+/).filter(w => w.length > 1);
  if (!words.length) return [];
  return D.index.map(it => {
    const hay = norm(it.label + ' ' + it.kw + ' ' + it.type), lab = norm(it.label);
    let score = 0;
    for (const w of words){ if (!hay.includes(w)) return null; score += lab.includes(w) ? 3 : 1; if (lab.startsWith(w)) score += 2; }
    return {it, score};
  }).filter(Boolean).sort((a,b) => b.score - a.score).slice(0, 8).map(r => r.it);
}
function highlight(label, q){
  let out = esc(label);
  norm(q).split(/\s+/).filter(w => w.length > 1).forEach(w => {
    const n = norm(out), i = n.indexOf(w);
    if (i > -1 && !/[<>]/.test(out.slice(i, i+w.length))) out = out.slice(0,i) + '<mark>' + out.slice(i,i+w.length) + '</mark>' + out.slice(i+w.length);
  });
  return out;
}
function renderResults(){
  const q = input.value.trim();
  results = search(q); sel = results.length ? 0 : -1;
  if (!q){ list.classList.remove('open'); input.setAttribute('aria-expanded', false); return; }
  list.innerHTML = results.length
    ? results.map((r,i) => `<li role="option" data-i="${i}" aria-selected="${i===sel}"><span class="t">${r.type}</span><span>${highlight(r.label, q)}</span></li>`).join('')
    : `<li class="empty">Aucun résultat pour « ${esc(q)} ». Essayez « fluo », « gazon », « fiche technique »…</li>`;
  list.classList.add('open'); input.setAttribute('aria-expanded', true);
}
function markSel(){ $$('li[data-i]', list).forEach(li => li.setAttribute('aria-selected', +li.dataset.i === sel)); }
input.addEventListener('input', renderResults);
input.addEventListener('focus', () => input.value.trim() && renderResults());
input.addEventListener('keydown', e => {
  if (!results.length) return;
  if (e.key === 'ArrowDown'){ sel = (sel+1) % results.length; markSel(); e.preventDefault(); }
  if (e.key === 'ArrowUp'){ sel = (sel-1+results.length) % results.length; markSel(); e.preventDefault(); }
  if (e.key === 'Escape'){ list.classList.remove('open'); }
});
form.addEventListener('submit', e => { e.preventDefault(); if (results[sel]) act(results[sel].act); else if (input.value.trim()) toast('Aucun résultat.'); });
list.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li){ e.preventDefault(); act(results[+li.dataset.i].act); } });
document.addEventListener('click', e => { if (!form.contains(e.target)) list.classList.remove('open'); });
function goSection(id){ document.getElementById(id).scrollIntoView({behavior: reduce ? 'auto' : 'smooth'}); }
function act(a){
  list.classList.remove('open'); input.blur();
  if (a.fluo !== undefined){ goSection('fluo'); setTimeout(() => window.SoppecFluo && SoppecFluo.goTo(a.fluo, a.line), 500); }
  else if (a.news) POPIN.news ? openNews(a.news) : goSection('actualites');
  else if (a.section) goSection(a.section);
  else if (a.modal) openForm(a.modal);
  else if (a.download) download();
  else if (a.toast) toast(a.toast);
}

/* ---------- actualités ---------- */
const arrow = '<svg><use href="#i-arrow"/></svg>';
$('#news-grid').innerHTML = D.news.map((n,i) => `
  <button class="news-card${n.featured ? ' featured' : ''}" data-news="${n.id}" data-reveal style="--d:${i*.08}s">
    ${n.img ? `<div class="ph"><img src="${n.img}" alt="" loading="lazy"><span class="chip">${n.tag}</span></div>` : `<span class="chip">${n.tag}</span>`}
    <h3>${n.title}</h3>
    ${n.img ? '' : `<p>${n.excerpt}</p>`}
    <span class="more">Lire l’article ${arrow}</span>
  </button>`).join('');
$('#news-grid').addEventListener('click', e => { const c = e.target.closest('[data-news]'); if (c) openNews(c.dataset.news); });

/* ---------- modales ---------- */
const modal = $('#modal'), body = $('#modal-body'); let lastFocus = null;
function openModal(html){
  lastFocus = document.activeElement;
  body.innerHTML = html; modal.hidden = false; document.body.style.overflow = 'hidden';
  const f = body.querySelector('input,select,textarea') || $('.modal-close', modal); f.focus();
}
function closeModal(){ modal.hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus(); }
modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => {
  if (modal.hidden) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Tab'){ // piège à focus
    const f = $$('button,input,select,textarea,a[href]', modal.querySelector('.modal-box')); const a = f[0], z = f[f.length-1];
    if (e.shiftKey && document.activeElement === a){ z.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === z){ a.focus(); e.preventDefault(); }
  }
});
/* popins désactivées pour l'instant : passer à true pour les réactiver */
const POPIN = { product:false, news:false };
function openNews(id){
  const n = D.news.find(x => x.id === id); if (!n) return;
  if (!POPIN.news) return;
  openModal(`<article><p class="mono violet">${n.tag}</p><h2 id="modal-title">${n.title.replace('<br>',' — ')}</h2>
    ${n.img ? `<img src="${n.img}" alt="">` : ''}${n.body.map(p => `<p>${p}</p>`).join('')}</article>`);
}
function openForm(kind){
  const dist = kind === 'distributeur';
  openModal(`<p class="mono violet">${dist ? 'Nous rejoindre' : 'Contact'}</p>
    <h2 id="modal-title">${dist ? 'Devenir un Distributeur' : 'Vous souhaitez nous parler ?'}</h2>
    <p class="lead">${dist ? 'Rejoindre l’aventure Soppec, référencer la marque et bénéficier d’exclusivités.' : 'Nos experts sont disponibles pour vous guider sur les applications complexes et chantiers d’envergure.'}</p>
    <form id="lead-form" novalidate>
      <label>Nom<input name="nom" required autocomplete="name"></label>
      <label>Société<input name="societe" ${dist ? 'required' : ''} autocomplete="organization"></label>
      <label>E-mail<input name="email" type="email" required autocomplete="email"></label>
      <label>Téléphone<input name="tel" type="tel" autocomplete="tel"></label>
      <label class="full">${dist ? 'Pays / zone de distribution' : 'Votre secteur'}
        <select name="secteur">${(dist ? ['France','Europe','Afrique','Moyen-Orient','Amériques','Asie-Pacifique'] : D.univers.map(u => u.name)).map(o => `<option>${o}</option>`).join('')}</select></label>
      <label class="full">Message<textarea name="message" required placeholder="${dist ? 'Présentez votre activité…' : 'Décrivez votre besoin…'}"></textarea></label>
      <div class="actions"><small>Prototype : le formulaire est validé localement,<br>aucune donnée n’est envoyée.</small>
      <button class="btn btn-dark" type="submit">Envoyer ${arrow}</button></div>
    </form>`);
  $('#lead-form').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target; let ok = true;
    $$('[required]', f).forEach(i => { const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value));
      i.style.borderColor = bad ? '#d33' : ''; if (bad && ok){ i.focus(); ok = false; } });
    if (!ok) return;
    body.innerHTML = `<div class="ok"><div class="check">✓</div><h2 id="modal-title">Merci ${esc(f.nom.value.split(' ')[0])} !</h2>
      <p class="lead">${dist ? 'Votre candidature a bien été enregistrée. Notre équipe commerciale vous recontacte sous 48 h.' : 'Votre message a bien été enregistré. Un expert SOPPEC vous répond sous 24 h ouvrées.'}</p>
      <p class="lead" style="margin-top:14px;font-size:12px">(Prototype : aucune donnée n’a été transmise.)</p></div>`;
    $('.modal-close', modal).focus();
  });
}
function product(c, L){
  if (!POPIN.product) return;
  const tracing = L && L.key === 'tracing';
  const name = c.b ? `${c.a} ${c.b === 'Ciel' ? 'ciel' : 'fluo'}` : c.a;
  const title = L ? L.product : 'Traceurs de chantier fluorescent FLUO TP';
  const lead = tracing
    ? 'Peinture aérosol de traçage de lignes Soppec Line : terrains de sport, parkings, entrepôts et voiries.'
    : 'Le traceur iconique de Soppec : marquage temporaire très haute visibilité pour chantiers BTP, réseaux et terrassement.';
  const pts = tracing
    ? ['Tracé net et régulier, au chariot ou à la main', 'Usage intérieur et extérieur', 'Haute résistance au passage', 'Certifié NSF']
    : ['Visibilité jusqu’à 12 mois en extérieur', 'Valve 360°, utilisation tête en bas', 'Tous supports : terre, gravier, enrobé, béton', 'Aérosol 500 ml — carton de 12'];
  openModal(`<p class="mono violet">${L ? L.title : 'Fluo TP'} · ${name}</p><h2 id="modal-title">${title}</h2>
    <div style="display:flex;align-items:center;gap:14px;margin:6px 0 18px"><span style="width:34px;height:34px;border-radius:50%;background:${c.hex};box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)"></span><b>${name}</b></div>
    <p class="lead">${lead}</p>
    <article><p>${pts.map(p => '• ' + p).join('<br>')}</p></article>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:26px">
      <button class="btn btn-dark" data-modal="contact">Demander un devis ${arrow}</button>
      <button class="btn btn-line" data-toast="Fiche technique ${tracing ? 'TRACING PRO' : 'FLUO TP'} : disponible dans la version finale.">Fiche technique <svg><use href="#i-download"/></svg></button>
    </div>`);
}
window.SoppecUI = { toast, product, openNews, openForm };

/* ---------- vidéo savoir-faire : lecture seulement à l'écran ---------- */
const vid = $('#savoir-video');
if (vid) new IntersectionObserver(([en]) => { if (en.isIntersecting) vid.play().catch(() => {}); else vid.pause(); }, {threshold:.2}).observe(vid);

/* ---------- apparitions + compteurs ---------- */
const io = new IntersectionObserver(ens => ens.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in'); io.unobserve(en.target);
}), {threshold:.15, rootMargin:'0px 0px -6% 0px'});
$$('[data-reveal]').forEach((el, i) => io.observe(el));
/* décalage en cascade pour les grilles */
$$('.brief-grid li, .cta-grid .cta-card, .stats li').forEach((el,i,arr) => { const sib = [...el.parentNode.children].indexOf(el); el.style.setProperty('--d', (sib*.08)+'s'); });
/* chiffres clés : rejoués à chaque retour sur la section, remis à 0 quand elle sort de l'écran */
const statsEl = document.querySelector('.stats');
if (statsEl) new IntersectionObserver(([en]) => {
  statsEl.querySelectorAll('.stat').forEach((el, i) => {
    if (en.isIntersecting) setTimeout(() => count(el), i*80);
    else { el._run = (el._run||0) + 1; if (!reduce) el.textContent = '0' + (el.dataset.suffix || ''); }
  });
}, {threshold:.25}).observe(statsEl);
function count(el){
  const to = +el.dataset.to, suf = el.dataset.suffix || '';
  if (reduce){ el.textContent = to + suf; return; }
  const run = el._run = (el._run||0) + 1;
  const t0 = performance.now(), dur = 1600;
  (function step(t){
    if (el._run !== run) return;
    const u = Math.min(1, (t - t0)/dur), e = 1 - Math.pow(1-u, 4);
    el.textContent = Math.round(to*e) + suf;
    if (u < 1) requestAnimationFrame(step);
  })(t0);
}
})();

/* catalogue : sur écran tactile, un toucher entrouvre la couverture */
(function(){
  const cv = document.getElementById('catalogue-visual'), dl = document.getElementById('catalogue-dl');
  if (!cv) return;
  const canHover = matchMedia('(hover: hover)');
  /* survol du visuel ou du bouton « Télécharger » : la couverture s'entrouvre */
  [cv, dl].forEach(el => { if (!el) return;
    el.addEventListener('mouseenter', () => { if (canHover.matches) cv.classList.add('open'); });
    el.addEventListener('mouseleave', () => { if (canHover.matches) cv.classList.remove('open'); });
  });
  if (dl){ dl.addEventListener('focus', () => cv.classList.add('open')); dl.addEventListener('blur', () => cv.classList.remove('open')); }
  /* écran tactile : un toucher ouvre / referme */
  cv.addEventListener('click', () => { if (!canHover.matches) cv.classList.toggle('open'); });
})();
