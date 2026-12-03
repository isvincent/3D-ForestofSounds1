import './style.css';
import { stops, trailX } from './trail.js';
import { setupPwa } from './pwa.js';
import { createSoundscape, sources } from './sound.js';

const shapes = {
  tree:'<path d="m12 2 5 7h-2l5 6h-5l5 5H4l5-5H4l5-6H7zM12 20v2"/>',
  sound:'<path d="M11 5 6 9H3v6h3l5 4V5zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute:'<path d="M11 5 6 9H3v6h3l5 4V5zM16 9l5 6m0-6-5 6"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  reset:'<path d="M3 10V4m0 0h6M3 4l4 4a8 8 0 1 1-2 8"/>',
  map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  arrow:'<path d="m9 5 7 7-7 7"/>',
  up:'<path d="m5 15 7-7 7 7"/>',
  down:'<path d="m5 9 7 7 7-7"/>',
  pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  wave:'<path d="M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4"/>',
  bird:'<path d="M4 17h9a6 6 0 0 0 6-6V8l3-2h-4a4 4 0 0 0-7 2v2l-7 7zm7 0-2 4m5-4 1 4M4 17H2"/>',
  insect:'<path d="M9 7a3 3 0 0 1 6 0M9 4 7 2m8 2 2-2M4 9l3 2m-3 7 3-2m13-7-3 2m3 7-3-2M12 8v13"/><ellipse cx="12" cy="14" rx="5" ry="7"/>',
  water:'<path d="M3 7c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 13c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 19c3 0 3-2 6-2s3 2 6 2 3-2 6-2"/>',
  wind:'<path d="M3 8h12a2.5 2.5 0 1 0-2.5-2.5M3 12h17a2 2 0 1 1-2 2m-15 2h9a2.5 2.5 0 1 1-2.5 2.5"/>',
  install:'<path d="M12 3v12m-4-4 4 4 4-4M5 15v5h14v-5"/>',
  play:'<path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  pause:'<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  expand:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  shrink:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[name]+'</svg>';
const app = document.querySelector('#app');
app.innerHTML = `
<header class="topbar"><div class="top-inner">
  <a class="brand" href="./" aria-label="林間拾聲首頁"><span class="brand-icon">${icon('tree')}</span><span>林間拾聲<small>Forest Sound Trail</small></span></a>
  <span class="top-location">${icon('compass')} 森林聲景步道</span>
  <div class="top-actions"><button id="install" class="audio-btn install-btn" aria-label="安裝應用程式" hidden>${icon('install')}<span>安裝</span></button><button id="audio" class="audio-btn" aria-pressed="false">${icon('sound')}<span>開啟環境聲</span></button></div>
</div></header>
<main>
  <section class="intro" aria-labelledby="title">
    <div class="eyebrow"><span></span> 互動 3D 聲景</div>
    <h1 id="title">森林小徑</h1>
    <p>沿著小徑慢慢走，聽鳥鳴穿過樹冠、溪水流過石間。</p>
    <div class="intro-mark"><span>聆聽地點</span><strong>4 處</strong></div>
  </section>
  <div class="workspace">
    <section class="viewport" aria-label="互動 3D 森林">
      <div id="world" aria-label="森林場景" tabindex="0"></div>
      <div id="loading" class="loading">正在載入森林場景…</div>
      <div class="view-label"><span></span> <span id="view-label">森林入口</span></div>
      <div class="view-tools">
        <button id="home" title="回到全景" aria-label="回到全景">${icon('reset')}</button>
        <button id="zoom-in" title="放大" aria-label="放大">${icon('plus')}</button>
        <button id="zoom-out" title="縮小" aria-label="縮小">${icon('minus')}</button>
        <button id="fullscreen" title="全螢幕" aria-label="全螢幕檢視" aria-pressed="false">${icon('expand')}</button>
      </div>
      <div id="hotspots"></div>
      <div class="view-foot">
        <p class="desktop-hint">拖曳旋轉 <b>·</b> 滾輪縮放 <b>·</b> W A S D 或方向鍵移動</p>
        <p class="touch-hint">單指旋轉 <b>·</b> 雙指縮放</p>
        <div class="walk-controls"><button data-walk="-1" aria-label="沿步道前進" title="沿步道前進">${icon('up')}</button><button data-walk="1" aria-label="沿步道後退" title="沿步道後退">${icon('down')}</button></div>
      </div>
      <section id="interaction" class="interaction" aria-label="場景互動" hidden></section>
    </section>
    <aside class="sidebar" aria-label="步道資訊">
      <section class="side-panel map-panel">
        <div class="panel-heading"><span class="panel-icon">${icon('map')}</span><h2>步道地圖</h2><span class="panel-sub">四處探索</span></div>
        <div class="mini-map" aria-hidden="true">
          <svg viewBox="0 0 280 123" preserveAspectRatio="none">
            <defs><pattern id="map-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M 16 0 L 0 0 0 16" fill="none" stroke="#cfdac6" stroke-width=".65"/></pattern></defs>
            <rect width="280" height="123" fill="url(#map-grid)"/>
            <g fill="none" stroke="#c6d3bd" opacity=".9"><path d="M-20 95C42 94 34 35 98 21S160 34 226 9M-10 114C54 104 47 51 103 33s64 13 132-17M5 122c56-14 43-61 108-78s68 12 133-22M26 128c51-26 48-55 103-66s69 5 148-31M110 134c28-30 61-31 95-34s63-18 81-42M148 133c28-19 67-20 97-34s35-23 48-30"/></g>
            <path d="M105 128c25-33 75-22 97-52s-4-43 30-80" fill="none" stroke="#a9c8c6" stroke-width="10" opacity=".85"/>
            <path d="M49 100C70 87 101 100 119 83S102 68 129 62s45 15 62 0 25-29 46-36" fill="none" stroke="#4b7651" stroke-width="2.2" stroke-dasharray="4 4" stroke-linecap="round"/>
            <g fill="#f2f5eb" stroke="#56805a" stroke-width="2"><circle cx="49" cy="100" r="4"/><circle cx="119" cy="83" r="4"/><circle cx="191" cy="61" r="4"/><circle cx="237" cy="26" r="4"/></g>
            <circle id="map-ring" cx="49" cy="100" r="8" fill="#4b7651" opacity=".22"/><circle id="map-dot" cx="49" cy="100" r="4.5" fill="#2a6844" stroke="#f5f8ef" stroke-width="1.4"/>
          </svg><span class="north">↑ <b>北</b></span>
        </div>
        <div id="stop-list" class="stop-list">${stops.map((stop,index)=>`<button class="stop" data-stop="${index}"><span class="stop-index">0${index+1}</span><span>${stop.name}</span>${icon('arrow')}</button>`).join('')}</div>
      </section>
      <section class="side-panel levels">
        <div class="panel-heading"><span class="panel-icon">${icon('wave')}</span><h2>聲景儀表</h2><span id="audio-status" class="status"><i></i> 靜音</span></div>
        ${sources.map((source,index)=>`<div class="meter-row"><span>${icon(source.icon)}${source.name}</span><div class="meter" aria-hidden="true">${'<i></i>'.repeat(16)}</div><output id="meter-${index}" aria-label="${source.name}音量">0%</output></div>`).join('')}
      </section>
    </aside>
  </div>
  <section class="library" aria-labelledby="sound-title">
    <div class="section-heading"><span class="panel-icon">${icon('wave')}</span><h2 id="sound-title">森林聲音圖鑑</h2><span>選擇一種聲音試聽</span></div>
    <div class="sound-grid">${sources.map((source,index)=>`<button data-preview="${index}" class="sound-card ${source.icon}" aria-pressed="false"><span class="sound-icon">${icon(source.icon)}</span><span class="sound-copy"><strong>${source.name}</strong><small>${source.description}</small></span><span class="play-icon">${icon('play')}</span></button>`).join('')}</div>
  </section>
</main>
<footer><div>${icon('tree')} 林間拾聲 <span>Forest Sound Trail</span></div></footer>
<div id="toast" class="toast" role="status" aria-live="polite" hidden></div>
`;

const toast=document.querySelector('#toast');
let toastTimer;
function notify(message,actionLabel,onAction) {
  clearTimeout(toastTimer);
  toast.hidden=false;
  toast.innerHTML='<span></span>';
  toast.firstChild.textContent=message;
  if(actionLabel){
    const button=document.createElement('button');
    button.type='button';button.textContent=actionLabel;
    button.addEventListener('click',()=>{toast.hidden=true;onAction();});
    toast.append(button);
  } else {
    toastTimer=setTimeout(()=>{toast.hidden=true;},4200);
  }
}
setupPwa(document.querySelector('#install'),notify);
const world = document.querySelector('#world');
const loading = document.querySelector('#loading');
const panel = document.querySelector('#interaction');
const audioButton = document.querySelector('#audio');
const previewButtons = [...document.querySelectorAll('[data-preview]')];
const meters = [...document.querySelectorAll('.meter')].map(meter => [...meter.children]);
const meterOutputs = [...document.querySelectorAll('.meter-row output')];
const viewLabel = document.querySelector('#view-label');
const mapDots = [document.querySelector('#map-dot'),document.querySelector('#map-ring')];
const stopButtons = [...document.querySelectorAll('[data-stop]')];
const mapPositions = [[49,100],[119,83],[191,61],[237,26]];
const sound = createSoundscape();
let forest;
let currentStop = -1;
let action = '';
let activePreview = -1;
let lastUpdate = 0;
const meterState = sources.map(()=>-1);

function updateSound() {
  const audible = sound.enabled;
  audioButton.innerHTML = icon(audible ? 'sound' : 'mute') + '<span>'+(audible ? '關閉環境聲' : '開啟環境聲')+'</span>';
  audioButton.setAttribute('aria-pressed', audible);
  const status = document.querySelector('#audio-status');
  status.innerHTML = '<i></i> '+(audible || activePreview >= 0 ? '播放中' : '靜音');
  status.classList.toggle('playing', audible || activePreview >= 0);
  previewButtons.forEach((button,index)=>{
    button.setAttribute('aria-pressed', index===activePreview);
    button.querySelector('.play-icon').innerHTML = icon(index===activePreview ? 'pause' : 'play');
  });
}

function reportAudioError() {
  const status = document.querySelector('#audio-status');
  status.textContent = '音訊無法啟用';
}

audioButton.addEventListener('click', async ()=>{
  try { await sound.toggle(); updateSound(); } catch { reportAudioError(); }
});
previewButtons.forEach((button,index)=>button.addEventListener('click', async ()=>{
  try {
    await sound.preview(index, value=>{ activePreview=value; updateSound(); });
  } catch { reportAudioError(); }
}));

const interactions = {
  ranger: { title:'巡林員', text:'沿著步道往前走，到溪谷時水聲會逐漸靠近。停在林冠下，還會聽見高處交替傳來的鳥鳴。', button:'向巡林員打招呼' },
  wheel: { title:'溪畔水車', text:'溪水推動木輪。拉動控制桿，可以啟動或停住水車。', button:'啟動水車' },
  station: { title:'森林感測站', text:'觀景台上的顯示器會呈現目前位置的聲景強度。', button:'開啟顯示器' }
};
function showInteraction(key) {
  action=key;
  const item=interactions[key];
  const label=key==='wheel' && forest.wheelOn ? '停止水車' : key==='station' && forest.stationOn ? '關閉顯示器' : item.button;
  panel.hidden=false;
  panel.innerHTML=`<button class="panel-close" aria-label="關閉互動">${icon('close')}</button><h3>${item.title}</h3><p>${item.text}</p><button class="interact-action">${label}</button>`;
  panel.querySelector('.panel-close').onclick=()=>{panel.hidden=true;};
  panel.querySelector('.interact-action').onclick=()=>{
    forest.interact(action);
    showInteraction(action);
    if(action==='ranger') panel.querySelector('p').textContent='你好！在林中稍微停留一會兒，鳥鳴、蟲聲和風的節奏就會慢慢浮現。';

  };
}

function positionChanged(x,z,time,camera) {
  sound.update(x,z,camera,forest?.wheelOn);
  if(time-lastUpdate<90) return;
  lastUpdate=time;
  const index=stops.reduce((closest, stop, i)=>Math.abs(stop.z-z)<Math.abs(stops[closest].z-z)?i:closest,0);
  if(index!==currentStop) {
    currentStop=index;
    viewLabel.textContent=stops[index].name;
    stopButtons.forEach((button,i)=>i===index?button.setAttribute('aria-current','location'):button.removeAttribute('aria-current'));
  }
  const next=stops.findIndex(stop=>z>=stop.z);
  const low=next<0?3:Math.max(0,next-1);
  const high=Math.min(low+1,3);
  const ratio=high===low?0:Math.max(0,Math.min(1,(z-stops[low].z)/(stops[high].z-stops[low].z)));
  for (const dot of mapDots) {
    dot.setAttribute('cx',mapPositions[low][0]+(mapPositions[high][0]-mapPositions[low][0])*ratio);
    dot.setAttribute('cy',mapPositions[low][1]+(mapPositions[high][1]-mapPositions[low][1])*ratio);
  }
  const levels=sound.levels();
  forest?.setLevels(levels);
  levels.forEach((level,i)=>{
    const percent=Math.round(Math.min(1,level)*100);
    if(percent===meterState[i]) return; // 數值未變就不觸碰 DOM
    meterState[i]=percent;
    meterOutputs[i].value=percent+'%';
    const lit=Math.round(percent/100*16);
    meters[i].forEach((bar,j)=>bar.classList.toggle('lit',j<lit));
  });
}

// ── 全螢幕：優先使用 Fullscreen API，不支援時（如 iPhone Safari）改用 CSS 模擬 ──
const viewport=document.querySelector('.viewport');
const fullscreenButton=document.querySelector('#fullscreen');
const nativeFullscreen=Boolean(viewport.requestFullscreen||viewport.webkitRequestFullscreen);
function fullscreenState() {
  const active=Boolean(document.fullscreenElement||document.webkitFullscreenElement||viewport.classList.contains('pseudo-fullscreen'));
  fullscreenButton.setAttribute('aria-pressed',active);
  fullscreenButton.innerHTML=icon(active?'shrink':'expand');
  fullscreenButton.title=active?'離開全螢幕':'全螢幕';
  document.documentElement.classList.toggle('lock-scroll',viewport.classList.contains('pseudo-fullscreen'));
  requestAnimationFrame(()=>forest?.resize());
}
fullscreenButton.addEventListener('click',async ()=>{
  const native=document.fullscreenElement||document.webkitFullscreenElement;
  if(native){ await (document.exitFullscreen||document.webkitExitFullscreen).call(document); return; }
  if(viewport.classList.contains('pseudo-fullscreen')){ viewport.classList.remove('pseudo-fullscreen'); fullscreenState(); return; }
  try {
    if(!nativeFullscreen) throw Error('unsupported');
    const request=(viewport.requestFullscreen||viewport.webkitRequestFullscreen).call(viewport,{navigationUI:'hide'});
    // 部分內嵌瀏覽器不會回應請求：600ms 內未進入全螢幕就改用 CSS 模擬
    await Promise.race([request,new Promise((_,reject)=>setTimeout(reject,600))]);
    if(!(document.fullscreenElement||document.webkitFullscreenElement)) throw Error('fullscreen denied');
  } catch {
    if(document.fullscreenElement||document.webkitFullscreenElement) return;
    viewport.classList.add('pseudo-fullscreen');
    fullscreenState();
  }
});
document.addEventListener('fullscreenchange',fullscreenState);
document.addEventListener('webkitfullscreenchange',fullscreenState);
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape') return;
  if(!panel.hidden){ panel.hidden=true; return; }
  if(viewport.classList.contains('pseudo-fullscreen')){ viewport.classList.remove('pseudo-fullscreen'); fullscreenState(); }
});

world.addEventListener('forest:contextlost',()=>{
  loading.hidden=false;
  loading.textContent='圖形資源暫時中斷，正在嘗試恢復…';
});
world.addEventListener('forest:contextrestored',()=>{ loading.hidden=true; });

async function startForest() {
try {
  // 先確認 WebGL 2，避免在不支援的裝置下載 3D 模組
  const probe=document.createElement('canvas').getContext('webgl2');
  if(!probe) throw Error('WebGL 2 unavailable');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const { createForest } = await import('./forest.js');
  forest=createForest(world,document.querySelector('#hotspots'),showInteraction,positionChanged);
  loading.hidden=true;
  const worldAction=(selector,callback)=>document.querySelector(selector).addEventListener('click',()=>{panel.hidden=true;callback();});
  worldAction('#home',()=>forest.reset());
  worldAction('#zoom-in',()=>forest.zoom(.78));
  worldAction('#zoom-out',()=>forest.zoom(1.28));
  stopButtons.forEach((button,i)=>button.addEventListener('click',()=>{panel.hidden=true;forest.travel(stops[i].x??trailX(stops[i].z),stops[i].z,true);}));
  document.querySelectorAll('[data-walk]').forEach(button=>{
    const direction=Number(button.dataset.walk);
    let repeating, delay;
    const clear=()=>{clearTimeout(delay);clearInterval(repeating);};
    button.addEventListener('pointerdown',event=>{
      if(event.button!==0) return;
      button.setPointerCapture(event.pointerId);
      delay=setTimeout(()=>{forest.step(direction);repeating=setInterval(()=>forest.step(direction),125);},260);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type,clear);
    button.addEventListener('click',()=>forest.step(direction));
  });
  // PWA 捷徑：?stop=1~4 直接前往對應地點
  const requested=Number(new URLSearchParams(location.search).get('stop'))-1;
  if(stops[requested]) forest.travel(stops[requested].x??trailX(stops[requested].z),stops[requested].z,true);
} catch(error) {
  console.error(error);
  loading.textContent='目前瀏覽器無法載入 3D 場景。請使用支援 WebGL 2 的瀏覽器，或在下方試聽森林聲音。';
  document.querySelectorAll('.view-tools button, .walk-controls button, .stop').forEach(button=>button.disabled=true);
}
}
startForest();
