import {Capacitor,registerPlugin} from '@capacitor/core';
const native=Capacitor.isNativePlatform(),display=registerPlugin('GameDisplay');
let enabled=false,landscape=true;try{landscape=localStorage.getItem('homecraft-game-landscape')!=='0'}catch{}
export function preferLandscape(){return landscape}
export function setLandscape(v){landscape=!!v;try{localStorage.setItem('homecraft-game-landscape',landscape?'1':'0')}catch{}if(enabled)setGameDisplay(true)}
export function safeInsets(raw={}){return Object.fromEntries(['top','right','bottom','left'].map(k=>[k,Math.min(240,Math.max(0,Number.isFinite(raw[k])?Math.ceil(raw[k]):0))]))}
// Use the smaller actual viewport, never add keyboard and browser reductions together.
export function viewportMetrics({layoutHeight,visualHeight,scale=1,imeOverlap=0,keyboard=false}={}){
 const h=Number.isFinite(layoutHeight)&&layoutHeight>0?layoutHeight:1;
 const visual=Number.isFinite(visualHeight)&&visualHeight>0&&Math.abs(scale-1)<.02?Math.min(h,visualHeight):h;
 const ime=keyboard&&Number.isFinite(imeOverlap)?Math.max(0,Math.min(h-1,imeOverlap)):0;
 const height=Math.max(1,Math.floor(Math.min(visual,h-ime)));
 return {height,keyboard:!!keyboard||h-height>120};
}
let rawInsets={},initialized=false,raf=0;
// Ordinary orientation changes must not freeze a stale pixel height from visualViewport.
export function viewportStyle(metrics,{editable=false,nativeKeyboard=false,offsetTop=0,scale=1}={}){
 const keyboard=!!nativeKeyboard||(editable&&metrics.keyboard);
 return {height:keyboard?metrics.height+'px':'100dvh',keyboard,top:keyboard&&Math.abs(scale-1)<.02&&Number.isFinite(offsetTop)?Math.max(0,Math.floor(offsetTop))+'px':'0px'};
}
function updateViewport(){const vv=window.visualViewport,active=document.activeElement,editable=!!active?.matches('textarea,[contenteditable="true"],input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=button]):not([type=submit]):not([type=file])'),metrics=viewportMetrics({layoutHeight:window.innerHeight,visualHeight:vv?.height,scale:vv?.scale??1,imeOverlap:rawInsets.imeOverlap,keyboard:rawInsets.keyboard});const style=viewportStyle(metrics,{editable,nativeKeyboard:!!rawInsets.keyboard,offsetTop:vv?.offsetTop,scale:vv?.scale??1}),root=document.documentElement;root.style.setProperty('--hc-viewport-height',style.height);root.classList.toggle('hc-keyboard-open',style.keyboard);root.style.setProperty('--hc-visible-top',style.top);}
function schedule(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;updateViewport()})}
function apply(raw){rawInsets=raw||{};const s=safeInsets(rawInsets);for(const [k,v] of Object.entries(s))document.documentElement.style.setProperty('--hc-native-'+k,v+'px');schedule()}
export function initGameDisplay(){if(initialized)return;initialized=true;updateViewport();window.addEventListener('resize',updateViewport);window.visualViewport?.addEventListener('resize',updateViewport);window.visualViewport?.addEventListener('scroll',schedule);document.addEventListener('focusin',schedule);document.addEventListener('focusout',schedule);if(!native)return;display.addListener('insetsChanged',apply).catch(console.warn);const sync=()=>display.insets().then(apply).catch(()=>{});window.addEventListener('resize',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});sync()}
export function setGameDisplay(active){enabled=!!active;document.documentElement.classList.toggle('hc-game-active',enabled);if(native)display.setGameMode({active:enabled,landscape}).then(apply).catch(console.warn)}
