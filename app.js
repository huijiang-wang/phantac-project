'use strict';
(() => {
const $=sel=>document.querySelector(sel), all=sel=>[...document.querySelectorAll(sel)];
// The paper URL and the original project page share one set of assets.
const siteRoot=new URL('.',document.currentScript.src);
const resource=path=>new URL(path,siteRoot).href;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const select=(elements,index)=>elements.forEach((el,i)=>el.setAttribute('aria-pressed',i===index));
// B is the default in HTML. Only override it for alternative logo previews.
const logo=new URLSearchParams(location.search).get('logo');
if(logo==='A'||logo==='C'){
 for(const img of all('.brand img,h1 img'))img.src=resource('assets/logos/PhanTac-'+logo+'-dark.svg');
}
const menu=$('#menu'),nav=$('nav'), links=all('nav a');
const sections=links.map(a=>$(a.hash));
function toggle(on){
 nav.classList.toggle('open',on);menu.setAttribute('aria-expanded',on);
 menu.innerHTML=icon(on?'x':'menu');
}
menu.onclick=e=>{e.stopPropagation();toggle(!nav.classList.contains('open'))};
document.addEventListener('click',()=>{if(nav.classList.contains('open'))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
function navState(){
 $('header').classList.toggle('solid',scrollY>28);
 const active=sections.filter(el=>el.getBoundingClientRect().top<=innerHeight*.42).length-1;
 links.forEach((a,i)=>{if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
navState();addEventListener('scroll',navState,{passive:true});
const clips=[
 ['s1','Temporal response','Lateral and vertical grasps show how contact forces change during lifting and perturbations.'],
 ['s2','Normal force','Normal force builds differently when the finger grasps a rigid cylinder and a soft cylinder.'],
 ['s3','Shear force','The load increases in steps until the object slips.'],
 ['s4','Contact localization','Four objects produce two-point and three-point grasps along the finger.'],
 ['s5','Rolling contact','Repeated forward and backward passes move contact across the three phalanges.'],
 ['s6','Magnetic disturbances','The tests show how neighboring joints and an external magnet affect the sensor readings.'],
 ['s7','Finger workspace','The finger flexes at the base, at the coupled middle and distal joints, and then at all three joints together.']
];
const movie=$('#movie'), tracks=$('#tracks');
// Fig. 11b gives one force per segment for each grasp, not a time series.
const objects=all('.objects button');
const loads=[[.72,1.20,1.24],[.63,.62,1.89],[.98,0,.81],[.78,0,.69]];
objects.forEach((button,i)=>button.onclick=()=>{
 select(objects,i);
 $('#loads').innerHTML=loads[i].map((f,j)=>'<div><small>'+['Distal','Middle','Proximal'][j]+'</small>'+f.toFixed(2)+' N</div>').join('');
});
objects[0].click();
clips.forEach(([key,title,desc],i)=>{
 const btn=document.createElement('button');
 btn.innerHTML='<small>'+key.toUpperCase()+'</small>'+title+icon('play');
 btn.onclick=()=>{
  select([...tracks.children],i);
  const file=key==='s7'?'workspace':key;
  movie.poster=resource('assets/img/poster_'+file+'.jpg');movie.src=resource('assets/videos/video_'+file+'.mp4');
  movie.setAttribute('aria-label',key.toUpperCase()+'. '+title);$('#synopsis').textContent=desc;
  movie.play().catch(()=>{});
  if(movie.getBoundingClientRect().top<$('header').offsetHeight)movie.scrollIntoView({block:'center',behavior:'instant'});
 };
 tracks.append(btn)
});
select([...tracks.children],0);$('#synopsis').textContent=clips[0][2];
document.addEventListener('play',e=>{
 if(e.target.tagName==='VIDEO')all('video').forEach(v=>{if(v!==e.target)v.pause()})
},true);
const videos=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)e.target.pause()}));
all('main video').forEach(v=>videos.observe(v));

const viewer=$('#viewer'), media=$('#media'), bar=$('.viewer-actions');
let fig=-1;
const open=d=>{
 all('video').forEach(v=>v.pause());
 if(!d.open)d.showModal();
};
all('dialog').forEach(d=>{
 const b=document.createElement('button');b.className='close';b.innerHTML=icon('x');b.setAttribute('aria-label','Close');
 d.prepend(b);b.onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d&&!(e.clientX>=d.offsetLeft&&e.clientX<d.offsetLeft+d.offsetWidth&&e.clientY>=d.offsetTop&&e.clientY<d.offsetTop+d.offsetHeight))d.close()};
});
viewer.onclose=()=>{media.replaceChildren();bar.replaceChildren();fig=-1};
all('[data-open]').forEach(b=>b.onclick=()=>open($('#'+b.dataset.open)));
function contactLink(){
 if(location.hash!=='#contact')return;
 $('footer').scrollIntoView({behavior:'instant',block:'end'});
 open($('#contact'));
}
addEventListener('hashchange',contactLink);
$('#contact').addEventListener('close',()=>{
 if(location.hash==='#contact')history.replaceState(null,'',location.pathname+location.search+'#bibtex');
});
contactLink();
all('[data-video]').forEach(b=>b.onclick=()=>{
 open(viewer);viewer.querySelector('h3').textContent='PhanTac overview';
 const player=document.createElement('video');
 player.controls=player.autoplay=player.playsInline=true;
 player.setAttribute('aria-label','PhanTac overview film');
 player.poster=resource('assets/img/poster_overview.jpg');
 player.src=resource('assets/videos/overview.mp4');
 media.replaceChildren(player);
});
const figures=['concept','design','fabrication','pipeline','calibration','setup','regions','interference','temporal','directional','localization','rolling'];
const titles=['Concept','Design and optimization','Fabrication','Sensing pipeline','Calibration','Experimental setup','Contact regions','External magnet distance','Temporal response','Normal and shear force','Localization and force vectors','Rolling and repeatability'];
const image=i=>resource('assets/img/fig'+String(i+1).padStart(2,'0')+'_'+figures[i]+'.jpg');
function show(i){
 fig=(i+figures.length)%figures.length;
 open(viewer);
 viewer.querySelector('h3').textContent='Fig. '+(fig+1)+' · '+titles[fig];
 media.innerHTML='<img src="'+image(fig)+'" alt="'+titles[fig]+'">';
 bar.innerHTML='<button>← Previous</button><a href="'+image(fig)+'" target="_blank" rel="noopener">Full resolution ↗</a><button>Next →</button>';
 bar.firstChild.onclick=()=>show(fig-1);bar.lastChild.onclick=()=>show(fig+1);
}
viewer.addEventListener('keydown',e=>{
 if(fig===-1)return;
 if(e.key==='ArrowLeft')show(fig-1);
 if(e.key==='ArrowRight')show(fig+1);
});
$('#gallery').innerHTML=figures.map((_,i)=>'<button data-fig="'+i+'"><img loading="lazy" alt="" src="'+image(i)+'">Fig. '+(i+1)+' · '+titles[i]+'</button>').join('');
all('[data-fig]').forEach(b=>b.onclick=()=>show(Number(b.dataset.fig)));
$('#bib pre').textContent=$('#citation').textContent;
all('.copy').forEach(btn=>btn.onclick=async()=>{
 if(btn.disabled)return;
 btn.disabled=true;
 const value=$('#citation').textContent,initial=btn.innerHTML;
 let copied=false;
 try{await navigator.clipboard.writeText(value);copied=true}
 catch{
  const field=document.createElement('textarea');
  field.value=value;field.style.position='fixed';field.style.opacity=0;
  btn.parentNode.append(field);
  try{field.select();copied=document.execCommand('copy')}catch{}finally{field.remove()}
  if(!copied){
   const pre=btn.closest('dialog,.bib-panel').querySelector('pre');
   window.getSelection().selectAllChildren(pre);
  }
 }
 btn.textContent=copied?'Copied':'Selected';
 setTimeout(()=>{btn.innerHTML=initial;btn.disabled=false},1800);
});

// The public counter counts a tab session once. Never increment it during local previews.
async function visitors(){
 const display=$('#visitor-no'), key='phantac.visit.v1';
 const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const show=n=>display.textContent=n.toLocaleString('en-US');
 let seen=false;
 try{seen=sessionStorage.getItem(key)==='1'}catch{}
 if(local){
  // Show a separate browser-local preview count, never mixed with public visits.
  $('#visitors span').textContent='Visitors (preview)';
  $('#visitors').title='Local sessions in this browser only';
  try{
   const n=(Number(localStorage.getItem(key))||0)+(seen?0:1);
   localStorage.setItem(key,String(n));
   sessionStorage.setItem(key,'1');
   show(n);
  }catch{display.textContent='–'}
  return;
 }
 try{
  const url='https://abacus.jasoncameron.dev/'+(seen?'get':'hit')+'/huijiang-wang-phantac-bf7d19/project-visitors';
  const res=await fetch(url,{cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(8500)});
  if(!res.ok)throw new Error();
  const {value}=await res.json();
  if(!Number.isSafeInteger(value)||value<0)throw new Error();
  show(value);
  try{sessionStorage.setItem(key,'1')}catch{}
 }catch{$('#visitors').title='Visitor count temporarily unavailable'}
}
visitors();

const sign=$('#slogan');
if(!reduce && sign?.querySelector('.sign-fan')){
 new IntersectionObserver(([entry])=>{
  sign.classList.toggle('play',entry.isIntersecting);
 }).observe(sign);
}

const form=$('#contact-form'),delivery=$('#delivery'),send=form.querySelector('[type=submit]');
const message=form.elements.namedItem('message');
const emailLink=$('.direct-email');
const recipient=emailLink.href;
function mailDraft(){
 const sender=form.elements.namedItem('name').value;
 const reply=form.elements.namedItem('email').value;
 const body=message.value+'\n\n'+sender+'\n'+reply;
 emailLink.href=recipient+'?subject=PhanTac%20enquiry&body='+encodeURIComponent(body);
}
function offerDraft(reason){
 // A timeout may occur after the message was accepted. Never retry automatically.
 mailDraft();
 const draft=document.createElement('a');
 draft.href=emailLink.href;
 draft.textContent='Open email draft';
 delivery.replaceChildren(reason+' ',draft);
}
form.addEventListener('input',mailDraft);
form.addEventListener('reset',()=>{emailLink.href=recipient});
message.addEventListener('input',()=>message.setCustomValidity(''));
form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(send.disabled||form.elements.namedItem('_honey').value)return;
 if(!message.value.trim()){
  message.setCustomValidity('Enter a message.');
  message.reportValidity();return;
 }
 const data=new FormData(form);
 send.disabled=true;
 const fields=all('#contact-form label input, #contact-form textarea');
 fields.forEach(el=>el.readOnly=true);
 delivery.textContent='Sending…';
 const slow=setTimeout(()=>{delivery.textContent='Still waiting for confirmation. Your message is saved in this form.'},8000);
 try{
  const url=form.action.replace('formsubmit.co/','formsubmit.co/ajax/');
  const response=await fetch(url,{method:'POST',body:data,headers:{Accept:'application/json'},credentials:'omit',signal:AbortSignal.timeout(45000)});
  if(response.status===524){
   offerDraft('The form service timed out. Your message may already have arrived.');
   return;
  }
  const result=await response.json();
  if(/activat|confirm your email/i.test(result.message||'')){
   offerDraft('The inbox is awaiting activation. You can send your message by email.');
   return;
  }
  if(!response.ok||String(result.success)!=='true')throw new Error();
  form.reset();
  delivery.textContent='Thank you. Your message was submitted.';
 }catch{
  offerDraft('Submission could not be confirmed. Your message may already have arrived.');
 }finally{
  clearTimeout(slow);
  send.disabled=false;
  fields.forEach(el=>el.readOnly=false);
 }
});
form.addEventListener('input',()=>{if(!send.disabled)delivery.textContent=''});

// Render the manuscript on demand. A local page image covers the initial load,
// browsers without module workers, and the direct file:// preview.
function paperReader(){
 const scroll=$('#paper-scroll'), pages=$('#paper-pages'), input=$('#page-number');
 const count=Number(input.max);
 const sheets=Array.from({length:count},(_,i)=>{
  const sheet=document.createElement('div');
  sheet.className='paper-page';
  const img=new Image();
  img.loading='lazy';
  img.alt='PhanTac paper, page '+(i+1)+' of '+count;
  img.src=resource('assets/paper/'+(i+1)+'.jpg');
  sheet.append(img);
  pages.append(sheet);
  return sheet;
 });
 let zoom=100, active=1, pdf, refresh;
 const anchor=el=>el.getBoundingClientRect().top-scroll.getBoundingClientRect().top+scroll.scrollTop;
 function mark(n){
  active=n;input.value=n;
  $('#page-prev').disabled=n===1;
  $('#page-next').disabled=n===count;
 }
 function go(n){
  const target=Math.max(1,Math.min(count,Math.round(n)||1));
  scroll.scrollTop=target===1?0:anchor(sheets[target-1]);
  mark(target);
 }
 function setZoom(level){
  const position=(scroll.scrollTop+scroll.clientHeight/2)/scroll.scrollHeight;
  const left=(scroll.scrollLeft+scroll.clientWidth/2)/scroll.scrollWidth;
  zoom=Math.max(75,Math.min(300,level));
  pages.style.width=zoom+'%';
  pages.style.maxWidth=zoom<=100?'1050px':'none';
  scroll.scrollTop=position*scroll.scrollHeight-scroll.clientHeight/2;
  scroll.scrollLeft=left*scroll.scrollWidth-scroll.clientWidth/2;
  $('#zoom-reset').textContent=zoom+'%';
  $('#zoom-out').disabled=zoom===75;
  $('#zoom-in').disabled=zoom===300;
 }
 $('#page-prev').onclick=()=>go(active-1);
 $('#page-next').onclick=()=>go(active+1);
 input.onchange=()=>go(input.valueAsNumber);
 input.onkeydown=e=>{if(e.key==='Enter'){input.blur();go(input.valueAsNumber)}};
 $('#zoom-out').onclick=()=>setZoom(zoom-25);
 $('#zoom-in').onclick=()=>setZoom(zoom+25);
 $('#zoom-reset').onclick=()=>setZoom(100);
 scroll.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();go(active+(e.key==='ArrowRight'?1:-1));
  }
 });
 scroll.addEventListener('scroll',()=>{
  const y=scroll.getBoundingClientRect().top+scroll.clientHeight*.42;
  const i=sheets.findIndex(el=>el.getBoundingClientRect().bottom>=y);
  if(i>=0&&i+1!==active)mark(i+1);
 },{passive:true});
 const visible=new Set();
 async function paint(sheet){
  if(!pdf||!visible.has(sheet))return;
  const w=Math.min(2800,Math.round(sheet.clientWidth*Math.max(1.75,devicePixelRatio)));
  if(sheet.renderWidth===w)return;
  sheet.renderWidth=w;
  const page=await pdf.getPage(sheets.indexOf(sheet)+1);
  if(sheet.renderWidth!==w)return;
  const viewport=page.getViewport({scale:w/page.getViewport({scale:1}).width});
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=Math.ceil(viewport.height);canvas.setAttribute('aria-hidden','true');
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
  if(sheet.renderWidth===w&&visible.has(sheet)){
   sheet.querySelector('canvas')?.remove();
   sheet.append(canvas);
  }
 }
 function draw(sheet){paint(sheet).catch(()=>{sheet.renderWidth=0})}
 const inView=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting){visible.add(target);draw(target)}
   else{
    visible.delete(target);target.renderWidth=0;
    target.querySelector('canvas')?.remove();
   }
  }
 },{root:scroll,rootMargin:'200px 0px'});
 sheets.forEach(el=>inView.observe(el));
 new ResizeObserver(()=>{
  clearTimeout(refresh);
  refresh=setTimeout(()=>visible.forEach(draw),140);
 }).observe(pages);
 if(location.protocol==='file:')return;
 const near=new IntersectionObserver(async entries=>{
  if(!entries.some(e=>e.isIntersecting))return;
  near.disconnect();
  try{
   const lib=await import('./vendor/pdf.min.js');
   lib.GlobalWorkerOptions.workerSrc=resource('vendor/pdf.worker.min.js');
   pdf=await lib.getDocument({url:$('.paper-download').href,wasmUrl:resource('vendor/wasm/'),iccUrl:resource('vendor/iccs/'),isEvalSupported:false}).promise;
   visible.forEach(draw);
  }catch{/* The full local page renders remain available. */}
 },{rootMargin:'360px'});
 near.observe(scroll);
}
paperReader();

// Table I. Each group contains three independently fabricated phalanges.
const table=[[2,0.27,0.11,0.14],[2.6,0.22,0.09,0.17],[2.4,0.16,0.1,0.16],[1.4,0.66,0.55,0.37],[1.4,0.54,0.49,0.32],[1.2,0.68,0.72,0.53],[0.9,0.4,0.36,0.29],[1.5,0.55,0.4,0.41],[1.3,0.52,0.38,0.35]];
// Keep the citation downloadable when the page is opened directly from disk.
if(location.protocol==='file:'){
 const bib=$('#bib a[download]');
 bib.href=URL.createObjectURL(new Blob([$('#citation').textContent+'\n'],{type:'text/plain;charset=utf-8'}));
 bib.download='PhanTac.bib';
}
const metrics=all('.toggles button');
const chart=$('#chart');
chart.innerHTML=['Distal','Middle','Proximal'].map((name,i)=>'<div class="group"><div>'+name+'</div><div>'+[1,2,3].map(j=>'<div class="row" data-id="'+j+'"><i></i><span></span></div>').join('')+'</div></div>').join('');
function plot(index){
 select(metrics,index);
 const max=index?.8:3;
 $('#metric').textContent=index?'Force RMSE along '+['','x','y','z'][index]:'Mean contact-point error';
 all('.row').forEach((el,i)=>{
  const v=table[i][index];el.firstChild.style.width=(100*v/max)+'%';
  el.lastChild.textContent=v.toFixed(index?2:1)+(index?' N':' mm');
  el.setAttribute('aria-label','Sample '+el.dataset.id+', '+el.lastChild.textContent);
 });
}
metrics.forEach((btn,i)=>btn.onclick=()=>plot(i));plot(0);

// Illustrations have independent clocks. Scrubbing one never freezes the other.
const notes=[
 'A final layer of soft silicone seals the magnets inside each phalanx.',
 'Pockets in the silicone subskin locate four samarium cobalt magnets around each sensing unit.',
 'Flexible printed circuit boards wrap the Hall sensors around the rigid bones.',
 $('#layers-desc').textContent
];
const layers=all('.layers button');
let lastLayer=-1;
function expand(n){
 const k=Math.round(n*.03);
 if(k!==lastLayer){
  lastLayer=k;select(layers,k);$('#layers-desc').textContent=notes[k];
 }
 dispatchEvent(new CustomEvent('expand',{detail:n/100}));
}
// Cancel the diagram viewBox scale for labels, keeping them at body size.
const diagram=$('#cross-section svg');
new ResizeObserver(()=>{
 const scale=diagram.getScreenCTM()?.a;
 if(scale>0)diagram.style.setProperty('--label-scale',1/scale);
}).observe(diagram);
// Build field paths once so the animated dashes stay continuous.
const loops=[];
for(const x of [203,367]){
 for(let j=0;j<6;j++){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('opacity',.83-j*.1);
  $('#flux').append(path);
  loops.push({x,j,path});
 }
}
// Both skin surfaces use mirrored cubics with equally spaced x controls.
// Their vertical displacement at a given x is the smoothstep polynomial.
const offsetFraction=(285-203)/165;
const atMagnet=1-offsetFraction**2*(3-2*offsetFraction);
function compress(n){
 const load=n/100, shift=56*load, top=80+shift, bottom=180+48*load;
 // The magnet centres sit 59% of the way through the undeformed skin.
 const travel=atMagnet*(.41*shift+.59*48*load);
 $('#press').setAttribute('transform','translate(0 '+shift+')');
 $('#contact-word').setAttribute('y',36+shift);
 $('#magpair').setAttribute('transform','translate(0 '+travel+')');
 $('#mag-word').setAttribute('y',144+travel);
 $('#contact-glow').setAttribute('cy',top);
 $('#contact-glow').setAttribute('opacity',load);
 $('#membrane').setAttribute('d',
  'M120 80 C175 80 230 '+top+' 285 '+top+' S395 80 450 80 V180 '+
  'C395 180 340 '+bottom+' 285 '+bottom+' S175 180 120 180Z');
 for(const {x,j,path} of loops){
  const a=26+j*14,b=139+travel,h=47+j*14;
  path.setAttribute('d',`M${x} ${b-12} c${-a} ${-h} ${-a} ${h} 0 24 c${a} ${h} ${a} ${-h} 0 -24Z`);
 }
}
function demonstration(id,draw,period,description){
 const input=$(id),demo=input.closest('.demo'),stage=demo.querySelector('.demo-stage');
 const control=demo.querySelector('.auto'),rail=demo.querySelector('.rail');
 let n=+input.value,angle=Math.acos(1-n/50),paused=reduce,visible=false;
 if(n>50)angle=2*Math.PI-angle;
 let drag=null,holdUntil=0,prev=0,frame=0,tween=null;
 function paint(v){
  n=Math.min(100,Math.max(0,v));
  input.value=Math.round(n);
  rail.style.setProperty('--fraction',n/100);
  draw(n);
 }
 function toggle(on){
  paused=on;demo.classList.toggle('paused',paused);
  control.querySelector('span').textContent=paused?'Play':'Pause';
  control.setAttribute('aria-label',(paused?'Play ':'Pause ')+description+' animation');
  prev=0;
  if(!paused){holdUntil=0;queue()}
 }
 function queue(){
  if(!frame&&visible&&!document.hidden&&(!paused||tween))frame=requestAnimationFrame(step);
 }
 function step(now){
  frame=0;
  if(!visible||document.hidden)return;
  if(tween){
   const f=Math.min(1,Math.max(0,(now-tween.start)/580));
   paint(tween.source+(tween.target-tween.source)*(.5-.5*Math.cos(Math.PI*f)));
   if(f===1){tween=null;resumeLater()}
  }else if(!paused&&!drag&&now>=holdUntil){
   const dt=prev?now-prev:34;
   if(dt>=32){
    angle=(angle+Math.min(100,dt)*Math.PI*2/period)%(Math.PI*2);
    paint(50-50*Math.cos(angle));prev=now;
   }
  }else prev=0;
  queue();
 }
 function resumeLater(){
  angle=Math.acos(1-n/50);
  if(n>=50)angle=2*Math.PI-angle;
  holdUntil=performance.now()+4200;prev=0;queue();
 }
 function takeOver(){
  tween=null;demo.classList.add('tried');
  resumeLater();
 }
 function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  drag=null;demo.classList.remove('dragging');resumeLater();
 }
 for(const target of [stage,input]){
  target.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||drag)return;
   takeOver();
   drag={id:e.pointerId,x:e.clientX,start:n};
   demo.classList.add('dragging');
   target.setPointerCapture(e.pointerId);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(type,release);
 }
 stage.addEventListener('dragstart',e=>e.preventDefault());
 stage.addEventListener('pointermove',e=>{
  if(drag&&drag.id===e.pointerId)paint(drag.start+155*(e.clientX-drag.x)/stage.clientWidth);
 });
 input.addEventListener('input',()=>{const value=+input.value;takeOver();paint(value);resumeLater()});
 control.onclick=()=>toggle(!paused);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;prev=0;queue()}).observe(demo);
 document.addEventListener('visibilitychange',()=>{prev=0;queue()});
 paint(n);toggle(paused);
 return target=>{
  takeOver();
  if(reduce){paint(target);resumeLater()}
  else{tween={source:n,target,start:performance.now()};queue()}
 };
}
const setLayer=demonstration('#explode',expand,13200,'assembly');
demonstration('#load',compress,7400,'compression');
layers.forEach((btn,i)=>btn.onclick=()=>setLayer(i*100/3));
if(window.gsap&&window.ScrollTrigger){
 gsap.registerPlugin(ScrollTrigger);
 if(!reduce){
  all('main section:not(.hero) .eyebrow').forEach(el=>gsap.from(el,{scrollTrigger:{trigger:el,start:'top 97%'},x:-18,opacity:.25,duration:.65}));
  gsap.fromTo('.berry img',{scale:1.14},{scale:1,scrollTrigger:{trigger:'#touch',start:'top bottom',end:'center 35%',scrub:true}});
 }
}

// Sparse light scattering around the assembly, deterministic across viewports.
const sky=$('#dust'),ctx=sky.getContext('2d');
function dust(){
 const w=sky.clientWidth,h=sky.clientHeight,dpr=Math.min(2,devicePixelRatio);
 sky.width=w*dpr;sky.height=h*dpr;ctx.scale(dpr,dpr);
 let seed=39807;
 const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
 for(let i=0;i<1700;i++){
  const u=rand(),v=rand(),x=u*w,y=v*h;
  const glow=Math.exp(-(((u-(w>960?.72:.5))*3.8)**2+((v-.49)*3.5)**2));
  const a=(.04+.75*glow)*rand()**2;
  const r=.28+rand()**5*1.1;
  if(i%7===0){
   const grad=ctx.createRadialGradient(x,y,0,x,y,r*6);
   grad.addColorStop(0,'rgba(100,160,238,'+a*.75+')');grad.addColorStop(1,'rgba(57,103,179,0)');
   ctx.fillStyle=grad;ctx.fillRect(x-r*6,y-r*6,12*r,12*r);
  }
  ctx.fillStyle='rgba(170,207,255,'+a+')';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
}
dust();addEventListener('resize',dust);
function script(path){
 return new Promise((resolve,reject)=>{
  const el=document.createElement('script');el.src=resource(path);el.onload=resolve;el.onerror=reject;document.head.append(el);
 });
}
const fallback=()=>{document.body.classList.add('static');$('#viewport').removeAttribute('tabindex')};
const lazy=new IntersectionObserver(async entries=>{
 if(!entries.some(e=>e.isIntersecting))return;
 lazy.disconnect();
 const test=document.createElement('canvas');
 if(!window.WebGLRenderingContext||!(test.getContext('webgl2')||test.getContext('webgl'))){fallback();return}
 try{
  await Promise.all([script('vendor/three.min.js'),script('assets/parts.js')]);
  await script('model.js');
  if(!document.body.classList.contains('ready'))fallback();
 }catch{fallback()}
},{rootMargin:'200px'});
lazy.observe($('#viewport'));
lazy.observe($('#cutaway'));
})();
