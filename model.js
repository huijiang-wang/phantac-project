/* PhanTac — millimetres, from the supplied middle finger STEP parts.
   Hinge centres were taken from coaxial cylindrical faces in the CAD. */
(() => {
const T = THREE, V = T.Vector3, $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const view = $('#viewport'), overlay = $('.overlay'), note = $('.readout');
const data = window.PhanTacCAD;
const names = ['Distal','Middle','Proximal'];
const cad = (a, Type) => new Type(Uint8Array.from(atob(a), c=>c.charCodeAt(0)).buffer);
const geometries = data.map(part => {
 const geo = {};
 for (const name of ['bone','board','sub','skin']) {
  const [p,n,i] = part[name];
  geo[name] = new T.BufferGeometry();
  geo[name].setAttribute('position', new T.BufferAttribute(Float32Array.from(cad(p,Int16Array),v=>v/1000),3));
  geo[name].setAttribute('normal',new T.BufferAttribute(cad(n,Int8Array),3,true));
  geo[name].setIndex(new T.BufferAttribute(cad(i,Uint16Array),1));
 }
 return geo;
});
const vertexShader = `
 varying vec3 N,P,W;
 void main(){
 N=normalMatrix*normal; P=position; W=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader = `
 varying vec3 N,P,W;
 uniform float kind,fade,field;
 uniform vec3 hit;
 float stripe(float v, float width){return exp(-pow(abs(v/width),2.));}
 void main(){
 vec3 n=normalize(N), v=normalize(cameraPosition-W);
 vec3 r=reflect(-v,n);
 float edge=1.-abs(dot(n,v));
 float rim=pow(edge,2.);
 float top=max(0.,dot(n,normalize(vec3(-.25,.8,.5))));
 float bottom=max(0.,dot(n,normalize(vec3(.2,-.9,.25))));
 float side=max(0.,dot(n,normalize(vec3(-.8,.1,.5))));
 float light=top+.34*side;
 float soft=pow(max(0.,dot(r,normalize(vec3(-.35,.75,.6)))),7.);
 float shine=stripe(r.y-.92+.19*r.x,.09)+.52*stripe(r.x+.66-.18*r.y,.09)+.65*stripe(r.y+.8,.08);
 float fine=stripe(abs(r.y)-.72,.025)+stripe(r.x-.5,.03);
 float gleam=pow(max(0.,dot(r,normalize(vec3(.45,.6,.25)))),15.);
 float d=length(W-hit);
 vec3 accent=vec3(199.,58.,100.)/255.;
 vec3 slate=vec3(65.,104.,155.)/255.;
 vec3 rimLight=vec3(.36,.63,.99);
 vec3 ice=vec3(.84,.94,1.);
 vec3 col=vec3(.014,.022,.038)+vec3(.209,.24,.29)*light+vec3(.035,.067,.12)*bottom;
 float alpha=1.;
 float noise=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54)-.5;
 if(kind<.5){
   col+=ice*(soft*.76+shine*.52+fine*.28+gleam*.35);
   col*=.63+.37*smoothstep(-2.,9.,P.z);
   col+=rim*rimLight*.65;
 }else if(kind<1.5){
   col=vec3(.025,.07,.14)+vec3(.1,.19,.32)*light+vec3(.36,.55,.82)*shine+rim*rimLight;
   if(abs(n.z)>.93)col*=.56;
 }else if(kind<2.5){
   col=vec3(.13,.15,.18)+ice*(light*.46+shine*.82+fine*.48+soft*.66+rim)+rimLight*bottom*.4;
 }else if(kind<3.5){
   col=mix(slate*.86,accent,field)+ice*(.43*light+shine+.65*rim);
 }else if(kind<4.5){
   col=slate*.90+rimLight*light*.35+ice*(rim+shine*.18);
   alpha=(.24+.4*rim)*fade;
 }else{
   vec3 dye=kind>5.5?accent:slate;
   col=dye*(.46+.76*light)+vec3(.032,.061,.11)+rimLight*(bottom*.52+rim*.6);
   col+=ice*(.6*soft+.43*shine+.11*fine+.28*gleam+.68*rim);
   col+=vec3(.62,.82,1.)*pow(edge,4.);
   float skinEdge=1.-smoothstep(0.,.48,abs(P.z-.2));
   col+=ice*.66*skinEdge;
   alpha=(.48+rim*.58+shine*.16+soft*.2+skinEdge*.16)*fade;
   // A regular point lattice samples the surface in part coordinates.
   vec3 q=fract(P*1.32)-.5;
   float dots=1.-smoothstep(.048,.16,min(length(q.xy),min(length(q.yz),length(q.xz))));
   col+=ice*dots*(.19+.21*field); alpha+=.2*dots*fade;
 }
 col=mix(col,accent,.87*exp(-d*d*.045));
 col+=vec3(1.,.22,.38)*(.86*exp(-d*d*.12)+.18*exp(-d*.12));
 col+=noise*.026;
 gl_FragColor=vec4(col,min(1.,alpha));
 }`;
const state={magnetic:false,field:0,scroll:0,explode:0,hover:false,part:0,point:new V(),normal:new V(),time:0,animate:true};
const material=(kind)=>new T.ShaderMaterial({
 uniforms:{kind:{value:kind},hit:{value:new V(0,0,999)},field:{value:0},fade:{value:1}},
 vertexShader,fragmentShader,transparent:kind>=4,depthWrite:true
});
function makeAssembly(){
 const root=new T.Group(), groups=[], shells=[], mats=Array.from({length:7},(_,i)=>material(i));
 const mesh=(g,kind,parent,order=0)=>{
  let m=new T.Mesh(g,mats[kind]);m.renderOrder=order;parent.add(m);return m
 };
 const magnet=new T.CylinderGeometry(1,1,1,32);
 geometries.forEach((sh,j)=>{
  const pivot=new T.Group(), frame=new T.Group(), chips=new T.Group();
  root.add(pivot);pivot.add(frame);groups.push({pivot,frame,chips});
  mesh(sh.bone,0,frame);
  const board=mesh(sh.board,1,frame);
  const sub=mesh(sh.sub,4,frame,2);
  const skin=mesh(sh.skin,j===0?6:5,frame,4);
  skin.userData.part=j;shells.push(skin);
  frame.add(chips);
  for (const a of data[j].magnets) {
    const m=mesh(magnet,3,chips);
    m.position.set(...a.slice(0,3));m.quaternion.setFromUnitVectors(new V(0,1,0),new V(...a.slice(3)).normalize());
  }
  Object.assign(groups[j],{skin,sub,board});
 });
 // Seat pins in the bores. Annular faces indicate the bearing seats.
 const cyl=(radius,height)=>new T.CylinderGeometry(radius,radius,height,56);
 const ring=new T.TorusGeometry(1.72,.13,10,52);
 for(const id of [0,2]){
  const pivot=groups[id].pivot;
  mesh(cyl(1,10),2,pivot).rotation.z=Math.PI/2;
  for(const s of [-1,1]){
   const bearing=mesh(cyl(2,1),2,pivot);
   bearing.rotation.z=Math.PI/2;bearing.position.x=5.55*s;
   const edge=mesh(ring,2,pivot);edge.rotation.y=Math.PI/2;edge.position.x=6.08*s;
   const pin=mesh(cyl(.76,.23),0,pivot);pin.rotation.z=Math.PI/2;pin.position.x=6.11*s;
   const bolt=mesh(new T.CylinderGeometry(.52,.52,.24,6),2,pivot);bolt.rotation.z=Math.PI/2;bolt.position.x=6.13*s;
  }
 }
 const mid=groups[1], dp=groups[0], pp=groups[2];
 mid.frame.position.set(0,9.8,-3.85);
 dp.pivot.position.set(0,14.71,0);dp.frame.position.set(0,11.8,-5.95);
 pp.pivot.position.set(0,-15.29,0);pp.frame.position.set(0,-3.91,-3.85);
 return {root,groups,mats,shells}
}
function stage(el,canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
 const camera=new T.PerspectiveCamera(26,1,.1,500),scene=new T.Scene(),assembly=makeAssembly();
 scene.add(assembly.root);
 camera.position.z=174;
 const resize=()=>{
  const {clientWidth:w,clientHeight:h}=el;
  if(!w||!h)return;
  camera.aspect=w/h;
  const span=el===view?Math.max(59,101/camera.aspect):Math.max(64,106/camera.aspect);
  camera.fov=2*Math.atan(span/(2*camera.position.z))*180/Math.PI;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.setSize(w,h,false);
  state.dirty=true;
 };
 new ResizeObserver(resize).observe(el);resize();
 return {...assembly,renderer,scene,camera,draw:()=>renderer.render(scene,camera)}
}
const hero=stage(view,$('#model'));
const base=new T.Matrix4().makeBasis(new V(0,0,1),new V(-1,0,0),new V(0,-1,0));
function orient(root,angle,tilt,spin){
 root.setRotationFromMatrix(base);root.rotateOnWorldAxis(new V(1,0,0),tilt);
 root.rotateOnWorldAxis(new V(0,1,0),spin);root.rotateOnWorldAxis(new V(0,0,1),angle);
}
let cut,visible=true,showCut=false;
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;state.dirty=true}).observe(view);
new IntersectionObserver(([entry])=>{
 showCut=entry.isIntersecting;
 if(showCut&&!cut){
  const canvas=document.createElement('canvas');
  cut=stage($('#cutaway'),canvas);
  $('#cutaway').append(canvas);$('#cutaway').classList.add('loaded');
 }
 state.dirty=true
},{rootMargin:'160px'}).observe($('#cutaway'));
function drawCut(){
 const e=state.explode;
 orient(cut.root,-.09,.43+e*.26,-.18+e*.32);
 cut.root.position.set(-5,-e*4,0);
 cut.root.rotateY(Math.PI);
 cut.groups.forEach(({board,chips,sub,skin,pivot},i)=>{
  board.position.z=8*e; chips.position.z=24*e;sub.position.z=16*e;skin.position.z=34*e;
  pivot.position.z=-14*e;
  pivot.rotation.x=(1-e)*[.17,0,-.16][i];
 });
 cut.mats[4].uniforms.fade.value=1+.5*e;
 cut.draw();
}
window.addEventListener('expand',e=>{state.explode=e.detail;state.dirty=true});
state.explode=Number($('#explode').value)/100;
const ray=new T.Raycaster();
function sample(index){
 state.part=index;
 state.point.set(...[[7.5,6.9,9.3],[7.8,-8.5,6.2],[7.8,-14.35,6.2]][index]);
 state.normal.set(...[[.8,.45,.4],[.86,0,.5],[.86,0,.5]][index]).normalize();
 // Snap keyboard presets onto the actual outer skin in part-local coordinates.
 const surface=new T.Mesh(geometries[index].skin,hero.shells[index].material);
 ray.set(state.point.clone().addScaledVector(state.normal,12),state.normal.clone().negate());
 const hit=ray.intersectObject(surface,false)[0];
 if(hit){state.point.copy(hit.point);state.normal.copy(hit.face.normal)}
}
sample(0);
function pointAt(e){
 const rect=view.getBoundingClientRect();
 ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},hero.camera);
 const hit=ray.intersectObjects(hero.shells,false)[0];
 if(hit){
  state.part=hit.object.userData.part;
  state.point.copy(hit.object.worldToLocal(hit.point));
  state.normal.copy(hit.face.normal);state.hover=true;
 }else state.hover=false;
 state.dirty=true;
}
view.addEventListener('pointermove',pointAt);
view.addEventListener('pointerdown',pointAt);
view.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){state.hover=false;state.dirty=true}});
view.addEventListener('keydown',e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();sample((state.part+(e.key==='ArrowLeft'?2:1))%3);state.hover=true;state.dirty=true;
 }
 if(e.key==='Escape'){state.hover=false;state.dirty=true}
});
view.addEventListener('blur',()=>{state.hover=false;state.dirty=true});
const modes=$('.modes'),buttons=[...modes.querySelectorAll('button')];
let slide=null;
function chooseMode(i){
 modes.classList.add('tried');
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 state.magnetic=i===1;state.dirty=true;
 $('.hint span').textContent=state.magnetic?'Touch to move the contact point':'Drag on the finger to move the force vector';
}
buttons.forEach((btn,i)=>{
 btn.onclick=()=>chooseMode(i);
 btn.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  const next=(i+buttons.length+(e.key==='ArrowRight'?1:-1))%buttons.length;
  chooseMode(next);buttons[next].focus();
 };
});
modes.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||!e.target.closest('button'))return;
 slide={id:e.pointerId,x:e.clientX,active:false};
});
modes.addEventListener('pointermove',e=>{
 if(!slide||slide.id!==e.pointerId||!e.buttons)return;
 if(!slide.active&&Math.abs(e.clientX-slide.x)>5){
  modes.setPointerCapture(e.pointerId);slide.active=true;
 }
 if(slide.active){
  const idx=buttons.findIndex(btn=>btn.getBoundingClientRect().right>e.clientX);
  const next=idx<0?buttons.length-1:idx;
  if(buttons[next].getAttribute('aria-pressed')!=='true')chooseMode(next);
 }
});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
 if(slide?.id===e.pointerId)slide=null;
});
if(window.ScrollTrigger&&!reduced.matches){
 ScrollTrigger.create({trigger:'#overview',start:'top top',end:'bottom top',onUpdate:s=>{state.scroll=s.progress;state.dirty=true}});
}
const svgNS='http://www.w3.org/2000/svg';
const node=(tag,props={},parent=overlay)=>{
 const n=document.createElementNS(svgNS,tag);parent.appendChild(n);
 Object.entries(props).forEach(([k,v])=>n.setAttribute(k,v));return n
};
overlay.innerHTML=`<defs>
 <radialGradient id="glow"><stop stop-color="white"/><stop offset=".13" stop-color="#ffc0d0" stop-opacity=".95"/><stop offset=".38" stop-color="#e03569" stop-opacity=".53"/><stop offset="1" stop-color="#c73a64" stop-opacity="0"/></radialGradient>
 <radialGradient id="ghost"><stop stop-color="#ffd3df"/><stop offset=".15" stop-color="#c73a64" stop-opacity=".5"/><stop offset="1" stop-color="#c73a64" stop-opacity="0"/></radialGradient>
</defs>`;
const project=p=>{
 let q=p.clone().project(hero.camera);
 return [(q.x+1)*view.clientWidth*.5,(1-q.y)*view.clientHeight*.5]
};
const move=(n,x,y)=>n.setAttribute('transform',`translate(${x},${y})`);
const pos=(i,x,y,z)=>hero.groups[i].frame.localToWorld(new V(x,y,z));
const label=names.map((name,i)=>{
 const g=node('g'),line=node('path',{fill:'none',stroke:'#e6809e','stroke-width':.85,opacity:.74},g);
 node('circle',{r:6,stroke:'#ffadc5','stroke-width':.8,fill:'#241319aa'},g);
 node('circle',{r:2.4,fill:'#ff8eae'},g);
 const text=node('text',{},g);text.textContent=name+' phalanx';
 return {g,line,text}
});
// Faint projected guide contours around the active contact.
const guides=node('g',{'fill':'none',stroke:'#eb658d'});
for(let j=0;j<7;j++){
 const radius=75+9*j;
 node('ellipse',{rx:radius,ry:radius*.64,transform:'rotate(-35)',opacity:.34-.035*j,'stroke-width':j===0?1:.75,'stroke-dasharray':j===6?'1 4':'none'},guides);
}
const triad=node('g');
for(const [x,y,axis] of [[-23,14,'x'],[32,8,'y'],[0,-33,'z']]){
 node('path',{d:'M0 0L'+x+' '+y,stroke:'#dc7493','stroke-width':1},triad);
 node('circle',{cx:x,cy:y,r:1.9,fill:'#ffa8c0'},triad);
 node('text',{x:x*1.46-3,y:y*1.4+3,style:'fill:#efa2b8;text-transform:none'},triad).textContent=axis;
}
const spots=names.map(()=>{
 const g=node('g');
 node('circle',{r:20,fill:'url(#ghost)'},g);
 node('circle',{r:2.1,fill:'#fff2f6'},g);return g
});
const halo=node('g');
node('circle',{r:52,fill:'url(#glow)'},halo);
const rings=[10,19,29,43,59].map((r,i)=>node('ellipse',{rx:r,ry:r*.68,transform:'rotate(-34)',stroke:'#ff9ebc',fill:'none','stroke-width':i===0?1.7:.95,opacity:.94-i*.18},halo));
node('circle',{r:4.4,fill:'#fff'},halo);
const field=node('g',{fill:'none',stroke:'#ff6996','stroke-width':1.2});
// Each magnet has its own field, even when its normal faces away from the camera.
// The group centre only orients the longer outer arcs and shorter inner arcs.
const poleSign=Number(document.documentElement.dataset.north)||1;
const projections=hero.groups.map(()=>new T.Matrix4());
const viewProjection=new T.Matrix4(), projected=new V();
const loops=[];
for(const [i,part] of data.entries()){
 const centers=new Map();
 for(const magnet of part.magnets){
  const key=magnet.slice(3).join();
  if(!centers.has(key))centers.set(key,{sum:new V(),count:0});
  const group=centers.get(key);
  group.sum.add(new V(...magnet));group.count++;
 }
 for(const [id,magnet] of part.magnets.entries()){
  const group=centers.get(magnet.slice(3).join());
  const origin=new V(...magnet),north=new V(...magnet.slice(3)).normalize().multiplyScalar(poleSign);
  const outward=origin.clone().addScaledVector(group.sum,-1/group.count);
  outward.addScaledVector(north,-outward.dot(north)).normalize();
  const layer=node('g',{'data-phalanx':names[i],'data-magnet':id},field);
  for(let j=0;j<6;j++){
   const radial=outward.clone().applyAxisAngle(north,j*Math.PI/3);
   const outer=j<2||j===5;
   const reach=outer?(j===0?8.7:9.5):2.45, height=outer?7.8:2.8;
   // Four cubic arcs leave the north face and end at the south face.
   const r=reach/2,k=.55228475;
   const at=(x,z)=>origin.clone().addScaledVector(radial,x).addScaledVector(north,z);
   const points=[at(0,.5),
    at(0,k*height),at(r*(1-k),height),at(r,height),
    at(r*(1+k),height),at(reach,k*height),at(reach,0),
    at(reach,-k*height),at(r*(1+k),-height),at(r,-height),
    at(r*(1-k),-height),at(0,-k*height),at(0,-.5)];
   const path=node('path',{opacity:outer ? .76 : .52,'stroke-dasharray':'3 2'},layer);
   loops.push({i,points,path});
  }
 }
}
function drawFields(w,h){
 // Project the control points once per frame, without recomputing the world
 // transform or measuring layout for every sample on every curve.
 viewProjection.multiplyMatrices(hero.camera.projectionMatrix,hero.camera.matrixWorldInverse);
 projections.forEach((matrix,i)=>matrix.multiplyMatrices(viewProjection,hero.groups[i].frame.matrixWorld));
 field.setAttribute('stroke-width',w<500 ? .85 : 1.2);
 field.setAttribute('stroke-dashoffset',reduced.matches?0:-performance.now()*.007);
 for(const {i,points,path} of loops){
  let d='';
  for(let n=0;n<points.length;n++){
   projected.copy(points[n]).applyMatrix4(projections[i]);
   d+=(n===0?'M':n===1?'C':' ')+((1+projected.x)*w*.5).toFixed(2)+' '+((1-projected.y)*h*.5).toFixed(2);
  }
  path.setAttribute('d',d);
 }
}
const vectors=node('g');
const vector=['#ff7ca2','#f4d0ac','#fff8fa'].map((color,i)=>{
 const line=node('path',{stroke:color,'stroke-width':i===2?2.5:1.7,fill:'none'},vectors);
 const head=node('path',{fill:color},vectors);const text=node('text',{class:'vector-label',style:'fill:'+color},vectors);
 text.textContent=['Normal','Shear','F'][i];return {line,head,text}
});
const projection=node('path',{fill:'none','stroke-dasharray':'4 4',stroke:'#ffedf1',opacity:.68},vectors);
let force=0;
function drawOverlay(point,t,step){
 const w=view.clientWidth,h=view.clientHeight,scale=Math.min(w/770,h/550),small=w<500;
 const [x,y]=project(point),showLabels=!state.hover&&!state.magnetic;
 label.forEach(({g,text,line},i)=>{
  const p=project([pos(0,5,1,2),pos(1,5,-9,3),pos(2,5,-17,4)][i]);
  move(g,...p);
  let dx=[-22,55,-103][i]*scale;
  let dy=[-110,-127,92][i]*scale;
  const end= Math.max(23,Math.min(h-10,p[1]+dy));dy=end-p[1];
  const length=text.getComputedTextLength();
  const anchor=Math.max(12,Math.min(w-length-8,p[0]+dx-(i===2?length:0)))-p[0];
  dx=i===2?anchor+length:anchor;
  line.setAttribute('d',`M0 0 L${dx} ${dy} h${i===2?-length:length}`);
  text.setAttribute('x',anchor);text.setAttribute('y',dy-8);
  g.style.opacity=showLabels?1:0;
 });
 const s=Math.max(.5,scale);
 guides.setAttribute('transform',`translate(${x},${y}) scale(${s})`);
 guides.style.opacity=showLabels ? .65 : 0;
 triad.setAttribute('transform',`translate(${w*.2},${h*.81}) scale(${Math.min(1,s)})`);
 triad.style.opacity=state.hover||small?0:.85;
 halo.style.opacity=state.magnetic?(state.hover ? .6 : 0):1;
 halo.setAttribute('transform',`translate(${x},${y}) scale(${s})`);
 rings.forEach((r,i)=>r.setAttribute('opacity',(.93-i*.17)+.06*Math.sin(t*2-i*.8)));
 spots.forEach((g,i)=>{
  move(g,...project([pos(0,8,4,8),pos(1,7,-8,8),pos(2,7,-14,8)][i]));
  g.style.opacity=i===state.part||state.magnetic?0:.85;
 });
 if(state.field>.01)drawFields(w,h);
 field.style.opacity=state.field;
 force+=((state.magnetic?0:1)-force)*step;
 vectors.style.opacity=force;
 if(force>.01){
  const f=hero.groups[state.part].frame;
  const n=state.normal.clone().transformDirection(f.matrixWorld);
  // Of the possible shear directions, choose one parallel to the
  // image plane so the resultant and its components remain legible.
  const tangent=new V().crossVectors(n,hero.camera.position.clone().sub(point)).normalize();
  const A=project(point.clone().addScaledVector(n,16));
  const B=project(point.clone().addScaledVector(tangent,11));
  let ax=A[0]-x,ay=A[1]-y,bx=B[0]-x,by=B[1]-y;
  // Scale the illustration for near head-on views, without assigning force units.
  const extent=Math.hypot(ax,ay);
  if(extent<.01){ax=0;ay=86*s;bx=72*s;by=0}
  else if(extent<86*s){ax*=86*s/extent;ay*=86*s/extent}
  if((w/2-x)*bx+(h/2-y)*by<0){bx*=-1;by*=-1}
  const bound=(p,q,span,margin)=>q<0?(margin-p)/q:(span-margin-p)/(q||.001);
  const size=force*Math.max(.35,Math.min(1,bound(x,ax,w,30),bound(y,ay,h,20),bound(x,ax+bx,w,18),bound(y,ay+by,h,20)));
  ax*=size;ay*=size;bx*=size;by*=size;
  move(vectors,x,y);
  projection.setAttribute('d',`M${ax} ${ay}l${bx} ${by}l${-ax} ${-ay}`);
  vector.forEach(({head,text,line},i)=>{
   const [u,v]=[[ax,ay],[bx,by],[ax+bx,ay+by]][i];
   line.setAttribute('d',`M0 0L${u} ${v}`);
   head.setAttribute('d','M0 0l-12 -4 2 4-2 4Z');head.setAttribute('transform',`translate(${u},${v}) rotate(${Math.atan2(v,u)*180/Math.PI}) scale(${Math.min(1,.8*s+.3)})`);
   text.setAttribute('text-anchor','middle');text.setAttribute('x',Math.max(-x+24,Math.min(w-x-24,u)));text.setAttribute('y',v+(v>12?17:-10));
  });
 }
 note.hidden=!state.hover;
 if(state.hover){
  note.style.top=y<h*.46&&x>w*.49?'78%':'5%';
  note.querySelector('b').textContent=names[state.part]+' phalanx';
  note.querySelector('span').textContent='XYZ  '+state.point.toArray().map(v=>v.toFixed(1)).join('  ')+' mm';
 }
}
let last=0;
function render(now){
 requestAnimationFrame(render);
 if(document.hidden||(!visible&&!showCut))return;
 const dt=Math.min(80,now-last);
 if(!state.dirty && (reduced.matches || dt<32))return;
 last=now;
 const step=reduced.matches?1:1-Math.exp(-dt*.013);
 if(!reduced.matches&&!state.hover)state.time+=dt*.001;
 const t=state.time;
 if(showCut&&state.dirty)drawCut();
 state.dirty=false;
 if(!visible)return;
 state.field+=((state.magnetic?1:0)-state.field)*step;
 const g=hero.groups,root=hero.root;
 g[0].pivot.rotation.x=.43+.21*state.scroll;
 g[2].pivot.rotation.x=-.28-.12*state.scroll;
 orient(root,-.57+.045*Math.sin(t*.42)+state.scroll*.32,-.53+.048*Math.sin(t*.52)+state.scroll*.6,.22+state.scroll*.2);
 root.position.set(-2.4,1.65+.68*Math.sin(t*.84),0);
 root.updateMatrixWorld();
 const point=pos(state.part,...state.point.toArray());
 hero.mats.forEach(m=>{
  if(state.magnetic&&!state.hover)m.uniforms.hit.value.set(0,0,999);
  else m.uniforms.hit.value.copy(point);
  m.uniforms.field.value=state.field;
  m.uniforms.fade.value=1-.5*state.field;
 });
 hero.draw();drawOverlay(point,t,step);
}
$('#model').addEventListener('webglcontextlost',()=>{document.body.classList.replace('ready','static')});
render(performance.now());document.body.classList.add('ready');
})();
