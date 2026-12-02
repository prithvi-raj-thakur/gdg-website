(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const UQ=(id,w,h)=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w='+w+'&h='+h+'&q=75';
const CARD_IDS=['1522071820081-009f0129c71c', '1517694712202-14dd9538aa97', '1531482615713-2afd69097998', '1498050108023-c5249f4df085', '1540575467063-178a50c2df87', '1523240795612-9a054b0db644', '1519389950473-47ba0277781c', '1591115765373-5207764f72e7', '1504384308090-c894fdcc538d', '1515187029135-18ee286d815b', '1556761175-5973dc0f32e7', '1522202176988-66273c2fd55f'];
const TINT=['#AECBFA,#4285F4','#F6AEA9,#EA4335','#FDE293,#FBBC04','#A8DAB5,#34A853'];
const SKY_ID='1534088568595-a066f410bcda',CHIP_ID='1523240795612-9a054b0db644',SNAP_IDS=['1511578314322-379afb476865','1529156069898-49953e39b3ac'];
const GC=['#4285F4','#EA4335','#FBBC04','#34A853'];
// inline stand-in artwork, shown under every photo until/unless the photo loads
const SCN=k=>{const a=GC[k%4],b=GC[(k+1)%4],c=GC[(k+2)%4];let dots='';for(let y=0;y<9;y++)for(let x=0;x<7;x++)dots+=`<circle cx="${30+x*40}" cy="${50+y*40}" r="${3+((x+y)%3)*2}" fill="#fff" opacity="${.25+((x*y)%4)*.1}"/>`;
 const V=[`<circle cx="210" cy="120" r="70" fill="#fff" opacity=".22"/><circle cx="90" cy="290" r="110" fill="#fff" opacity=".14"/><circle cx="230" cy="310" r="26" fill="${c}"/>`,
 `<path d="M120 150 70 200l50 50M180 150l50 50-50 50M165 135l-30 130" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><circle cx="60" cy="330" r="18" fill="${c}"/>`,
 `<path d="M0 260c50-40 100 40 150 0s100-40 150 0v140H0z" fill="#fff" opacity=".22"/><path d="M0 310c50-40 100 40 150 0s100-40 150 0v90H0z" fill="#fff" opacity=".3"/><circle cx="220" cy="110" r="38" fill="${c}"/>`,
 dots,
 `<rect x="30" y="250" width="50" height="150" fill="#fff" opacity=".25"/><rect x="95" y="200" width="60" height="200" fill="#fff" opacity=".35"/><rect x="170" y="270" width="45" height="130" fill="#fff" opacity=".25"/><rect x="228" y="220" width="50" height="180" fill="#fff" opacity=".3"/><circle cx="220" cy="100" r="34" fill="${c}"/>`,
 `<circle cx="150" cy="200" r="40" fill="none" stroke="#fff" stroke-width="10" opacity=".7"/><circle cx="150" cy="200" r="80" fill="none" stroke="#fff" stroke-width="8" opacity=".45"/><circle cx="150" cy="200" r="120" fill="none" stroke="#fff" stroke-width="6" opacity=".25"/>`];
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="400" fill="url(#g)"/>${V[k%V.length]}</svg>`;
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'};
const SKYSCN=()=>{let c='',r=7;const rnd=()=>(r=(r*9301+49297)%233280)/233280;let x=0;while(x<1600){const w=40+rnd()*70,h=90+rnd()*190;c+=`<rect x="${x}" y="${1000-h}" width="${w}" height="${h}" fill="#B7B4D6" opacity=".75"/>`;x+=w+4}
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8AB4F8"/><stop offset=".45" stop-color="#D2E3FC"/><stop offset=".78" stop-color="#FEEFC3"/><stop offset="1" stop-color="#FAD2CF"/></linearGradient></defs><rect width="1600" height="1000" fill="url(#s)"/><circle cx="1180" cy="640" r="150" fill="#FDE293" opacity=".85"/><g fill="#fff" opacity=".75"><ellipse cx="300" cy="230" rx="170" ry="38"/><ellipse cx="420" cy="205" rx="110" ry="32"/><ellipse cx="1100" cy="170" rx="190" ry="40"/><ellipse cx="1250" cy="150" rx="110" ry="30"/></g>${c}<path d="M260 820 520 560 760 820M700 820 960 560 1200 820M520 560H960" fill="none" stroke="#8E8AB5" stroke-width="12" stroke-linejoin="round" opacity=".7"/><rect x="0" y="820" width="1600" height="180" fill="#9C98C4" opacity=".55"/></svg>`;
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'};
const $=s=>document.getElementById(s);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,inv=(a,b,v)=>clamp((v-a)/(b-a),0,1);
const eOut=t=>1-Math.pow(1-t,3),eInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,eQuint=t=>1-Math.pow(1-t,5);
const eBack=t=>{const c=1.15,c3=c+1;return 1+c3*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const eGlide=t=>{// cubic-bezier(.25,.75,.2,1) approx
 let x=t,a=0,b=1;for(let i=0;i<18;i++){x=(a+b)/2;const bx=3*(1-x)*(1-x)*x*.25+3*(1-x)*x*x*.2+x*x*x;if(bx<t)a=x;else b=x}return 3*(1-x)*(1-x)*x*.75+3*(1-x)*x*x*1+x*x*x};

/* ---------- pixel icons ---------- */
const PAL={k:'#202124',w:'#FFFFFF',p:'#FBBC04'};const IC_COL=['#4285F4','#EA4335','#FBBC04','#34A853','#4285F4','#EA4335','#FBBC04'];
const ICONS=[
 ["........k","......kkb","....kkwkb","..kkwwkb.","kkwwwkbb.","..kkkbb..","....kb...","....k....","........."],
 ["...kkk...","..kbwbk..",".kbwbwbk.","kbwbwbwbk","kwbwbwbwk",".kbwbwbk.","..kbbbk..","...kkk...","........."],
 ["....k....","....kb...","....kbb..","...wkbbb.","..wwkbbb.","....k....","kkkkkkkkk",".kpppppk.","..kkkkk.."],
 ["...kkk...","..kbbbk..","...kwk...","...kbk...","...kwk...","...kbk...","..kwwwk..","..kbbbk..",".kkkkkkk."],
 [".........","...kkk..k","..kbbbkkk",".kbwbbbbk","kbbbbbkkk",".kbbbbk.k","..kkkk...",".........","........."],
 [".........","...kkk...","..kbbbk..",".kbwwbbk.","kbw..kbbk","kb....kbk","bbbbbbbbb","kkkkkkkkk","........."],
 ["....p....",".p..k..p.","...kpk...","..kpppk..","pkpppppkp","..kpppk..","...kpk...",".p..k..p.","....p...."]];
const svgIcon=(m,i)=>{let r='';m.forEach((row,y)=>[...row].forEach((c,x)=>{const f=c==='b'?IC_COL[i%7]:c==='l'?'#81C995':PAL[c];if(f)r+=`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${f}"/>`}));return `<svg viewBox="0 0 9 9">${r}</svg>`};

/* ---------- headline build ---------- */
const TEXT='Build Together';
const word=$('word'),iconsEl=$('icons');
const chars=word?[...TEXT].map(c=>{const s=document.createElement('span');s.className='ch';s.textContent=c===' '?' ':c;word.appendChild(s);return s}):[];
const icEls=iconsEl?ICONS.map((m,mi)=>{const d=document.createElement('div');d.className='ic';d.innerHTML=svgIcon(m,mi);d.style.opacity=0;iconsEl.appendChild(d);return d}):[];
const NL=chars.filter((_,i)=>TEXT[i]!==' ').length||1;

/* ---------- cards ---------- */
// art: [grid, cell] cell 0 TL 1 TR 2 BL 3 BR
const cardsEl=$('cards');
const cards=cardsEl?CARD_IDS.map((id,i)=>{const d=document.createElement('div');d.className='card';d.style.backgroundImage=`url("${UQ(id,560,740)}"),${SCN(i)}`;cardsEl.appendChild(d);return d}):[];
const chipEl=$('chip');if(chipEl)chipEl.style.backgroundImage=`url("${UQ(CHIP_ID,160,160)}"),linear-gradient(135deg,#FDE293,#FBBC04)`;

/* ---------- sky ---------- */
[$('snap1'),$('snap2')].forEach((s,i)=>{if(s&&s.firstChild)s.firstChild.style.backgroundImage=`url("${UQ(SNAP_IDS[i],300,320)}"),${SCN(i+4)}`});
const snaps=[$('snap1'),$('snap2')].filter(Boolean);
const plateEl=$('plate');if(plateEl)plateEl.style.backgroundImage=`url("${UQ(SKY_ID,1800,1200)}"),${SKYSCN()}`;

/* ---------- manifesto track ---------- */
const track=$('track');
const T=[];
const addWords=(str,grey)=>{if(!track)return;str.split(' ').forEach(w=>{const s=document.createElement('span');s.className='w'+(grey?' g':'');[...w].forEach(c=>{const ch=document.createElement('span');ch.className='ch';ch.textContent=c;s.appendChild(ch)});track.appendChild(s);T.push({el:s,type:'w'})})};
const st=(txt,col,rot,cls='')=>{const s=document.createElement('span');s.className='st '+cls;s.style.background=col;s.textContent=txt;s.dataset.rot=rot;if(!cls)s.insertAdjacentHTML('beforeend','<i class="dot"></i>');return s};
const OBJ={
 shell:[.94,'<svg viewBox="0 0 100 94"><rect x="4" y="4" width="92" height="86" rx="26" fill="#4285F4" stroke="#202124" stroke-width="4"/><path d="M38 30 20 47l18 17M62 30l18 17-18 17M54 26 46 68" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
 pearl:[1.02,'<svg viewBox="0 0 100 102"><defs><radialGradient id="pg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#FFE48A"/><stop offset="1" stop-color="#FBBC04"/></radialGradient></defs><circle cx="50" cy="51" r="46" fill="url(#pg)" stroke="#202124" stroke-width="4"/><ellipse cx="34" cy="32" rx="13" ry="8" fill="#fff" opacity=".75" transform="rotate(-35 34 32)"/></svg>'],
 pill:[.42,'<svg viewBox="0 0 100 42"><rect x="3" y="3" width="94" height="36" rx="18" fill="#fff" stroke="#202124" stroke-width="4"/><path d="M50 3H21a18 18 0 0 0 0 36h29Z" fill="#EA4335" stroke="#202124" stroke-width="4" stroke-linejoin="round"/></svg>']};
const obj=(kind,size,rot)=>{const o=document.createElement('span');o.className='obj';const d=OBJ[kind];o.style.width=size+'em';o.style.height=(size*d[0])+'em';o.innerHTML=d[1];o.firstChild.style.cssText='width:100%;height:100%;display:block';o.dataset.rot=rot;return o};
const spark=()=>{const s=document.createElement('span');s.className='spark';s.innerHTML='<svg viewBox="0 0 20 20"><path d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z" fill="currentColor"/></svg>';s.dataset.rot=0;return s};
const put=(el,type)=>{track.appendChild(el);T.push({el,type})};
// intro block (two lines + small labels)
const introB=document.createElement('div');introB.className='intro';
const l1=document.createElement('div');l1.className='row';const l2=document.createElement('div');l2.className='row';
const mk=(p,str,grey)=>{const s=document.createElement('span');s.className='w'+(grey?' g':'');[...str].forEach(c=>{const ch=document.createElement('span');ch.className='ch';ch.textContent=c;s.appendChild(ch)});p.appendChild(s);return s};
const iw=[mk(l1,'Built',true),mk(l1,'by'),mk(l2,'curiosity.')];
introB.append(l1,l2);
const s1=st('student-led','#F9C7C3',-6,'sm');s1.classList.add('abs');s1.style.left='0';s1.style.top='calc(var(--mfs)*-.5)';
const s2=st('every branch welcome','#FDE293',-4,'sm');s2.classList.add('abs');s2.style.left='calc(var(--mfs)*1.55)';s2.style.top='calc(var(--mfs)*-.62)';
const s3=st('Garia, Kolkata','#AECBFA',4,'sm');s3.classList.add('abs');s3.style.left='calc(var(--mfs)*.35)';s3.style.bottom='calc(var(--mfs)*-.55)';
introB.append(s1,s2,s3);track.appendChild(introB);
iw.forEach(el=>T.push({el,type:'w'}));[s1,s2,s3].forEach(el=>T.push({el,type:'s'}));
const sh=obj('shell',1.25,-12);put(sh,'s');
addWords('Driven',true);
const stk=document.createElement('span');stk.className='stack';const a1=st('together','#FBBC04',-8);const a2=st('and open','#81C995',6,'sm');stk.append(a1,a2);track.appendChild(stk);T.push({el:a1,type:'s'},{el:a2,type:'s'});
addWords('by',true);addWords('community.');
const sp1=spark();put(sp1,'s');
const pe=obj('pearl',.8,0);put(pe,'s');
addWords('GDG on Campus NSEC');addWords('–',true);addWords('is a',true);
put(st('student-led','#F9C7C3',-8),'s');
const sh2=obj('shell',1.05,10);put(sh2,'s');
const pe2=obj('pearl',.5,0);put(pe2,'s');
const sp2=spark();put(sp2,'s');
put(st('developer','#81C995',3),'s');
addWords('and',true);
put(st('curious','#AECBFA',-10),'s');
const pl=obj('pill',1.05,-8);put(pl,'s');
addWords('community that brings');addWords('ideas, builders,',false);addWords('and',true);addWords('Kolkata');addWords('to life through',true);addWords('learning, code,');addWords('and',true);addWords('technology.');
const end=document.createElement('span');end.className='endpad';track.appendChild(end);

/* ---------- sizing ---------- */
let W,Hh,u,n,cw,mob,sx;
function size(){
 W=innerWidth;Hh=$('stage').offsetHeight||innerHeight;mob=(W<820&&W<Hh*1.1)||(W<1100&&Hh>W*1.15);document.documentElement.classList.toggle('mob',mob);
 u=Math.min(W/1440,Hh/800);n=mob?Math.max(.82,Math.min(1,W/430)):Math.max(.62,Math.min(W/1440,1.25));
 const r=document.documentElement.style;
 r.setProperty('--u',u+'px');r.setProperty('--n',n+'px');
 const hfs=mob?Math.min(W*.12,Hh*.09):Math.min(W*.074,Hh*.135);
 r.setProperty('--hfs',hfs+'px');r.setProperty('--ic',(hfs*.62)+'px');
 r.setProperty('--pfs',(mob?Math.min(W*.095,46):Math.min(W*.037,Hh*.07))+'px');
 r.setProperty('--sfs',(mob?Math.min(W*.105,52):Math.min(W*.048,Hh*.09))+'px');
 r.setProperty('--mfs',(mob?Math.min(W*.15,Hh*.105):Math.min(W*.062,Hh*.125))+'px');
 r.setProperty('--camw',(mob?Math.min(W*.62,Hh*.34):Math.min(W*.19,Hh*.36))+'px');
 cw=mob?Math.min(W*.30,Hh*.2):Math.min(W/1440,Hh/780)*218;
 cardsEl.style.setProperty('--cw',cw);
 sx=mob?W/1440*1.45:W/1440;
 measure();measureTrack();if(typeof cacheTops==='function')cacheTops();
}
const offL=el=>{let l=0,e=el;while(e&&e!==track){l+=e.offsetLeft;e=e.offsetParent}return l};
function measureTrack(){T.forEach(o=>{o.l=offL(o.el)})}
/* ---------- headline layout ---------- */
let L=[],fullW=0,icw=0,gap=0;
function measure(){
 chars.forEach(c=>c.style.transform='');
 const wr=word.getBoundingClientRect();
 L=chars.map(c=>{const r=c.getBoundingClientRect();return{l:r.left-wr.left,r:r.right-wr.left}});
 fullW=wr.width;icw=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ic'));gap=icw*.2;
}
const iconsLeft=k=>{let c=0;for(let i=0;i<k;i++)if(TEXT[i]!==' ')c++;return Math.ceil(ICONS.length*(NL-c)/NL)};
function groupLayout(k){// k letters shown
 const m=iconsLeft(k);
 const lw=k?L[k-1].r:0;
 const iw=m?(m*icw+(m-1)*gap):0;
 const gw=lw+(k&&m?gap*1.6:0)+iw;
 const start=(W-gw)/2;
 const icx=[];for(let j=0;j<m;j++)icx.push(start+lw+(k&&m?gap*1.6:0)+j*(icw+gap));
 return{shift:start-(W-fullW)/2,icx,m};
}

/* ---------- intro timeline (time based) ---------- */
const getNavEls=()=>$('links')?[...$('links').children]:[];
const t0=performance.now();let introDone=RM;
const PLANE=[[.33,-3,73],[.45,4,71],[.6,13,65],[.7,22,55],[.8,31,44],[.87,32.5,47.5],[.93,26,48],[1.0,21.5,45],[1.07,22.5,51.5],[1.15,27,52],[1.27,null,null]];
const CARD_START=[.53,.6,.63,.7,.8,.86],CARD_ORDER=[5,2,0,1,3,4];
const STEP=.22,MORPH0=1.9;
let cur={k:0,shift:0,icx:[]};
function catmull(p0,p1,p2,p3,t){const t2=t*t,t3=t2*t;return .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3)}
function planeAt(t,land){
 const P=PLANE.map(p=>p[1]===null?[p[0],land[0],land[1]]:[p[0],p[1]/100*W,p[2]/100*Hh]);
 let i=0;while(i<P.length-2&&t>P[i+1][0])i++;
 const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];
 const f=clamp((t-b[0])/(c[0]-b[0]),0,1);
 return[catmull(a[1],b[1],c[1],d[1],f),catmull(a[2],b[2],c[2],d[2],f)];
}
let prevPlane=null;
function intro(time){
 const t=RM?99:(time-t0)/1000;
 // nav
 const navEls=getNavEls();
 navEls.forEach((a,i)=>{const p=eOut(inv(.2+i*.03,.42+i*.03,t));a.style.opacity=p;a.style.transform=`translateY(${(1-p)*6}px)`});
 const cp=eOut(inv(.23,.42,t));
 const navCta=$('navcta');if(navCta)navCta.style.clipPath=`inset(0 0 0 ${(1-cp)*100}% round ${12*n}px)`;
 const logoEl=document.querySelector('.logo');if(logoEl)logoEl.style.opacity=eOut(inv(.15,.35,t));
 // headline geometry
 const heroHEl=$('heroH');
 const hy=heroHEl?heroHEl.offsetTop:0;
 const k=t<MORPH0?0:Math.min(chars.length,Math.floor((t-MORPH0)/STEP)+1);
 const target=groupLayout(k);
 // smooth shift
 const morphDone=t>=MORPH0+STEP*chars.length;
 const st=t<MORPH0?0:morphDone?1:((t-MORPH0)%STEP)/STEP;
 const prevL=groupLayout(Math.max(0,k-1));
 const sp=k===0?1:eGlide(clamp(st/.75,0,1));
 const shift=lerp(prevL.shift,target.shift,k>=chars.length&&t>MORPH0+STEP*chars.length?1:sp);
 // letters
 chars.forEach((c,i)=>{
  if(i<k-1||t>MORPH0+STEP*chars.length+.2){c.style.opacity=1;c.style.clipPath='none';}
  else if(i===k-1){const q=clamp((t-MORPH0-i*STEP)/STEP,0,1);const r=eOut(inv(.32,.9,q));c.style.opacity=r>0?1:0;c.style.clipPath=`inset(0 ${(1-r)*100}% 0 0)`;}
  else{c.style.opacity=0}
  c.style.transform=`translateX(${shift}px)`;
 });
 // icons: icon j (from left of remaining) ; consumed count
 const consumedNow=ICONS.length-target.m, consumedPrev=ICONS.length-prevL.m;
 icEls.forEach((el,j)=>{
  let op=0,tr='';
  const landT=1.27+(j?(.03+j*.07):0);
  if(t<landT){op=0}
  else{
   const idx=j-consumedPrev;// slot in prev layout
   if(j<consumedPrev){op=0}
   else{
    const fromX=(prevL.icx[idx]??prevL.icx[prevL.icx.length-1]);
    if(j<consumedNow){// morphing into stroke
     const q=clamp(st/.62,0,1);
     const sY=lerp(1,.16,eOut(clamp(q/.45,0,1)));const sX=lerp(1,1.25,eOut(clamp(q/.45,0,1)));
     const rot=lerp(0,-28,eOut(clamp(q/.45,0,1)))+lerp(0,-62,eInOut(clamp((q-.45)/.55,0,1)));
     op=1-eOut(clamp((q-.55)/.45,0,1));
     const x=fromX+(L[k-1]?0:0);
     tr=`translate(${x}px,0) rotate(${rot}deg) scale(${sX},${sY})`;
     el.style.filter=`brightness(${1-eOut(clamp(q/.4,0,1))})`;
    }else{
     const toX=target.icx[j-consumedNow];
     const x=lerp(fromX,toX,k===0?1:sp);
     const pop=j===0?1:eBack(clamp((t-landT)/.32,0,1));
     op=j===0?1:clamp((t-landT)/.12,0,1);
     tr=`translate(${x}px,0) scale(${pop})`;el.style.filter='';
    }
   }
  }
  if(t>MORPH0+STEP*chars.length+.3)op=0;
  el.style.opacity=op;el.style.transform=tr;
 });
 // plane
 const pl=$('plane');
 const land0=groupLayout(0).icx[0]+icw/2;
 if(t>=.33&&t<1.33&&!RM){
  const [x,y]=planeAt(Math.min(t,1.27),[land0,hy]);
  let ang=0;if(prevPlane){ang=Math.atan2(y-prevPlane[1],x-prevPlane[0])*180/Math.PI}
  prevPlane=[x,y];
  const sc=t<1.27?1:lerp(1,.6,inv(1.27,1.33,t));
  if(pl){
   pl.style.opacity=t<1.27?1:1-inv(1.27,1.33,t);
   pl.style.transform=`translate(${x}px,${y}px) rotate(${ang}deg) scale(${sc})`;
  }
 }else if(pl) pl.style.opacity=0;
 if(t>MORPH0+STEP*chars.length+.6)introDone=true;
 return t;
}

/* ---------- card poses ---------- */
// pose: [x px, y px, rot deg, scale, opacity]
// angular step so neighbouring cards keep a visible gap (chord = 1.05 x card width)
const gapStep=R=>2*Math.asin(Math.min(1,cw*CARD_GAP/(2*R)))*180/Math.PI;
const CARD_GAP=1.05;
function fanPose(i){// hero fan, 6 cards
 if(mob){const R=W*1.35,ang=(i-2.5)*gapStep(R),cx=W*.5,cy=Hh*.86+R;const a=ang*Math.PI/180;return[cx+R*Math.sin(a),cy-R*Math.cos(a)+cw*.2,ang,1,1]}
 const R=1250*W/1440,ang=(i-2.5)*gapStep(R)*Math.PI/180,cx=W*.55-0*W,cy=Hh*.86+R;
 return[cx+R*Math.sin(ang)-W*.02,cy-R*Math.cos(ang),ang*180/Math.PI,1,1];
}
const SCAT=[[.08,.46,-20],[.2,.86,-12],[.8,.84,14],[.38,1.04,-8],[.92,.42,16],[.62,1.04,9],[.97,.15,24],[.03,.12,-28],[.85,.86,12],[.2,1.1,-8],[.5,1.15,4],[.8,1.15,10]];
const SCAT_M=[[.06,.6,-20],[.45,.66,12],[.94,.6,16],[.22,.93,-14],[.72,.96,9],[.5,1.3,0]];
function scatPose(i){const s=(mob&&i<6?SCAT_M:SCAT)[i];return[s[0]*W,(s[1]-(Hh<500&&s[1]<.1?.08:0))*Hh,s[2],1,i<6?1:0]}
function pilePose(i){return[W*.5+(i%3-1)*cw*.08,Hh*.62+((i*7)%5-2)*cw*.04,(i%2?1:-1)*(4+i*1.3),1,1]}
function arcPose(i,rot){// slot positions along a wheel
 const N=12,slot=((i+rot)%N+N)%N-5.5;// centre on slot 5.5
 const R=mob?W*1.2:900*W/1440*1.0,cx=W*.5,cy=Hh*(mob?.76:.82)+R;
 const ang=slot*gapStep(R);const a=ang*Math.PI/180;
 const vis=Math.abs(ang)<62?1:0;
 return[cx+R*Math.sin(a),cy-R*Math.cos(a),ang,1,vis];
}
const mix=(A,B,t)=>A.map((v,i)=>lerp(v,B[i],t));

/* ---------- scroll ---------- */
let sy=scrollY,ty=scrollY;
const story=$('story'),man=$('manifesto');
let heroOff=false,procShown=false,procT=0,skyShown=false,skyT=0,skyP=0;
const procWords=[...document.querySelectorAll('#procH .w')];
const skyWords=[...document.querySelectorAll('#skyT1 .w, #skyT2 .w')];
function render(time){
 const t=intro(time);
 const y=sy;
 const sTop=story.offsetTop,sLen=story.offsetHeight-Hh;
 const p=clamp((y-sTop)/sLen,0,1);
 // phases on p
 const pHeroOut=eInOut(inv(0,.08,p));
 const pScat=eInOut(inv(.004,.085,p));
 const pPile=eInOut(inv(.21,.31,p));
 const pArc=eGlide(inv(.31,.41,p));
 const pRot=eInOut(inv(.41,.57,p));
 const pSkyRaw=eInOut(inv(.62,.74,p));
 const pCam=inv(.74,.88,p);
 const pZoomRaw=Math.pow(inv(.88,.97,p),1.6);
 // hero headline fades out before it slides under the nav
 const heroH=$('heroH');
 if(heroH){
  if(p<.05){
   const hr=heroH.getBoundingClientRect().top,navB=$('nav')?$('nav').offsetHeight:60,hf=parseFloat(getComputedStyle(heroH).fontSize);
   heroH.style.opacity=inv(navB+hf*.55,navB+hf*1.9,hr);heroOff=false;
  }else if(!heroOff){
   heroH.style.opacity=0;heroOff=true;
  }
 }
 // process text: reveal once
 if(p>.078&&!procShown){procShown=true;procT=time}
 if(p<.05&&procShown)procShown=false;
 const proc=$('process');
 if(proc)proc.style.opacity=inv(.05,.075,p);
 const pt=procShown?(time-procT)/1000:-1;
 procWords.forEach((w,i)=>{const q=eOut(inv(i*.11,i*.11+.55,pt));w.style.opacity=q;w.style.transform=`translateY(${(1-q)*.35}em)`;w.style.filter=`blur(${(1-q)*6}px)`});
 const qp=eOut(inv(.7,1.2,pt)),qc=eOut(inv(.85,1.35,pt));
 const procP=$('procP');if(procP){procP.style.opacity=qp;procP.style.transform=`translateY(${(1-qp)*8}px)`}
 const procCta=$('procCta');if(procCta){procCta.style.opacity=qc;procCta.style.transform=`translateY(${(1-qc)*8}px)`}
 if(proc)proc.style.visibility=p<.02&&!procShown?'hidden':'visible';
 // cards
 const rotSteps=-pRot*3;
 let cardLag=0;
 cards.forEach((c,i)=>{
  let pose;
  const isHero=i<6;
  let fan=isHero?fanPose(i):[W*.5,Hh*1.4,0,1,0];
  // intro rise
  if(isHero){const ord=CARD_ORDER.indexOf(i);const q=clamp((t-CARD_START[ord])/.7,0,1);const e=eBack(q);fan=[fan[0],lerp(Hh+cw*1.2,fan[1],e),fan[2]+(1-e)*8,1,q>0?1:0]}
  pose=mix(fan,scatPose(i),pScat);

  if(pPile>0)pose=mix(pose,pilePose(i),pPile);
  if(pArc>0){const A=arcPose(i,rotSteps);pose=mix(pose,A,pArc);if(pArc>=1)pose[4]=A[4]; else pose[4]=lerp(pose[4],1,pArc)}
  if(pPile>0&&i>=8)pose[4]=Math.max(pose[4],pPile);
  // per-card inertia: each card glides to its scroll pose with a slightly different weight
  if(c._p)cardLag=Math.max(cardLag,Math.hypot(c._p[0]-pose[0],c._p[1]-pose[1]),Math.abs(c._p[2]-pose[2])*3);
  if(!c._p||p<.0005||RM)c._p=pose.slice();else{const k=1-Math.pow(1-(.055+(i%4)*.008),FDT/16.67);c._p=c._p.map((v,j)=>v+(pose[j]-v)*k)}
  pose=c._p;
  c.style.opacity=pose[4];
  c.style.transform=`translate(${pose[0]}px,${pose[1]}px) rotate(${pose[2]}deg) scale(${pose[3]})`;
 });
 // sky panel grows from centre, but only after the card wheel has finished and settled
 const arcDone=pRot>=1&&cardLag<3;
 const skyTarget=arcDone||RM?pSkyRaw:0;
 skyP+= (skyTarget-skyP)*(Math.abs(skyTarget-skyP)<.002?1:1-Math.pow(1-.09,FDT/16.67));
 const pSky=skyP;
 const sky=$('product');
 if(sky){
  if(pSky>0){
   sky.style.visibility='visible';
   const w0=mob?.42:.17,h0=mob?.16:.2,cyo=mob?-.06:-.12;
   const ww=lerp(w0,1,pSky),hh=lerp(h0,1,pSky),oy=lerp(cyo,0,pSky);
   const insX=(1-ww)/2*100,insT=((1-hh)/2+oy)*100,insB=((1-hh)/2-oy)*100;
   sky.style.clipPath=`inset(${insT}% ${insX}% ${insB}% ${insX}% round ${lerp(14,0,pSky)}px)`;
   sky.style.transform='translate(-50%,-50%)';
   const plate=$('plate');if(plate)plate.style.transform=`scale(${lerp(1.18,1,pSky)})`;
  }else{sky.style.visibility='hidden'}
 }
 if(pSky>=1&&!skyShown){skyShown=true;skyT=time}
 const tt=skyShown?(time-skyT)/1000:-1;
 skyWords.forEach((w,i)=>{const d=i<3?i*.12:.45+(i-3)*.12;const q=eOut(inv(d,d+.6,tt));w.style.opacity=q;w.style.transform=`translateY(${(1-q)*.3}em)`;w.style.filter=`blur(${(1-q)*6}px)`});
 // camera: gentle scroll yaw, then zoom into lens
 const bob=Math.sin(time/1000*1.6)*6*n;
 const pZoom=pZoomRaw*inv(.9,1,skyP);
 const yaw=lerp(-10,10,eInOut(pCam));
 const zs=1+pZoom*pZoom*28;
 const cam=$('cam');
 if(cam){
  cam.style.transformOrigin='52% 47%';
  cam.style.transform=`translate(-50%,-50%) translateY(${bob*(1-pZoom)}px) perspective(900px) rotateY(${yaw}deg) scale(${zs*lerp(.5,1,pSky)})`;
 }
 const blackout=$('blackout');
 if(blackout)blackout.style.opacity=inv(.45,.85,pZoom);
 const so=clamp(inv(.7,1,skyP)*(1-inv(0,.18,pZoom)),0,1);snaps.forEach(e=>{if(e)e.style.opacity=so});
 try{sections(time,y,p)}catch(e){console.warn('sections err:',e)}
 // manifesto
 if(man&&track){
  const mTop=man.offsetTop,mLen=man.offsetHeight-Hh;
  const mp=clamp((y-mTop)/mLen,0,1);
  const tw=track.scrollWidth;
  const startX=mob?W*.08:W*.06,endX=-(tw-W*.9);
  const x=lerp(startX,endX,mp);
  track.style.transform=`translate(${x}px,-50%)`;
  const enter=y>mTop-Hh*.2;
  T.forEach(o=>{
   if(o.done)return;
   const vis=enter&&(x+(o.l||0))<W*(mob?.92:.86);
   if(o.type==='w'){
    if(vis&&!o.t)o.t=time;
    const tt=o.t?(time-o.t)/1000:-1;
    [...o.el.children].forEach((ch,ci)=>{const q=eOut(inv(ci*.035,ci*.035+.5,tt));ch.style.opacity=q;ch.style.transform=`translateY(${(1-q)*.55}em) rotate(${(1-q)*14}deg)`});
    if(tt>o.el.children.length*.035+.7)o.done=true;
   }else{
    if(vis&&!o.t)o.t=time+120;
    const tt=o.t?(time-o.t)/1000:-1;
    const q=tt<0?0:eBack(clamp(tt/.5,0,1));const rot=+(o.el.dataset.rot||0);
    o.el.style.transform=`scale(${q}) rotate(${rot*(q)+(1-q)*-14}deg)`;
    if(tt>.8)o.done=true;
   }
  });
 }
}
let FDT=16.67;

/* ================= new sections ================= */
document.querySelectorAll('[data-split]').forEach(h=>{h.setAttribute('aria-label',h.textContent.replace(/\s+/g,' ').trim());let i=0;
 const walk=node=>[...node.childNodes].forEach(n=>{
  if(n.nodeType===3){const f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(' '));return}const w=document.createElement('span');w.className='w';w.setAttribute('aria-hidden','true');w.textContent=t;w.style.transitionDelay=(i++*.07)+'s';f.appendChild(w)});n.replaceWith(f)}
  else if(n.nodeType===1)walk(n)});
 walk(h)});
document.querySelectorAll('[data-scene]').forEach(el=>{el.style.backgroundImage=SCN(+el.dataset.scene)});
const SEQ={
 code:[['void ','k'],['main','f'],['() {\n',''],['  runApp','f'],['(',''],['GDG','n'],['(\n',''],['    title: ',''],["'Build together'",'s'],[',\n',''],['    city: ',''],["'Kolkata'",'s'],[',\n',''],['  ));\n',''],['}','']],
 term:[['$ ','pr'],['flutter create gdg_app\n',''],['✓ ','ok'],['Created in 2.1s\n',''],['$ ','pr'],['firebase deploy\n',''],['✓ ','ok'],['Live. See you at the next jam.','']]};
const typed={};
function startType(id){if(typed[id])return;typed[id]=1;const pre=$(id==='code'?'code1':'term'),seq=SEQ[id];
 if(!pre)return;
 if(RM){pre.innerHTML=seq.map(([t,c])=>c?`<span class="${c}">${t}</span>`:t).join('');return}
 let seg=0,ch=0,cur=null;const caret=document.createElement('span');caret.className='caret';
 const step=()=>{if(seg>=seq.length)return;const [t,c]=seq[seg];if(!cur){cur=document.createElement('span');if(c)cur.className=c;pre.appendChild(cur)}cur.textContent=t.slice(0,++ch);pre.appendChild(caret);
  if(ch>=t.length){seg++;ch=0;cur=null;setTimeout(step,t.endsWith('\n')?240:30)}else setTimeout(step,t.length>10?24:48)};
 setTimeout(step,500)}
const rvTargets=[...document.querySelectorAll('[data-rv],[data-split],[data-rv-m],#wmw')];
const onShow=el=>{el.classList.add('in');if(el.dataset.type)startType(el.dataset.type)};
if('IntersectionObserver' in window){
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){onShow(e.target);io.unobserve(e.target)}}),{threshold:.16,rootMargin:'0px 0px -5% 0px'});
 rvTargets.forEach(el=>io.observe(el));
}else rvTargets.forEach(onShow);
document.querySelectorAll('[data-rv-m]').forEach(m=>m.removeAttribute('data-rv-m'));
// waveform + countdown + heatmap
const wave=$('wave');if(wave&&!wave.children.length){for(let i=0;i<34;i++){const b=document.createElement('i');b.style.setProperty('--i',i);b.style.setProperty('--a',(.25+Math.random()*.75).toFixed(2));wave.appendChild(b)}}
const clk=$('clk');let left=86399;
if(clk&&!RM)setInterval(()=>{left=left<=0?86399:left-1;const p2=n=>String(n).padStart(2,'0');clk.textContent=`${p2(Math.floor(left/3600))}:${p2(Math.floor(left%3600/60))}:${p2(left%60)}`},1000);
const heat=$('heat');let heatCells=[];
if(heat){
 if(!heat.children.length){for(let i=0;i<22*7;i++){const c=document.createElement('i');c.dataset.l=Math.random()<.35?0:1+Math.floor(Math.random()*4);heat.appendChild(c)}}
 heatCells=[...heat.querySelectorAll('i')];
}
// tilt + glow follow
if(matchMedia('(pointer:fine)').matches)document.querySelectorAll('[data-tilt]').forEach(t=>{
 t.addEventListener('pointermove',e=>{const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;t.style.setProperty('--mx',x*100+'%');t.style.setProperty('--my',y*100+'%');if(!RM)t.style.transform=`perspective(1000px) rotateX(${(.5-y)*5}deg) rotateY(${(x-.5)*7}deg)`});
 t.addEventListener('pointerleave',()=>{t.style.transform=''})});
// faq
document.querySelectorAll('.fi').forEach(it=>it.querySelector('.fq').addEventListener('click',()=>{
 const open=!it.classList.contains('open');
 document.querySelectorAll('.fi.open').forEach(o=>{o.classList.remove('open');o.querySelector('.fq').setAttribute('aria-expanded','false')});
 if(open){it.classList.add('open');it.querySelector('.fq').setAttribute('aria-expanded','true')}}));
// strips (always move; slower and without scroll boost when reduced motion is on)
const RIBT=['Come curious','Leave inspired','Build together','GDG on Campus NSEC','Kolkata'];
const SP='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10C6.4 8.6 9.2 5.6 10 0z" fill="currentColor"/></svg>';
const ribs=[...document.querySelectorAll('.rt')].map((el,k)=>{const L=RIBT.slice(k).concat(RIBT.slice(0,k));const unit=L.map(t=>`<span>${t}</span>${SP}`).join('');el.innerHTML=unit+unit+unit+unit;return{el,dir:+el.dataset.dir,sp:+el.dataset.sp||1,x:0,w:0}});
const toTopEl=$('totop');if(toTopEl)toTopEl.addEventListener('click',()=>{ty=0;scrollTo({top:0,behavior:RM?'auto':'smooth'})});
// footer: cursor spotlight on the wordmark, magnetic button, live Kolkata time
const foot=$('footer'),wmEl=foot?foot.querySelector('.wm'):null;
if(matchMedia('(pointer:fine)').matches&&foot&&wmEl){
 foot.addEventListener('pointermove',e=>{wmEl.style.setProperty('--mx',e.clientX+'px');wmEl.style.setProperty('--my',e.clientY+'px')});
 foot.addEventListener('pointerleave',()=>{wmEl.style.setProperty('--mx','-999px');wmEl.style.setProperty('--my','-999px')});
 const mag=$('fmag');if(mag)addEventListener('pointermove',e=>{if(RM)return;const r=mag.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;const cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy);mag.style.transform=d<r.width*1.1?`translate(${dx*.28}px,${dy*.28}px)`:''},{passive:true})}
const ist=$('ist');const tick=()=>{try{ist.textContent='Kolkata · '+new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'}).toLowerCase()+' IST'}catch(e){}};tick();setInterval(tick,20000);
// cached document offsets (no layout reads in the frame loop)
let toneEls=['events','team','faq','cta','footer'].map($).filter(Boolean);
let secEls={events:$('events'),team:$('team'),faq:$('faq')};
let linkEls=[...document.querySelectorAll('[data-sec]')];
let pimgs=[...document.querySelectorAll('.pimg')];
let heatTile=heat?(heat.closest('.tile')||heat.closest('.panel')||heat):null;
const docTop=el=>{let t=0;while(el){t+=el.offsetTop;el=el.offsetParent}return t};
let topEls=[...toneEls,heatTile,...pimgs.map(i=>i.parentNode)].filter(Boolean);
function cacheTops(){
 toneEls=['events','team','faq','cta','footer'].map($).filter(Boolean);
 secEls={events:$('events'),team:$('team'),faq:$('faq')};
 linkEls=[...document.querySelectorAll('[data-sec]')];
 pimgs=[...document.querySelectorAll('.pimg')];
 const h=$('heat');
 heatTile=h?(h.closest('.tile')||h.closest('.panel')||h):null;
 topEls=[...toneEls,heatTile,...pimgs.map(i=>i.parentNode)].filter(Boolean);
 topEls.forEach(el=>{if(el){el._t=docTop(el);el._h=el.offsetHeight||0}});
}
if('ResizeObserver' in window)new ResizeObserver(()=>cacheTops()).observe(document.body);
addEventListener('load',cacheTops);
let actSec='',lastSy=0,heatT=0;
function sections(time,y,p){
 const sY=scrollY;let tone=null;
 for(const el of toneEls){
  if(!el||!el.dataset)continue;
  const t=(el._t??docTop(el))-sY;
  const h=(el._h??el.offsetHeight??0);
  if(t<=44&&t+h>44){tone=el.dataset.nav;break}
 }
 const dark=tone?tone==='dark':(p>.985||(man&&y>man.offsetTop-Hh*.5));
 document.body.classList.toggle('dark-nav',dark);
 const navEl=$('nav');if(navEl)navEl.classList.toggle('solid',!!tone);
 let act='top';if(man&&y>man.offsetTop-Hh*.5)act='manifesto';
 for(const id in secEls){
  const s=secEls[id];
  if(s&&typeof s._t==='number'&&(s._t-sY<Hh*.5))act=id;
 }
 if(act!==actSec){actSec=act;linkEls.forEach(a=>{if(a&&a.dataset)a.classList.toggle('on',a.dataset.sec===act)})}
 if(!man||y<man.offsetTop+man.offsetHeight-Hh*1.5)return;
 const vh=innerHeight;
 for(const im of pimgs){
  if(!im||!im.parentNode)continue;
  const pt=im.parentNode,t=(pt._t||0)-sY,h=pt._h||pt.offsetHeight||0;
  if(t+h<-50||t>vh+50)continue;
  im.style.transform=`translate3d(0,${(t+h/2-vh/2)*-.09}px,0)`;
 }
 const v=Math.abs(y-lastSy);lastSy=y;
 ribs.forEach(r=>{
  if(!r.el)return;
  if(!r.w){r.w=r.el.scrollWidth/4;if(!r.w)return;r.x=r.dir>0?-r.w:0}
  r.x+=r.dir*r.sp*((RM?.3:.8)+(RM?0:Math.min(v,60)*.35))*(FDT/16.67);
  if(r.dir<0&&r.x<=-r.w)r.x+=r.w;if(r.dir>0&&r.x>=0)r.x-=r.w;
  r.el.style.transform=`translate3d(${r.x}px,0,0)`;
 });
 if(!RM&&time-heatT>650&&heatTile&&typeof heatTile._t==='number'){
  heatT=time;const ht=heatTile._t-sY;const hth=heatTile._h||0;
  if(ht+hth>0&&ht<vh&&heatCells.length>0){
   for(let k=0;k<9;k++){const cell=heatCells[Math.floor(Math.random()*heatCells.length)];if(cell&&cell.dataset)cell.dataset.l=Math.floor(Math.random()*5)}
  }
 }
}
function loop(time){
 try{
  if(performance.now()-lastWheel>250&&Math.abs(scrollY-ty)>2)ty=scrollY;
  const dt=Math.min(1000,time-(loop.last||time));loop.last=time;
  sy+= (ty-sy)*(Math.abs(ty-sy)<.5?1:1-Math.pow(1-.06,dt/16.67));
  if(!smooth)sy=scrollY;
  FDT=dt;render(time);
 }catch(err){
  console.warn("GDG animation tick error:",err);
 }finally{
  requestAnimationFrame(loop);
 }
}
/* smooth wheel on desktop */
let smooth=!RM&&matchMedia('(pointer:fine)').matches;
let lastWheel=0;
addEventListener('wheel',e=>{if(menuOpen){e.preventDefault();return}if(!smooth||e.ctrlKey)return;lastWheel=performance.now();e.preventDefault();ty=clamp(ty+e.deltaY*.75*(e.deltaMode===1?32:1),0,document.documentElement.scrollHeight-innerHeight);scrollTo(0,ty)},{passive:false});
addEventListener('scroll',()=>{if(Math.abs(scrollY-ty)>2&&!smoothScrolling)ty=scrollY;});
let smoothScrolling=false;
addEventListener('keydown',()=>{ty=scrollY});
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href').slice(1);if(!id)return;let y;
 if(id==='top')y=0;else if(id==='process')y=story.offsetTop+(story.offsetHeight-innerHeight)*.2;else if(id==='product')y=story.offsetTop+(story.offsetHeight-innerHeight)*.74;else if(id==='manifesto')y=man.offsetTop;
 else{const el=$(id);if(!el)return;y=el.getBoundingClientRect().top+scrollY+(id==='events'?Hh*.05:0)}
 e.preventDefault();closeMenu();ty=y;scrollTo({top:y,behavior:RM?'auto':'smooth'});}));
let rT;addEventListener('resize',()=>{clearTimeout(rT);rT=setTimeout(()=>{size();if(!mob)closeMenu()},90)});
/* ---------- mobile menu ---------- */
let menuOpen=false;
const burger=$('burger'),mmenu=$('mmenu');
function setMenu(o){menuOpen=o;document.body.classList.toggle('menu-open',o);document.documentElement.style.overflow=o?'hidden':'';if(burger){burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'Close menu':'Open menu');}if(mmenu)mmenu.setAttribute('aria-hidden',!o)}
function closeMenu(){if(menuOpen)setMenu(false)}
if(burger)burger.addEventListener('click',()=>setMenu(!menuOpen));
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
if(RM){
 // static end states
 document.documentElement.classList.add('rm');
}
(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{size();requestAnimationFrame(loop)});
size();
})();