(()=>{
const root=document.querySelector('#agent'),$=s=>root.querySelector(s),tabs=[...root.querySelectorAll('[role=tab]')],panel=$('#ra-panel'),q=$('.ra-question'),a=$('.ra-analysis'),r=$('.ra-answer'),world=$('.ra-world'),typing=$('.ra-typing'),motion=$('.ra-motion'),stage=$('.ra-stage'),logo=$('.ra-logo'),slot=$('.ra-composer-slot'),composer=$('.ra-composer'),composerText=$('.ra-composer-text'),send=$('.ra-send');
const cases=[
 {question:'Что сейчас с ETH?',analysis:'Проверяю цену и данные рынка',result:'<div class="ra-answer-title"><strong>ETH-USD</strong><span>Обзор рынка</span></div><div class="ra-quote">2 500 <small>USD</small></div><svg class="ra-spark" viewBox="0 0 500 48" preserveAspectRatio="none" aria-hidden="true"><path d="M0 38L30 35L52 39L80 24L104 30L130 21L156 28L182 18L208 22L236 9L260 18L286 14L310 23L338 10L366 14L390 5L414 12L442 9L466 3L500 7" fill="none" stroke="currentColor" stroke-width="1.5" pathLength="1"/></svg><div class="ra-metrics"><div>За 24 часа<strong>+2,48%</strong></div><div>Объём за 24 часа<strong>1,2 млн USD</strong></div></div>'},
 {question:'Покажи мои открытые позиции',analysis:'Проверяю позиции и текущий результат',result:'<div class="ra-answer-title"><strong>Открытые позиции</strong><span>2 позиции</span></div><div class="ra-position"><span>ETH-USD</span><span>Лонг · 3×</span><span>+24 USD</span></div><div class="ra-position"><span>BTC-USD</span><span>Шорт · 2×</span><span>−8 USD</span></div><div class="ra-result-label">Текущий результат<small>+16 USD</small></div>'},
 {question:'Поставь лимитную заявку на покупку ETH на 100\u00a0USD по цене 2\u00a0500',analysis:'Анализирую параметры и рассчитываю размер позиции',result:'<div class="ra-answer-title"><strong>ETH-USD</strong><span>Лимитная покупка</span></div><div class="ra-quote">0,04 <small>ETH</small></div><div class="ra-metrics"><div>Сумма<strong>100 USD</strong></div><div>Цена<strong>2 500 USD</strong></div></div><div class="ra-result-label"><span class="ra-check">✓</span>Ордер отправлен<small>Ожидает исполнения</small></div>'}
];
const models=['grok','claude','chatgpt'];
const readyAt=[0.92,0.82,1.62],typeEnd=[1.05,1.22,1.8],pressAt=[1.18,1.36,1.95],morphAt=[1.36,1.54,2.12];
// Keep the existing scene lengths and give the delivered text a quiet beat.
const travel=.66,settle=.24,prelude=morphAt.map(start=>start+travel+settle);
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=motionPreference.matches;
let current=0,elapsed=0,last=0,visible=false,transfer=null;
const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(x,y,t)=>x+(y-x)*t;
// Cubic bezier (.22, 1, .36, 1): fast travel with a long, soft landing.
function ease(x){if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1,u=x;for(let i=0;i<12;i++){u=(lo+hi)/2;const bx=3*(1-u)*(1-u)*u*.22+3*(1-u)*u*u*.36+u*u*u;if(bx<x)lo=u;else hi=u}return 1-Math.pow(1-u,3)}
const ramp=(t,start,duration)=>ease((t-start)/duration);
const smooth=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(2-2*x,3)/2};
const glide=(t,start,duration)=>smooth((t-start)/duration);
function place(el,x,y,enter=1,visibility=1){el.style.left=x+'px';el.style.top=y+'px';el.style.transform=`translateY(${14*(1-enter)}px) scale(${lerp(.9,1,enter)})`;el.style.opacity=enter*visibility;el.setAttribute('aria-hidden',String(enter*visibility<.1));}
const cta=$('.ra-model-cta'),pager=[...root.querySelectorAll('.ra-pager span')];
const ctaLabel=['подключить grok','подключить claude','подключить chatgpt'];
function select(i){
 current=i;elapsed=0;
 resetTransfer();
 const c=cases[i];
 // language.js translates this one complete phrase, including its accessible name.
 q.setAttribute('aria-label',c.question);
 const message=document.createElement('span');
 message.setAttribute('aria-hidden','true');
 message.textContent=c.question;
 q.replaceChildren(message);
 $('.ra-analysis-text').textContent=c.analysis;
 r.innerHTML=document.documentElement.lang==='en'
  ? c.result.replaceAll('2 500','2,500').replace('+2,48%','+2.48%').replace('0,04','0.04')
  : c.result;
 tabs.forEach(tab=>{
  const on=Number(tab.dataset.case)===i;
  tab.setAttribute('aria-selected',String(on));
  tab.tabIndex=on?0:-1;
  if(on)panel.setAttribute('aria-labelledby',tab.id);
 });
 pager.forEach((dot,n)=>dot.classList.toggle('is-on',Number(tabs[n].dataset.case)===i));
 cta.textContent=ctaLabel[i];
 root.dataset.scene=['market','positions','order'][i];
 logo.querySelectorAll('[data-model]').forEach(el=>el.classList.toggle('is-on',el.dataset.model===models[i]));
 render();
}

const durations=[6.0,5.3,6.5];
function reveal(el,t,start){if(!el)return;const v=ramp(t,start,.5);el.style.opacity=v;el.style.transform=`translateY(${10*(1-v)}px)`}
function dialogue(t,hidden){
 const w=motion.clientWidth,h=motion.clientHeight;
 if(!w||!h)return;
 const pad=Math.max(16,Math.round(w*.04));
 // Cap bubble widths before measuring, so long copy wraps instead of spilling.
 a.style.maxWidth=Math.min(w*0.62,w-pad*2)+'px';
 r.style.maxWidth=Math.min(w*0.88,w-pad*2)+'px';
 const qh=q.offsetHeight,ah=a.offsetHeight,rh=r.offsetHeight,qw=q.offsetWidth,aw=a.offsetWidth,rw=r.offsetWidth;
 const qLeft=Math.max(pad,w-pad-qw);
 const ax=pad,ay=qh+28,ry=ay+ah+26,total=ry+rh;
 const fit=Math.min(.94,(h-pad*2)/total),homeX=(w-w*fit)/2;
 // Interpolate whole views. Switching clamps when a bubble entered used
 // to snap the camera and cut the question off abruptly.
 const [analysisAt,typingAt,answerAt]=[
  [1.08,1.55,3.3],[.85,1.2,2.2],[1.85,2.2,3.65]
 ][current];
 const stack=ay+ah+18+typing.offsetHeight;
 const opening=Math.min([.9,.92,1][current],(h-pad*2)/stack);
 const startY=[h*.3-qh*opening/2,h*.22,h*.32-qh*opening/2][current];
 let scale=opening,x=(w-w*opening)/2,y=Math.max(pad,Math.min(startY,h-pad-stack*opening));
 function pan(s,left,top,u){
  scale=lerp(scale,s,u);
  x=lerp(x,left,u);
  y=lerp(y,top,u);
 }
 let question=1,context=1;
 if(current!==1){
  // Clear the question before moving in on the analysis. Keep the
  // typing indicator in the frame and restore the question on return.
  const zoom=Math.min(1.55,(w-pad*2)*.9/aw,(h-pad*2)/(stack-ay));
  const nearY=Math.min(h*.43-(ay+ah*.5)*zoom,h-pad-stack*zoom);
  question=1-glide(t,analysisAt,.25)+glide(t,answerAt,.25);
  pan(zoom,pad-ax*zoom,nearY,glide(t,analysisAt+.25,.65));
 }
 pan(fit,homeX,pad,glide(t,answerAt-.7,.7));
 if(current!==0){
  const inspect=current===1?3.15:4.45;
  const detail=Math.min(1.02,(w-pad*2)/rw,(h-pad*2)/rh);
  context=1-glide(t,inspect-.1,.3);
  pan(detail,(w-rw*detail)/2-ax*detail,(h-rh*detail)/2-ry*detail,glide(t,inspect+.2,.65));
 }
 const end=durations[current];
 world.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;
 world.style.opacity=hidden?0:1-ramp(t,end-.55,.5);
 world.setAttribute('aria-hidden',String(hidden));
 place(q,qLeft,0,1,question*context);
 place(a,ax,ay,ramp(t,analysisAt,.55),context);
 place(typing,ax,ay+ah+18,ramp(t,typingAt,.4)*(1-ramp(t,answerAt-.25,.25)));
 place(r,ax,ry,ramp(t,answerAt,.6));
 if(current===0){const line=r.querySelector('.ra-spark path');if(line){line.style.strokeDasharray='1';line.style.strokeDashoffset=1-ramp(t,3.65,.85)}reveal(r.querySelector('.ra-metrics'),t,4.05)}
 if(current===1){r.querySelectorAll('.ra-position').forEach((row,i)=>reveal(row,t,2.5+i*.35));reveal(r.querySelector('.ra-result-label'),t,3.4)}
 if(current===2){reveal(r.querySelector('.ra-metrics'),t,3.95);reveal(r.querySelector('.ra-result-label'),t,4.6)}
}

function sceneLength(i){return prelude[i]+durations[i]-readyAt[i]}

function resetTransfer(){
 transfer=null;
 composer.classList.remove('is-morphing');
 composerText.classList.remove('ra-morph-text');
 composer.style.cssText=composerText.style.cssText=slot.style.height='';
 logo.style.opacity=logo.style.translate=send.style.transform='';
}

// Capture both ends in the slot's local coordinates, accounting for the
// desktop design scale. Keep the same line breaks all the way to delivery.
function measureTransfer(i){
 composerText.textContent=q.textContent;
 const base=slot.getBoundingClientRect();
 const k=base.width/slot.offsetWidth||1;
 const rect=el=>{
  const b=el.getBoundingClientRect();
  return {x:(b.left-base.left)/k,y:(b.top-base.top)/k,w:b.width/k,h:b.height/k};
 };
 const from=rect(composer),text=rect(composerText);
 const style=getComputedStyle(q);
 const left=parseFloat(style.paddingLeft),top=parseFloat(style.paddingTop);
 const width=parseFloat(getComputedStyle(composerText).width);
 q.style.maxWidth=(width+left+parseFloat(style.paddingRight))+'px';
 dialogue(readyAt[i],true);
 const to=rect(q);
 const scale=to.w/parseFloat(style.width);

 slot.style.height=from.h+'px';
 composer.classList.add('is-morphing');
 composerText.classList.add('ra-morph-text');
 composerText.style.maxWidth=width+'px';
 send.style.transform='';
 return {from,to,scale,textX:text.x-from.x,textY:text.y-from.y,left,top};
}

function moveMessage(i,u){
 if(!transfer)transfer=measureTransfer(i);
 const {from,to,scale,textX,textY,left,top}=transfer;
 const e=smooth(u);
 const between=(a,b)=>lerp(a,b,e)+'px';
 // The actual text stays inside the moving composer. Only its local insets
 // and scale change, using exactly the same clock as the outer shape.
 composer.style.left=between(from.x,to.x);
 composer.style.top=between(from.y,to.y);
 composer.style.width=between(from.w,to.w);
 composer.style.height=between(from.h,to.h);
 const radius=between(36,24*scale),corner=between(36,6*scale);
 composer.style.borderRadius=radius+' '+radius+' '+corner+' '+radius;
 composer.style.backgroundColor=`rgb(${lerp(255,48,e)} ${lerp(255,88,e)} ${lerp(255,168,e)})`;
 composer.style.setProperty('--chrome',1-clamp(u/.24));
 composerText.style.transform=`translate(${between(textX,left*scale)},${between(textY,top*scale)}) scale(${lerp(1,scale,e)})`;
 // Switch ink at the luminance crossover; interpolating both colours loses contrast.
 composerText.style.color=e<.82?'#101012':'white';
 logo.style.opacity=String(1-clamp(u/.28));
 logo.style.translate=`0 ${-36*e}px`;
}

function render(){
 const t=elapsed/1000,i=current;
 if(reduced){
  // Static transcript in normal flow. Never freeze mid-response or hide the receipt.
  stage.style.visibility='hidden';
  world.style.cssText='';
  world.setAttribute('aria-hidden','false');
  for(const el of [q,a,r]){
   el.style.cssText='';
   el.setAttribute('aria-hidden','false');
  }
  return;
 }
 root.style.setProperty('--ra-progress',clamp(t/sceneLength(i)));
 stage.style.visibility=t<prelude[i]?'visible':'hidden';
 if(t<morphAt[i]){
  world.style.opacity='0';
  world.setAttribute('aria-hidden','true');
  const text=q.textContent;
  const count=Math.floor(text.length*clamp((t-.18)/(typeEnd[i]-.18)));
  const shown=text.slice(0,count);
  if(composerText.textContent!==shown)composerText.textContent=shown;
  const press=clamp((t-pressAt[i])/.14);
  send.style.transform=`scale(${1-.12*Math.sin(press*Math.PI)})`;
 }else if(t<prelude[i]){
  moveMessage(i,(t-morphAt[i])/(prelude[i]-morphAt[i]));
 }else{
  if(transfer)resetTransfer();
  dialogue(t-prelude[i]+readyAt[i],false);
 }
}

tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(Number(tab.dataset.case)));tab.addEventListener('keydown',e=>{let n=i;if(e.key==='ArrowRight')n=(i+1)%3;else if(e.key==='ArrowLeft')n=(i+2)%3;else if(e.key==='Home')n=0;else if(e.key==='End')n=2;else return;e.preventDefault();tabs[n].focus();select(Number(tabs[n].dataset.case))})});
new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting},{threshold:.2}).observe(panel);
function remeasure(){
 if(reduced||elapsed/1000<morphAt[current])return;
 resetTransfer();
 if(elapsed/1000>=prelude[current])transfer=measureTransfer(current);
 render();
}
new ResizeObserver(remeasure).observe(motion);
document.fonts.ready.then(remeasure);
motionPreference.addEventListener('change',event=>{
 reduced=event.matches;
 select(current);
});
function nextCase(){const i=tabs.findIndex(tab=>Number(tab.dataset.case)===current);return Number(tabs[(i+1)%tabs.length].dataset.case)}
function frame(now){
 const dt=Math.min(80,now-last);
 last=now;
 // Keep the selected model while its connection instructions are open.
 if((window.__raForce||(visible&&!document.hidden))&&!reduced&&!document.querySelector('.ra-drawer[open]')){
  elapsed+=dt;
  if(elapsed>sceneLength(current)*1000)select(nextCase());
  else render();
 }
 requestAnimationFrame(frame);
}
// Re-select after language.js updates the dictionary, including changes in another tab.
new MutationObserver(()=>select(current)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
select(Number(tabs[0].dataset.case));requestAnimationFrame(frame);
})();
