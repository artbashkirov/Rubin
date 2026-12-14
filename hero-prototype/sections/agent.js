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

const durations=[8.4,7.8,9.0];
function reveal(el,t,start){if(!el)return;const v=ramp(t,start,.5);el.style.opacity=v;el.style.transform=`translateY(${10*(1-v)}px)`}
function dialogue(t,hidden){
 const w=motion.clientWidth,h=motion.clientHeight;
 const count=reduced.matches?letters.length:Math.floor(letters.length*clamp((t-.23)/[.65,.58,1.35][current]));
 if(count!==typed){letters.forEach((letter,i)=>letter.style.visibility=i<count?'visible':'hidden');typed=count}
 const qh=q.offsetHeight,ah=a.offsetHeight,rh=r.offsetHeight;
 const ax=w*.08,ay=qh+28,ry=ay+ah+26,total=ry+rh;
 const fit=Math.min(.94,(h-36)/total),homeX=(w-w*fit)/2;
 const zoom=Math.min(1.85,w*.84/a.offsetWidth);
 const nearX=w*.08-ax*zoom,nearY=h*.43-(ay+ah*.5)*zoom;
 let scale,x,y,answerAt,analysisAt,typingAt,typingEnd;
 // Market: Swap's fast push toward the agent; the outgoing message leaves
 // the viewport spatially and returns on the pullback, without fading away.
 if(current===0){
  const into=glide(t,1.05,.9),out=ramp(t,2.85,.85),opening=.84;
  scale=lerp(lerp(opening,zoom,into),fit,out);
  x=lerp(lerp((w-w*opening)/2,nearX,into),homeX,out);
  y=lerp(lerp(h*.34-qh*opening/2,nearY,into),24,out)-Math.max(0,t-3.7)*2;
  analysisAt=1.08;typingAt=1.55;typingEnd=3.16;answerAt=3.3;
 }
 // Positions: Offramp's flowing transcript, followed by a restrained move
 // toward the two position rows. No repeated status zoom from the market scene.
 else if(current===1){
  const follow=glide(t,1.95,.9),inspect=ramp(t,3.15,.85),returning=ramp(t,5.15,.85);
  const overview=fit,detail=Math.min(1.05,(w-32)/r.offsetWidth);
  scale=lerp(lerp(.92,overview,follow),detail,inspect*(1-returning));
  x=lerp((w-w*.92)/2,homeX,follow);
  x=lerp(x,(w-r.offsetWidth*detail)/2-ax*detail,inspect*(1-returning));
  y=lerp(h*.24,20,follow);
  y=lerp(y,h*.49-(ry+rh*.5)*detail,inspect*(1-returning))-t*1.3;
  analysisAt=.85;typingAt=1.2;typingEnd=2.1;answerAt=2.2;
 }
 // Order: Automate's command-first composition, a closer calculation shot,
 // then an Onramp-style dedicated receipt shot rather than another overview.
 else{
  const into=glide(t,1.8,.9),out=ramp(t,3.25,.78),receipt=ramp(t,4.45,.85);
  const commandScale=Math.min(1.06,w*.88/q.offsetWidth),receiptScale=Math.min(1.04,(w-32)/r.offsetWidth);
  const startX=(w-q.offsetWidth*commandScale)/2-(w*.92-q.offsetWidth)*commandScale;
  scale=lerp(lerp(commandScale,zoom,into),fit,out);
  x=lerp(lerp(startX,nearX,into),homeX,out);
  y=lerp(lerp(h*.36-qh*commandScale/2,nearY,into),24,out);
  scale=lerp(scale,receiptScale,receipt);
  x=lerp(x,(w-r.offsetWidth*receiptScale)/2-ax*receiptScale,receipt);
  y=lerp(y,h*.5-(ry+rh*.5)*receiptScale,receipt)-Math.max(0,t-5.3)*1.5;
  analysisAt=1.85;typingAt=2.2;typingEnd=3.55;answerAt=3.65;
 }
 const end=durations[current];
 world.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;
 world.style.opacity=hidden?0:1-ramp(t,end-.55,.5);
 place(q,w*.92-q.offsetWidth,0,ramp(t,.15,.48));
 place(a,ax,ay,ramp(t,analysisAt,.55));
 place(typing,ax,ay+ah+18,ramp(t,typingAt,.4)*(1-ramp(t,typingEnd,.25)));
 place(r,ax,ry,ramp(t,answerAt,.6));
 // Content resolves in meaningful order, rather than one static card popping in.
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
 const to=wordSpans(probe,text).map(rel);probe.remove();
 morphText.replaceChildren();
 words=text.split(' ').map((word,n)=>{const el=document.createElement('span');el.textContent=word;el.style.lineHeight=from[n].height+'px';morphText.append(el);return {el,from:from[n],to:to[n]}});
 composerText.style.visibility='hidden';send.style.transform='';
}
function clearMorph(){if(!words)return;morphText.replaceChildren();composerText.style.visibility='';words=null}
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
  composer.classList.add('is-morphing');
  composer.style.left=lerp(morphFrom.left,to.left,e)+'px';
  composer.style.top=lerp(morphFrom.top,to.top,e)+'px';
  composer.style.width=lerp(morphFrom.width,to.width,e)+'px';
  composer.style.height=lerp(morphFrom.height,to.height,e)+'px';
  const radius=lerp(36,24*scale,e),corner=lerp(36,6*scale,e);
  composer.style.borderRadius=`${radius}px ${radius}px ${corner}px ${radius}px`;
  composer.style.background=rgb([mix(255,48,e),mix(255,88,e),mix(255,168,e)]);
  composer.style.borderColor=`rgba(0,0,0,${.05*(1-e)})`;
  composer.style.setProperty('--chrome',1-clamp(u/.35));
  morphText.style.color=rgb([mix(23,255,e),mix(25,255,e),mix(27,255,e)]);
  words.forEach(({el,from,to})=>{el.style.transform=`translate(${lerp(from.left,to.left,e)}px,${lerp(from.top,to.top,e)}px) scale(${lerp(1,to.width/from.width,e)})`});
  logo.style.opacity=String(1-clamp(u/.3));
  logo.style.transform=`translateY(${-10*e}px)`;
  stage.style.opacity='1';stage.style.visibility='visible';
  return;
 }
 morphFrom=null;stage.style.opacity='0';stage.style.visibility='hidden';
 dialogue(sceneT-prelude[i]+readyAt[i],false);
}

tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(Number(tab.dataset.case)));tab.addEventListener('keydown',e=>{let n=i;if(e.key==='ArrowRight')n=(i+1)%3;else if(e.key==='ArrowLeft')n=(i+2)%3;else if(e.key==='Home')n=0;else if(e.key==='End')n=2;else return;e.preventDefault();tabs[n].focus();select(Number(tabs[n].dataset.case))})});
new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting},{threshold:.2}).observe(panel);new ResizeObserver(render).observe($('.ra-motion'));reduced.addEventListener('change',()=>select(current));
function nextCase(){const i=tabs.findIndex(tab=>Number(tab.dataset.case)===current);return Number(tabs[(i+1)%tabs.length].dataset.case)}
function frame(now){const dt=Math.min(80,now-last);last=now;if(visible&&!document.hidden&&!reduced.matches){elapsed+=dt;if(elapsed>sceneLength(current)*1000)select(nextCase());render()}requestAnimationFrame(frame)}
window.addEventListener('rubin:languagechange',()=>select(current));
select(Number(tabs[0].dataset.case));requestAnimationFrame(frame);
})();
