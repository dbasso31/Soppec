/* Section « Nos univers » — reprise du prototype soppec-proto/v2/src.html
   (cartes 3D + formes colorées au survol), intégrée dans la page :
   - l'intro se joue quand la section entre à l'écran
   - le rendu s'arrête quand elle n'est pas visible
   - version simple en grille sous 720 px                                   */
(() => {
'use strict';
const stage = document.getElementById('univers-stage');
if (!stage) return;
const MASKS = window.MASKS;
const IMG = [1,2,3,4,5,6].map(i => `assets/img/c${i}.jpg`);

stage.innerHTML = `
  <div class="intro">
    <div class="sur">Nos univers</div>
    <div class="line" style="top:30px"><span>Une expertise métier,</span></div>
    <div class="line" style="top:100px"><span>six terrains d’action.</span></div>
    <a class="cta" href="#" data-toast="Page « Métiers » : à venir dans le prototype.">Explorer les métiers <svg><use href="#i-arrow"/></svg></a>
  </div>`;

/* ===== formes : [contL,contT,contW,contH,innerW,innerH,rot,maskW,maskH,maskX,maskY,masque] ===== */
const orange=[
 [-378.42,-204.58,1123.654,1381.35,808.468,1197.034,17.03,340,888.6,335.3,111.1,'o1'],
 [-95.49,-18.59,904.018,1111.344,650.44,963.055,17.03,273.6,714.9,269.7,89.5,'o2'],
 [151.33,160.75,682.522,839.05,491.074,727.094,17.03,206.6,539.7,203.5,67.45,'o3'],
 [-404.97,-99.03,904.018,1111.344,650.44,963.055,17.03,273.6,714.9,269.7,89.5,'o2']];
const P=[761.264,1080.091], purple=[
 [-240.31,-135.39,1240.318,1014.873,-105,835.256,163.862,59.128],[-169.45,.37,1080.091,761.264,-90,681.983,169.643,0],
 [-260.83,-120.18,1240.318,1014.873,-75,835.256,184.381,43.905],[-311.18,-209.26,1316.018,1199.32,-60,931.607,186.555,84.817],
 [-317.07,-260.83,1302.035,1302.035,-45,964.47,176.015,119.952],[-278.11,-271.36,1199.32,1316.018,-30,931.607,153.48,146.914],
 [-196.94,-240.13,1014.873,1240.318,-15,835.256,120.486,163.862],[-79.06,-169.13,761.264,1080.091,0,681.983,79.281,169.65],
 [-212.23,-259.96,1014.873,1240.318,15,835.256,135.71,184.382],[-307.52,-311.01,1199.32,1316.018,30,931.607,182.891,186.559],
 [-358.26,-316.33,1302.035,1302.035,45,964.47,217.609,176.012],[-362.08,-277.77,1316.018,1199.32,60,931.607,237.497,153.477]
].map(a=>[a[0],a[1],a[2],a[3],P[0],P[1],a[4],681.983,681.983,79.281,169.65,'p']);
const G=[706.413,926.8], gold=[
 [-320.84,.12,1155.839,1075.171,G[0],G[1],-60,670.38,670.38,69.552,116.48,'g'],
 [-165.29,-150,1154.856,1154.856,G[0],G[1],-45,670.38,670.38,69.552,116.48,'g'],
 [20.02,-239.98,1075.171,1155.839,G[0],G[1],-30,670.38,670.38,69.552,116.48,'g'],
 [231.59,-232.88,922.216,1078.053,G[0],G[1],-15,670.38,670.38,69.552,116.48,'g'],
 [474.21,-150.08,G[0],G[1],G[0],G[1],0,670.38,670.38,69.552,116.48,'g']];
const F=[649.341,851.923], fan=[
 [-127.45,103.67,1062.457,988.307,F[0],F[1],-60,616.219,616.219,63.932,107.07,'f1'],
 [-153.09,-18.07,1061.553,1061.553,F[0],F[1],-45,616.219,616.219,63.932,107.07,'f1'],
 [-111.66,-112.25,988.307,1062.457,F[0],F[1],-30,616.219,616.219,63.932,107.07,'f2'],
 [1.54,-168.98,847.709,990.956,F[0],F[1],-15,616.219,616.219,63.932,107.07,'f3'],
 [159.43,-171.41,F[0],F[1],F[0],F[1],0,616.219,616.219,63.932,107.07,'f4'],
 [144.45,-287.84,847.709,990.956,F[0],F[1],15,616.219,616.219,63.932,107.07,'f5']];
const GRAD='linear-gradient(180deg,#d99ff4 28.365%,#6584fe 41.346%,#b2c2ff 53.365%,#bfffa4 66.827%,#77c860 82.212%)';

const CARDS=[
 {x:36,y:330,w:278,label:'Marquage BTP &<br>Construction',lx:34,ly:731,text:'Traceurs de chantier et peintures de marquage',
  box:[-50,0,381,381],color:'#ff7504',shapes:orange,origin:[-110.74,40],old:[224.5,520.5],s:.8},
 {x:501,y:330,w:278,label:'Marquage secteur<br>forestier',lx:501,ly:731,text:'Marquage, de la production du bois à sa transformation.',
  box:[0,0,278,431],color:'#77c860',shapes:[[370.77,137,700.6,692.16,663,654,3.4,663,654,0,0,'trees']],origin:[0,0],old:[690,520.5],s:1},
 {x:966,y:330,w:278,label:'Ligne et signalisation',lx:966,ly:731,text:'Structurer l’espace, délimiter les surfaces et la circulation',
  box:[-33,0,327,381],color:'#6584fe',shapes:[[728.63,34.62,721.013,947.213,721.013,947.213,0,754,754,-71.63,59.377,'b1']],origin:[0,0],old:[1105,514],s:1},
 {x:34,y:870,w:280,label:'Marquage<br>événementiel',lx:34,ly:1271,text:'Des aérosols pour le balisage, la délimitation et la signalisation.',
  box:[0,-26,280,434],color:'#a041cc',shapes:purple,origin:[-117,746],clip:[-117,746,682,682],old:[328,1090],s:1},
 {x:501,y:870,w:278,label:'Produits techniques',lx:501,ly:1271,text:'Des aérosols pour le balisage, la délimitation et la signalisation.',
  box:[0,0,278,381],color:'#bba55a',shapes:gold,origin:[371,734],clip:[371,734,976.24,662],old:[945.5,1089.5],s:.8},
 {x:966,y:870,w:278,label:'Soppec Colors',lx:966,ly:1271,text:'Des couleurs pour le balisage, la délimitation et la signalisation.',
  box:[0,0,278,381],color:GRAD,shapes:fan,origin:[645,727],old:[1105,1060.5],s:1,fan:true}
];
const H=381;

/* ===== courbes ===== */
const clamp=v=>v<0?0:v>1?1:v;
const mkSpring=z=>u=>{if(u<=0)return 0;if(u>=1)return 1;const t=u*.7,w=17,wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t));};
const spring=mkSpring(.55);      /* apparition des cartes (inchangée) */
const hoverSpring=mkSpring(.78); /* survol : rebond adouci (~2 % de dépassement au lieu de ~13 %) */
const outC=u=>1-Math.pow(1-clamp(u),3), inC=u=>Math.pow(clamp(u),3);

/* ===== construction ===== */
const el=(tag,cls,parent,css)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(css)e.style.cssText=css;parent.appendChild(e);return e;};
const cards=CARDS.map((C,ci)=>{
  const pos=`left:${C.x}px;top:${C.y}px;width:${C.w}px;height:${H}px`;
  const label=el('div','label',stage,`left:${C.lx}px;top:${C.ly}px`); label.innerHTML=C.label;
  const back=el('div','scene back',stage,pos), tiltB=el('div','tilt',back);
  const front=el('div','scene front',stage,pos), tiltF=el('div','tilt',front);
  front.tabIndex=0; front.setAttribute('role','link'); front.setAttribute('aria-label',C.label.replace('<br>',' ')+' — '+C.text);
  const n=C.shapes.length, st=n>1?Math.min(.07,Math.max(.022,.3/(n-1))):.07, dz=n>1?Math.min(24,96/(n-1)):0;
  const cx=C.x+C.w/2, cy=C.y+H/2, s=C.s;
  const mx0=v=>cx+(v-C.old[0])*s, my0=v=>cy+(v-C.old[1])*s;
  const shapes=C.shapes.map((d,i)=>{
    const [cl,ct,cw,ch,iw,ih,rot,mw,mh,mx,my,m]=d;
    const gx=mx0(C.origin[0]+cl), gy=my0(C.origin[1]+ct), w=cw*s, h=ch*s, z=-(n-1-i)*dz;
    const e=el('div','shape',tiltB,`left:${gx-C.x}px;top:${gy-C.y}px;width:${w}px;height:${h}px;transform-origin:${cx-gx}px ${cy-gy}px;opacity:0`);
    if(C.clip){const [kx,ky,kw,kh]=[mx0(C.clip[0]),my0(C.clip[1]),C.clip[2]*s,C.clip[3]*s];
      e.style.clipPath=`inset(${ky-gy}px ${gx+w-(kx+kw)}px ${gy+h-(ky+kh)}px ${kx-gx}px)`;}
    const url=`url("${MASKS[m]}")`;
    el('div','s',e,`width:${iw*s}px;height:${ih*s}px;background:${C.color};transform:rotate(${rot}deg);`+
      `-webkit-mask-image:${url};mask-image:${url};-webkit-mask-size:${mw*s}px ${mh*s}px;mask-size:${mw*s}px ${mh*s}px;`+
      `-webkit-mask-position:${mx*s}px ${my*s}px;mask-position:${mx*s}px ${my*s}px`);
    return {e,i,z,zs:1-z/1100,rx:C.fan?0:(i%2?-52:52),ry:C.fan?0:((i%3)-1)*34,rz:C.fan?-60-rot:-38-(i%4)*8};
  });
  const card=el('div','card',tiltF), clip=el('div','clip',card);
  const [bx,by,bw,bh]=C.box;
  const img=el('img','',clip,`left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px`); img.src=IMG[ci]; img.alt=''; img.decoding='async';
  const shade=el('div','shade',clip);
  const txt=el('div','txt',clip);
  const words=C.text.split(' ').map(w=>{const a=el('span','w',txt),b=el('span','',a);b.textContent=w;txt.appendChild(document.createTextNode(' '));return b;});
  return {C,label,back,front,tiltB,tiltF,card,img,shade,words,shapes,n,st,on:null,off:null,tx:0,ty:0,rx:0,ry:0};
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

    const on=K.on, off=K.off, isOff=on!==null&&off!==null&&t>=off;
    const prog=(dIn,dur,dOut,durOut)=>{ if(on===null||t<on)return 0;
      const v=hoverSpring(((isOff?off:t)-on-dIn)/dur); return isOff?v*(1-inC((t-off-dOut)/durOut)):v; };
    const h=prog(0,.7,0,.26);
    K.card.style.opacity=eo;
    K.card.style.transform=`translate3d(0,${(1-e)*110}px,${-(1-e)*320+36*h}px) rotateX(${(1-e)*58}deg) scale(${1+.012*h})`;
    let zoom=0, shade=0;
    if(on!==null&&t>=on){ zoom=outC(((isOff?off:t)-on)/1.1); shade=outC(((isOff?off:t)-on)/.25);
      if(isOff){zoom*=1-outC((t-off)/.3);shade*=1-inC((t-off)/.22);} }
    K.img.style.transform=`scale(${1+.09*zoom+(1-clamp(e))*.18})`;
    K.shade.style.opacity=shade;
    let fade=0;
    if(on!==null&&t>=on){ fade=clamp(((isOff?off:t)-on-.08)/.22); if(isOff)fade*=1-clamp((t-off)/.15); }
    K.words.forEach(w=>{w.style.opacity=fade;});  /* texte : simple fondu rapide */
    K.shapes.forEach(S=>{
      const dIn=S.i*K.st, dOut=(K.n-1-S.i)*K.st*.3;
      const p=prog(dIn,K.C.fan?.85:.7,dOut,.26);
      let op=0; if(on!==null&&t>=on+dIn){op=clamp((t-on-dIn)/.08); if(isOff)op*=1-clamp((t-off-dOut-.14)/.12);}
      S.e.style.opacity=op;
      const m=1-p, fanned=K.C.fan;
      S.e.style.transform=`translate3d(0,0,${S.z-(fanned?60:420)*m}px) rotateX(${S.rx*m}deg) rotateY(${S.ry*m}deg) rotateZ(${S.rz*m}deg) scale(${S.zs*(fanned?.35+.65*p:.1+.9*p)})`;
    });
    const tr=`rotateX(${K.rx}deg) rotateY(${K.ry}deg)`; K.tiltB.style.transform=tr; K.tiltF.style.transform=tr;
  });
}

/* ===== interactions ===== */
const now=()=>performance.now()/1000;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
cards.forEach(K=>{
  const enter=()=>{K.on=now();K.off=null;}, leave=()=>{if(K.on!==null)K.off=now();K.tx=K.ty=0;};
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
  /* scène centrée, la zone visible couvre toute la largeur : les formes ne sont plus coupées par une marge */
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
