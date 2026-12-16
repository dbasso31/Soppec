/* Section « Nos univers » — reprise du prototype soppec-proto/v2/src.html
   (cartes 3D), intégrée dans la page. v2 : au survol, plus de formes colorées ;
   la carte s'agrandit (masque) et le titre prend la couleur du métier, avec la description dessous.
   - l'intro se joue quand la section entre à l'écran
   - le rendu s'arrête quand elle n'est pas visible
   - version simple en grille sous 720 px                                   */
(() => {
'use strict';
const stage = document.getElementById('univers-stage');
if (!stage) return;
const IMG = [1,2,3,4,5,6].map(i => `assets/img/c${i}.jpg`);

stage.innerHTML = `
  <div class="intro">
    <div class="sur">Nos univers</div>
    <div class="line" style="top:30px"><span>Une expertise métier,</span></div>
    <div class="line" style="top:100px"><span>six terrains d’action.</span></div>
    <a class="cta" href="#" data-toast="Page « Métiers » : à venir dans le prototype.">Explorer les métiers <svg><use href="#i-arrow"/></svg></a>
  </div>`;

const GRAD='linear-gradient(90deg,#d99ff4,#6584fe 30%,#77c860 70%,#bfffa4)';
const PAD=30; /* agrandissement au survol : gauche, droite et haut (px) */
const H=381;

const CARDS=[
 {x:36,y:330,w:278,label:'Marquage BTP &<br>Construction',lx:34,ly:731,text:'Traceurs de chantier et peintures de marquage',color:'#ff7504'},
 {x:501,y:330,w:278,label:'Marquage secteur<br>forestier',lx:501,ly:731,text:'Marquage, de la production du bois à sa transformation.',color:'#77c860'},
 {x:966,y:330,w:278,label:'Ligne et signalisation',lx:966,ly:731,text:'Structurer l’espace, délimiter les surfaces et la circulation',color:'#6584fe'},
 {x:34,y:870,w:280,label:'Marquage<br>événementiel',lx:34,ly:1271,text:'Des aérosols pour le balisage, la délimitation et la signalisation.',color:'#a041cc'},
 {x:501,y:870,w:278,label:'Produits techniques',lx:501,ly:1271,text:'Des aérosols pour le balisage, la délimitation et la signalisation.',color:'#bba55a'},
 {x:966,y:870,w:278,label:'Soppec Colors',lx:966,ly:1271,text:'Des couleurs pour le balisage, la délimitation et la signalisation.',color:GRAD,grad:true}
];

/* ===== courbes ===== */
const clamp=v=>v<0?0:v>1?1:v;
const mkSpring=z=>u=>{if(u<=0)return 0;if(u>=1)return 1;const t=u*.7,w=17,wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t));};
const spring=mkSpring(.55);      /* apparition des cartes (inchangée) */
const outC=u=>1-Math.pow(1-clamp(u),3), inOut=u=>{u=clamp(u);return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;};

/* ===== construction ===== */
const el=(tag,cls,parent,css)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(css)e.style.cssText=css;parent.appendChild(e);return e;};
const cards=CARDS.map((C,ci)=>{
  const label=el('div','label',stage,`left:${C.lx}px;top:${C.ly}px`);
  const title=el('div','ttl',label); title.innerHTML=C.label;
  const hot=el('div','ttl hot',title.parentNode); hot.innerHTML=C.label; hot.setAttribute('aria-hidden','true');
  hot.style.cssText=C.grad?`background:${C.color};-webkit-background-clip:text;background-clip:text;color:transparent`:`color:${C.color}`;
  const desc=el('p','desc',label); desc.textContent=C.text;
  const front=el('div','scene front',stage,`left:${C.x}px;top:${C.y}px;width:${C.w}px;height:${H}px`), tiltF=el('div','tilt',front);
  front.tabIndex=0; front.setAttribute('role','link'); front.setAttribute('aria-label',C.label.replace('<br>',' ')+' — '+C.text);
  const card=el('div','card',tiltF);
  /* la zone d'image couvre déjà la carte agrandie ; le masque (clip-path) la révèle au survol */
  const clip=el('div','clip',card,`left:${-PAD}px;right:${-PAD}px;top:${-PAD}px;bottom:0`);
  const img=el('img','',clip); img.src=IMG[ci]; img.alt=''; img.decoding='async';
  return {C,label,hot,desc,front,tiltF,card,clip,img,on:null,off:null,tx:0,ty:0,rx:0,ry:0};
});
const sur=stage.querySelector('.sur'), lines=[...stage.querySelectorAll('.line span')], cta=stage.querySelector('.cta');
const ENTER=[0,.09,.18,.27,.36,.45];

/* ===== rendu : tout l'état est une fonction du temps ===== */
let introAt=Infinity;
function render(t){
  const a=t-introAt;
  const q=(d,dur)=>outC((a-d)/dur);
  const k=q(0,.5); sur.style.opacity=k; sur.style.transform=`translateY(${(1-k)*14}px)`;
  lines.forEach((l,i)=>{const v=q(.08+i*.1,.8);l.style.transform=`translateY(${(1-v)*105}%)`;});
  const c=q(.35,.6); cta.style.opacity=c; cta.style.transform=`translateY(${(1-c)*18}px)`;

  cards.forEach((K,ci)=>{
    const d=.3+ENTER[ci];
    const e=spring((a-d)/.95), eo=clamp((a-d)/.25);
    const lb=q(d+.18,.55); K.label.style.opacity=lb; K.label.style.transform=`translateY(${(1-lb)*22}px)`;

    /* survol : h monte en .55 s, redescend en .4 s depuis la valeur atteinte */
    const on=K.on, off=K.off; let h=0;
    if(on!==null&&t>=on){
      const up=outC(((off!==null?off:t)-on)/.55);
      h=off!==null?up*(1-inOut((t-off)/.4)):up;
    }
    K.card.style.opacity=eo;
    K.card.style.transform=`translate3d(0,${(1-e)*110}px,${-(1-e)*320}px) rotateX(${(1-e)*58}deg)`;
    const m=PAD*(1-h);
    K.clip.style.clipPath=`inset(${m}px ${m}px 0 ${m}px round 4px)`;
    K.img.style.transform=`scale(${1+.04*h+(1-clamp(e))*.18})`;
    K.hot.style.opacity=h;
    const dv=clamp(h*1.4-.3); K.desc.style.opacity=dv; K.desc.style.transform=`translateY(${(1-dv)*8}px)`;
    const tr=`rotateX(${K.rx}deg) rotateY(${K.ry}deg)`; K.tiltF.style.transform=tr;
  });
}

/* ===== interactions ===== */
const now=()=>performance.now()/1000;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
cards.forEach(K=>{
  const enter=()=>{ /* reprend depuis la valeur courante si on revient pendant la sortie */
    const t=now(); if(K.on!==null&&K.off!==null){const up=outC((K.off-K.on)/.55),cur=up*(1-inOut((t-K.off)/.4));
      K.on=t-.55*(1-Math.cbrt(1-clamp(cur)));} else if(K.on===null||K.off!==null) K.on=t; K.off=null;};
  const leave=()=>{if(K.on!==null&&K.off===null)K.off=now();K.tx=K.ty=0;};
  K.front.addEventListener('pointerenter',enter); K.front.addEventListener('pointerleave',leave);
  K.front.addEventListener('focus',enter); K.front.addEventListener('blur',leave);
  K.front.addEventListener('pointermove',e=>{const r=K.front.getBoundingClientRect();
    K.ty=((e.clientX-r.left)/r.width-.5)*16; K.tx=-((e.clientY-r.top)/r.height-.5)*12;});
  const go=()=>window.SoppecUI&&SoppecUI.toast(`Page métier « ${K.C.label.replace('<br>',' ')} » : à venir dans le prototype.`);
  K.front.addEventListener('click',go);
  K.front.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});
});

const vp=document.getElementById('univers-viewport');
function fit(){
  const w=document.documentElement.clientWidth, s=Math.min(w/1280,1);
  stage.style.transform=`translateX(${Math.max(0,(w-1280*s)/2)}px) scale(${s})`; vp.style.height=1471*s+'px';
}
addEventListener('resize',fit); fit();

let visible=false, raf=0;
function loop(){
  cards.forEach(K=>{K.rx+=(K.tx-K.rx)*.12;K.ry+=(K.ty-K.ry)*.12;});
  render(now());
  raf=visible?requestAnimationFrame(loop):0;
}
render(-1e9);  /* état initial : tout caché */
new IntersectionObserver(([en])=>{
  visible=en.isIntersecting;
  if(visible){
    if(introAt===Infinity) introAt=reduce?now()-10:now()+.05;
    if(!raf) raf=requestAnimationFrame(loop);
  }
},{threshold:.12}).observe(vp);

/* ===== version mobile ===== */
const grid=document.getElementById('univers-grid');
if(grid) grid.innerHTML=window.SOPPEC.univers.map(u=>
  `<a href="#" data-toast="Page métier « ${u.name} » : à venir dans le prototype."><div class="ph" style="--c:${u.color.startsWith('#')?u.color:'#a041cc'}"><img src="${u.img}" alt="" loading="lazy"></div><span>${u.name}</span></a>`).join('');
})();
