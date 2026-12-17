// One continuous 3D world; every close-up strand belongs to the full Rubin star.
const TAU=Math.PI*2, DURATION=28, PLAYBACK_RATE=1.5;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
const mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k),lerp3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>mul(a,1/Math.max(.00001,Math.hypot(...a)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function slerp3(a,b,t){const angle=Math.acos(clamp(dot3(a,b),-.99999,.99999)),s=Math.sin(angle);return add(mul(a,Math.sin((1-t)*angle)/s),mul(b,Math.sin(t*angle)/s));}
let seed=422;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const scene=document.querySelector('.rn-scene'),canvas=document.querySelector('.rn-sharp'),soft=document.querySelector('.rn-glow');
const ctx=canvas.getContext('2d',{alpha:true}),glow=soft.getContext('2d',{alpha:true});
const steps=[...document.querySelectorAll('.rn-step')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const strands=[],networks=[],N=100;

function strandPoint(s,u){
  const v=u*2-1,along=Math.abs(v)*(v<0?s.lengthNeg:s.lengthPos),axis=s.axis;
  if(s.hero)return [axis[0]*v,axis[1]*v,0];
  // Separate open-ended filaments, with staggered lengths, retain six sharp axes.
  // Their free ends stay spread apart; only the longest filaments reach each tip.
  const rounded=(Math.sqrt(along*along+.003)-Math.sqrt(.003))/(Math.sqrt(1.003)-Math.sqrt(.003));
  const e=Math.pow(1-rounded,1.45);
  const fringe=s.fringe?smooth(Math.abs(v))*(.035+.16*(1-(v<0?s.lengthNeg:s.lengthPos))):0;
  const lateral=s.offset*e+.018*Math.sin(rounded*5+s.phase)*e+fringe*s.fringeSide;
  const axial=Math.sign(v)*along;
  return [axis[0]*axial-axis[1]*lateral,axis[1]*axial+axis[0]*lateral,
    s.depth*e+.016*Math.sin(rounded*TAU+s.phase)*e+fringe*s.fringeDepth];
}
const axes=[[.98,-.52],[0,1.48],[.98,.52]];
for(let j=0;j<540;j++){
  const a=j%3,first=j===0;
  const s={hero:first,axis:axes[a],offset:first?0:(rand()-.5)*.34,depth:first?.025:(rand()-.5)*.38,
    fringe:!first&&j%7===0,fringeSide:rand()>.5?1:-1,fringeDepth:rand()-.5,
    lengthNeg:first||j<9?1:.28+Math.pow(rand(),.63)*.70,
    lengthPos:first||j<9?1:.28+Math.pow(rand(),.63)*.70,
    beadNeg:rand()<.32,beadPos:rand()<.32,beadSize:.6+Math.pow(rand(),2)*1.1,
    phase:rand()*TAU,alpha:.055+rand()*.17,width:.4+rand()*.33,
    birth:first?0:2+Math.pow(rand(),.6)*3.5,particle:rand()<.36,travel:rand(),speed:(.025+rand()*.035)*(j%2?1:-1),radius:.6+rand()*.7};
  if(s.fringe){s.beadNeg=s.beadPos=true;s.beadSize=1+rand()*.7;s.alpha=.22+rand()*.10;}
  s.points=Array.from({length:N+1},(_,i)=>strandPoint(s,i/N));strands.push(s);
}

function rotate(p,yaw,pitch=0,roll=0){
  const cr=Math.cos(roll),sr=Math.sin(roll);
  let x=p[0]*cr-p[1]*sr,y=p[0]*sr+p[1]*cr,z=p[2];
  const cy=Math.cos(yaw),sy=Math.sin(yaw);
  const x2=x*cy+z*sy,z2=z*cy-x*sy;
  x=x2;z=z2;
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  return [x,y*cp-z*sp,y*sp+z*cp];
}
function makeNetwork(kind,center,radius,phase,dir=[1,0,0]){
  const lines=[];
  if(kind==='sphere'){
    for(const scale of [1,.68]){
      for(let i=0;i<16;i++){
        const az=i/16*TAU;
        lines.push(Array.from({length:37},(_,j)=>{const a=j/36*TAU;return [Math.cos(a)*Math.cos(az)*scale,Math.sin(a)*scale,Math.cos(a)*Math.sin(az)*scale]}));
      }
      for(let i=1;i<7;i++){
        const lat=i/7*Math.PI,r=Math.sin(lat)*scale,y=Math.cos(lat)*scale;
        lines.push(Array.from({length:37},(_,j)=>[r*Math.cos(j/36*TAU),y,r*Math.sin(j/36*TAU)]));
      }
    }
  }else{
    const tetra=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
    const vertices=kind==='cube'?[[1,1,1],[-1,1,1],[-1,-1,1],[1,-1,1],[1,1,-1],[-1,1,-1],[-1,-1,-1],[1,-1,-1]]:kind==='tetra'?tetra:[[0,-1.2,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1.2,0]];
    const edges=kind==='cube'?[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]:kind==='tetra'?[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]:[[0,1],[0,2],[0,3],[0,4],[5,1],[5,2],[5,3],[5,4],[1,2],[2,3],[3,4],[4,1]];
    const bundle=(a,b)=>{
      const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
      const len=Math.hypot(d[0],d[1],d[2])||1, dir=d.map(v=>v/len);
      const tmp=Math.abs(dir[1])<.9?[0,1,0]:[1,0,0];
      const n1=norm(cross(dir,tmp)), n2=cross(dir,n1);
      for(let s=0;s<8;s++){
        const ang=s/8*TAU, spread=.07+(s%3)*.03;
        const ox=(n1[0]*Math.cos(ang)+n2[0]*Math.sin(ang))*spread;
        const oy=(n1[1]*Math.cos(ang)+n2[1]*Math.sin(ang))*spread;
        const oz=(n1[2]*Math.cos(ang)+n2[2]*Math.sin(ang))*spread;
        const pts=[];
        for(let j=0;j<=16;j++){
          const u=j/16, w=.4+.6*Math.sin(u*Math.PI);
          pts.push([a[0]+d[0]*u+ox*w, a[1]+d[1]*u+oy*w, a[2]+d[2]*u+oz*w]);
        }
        lines.push(pts);
      }
    };
    for(const scale of [1,.62]) for(const [ai,bi] of edges) bundle(vertices[ai].map(v=>v*scale), vertices[bi].map(v=>v*scale));
  }
  // Resting pose: cube in a calm ¾ view, octahedron poles on world Y, sphere neutral.
  const restYaw=0;
  return {kind,center,radius,phase,restYaw,lines,dir};
}
function onSideRay(axis,dist){
  const n=Math.hypot(axis[0],axis[1])||1;
  const dir=[axis[0]/n,axis[1]/n,0];
  return {center:[dir[0]*dist,dir[1]*dist,0],dir};
}
// Beyond the side-ray tips. +X is screen-left, +Y is screen-down.
const rays=[
  onSideRay([.98,-.52],1.42),
  onSideRay([-.98,-.52],1.42),
  onSideRay([.98,.52],1.42),
  onSideRay([-.98,.52],1.42)
];
networks.push(
  makeNetwork('cube',rays[0].center,.2,.7,rays[0].dir),
  makeNetwork('diamond',rays[1].center,.22,0,rays[1].dir),
  makeNetwork('sphere',rays[2].center,.24,1.4,rays[2].dir),
  makeNetwork('tetra',rays[3].center,.22,2.1,rays[3].dir)
);
let width=1,height=1,unit=1,time=0,last=0,paused=reduced.matches,visible=true,raf=0,active=-1;
const query=new URLSearchParams(location.search);const previewTime=Number(query.get('t'));
if(query.has('t')&&Number.isFinite(previewTime)){time=((previewTime%DURATION)+DURATION)%DURATION;paused=true;}
else if(reduced.matches)time=13;
let transition=null;
function resize(){
  const r=scene.getBoundingClientRect();width=scene.clientWidth;height=scene.clientHeight;unit=Math.min(width*.245,height*.245);
  const dpr=Math.min(window.devicePixelRatio||1,1.75);
  for(const c of [canvas,soft]){c.width=Math.round(width*dpr);c.height=Math.round(height*dpr);c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)}
  render();
}
new ResizeObserver(resize).observe(scene);

function camera(t){
  t=Math.min(t,24.6);
  const reveal=ramp(t,6.3,12);
  const external=ramp(t,6.3,12);
  const leadU=.16+.30*ramp(t,1.8,7.8);
  const lead=strandPoint(strands[0],leadU);
  const forward=norm(sub(strandPoint(strands[0],leadU+.012),strandPoint(strands[0],leadU-.012)));
  const worldUp=[0,-1,0];
  // Chase directly along the strand: the bead is in front of the lens,
  // with neighbouring filaments converging into the road ahead.
  const chaseTarget=add(lead,mul(forward,.46));
  // A slight height offset keeps the road ahead visible above the request.
  const chaseEye=add(sub(lead,mul(forward,.30)),mul(worldUp,.09));
  const chaseOffset=sub(chaseEye,chaseTarget);
  const yaw=.17+Math.sin((t-7)*.10)*.32;
  const wideDirection=[Math.sin(yaw),0,Math.cos(yaw)];
  const distance=Math.exp(mix(Math.log(Math.hypot(...chaseOffset)),Math.log(4.8/.98),reveal));
  const target=lerp3(chaseTarget,[0,0,0],reveal);
  let eye=add(target,mul(slerp3(norm(chaseOffset),wideDirection,reveal),distance));
  let aim=target;
  // Large frontal star, reached during step 2 so step 3 does not zoom again.
  const frontDist=2.15;
  const flyFocal=unit*mix(2.8,4.8,reveal);
  const frontFocal=height*.5*frontDist/1.55;
  eye=lerp3(eye,[0,0,frontDist],external);
  aim=lerp3(aim,[0,0,0],external);
  const f=norm(sub(aim,eye)),right=norm(cross(f,worldUp)),up=norm(cross(right,f));
  return {eye,f,right,up,focal:mix(flyFocal,frontFocal,external),external,macro:1-reveal,lead,leadU};
}
function project(p,c){
  const v=sub(p,c.eye),z=dot3(v,c.f);if(z<.025)return null;
  return [width*.5+dot3(v,c.right)*c.focal/z,height*.5-dot3(v,c.up)*c.focal/z,z];
}
// Satellites sit off the lens axis. Perspective turns a sphere into an egg
// and a cube into a trapezoid — draw each figure in its own orthographic frame.
function projectFigure(p,origin,c){
  const o=project(origin,c);if(!o)return null;
  const v=sub(p,origin),scale=c.focal/Math.max(o[2],.2);
  return [o[0]+dot3(v,c.right)*scale,o[1]-dot3(v,c.up)*scale,o[2]];
}
function dot(x,y,r,alpha,blur=false){
  if(alpha<.015||x< -30||x>width+30||y< -30||y>height+30)return;
  const c=blur?glow:ctx;c.globalAlpha=alpha;c.fillStyle='#fff';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function companionState(s,index,c,t){
  if(index<9||index>432||index%9!==0)return null;
  const i=index/9-1,start=4.5+i*.035;
  return {
    u:clamp(c.leadU-.025+((i*37)%47)/47*.24+Math.max(0,t-4.5)*(.006+s.travel*.012),.08,.9),
    visibility:ramp(t,start,start+.85)*c.macro
  };
}
function drawStrand(s,index,c,t){
  const age=t-s.birth,show=ramp(age,.05,.7),growth=ramp(age,.35,2.4);
  const companion=companionState(s,index,c,t);
  const following=companion?.visibility||0;
  const ending=1-ramp(t,24.6,27.7);
  const corridor=index%9===0?1:1-c.macro;
  const fade=Math.max(show,following)*ending*corridor*(index===0?ramp(t,1.2,2):1);if(fade<.002)return;
  // Free filament ends and their beads move together, at individual rates.
  const tip=side=>.004+.065*(.5+.5*Math.sin(t*(.45+Math.abs(s.speed)*9)+s.phase+side*2));
  const lowTip=index===0?0:tip(0),highTip=index===0?1:1-tip(1);
  const leadWire=ramp(t,1.2,2.6);
  let lo=index===0?mix(mix(c.leadU,.08,leadWire),0,1-c.macro):mix(.24,lowTip,growth);
  let hi=index===0?mix(c.leadU+.42*leadWire,1,1-c.macro):mix(.24,highTip,growth);
  // Reveal the occupied track before its bead: a request never outruns its wire.
  if(following>0){lo=Math.min(lo,Math.max(lowTip,companion.u-.25));hi=Math.max(hi,Math.min(highTip,companion.u+.25));}
  const focusDistance=Math.abs(s.depth-.025);
  // Blend depth-of-field layers continuously instead of switching all strands
  // to the sharp canvas at the same camera threshold.
  const blurWeight=ramp(c.macro,0,.45)*ramp(focusDistance,.06,.12)*(1-ramp(following,0,.15));
  const path=new Path2D();
  const start=project(strandPoint(s,lo),c);let drawing=Boolean(start);if(start)path.moveTo(start[0],start[1]);
  for(let i=Math.ceil(lo*N);i<=Math.floor(hi*N);i++){
    const p=project(s.points[i],c);if(!p){drawing=false;continue}if(drawing)path.lineTo(p[0],p[1]);else path.moveTo(p[0],p[1]);drawing=true;
  }
  const end=project(strandPoint(s,hi),c);if(end&&drawing)path.lineTo(end[0],end[1]);
  const alpha=(index===0?.7:Math.max(s.alpha,following*.42))*fade;
  for(const [pen,weight] of [[ctx,1-blurWeight],[glow,blurWeight*.47]]){
    if(weight<.001)continue;
    pen.strokeStyle='#fff';pen.globalAlpha=alpha*weight;
    pen.lineWidth=s.width*(1+c.macro*.55);pen.stroke(path);
  }
  if(index!==0&&growth<.995){
    const p=project(strandPoint(s,hi),c);if(p)dot(p[0],p[1],1.2,fade*.9*(1-c.macro),false);
  }else if(index!==0&&s.particle){
    const u=mix(lowTip,highTip,((s.travel+t*s.speed)%1+1)%1),p=project(strandPoint(s,u),c);
    const opacity=ramp(u,0,.08)*(1-ramp(u,.92,1));
    if(p)dot(p[0],p[1],s.radius*mix(1,clamp(.65/p[2],.6,5),c.macro),fade*opacity*.84*(1-c.macro),false);
  }
  const endFade=ramp(growth,.86,1)*fade*(1-c.macro);
  if(endFade>.01){
    for(const side of [0,1]){
      if(side===0?!s.beadNeg:!s.beadPos)continue;
      const u=side===0?lowTip:highTip;
      const p=project(strandPoint(s,u),c);
      if(p)dot(p[0],p[1],s.beadSize,endFade*.85,false);
    }
  }
}
function drawNetwork(net,c,t,i){
  const appear=ramp(t,12.1+i*.45,14+i*.45)*(1-ramp(t,24.6,27.7));if(appear<.002)return;
  // Keep solids upright (world Y). Face the camera with a tiny idle turn —
  // no free tumble that made the cube / octahedron look skewed.
  // Fixed orthographic pose: parallel edges, no perspective squash.
  // Roll puts a cube face square to the ray; yaw and pitch keep the solid in 3/4 so the depth reads.
  const roll=net.kind==='cube'||net.kind==='tetra'?Math.atan2(net.dir[1],net.dir[0]):0;
  const yaw=net.kind==='cube'?.62:net.kind==='diamond'?.55:net.kind==='tetra'?.7:0;
  const tilt=net.kind==='cube'?.5:net.kind==='diamond'?.35:net.kind==='tetra'?.5:0;
  const point=p=>{const r=rotate(p,yaw,tilt,roll);return net.center.map((v,k)=>v+r[k]*net.radius)};
  const place=p=>projectFigure(p,net.center,c);
  ctx.strokeStyle='#fff';ctx.lineWidth=net.kind==='sphere'?.45:.62;
  ctx.lineCap='round';ctx.lineJoin='round';
  for(let j=0;j<net.lines.length;j++){
    ctx.globalAlpha=appear*.34;ctx.beginPath();
    let drawing=false;net.lines[j].forEach(p=>{const q=place(point(p));if(!q){drawing=false;return}if(!drawing)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);drawing=true});ctx.stroke();
    if(j%3===0){const path=net.lines[j];for(const u of [.22,.5,.78]){const p=path[Math.min(path.length-1,Math.floor(u*(path.length-1)))],q=place(point(p));if(q)dot(q[0],q[1],.4,appear*.28)}}
  }
  // A few fine filaments carry data to the surrounding networks.
  for(let k=0;k<9;k++){
    const points=[];
    for(let j=0;j<=40;j++){
      const u=j/40;
      points.push(project([net.center[0]*u,net.center[1]*u,net.center[2]*u],c));
    }
    ctx.globalAlpha=appear*.075;ctx.lineWidth=.45;ctx.beginPath();let drawing=false;points.forEach(p=>{if(!p){drawing=false;return}if(drawing)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);drawing=true});ctx.stroke();
    if(k%3===0){let u=((t*.1+k*.2+i*.3)%1);if(k%2)u=1-u;const p=points[Math.floor(u*40)];if(p)dot(p[0],p[1],1,appear*ramp(u,0,.08)*(1-ramp(u,.92,1))*.8)}
  }
}
function orb(x,y,r,opacity){
  if(r<.01||opacity<.001)return;
  const material=ctx.createRadialGradient(x-r*.3,y-r*.35,0,x,y,r);
  material.addColorStop(0,'#fff');material.addColorStop(.45,'#f5f5f5');material.addColorStop(.85,'#bcbcc1');material.addColorStop(1,'#64646b');
  ctx.globalAlpha=opacity;ctx.fillStyle=material;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
}
function drawLead(c,t){
  const opacity=ramp(t,.15,1.25)*(1-ramp(t,11,13));
  const p=project(c.lead,c);if(!p)return;
  const growth=ramp(t,.15,1.8);
  const radius=Math.max(1,c.focal*mix(.007,.012,c.macro)/p[2])*growth;
  // A delayed stream follows neighbouring filaments in the same direction.
  // Staggered depths and diameters keep the original request dominant.
  const companions=[];
  for(let i=0;i<48;i++){
    const strand=strands[9*(i+1)];
    const {u,visibility}=companionState(strand,9*(i+1),c,t);
    const q=project(strandPoint(strand,u),c);
    const size=radius*(.18+.37*strand.travel);
    if(q&&visibility>.001&&q[0]>-size&&q[0]<width+size&&q[1]>-size&&q[1]<height+size)
      companions.push({q,size,visibility});
  }
  companions.sort((a,b)=>b.q[2]-a.q[2]);
  for(const {q,size,visibility} of companions)orb(q[0],q[1],size,visibility*.92);
  orb(p[0],p[1],radius,opacity);
}
function render(){
  ctx.clearRect(0,0,width,height);glow.clearRect(0,0,width,height);
  const c=camera(time);
  for(let i=0;i<strands.length;i++)drawStrand(strands[i],i,c,time);
  for(let i=0;i<networks.length;i++)drawNetwork(networks[i],c,time,i);
  drawLead(c,time);
  ctx.globalAlpha=glow.globalAlpha=1;
  const phase=time<7.5?0:time<12?1:2,bounds=[0,7.5,12,28];
  if(phase!==active){active=phase;steps.forEach((s,i)=>{s.classList.toggle('active',i===active);s.setAttribute('aria-pressed',String(i===active))})}
  steps.forEach((s,i)=>s.style.setProperty('--progress',i===phase?clamp((time-bounds[i])/(bounds[i+1]-bounds[i])):0));
  scene.dataset.phase=String(phase+1);scene.dataset.time=time.toFixed(2);
}
function tick(now){
  const dt=Math.min((now-(last||now))/1000,.05);last=now;
  if(!document.hidden&&visible){
    if(transition){const u=clamp((now-transition.start)/(1500/PLAYBACK_RATE));time=mix(transition.from,transition.to,smooth(u));if(u===1)transition=null;}
    else if(!paused)time=(time+dt*PLAYBACK_RATE)%DURATION;
    render();
  }
  raf=requestAnimationFrame(tick);
}
steps.forEach((s,i)=>s.addEventListener('click',()=>{
  const targets=[0,9.2,12.2];
  // The opening frame is empty. Show an established strand when motion is off.
  if(reduced.matches||paused){time=[4,9.2,13][i];transition=null;render()}
  else transition={from:time,to:targets[i],start:performance.now()};
}));
reduced.addEventListener('change',()=>{paused=reduced.matches;if(paused){transition=null;time=13}render()});
new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0}).observe(scene);
document.addEventListener('visibilitychange',()=>last=0);
window.addEventListener('pagehide',()=>cancelAnimationFrame(raf));
resize();raf=requestAnimationFrame(tick);
