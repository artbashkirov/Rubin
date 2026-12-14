(()=>{
const root=document.querySelector('#agent'),$=s=>root.querySelector(s),tabs=[...root.querySelectorAll('[role=tab]')],panel=$('#ra-panel'),q=$('.ra-question'),a=$('.ra-analysis'),r=$('.ra-answer'),world=$('.ra-world'),typing=$('.ra-typing'),motion=$('.ra-motion'),stage=$('.ra-stage'),logo=$('.ra-logo'),slot=$('.ra-composer-slot'),composer=$('.ra-composer'),composerText=$('.ra-composer-text'),send=$('.ra-send');
const cases=[
 {question:'Что сейчас с ETH?',analysis:'Проверяю цену и данные рынка',result:'<div class="ra-answer-title"><strong>ETH-USD</strong><span>Обзор рынка</span></div><div class="ra-quote">2 500 <small>USD</small></div><svg class="ra-spark" viewBox="0 0 500 48" preserveAspectRatio="none" aria-hidden="true"><path d="M0 38L30 35L52 39L80 24L104 30L130 21L156 28L182 18L208 22L236 9L260 18L286 14L310 23L338 10L366 14L390 5L414 12L442 9L466 3L500 7" fill="none" stroke="currentColor" stroke-width="1.5" pathLength="1"/></svg><div class="ra-metrics"><div>За 24 часа<strong>+2,48%</strong></div><div>Объём за 24 часа<strong>1,2 млн USD</strong></div></div>'},
 {question:'Покажи мои открытые позиции',analysis:'Проверяю позиции и текущий результат',result:'<div class="ra-answer-title"><strong>Открытые позиции</strong><span>2 позиции</span></div><div class="ra-position"><span>ETH-USD</span><span>Лонг · 3×</span><span>+24 USD</span></div><div class="ra-position"><span>BTC-USD</span><span>Шорт · 2×</span><span>−8 USD</span></div><div class="ra-result-label">Текущий результат<small>+16 USD</small></div>'},
 {question:'Поставь лимитную заявку на покупку ETH на 100 USD по цене 2 500',analysis:'Анализирую параметры и рассчитываю размер позиции',result:'<div class="ra-answer-title"><strong>ETH-USD</strong><span>Лимитная покупка</span></div><div class="ra-quote">0,04 <small>ETH</small></div><div class="ra-metrics"><div>Сумма<strong>100 USD</strong></div><div>Цена<strong>2 500 USD</strong></div></div><div class="ra-result-label"><span class="ra-check">✓</span>Ордер отправлен<small>Ожидает исполнения</small></div>'}
];
const english=['How is ETH doing?','Show my open positions','Place a limit order to buy 100 USD of ETH at 2,500'];
const models=['grok','claude','chatgpt'];
const readyAt=[0.92,0.82,1.62],typeEnd=[1.05,1.22,1.8],pressAt=[1.18,1.36,1.95],morphAt=[1.36,1.54,2.12],prelude=[2.26,2.44,3.02];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let current=0,elapsed=0,last=0,visible=false,letters=[],typed=-1,morphFrom=null;
function isEn(){if(document.documentElement.lang==='en')return true;try{return localStorage.getItem('rubin-language')==='en'}catch(e){return false}}
function phrase(i){return isEn()?english[i]:cases[i].question}
const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(x,y,t)=>x+(y-x)*t;
// Cubic bezier (.22, 1, .36, 1): fast travel with a long, soft landing.
function ease(x){x=clamp(x);let lo=0,hi=1,u=x;for(let i=0;i<12;i++){u=(lo+hi)/2;const bx=3*(1-u)*(1-u)*u*.22+3*(1-u)*u*u*.36+u*u*u;if(bx<x)lo=u;else hi=u}return 1-Math.pow(1-u,3)}
const ramp=(t,start,duration)=>ease((t-start)/duration);
const smooth=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(2-2*x,3)/2};
const glide=(t,start,duration)=>smooth((t-start)/duration);
function place(el,x,y,enter=1){el.style.left=x+'px';el.style.top=y+'px';el.style.transform=`translateY(${14*(1-enter)}px) scale(${lerp(.9,1,enter)})`;el.style.opacity=enter;el.setAttribute('aria-hidden',String(enter<.1));}
const cta=$('.ra-model-cta'),pager=[...root.querySelectorAll('.ra-pager span')];
const ctaLabel=['подключить grok','подключить claude','подключить chatgpt'];
function select(i){current=i;elapsed=0;morphFrom=null;const c=cases[i];q.replaceChildren();q.setAttribute('aria-label',c.question);letters=Array.from(c.question,char=>{const span=document.createElement('span');span.textContent=char;span.style.visibility='hidden';span.setAttribute('aria-hidden','true');q.append(span);return span});typed=-1;$('.ra-analysis-text').textContent=c.analysis;r.innerHTML=c.result;tabs.forEach(tab=>{const on=Number(tab.dataset.case)===i;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;if(on)panel.setAttribute('aria-labelledby',tab.id)});pager.forEach((dot,n)=>dot.classList.toggle('is-on',Number(tabs[n].dataset.case)===i));cta.textContent=ctaLabel[i];root.dataset.scene=['market','positions','order'][i];logo.querySelectorAll('[data-model]').forEach(el=>el.classList.toggle('is-on',el.dataset.model===models[i]));composer.classList.remove('is-morphing');composer.style.cssText='';slot.style.height='';send.style.transform='';logo.style.opacity='1';logo.style.transform='';stage.style.opacity='1';stage.style.visibility='visible';clearMorph();if(reduced.matches)elapsed=6000;render();}

const durations=[6.0,5.3,6.5];
function reveal(el,t,start){if(!el)return;const v=ramp(t,start,.5);el.style.opacity=v;el.style.transform=`translateY(${10*(1-v)}px)`}
function dialogue(t,hidden){
 const w=motion.clientWidth,h=motion.clientHeight;
 const pad=Math.max(16,Math.round(w*.04));
 const count=reduced.matches?letters.length:Math.floor(letters.length*clamp((t-.23)/[.65,.58,1.35][current]));
 if(count!==typed){letters.forEach((letter,i)=>letter.style.visibility=i<count?'visible':'hidden');typed=count}
 // Cap bubble widths before measuring, so long copy wraps instead of spilling.
 q.style.maxWidth=(w-pad*2)+'px';
 a.style.maxWidth=Math.min(w*0.62,w-pad*2)+'px';
 r.style.maxWidth=Math.min(w*0.88,w-pad*2)+'px';
 const qh=q.offsetHeight,ah=a.offsetHeight,rh=r.offsetHeight,qw=q.offsetWidth,aw=a.offsetWidth,rw=r.offsetWidth;
 const qLeft=Math.max(pad,w-pad-qw);
 const ax=pad,ay=qh+28,ry=ay+ah+26,total=ry+rh;
 const fit=Math.min(.94,(h-pad*2)/total),homeX=(w-w*fit)/2;
 const zoom=Math.min(1.55,(w-pad*2)*.9/Math.max(aw,1));
 const nearX=pad-ax*zoom,nearY=h*.43-(ay+ah*.5)*zoom;
 let scale,x,y,answerAt,analysisAt,typingAt,typingEnd;
 // Market: push toward the agent reply, then settle into the overview.
 if(current===0){
  const into=glide(t,1.05,.9),out=ramp(t,2.85,.85),opening=.9;
  scale=lerp(lerp(opening,zoom,into),fit,out);
  x=lerp(lerp((w-w*opening)/2,nearX,into),homeX,out);
  y=lerp(lerp(h*.3-qh*opening/2,nearY,into),pad,out)-Math.max(0,t-3.7)*1.2;
  analysisAt=1.08;typingAt=1.55;typingEnd=3.16;answerAt=3.3;
 }
 // Positions: flowing transcript, then a restrained move into the rows.
 else if(current===1){
  const follow=glide(t,1.95,.9),inspect=ramp(t,3.15,.85),returning=ramp(t,5.15,.85);
  const overview=fit,detail=Math.min(1.02,(w-pad*2)/Math.max(rw,1));
  scale=lerp(lerp(.92,overview,follow),detail,inspect*(1-returning));
  x=lerp((w-w*.92)/2,homeX,follow);
  x=lerp(x,(w-rw*detail)/2-ax*detail,inspect*(1-returning));
  y=lerp(h*.22,pad,follow);
  y=lerp(y,h*.46-(ry+rh*.5)*detail,inspect*(1-returning))-t*1.1;
  analysisAt=.85;typingAt=1.2;typingEnd=2.1;answerAt=2.2;
 }
 // Order: command-first, calculation zoom, then receipt — keep the command fully on-screen.
 else{
  const into=glide(t,1.8,.9),out=ramp(t,3.25,.78),receipt=ramp(t,4.45,.85);
  const commandScale=Math.min(1.02,(w-pad*2)/Math.max(qw,1)),receiptScale=Math.min(1.02,(w-pad*2)/Math.max(rw,1));
  const startX=pad-qLeft*commandScale;
  scale=lerp(lerp(commandScale,zoom,into),fit,out);
  x=lerp(lerp(startX,nearX,into),homeX,out);
  y=lerp(lerp(h*.32-qh*commandScale/2,nearY,into),pad,out);
  scale=lerp(scale,receiptScale,receipt);
  x=lerp(x,(w-rw*receiptScale)/2-ax*receiptScale,receipt);
  y=lerp(y,h*.48-(ry+rh*.5)*receiptScale,receipt)-Math.max(0,t-5.3)*1.2;
  analysisAt=1.85;typingAt=2.2;typingEnd=3.55;answerAt=3.65;
 }
 // Keep focus bubble fully inside; hide any other bubble that would mid-crop.
 const qEnter=ramp(t,.15,.48),aEnter=ramp(t,analysisAt,.55),rEnter=ramp(t,answerAt,.6);
 const qFrame={left:qLeft,top:0,width:qw,height:qh};
 const aFrame={left:ax,top:ay,width:aw,height:ah};
 const rFrame={left:ax,top:ry,width:rw,height:rh};
 const zoomed=scale>fit*1.04;
 const focus=zoomed&&rEnter>.2?rFrame:zoomed&&aEnter>.2?aFrame:null;
 if(focus){
  // Cap zoom so the focus bubble always fits with pad — no edge crop.
  const maxS=Math.min(scale,(w-pad*2)/Math.max(focus.width,1),(h-pad*2)/Math.max(focus.height,1));
  scale=maxS;
  let L=x+focus.left*scale,R=x+(focus.left+focus.width)*scale;
  let T=y+focus.top*scale,B=y+(focus.top+focus.height)*scale;
  if(R>w-pad)x-=R-(w-pad);
  if(L<pad)x+=pad-(x+focus.left*scale);
  if(B>h-pad)y-=B-(h-pad);
  if(T<pad)y+=pad-(y+focus.top*scale);
 }else{
  const frames=[];
  if(qEnter>.12)frames.push(qFrame);
  if(aEnter>.12)frames.push(aFrame);
  if(rEnter>.12)frames.push(rFrame);
  frames.forEach(({left,top,width,height})=>{
   const right=x+(left+width)*scale,bottom=y+(top+height)*scale,L=x+left*scale,T=y+top*scale;
   if(right>w-pad)x-=right-(w-pad);
   if(L<pad)x+=pad-L;
   if(bottom>h-pad)y-=bottom-(h-pad);
   if(T<pad)y+=pad-T;
  });
 }
 const inView=(frame,enter)=>{
  if(enter<.12)return 0;
  if(!focus||frame===focus)return enter;
  const L=x+frame.left*scale,R=x+(frame.left+frame.width)*scale;
  const T=y+frame.top*scale,B=y+(frame.top+frame.height)*scale;
  // Fully off-screen is fine; partial crop is not — fade out.
  if(R<=0||L>=w||B<=0||T>=h)return enter;
  if(L<pad-1||R>w-pad+1||T<pad-1||B>h-pad+1)return 0;
  return enter;
 };
 const qShow=inView(qFrame,qEnter),aShow=inView(aFrame,aEnter),rShow=inView(rFrame,rEnter);
 const end=durations[current];
 world.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;
 world.style.opacity=hidden?0:1-ramp(t,end-.55,.5);
 place(q,qLeft,0,qShow);
 place(a,ax,ay,aShow);
 place(typing,ax,ay+ah+18,ramp(t,typingAt,.4)*(1-ramp(t,typingEnd,.25))*((!focus||focus===aFrame)?1:0));
 place(r,ax,ry,rShow);
 if(current===0){const line=r.querySelector('.ra-spark path');if(line){line.style.strokeDasharray='1';line.style.strokeDashoffset=1-ramp(t,3.65,.85)}reveal(r.querySelector('.ra-metrics'),t,4.05)}
 if(current===1){r.querySelectorAll('.ra-position').forEach((row,i)=>reveal(row,t,2.5+i*.35));reveal(r.querySelector('.ra-result-label'),t,3.4)}
 if(current===2){reveal(r.querySelector('.ra-metrics'),t,3.95);reveal(r.querySelector('.ra-result-label'),t,4.6)}
}

function rel(el){const base=slot.getBoundingClientRect(),box=el.getBoundingClientRect(),k=base.width/slot.offsetWidth||1;return {left:(box.left-base.left)/k,top:(box.top-base.top)/k,width:box.width/k,height:box.height/k}}
function rgb(c){return `rgb(${c.map(v=>Math.round(v)).join(',')})`}
function mix(a,b,t){return a+(b-a)*t}
function sceneLength(i){return prelude[i]+durations[i]-readyAt[i]}
// Words travel from the input to their wrapped place in the bubble, so the
// hand-off is seamless even when the bubble breaks the line differently.
const morphText=document.createElement('div');morphText.className='ra-morph-text';morphText.setAttribute('aria-hidden','true');slot.append(morphText);
let words=null;
function wordSpans(host,text){host.replaceChildren();return text.split(' ').map((word,n)=>{if(n)host.append(' ');const span=document.createElement('span');span.textContent=word;host.append(span);return span})}
function startMorph(i){
 const text=phrase(i),from=wordSpans(composerText,text).map(rel);
 const probe=q.cloneNode(false);probe.removeAttribute('aria-label');world.append(probe);
 // Measure the words at the bubble's real placed position (place() can push a
 // wide wrapped bubble's left off to one side), so the hand-off has no jump.
 probe.style.left=q.style.left;probe.style.top=q.style.top;probe.style.transform=q.style.transform;
 const to=wordSpans(probe,text).map(rel);probe.remove();
 morphText.replaceChildren();
 words=text.split(' ').map((word,n)=>{const el=document.createElement('span');el.textContent=word;el.style.lineHeight=from[n].height+'px';morphText.append(el);return {el,from:from[n],to:to[n]}});
 composerText.style.visibility='hidden';send.style.transform='';
}
function clearMorph(){if(!words)return;morphText.replaceChildren();morphText.style.clipPath='';composerText.style.visibility='';words=null}
function restComposer(){composer.classList.remove('is-morphing');composer.style.cssText='';slot.style.height='';logo.style.opacity='1';logo.style.transform='';clearMorph()}
function render(){
 const sceneT=elapsed/1000,i=current;
 root.style.setProperty('--ra-progress',clamp(sceneT/sceneLength(i)));
 if(sceneT<morphAt[i]){
  world.style.opacity='0';stage.style.opacity='1';stage.style.visibility='visible';restComposer();morphFrom=null;
  const text=phrase(i);
  const count=reduced.matches?text.length:Math.floor(text.length*clamp((sceneT-.18)/(typeEnd[i]-.18)));
  const shown=text.slice(0,count);
  if(composerText.textContent!==shown)composerText.textContent=shown;
  const press=clamp((sceneT-pressAt[i])/.14);
  send.style.transform=`scale(${1-.12*Math.sin(Math.min(1,press)*Math.PI)})`;
  return;
 }
 if(sceneT<prelude[i]){
  dialogue(readyAt[i],true);
  if(!morphFrom){morphFrom=rel(composer);slot.style.height=morphFrom.height+'px';startMorph(i)}
  const u=clamp((sceneT-morphAt[i])/(prelude[i]-morphAt[i])),e=smooth(u),to=rel(q),scale=to.width/q.offsetWidth;
  // Grow the blue box ahead of the flying words so text never sits outside the fill.
  const eBox=smooth(clamp(u/.55));
  composer.classList.add('is-morphing');
  composer.style.left=lerp(morphFrom.left,to.left,eBox)+'px';
  composer.style.top=lerp(morphFrom.top,to.top,eBox)+'px';
  composer.style.width=lerp(morphFrom.width,to.width,eBox)+'px';
  composer.style.height=lerp(morphFrom.height,to.height,eBox)+'px';
  const radius=lerp(36,24*scale,eBox),corner=lerp(36,6*scale,eBox);
  composer.style.borderRadius=`${radius}px ${radius}px ${corner}px ${radius}px`;
  composer.style.background=rgb([mix(255,48,eBox),mix(255,88,eBox),mix(255,168,eBox)]);
  composer.style.borderColor=`rgba(0,0,0,${.05*(1-eBox)})`;
  composer.style.setProperty('--chrome',1-clamp(u/.35));
  composer.style.overflow='hidden';
  morphText.style.color=rgb([mix(23,255,e),mix(25,255,e),mix(27,255,e)]);
  // Clip flying words to the current blue box (same coords as composer in the slot).
  const box=rel(composer);
  morphText.style.clipPath=`inset(${Math.max(0,box.top)}px ${Math.max(0,slot.offsetWidth-(box.left+box.width))}px ${Math.max(0,slot.offsetHeight-(box.top+box.height))}px ${Math.max(0,box.left)}px)`;
  words.forEach(({el,from,to})=>{el.style.transform=`translate(${lerp(from.left,to.left,e)}px,${lerp(from.top,to.top,e)}px) scale(${lerp(1,to.width/from.width,e)})`});
  logo.style.opacity=String(1-clamp(u/.28));
  logo.style.transform=`translateY(${-36*e}px)`;
  stage.style.opacity='1';stage.style.visibility='visible';
  return;
 }
 morphFrom=null;stage.style.opacity='0';stage.style.visibility='hidden';
 dialogue(sceneT-prelude[i]+readyAt[i],false);
}

tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(Number(tab.dataset.case)));tab.addEventListener('keydown',e=>{let n=i;if(e.key==='ArrowRight')n=(i+1)%3;else if(e.key==='ArrowLeft')n=(i+2)%3;else if(e.key==='Home')n=0;else if(e.key==='End')n=2;else return;e.preventDefault();tabs[n].focus();select(Number(tabs[n].dataset.case))})});
new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting},{threshold:.2}).observe(panel);new ResizeObserver(render).observe($('.ra-motion'));reduced.addEventListener('change',()=>select(current));
function nextCase(){const i=tabs.findIndex(tab=>Number(tab.dataset.case)===current);return Number(tabs[(i+1)%tabs.length].dataset.case)}
function frame(now){const dt=Math.min(80,now-last);last=now;if((window.__raForce||(visible&&!document.hidden))&&!reduced.matches){elapsed+=dt;if(elapsed>sceneLength(current)*1000)select(nextCase());render()}requestAnimationFrame(frame)}
window.addEventListener('rubin:languagechange',()=>select(current));
select(Number(tabs[0].dataset.case));requestAnimationFrame(frame);
})();
