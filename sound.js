export const sources = [
  {name:'鳥鳴',icon:'bird',description:'樹冠間的短笛聲'},
  {name:'蟲鳴',icon:'insect',description:'草叢裡的細密節奏'},
  {name:'溪流',icon:'water',description:'石縫間的潺潺流水'},
  {name:'林風',icon:'wind',description:'風吹過樹葉的沙沙聲'}
];

const locations=[[-3,-1,25],[2,-6,23],[6.4,-17,25],[-4,-27,62]];
const presets=[.33,.20,.50,.36];

function createField(context) {
  const normal=Math.random;
  const noise=context.createBuffer(2,Math.floor(context.sampleRate*8),context.sampleRate);
  for(let channel=0;channel<noise.numberOfChannels;channel++){
    const data=noise.getChannelData(channel);
    const seam=Math.round(context.sampleRate*.035);
    let brown=0;
    for(let i=0;i<data.length;i++){
      const white=normal()*2-1;
      brown=.92*brown+.08*white;
      const fade=Math.min(1,i/seam,(data.length-1-i)/seam);
      data[i]=(white*.55+brown*.45)*fade;
    }
  }
  return noise;
}

export function createSoundscape() {
  let ctx,master,noise,insects,windLfo,active=-1,previewClose,previewTimeout;
  let enabled=false,lastBird=0,lastGlint=0;
  let initialize;
  const buses=[];
  const meterData=new Float32Array(512);
  const timeouts=new Set();

  function filter(type,frequency,q=.7) {
    const node=ctx.createBiquadFilter();
    node.type=type;node.frequency.value=frequency;node.Q.value=q;
    return node;
  }
  function bed(target,type,frequency,q,gain) {
    const loop=ctx.createBufferSource();loop.buffer=noise;loop.loop=true;
    const band=filter(type,frequency,q);
    const level=ctx.createGain();level.gain.value=gain;
    loop.connect(band).connect(level).connect(target);
    loop.start(0,Math.random()*6);
    return {level,band};
  }
  function build() {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)throw Error('Web Audio unavailable');
    ctx=new Audio();
    noise=createField(ctx);
    master=ctx.createGain();master.gain.value=.58;
    const limiter=ctx.createDynamicsCompressor();
    master.connect(limiter).connect(ctx.destination);
    for(let i=0;i<sources.length;i++){
      const pan=ctx.createStereoPanner(),gain=ctx.createGain(),sample=ctx.createGain(),analyser=ctx.createAnalyser();
      gain.gain.value=0;sample.gain.value=0;analyser.fftSize=meterData.length;
      pan.connect(gain).connect(analyser);
      sample.connect(analyser).connect(master);
      buses.push({pan,gain,sample,analyser});
    }
    bed(buses[2].pan,'bandpass',660,.75,.65);
    bed(buses[2].pan,'highpass',1370,.6,.18);
    const windBed=bed(buses[3].pan,'lowpass',660,.85,.39);
    bed(buses[3].pan,'bandpass',1820,1.5,.086);
    windLfo=ctx.createOscillator();windLfo.frequency.value=.18;
    const swell=ctx.createGain();swell.gain.value=.14;
    windLfo.connect(swell).connect(windBed.level.gain);windLfo.start();

    insects=ctx.createOscillator();insects.type='sine';insects.frequency.value=4210;
    const rasp=ctx.createGain();rasp.gain.value=.041;
    const insectLfo=ctx.createOscillator();insectLfo.type='triangle';insectLfo.frequency.value=8.2;
    const pulse=ctx.createGain();pulse.gain.value=.037;
    insectLfo.connect(pulse).connect(rasp.gain);
    insects.connect(rasp).connect(buses[1].pan);
    insects.start();insectLfo.start();
  }
  async function start() {
    initialize??=Promise.resolve().then(build);
    await initialize;
    if(ctx.state!=='running')await ctx.resume();
  }
  function whistle(target,when,frequency,end,duration,strength,shape='sine') {
    const oscillator=ctx.createOscillator(),envelope=ctx.createGain();
    oscillator.type=shape;
    oscillator.frequency.setValueAtTime(frequency,when);
    oscillator.frequency.exponentialRampToValueAtTime(end,when+duration*.72);
    oscillator.frequency.exponentialRampToValueAtTime(end*.92,when+duration);
    envelope.gain.setValueAtTime(.0001,when);
    envelope.gain.exponentialRampToValueAtTime(strength,when+Math.min(.025,duration*.22));
    envelope.gain.exponentialRampToValueAtTime(.0001,when+duration);
    oscillator.connect(envelope).connect(target);
    oscillator.start(when);oscillator.stop(when+duration+.01);
    oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();};
  }
  function birds(target,when,variant) {
    if(variant%2===0) {
      const notes=[1510,2230,1970,2470];
      notes.forEach((pitch,i)=>whistle(target,when+i*.154,pitch,pitch*(i===2?1.18:1.47),.18,.22));
      whistle(target,when+.36,4100,3480,.12,.035);
    } else {
      for(let i=0;i<5;i++)whistle(target,when+i*.078,2850-i*137,2270-i*121,.116,.15);
      whistle(target,when+.56,1520,2110,.24,.16);
    }
  }
  function bugs(target,when){
    for(let i=0;i<17;i++){
      const offset=Math.floor(i/4)*.63+(i%4)*.083;
      whistle(target,when+offset,4570+i%4*38,4440+i%4*32,.072,.066);
      whistle(target,when+offset,2750,2690,.049,.026,'triangle');
    }
  }
  function tap(target,when) {
    const freq=242+Math.random()*135;
    whistle(target,when,freq,freq*.51,.19,.075,'triangle');
  }
  function schedule(callback,delay) {
    const id=setTimeout(()=>{timeouts.delete(id);callback();},delay);
    timeouts.add(id);
  }
  async function toggle(){
    await start();
    enabled=!enabled;
    if(enabled){
      lastBird=0;
    } else {
      for(const {gain} of buses)gain.gain.setTargetAtTime(0,ctx.currentTime,.08);
    }
  }
  function endPreview(callback) {
    clearTimeout(previewTimeout);
    for(const timeout of timeouts)clearTimeout(timeout);
    timeouts.clear();
    if(active>=0)buses[active].sample.gain.setTargetAtTime(0,ctx.currentTime,.06);
    if(previewClose) previewClose();
    previewClose=undefined;
    active=-1;
    callback(-1);
  }
  let previewRequest=0;
  async function preview(index,callback){
    const request=++previewRequest;
    await start();
    if(request!==previewRequest)return;
    const wasActive=active===index;
    endPreview(callback);
    if(wasActive)return;
    active=index;callback(index);
    const sample=buses[index].sample;
    const now=ctx.currentTime;
    sample.gain.setTargetAtTime(.69,now,.07);
    const node=ctx.createGain();
    node.connect(sample);
    previewClose=()=>node.disconnect();
    if(index===0) {
      for(let i=0;i<5;i++)schedule(()=>birds(node,ctx.currentTime+.02,i),i*1280);
    } else if(index===1) {
      for(let i=0;i<3;i++)schedule(()=>bugs(node,ctx.currentTime+.02),i*2180);
    } else {
      const loop=ctx.createBufferSource();
      loop.buffer=noise;loop.loop=true;
      const band=filter(index===2?'bandpass':'lowpass',index===2?785:835,index===2?.65:1.15);
      loop.connect(band).connect(node);loop.start(now);
      const oscillator=ctx.createOscillator(),amount=ctx.createGain();
      oscillator.frequency.value=index===2?.65:.29;amount.gain.value=index===2?85:310;
      oscillator.connect(amount).connect(band.frequency);oscillator.start(now);
      previewClose=()=>{loop.stop();oscillator.stop();node.disconnect();};
    }
    previewTimeout=setTimeout(()=>endPreview(callback),6900);
  }
  const directionVector={x:0,y:0,z:0,setFromMatrixColumn(matrix,index){const e=matrix.elements;this.x=e[index*4];this.y=e[index*4+1];this.z=e[index*4+2];return this;}};
  function update(x,z,camera,wheelOn) {
    if(!ctx||!enabled||buses.length!==sources.length)return;
    const now=ctx.currentTime;
    directionVector.setFromMatrixColumn(camera.matrixWorld,0);
    for(let i=0;i<locations.length;i++){
      const [sx,sz,radius]=locations[i];
      const dx=sx-x,dz=sz-z;
      const distance=Math.hypot(dx,dz);
      const falloff=1/(1+(distance/(radius*.46))**2);
      const pan=(dx*directionVector.x+dz*directionVector.z)/Math.max(4,distance);
      buses[i].pan.pan.setTargetAtTime(pan*.83,now,.17);
      buses[i].gain.gain.setTargetAtTime(presets[i]*(.13+.87*falloff),now,.19);
    }
    if(now>=lastBird){
      birds(buses[0].pan,now+.02,Math.floor(Math.random()*2));
      lastBird=now+2.2+Math.random()*3.1;
    }
    if(wheelOn&&now>=lastGlint){
      tap(buses[2].pan,now+.01);
      lastGlint=now+.61;
    }
  }
  function levels(){
    return sources.map((_,i)=>{
      const analyser=buses[i]?.analyser;
      if(!analyser||(!enabled&&active!==i))return 0;
      analyser.getFloatTimeDomainData(meterData);
      let sum=0;
      for(const sample of meterData)sum+=sample*sample;
      return Math.min(1,Math.sqrt(sum/meterData.length)*9);
    });
  }
  return {toggle,preview,update,levels,get enabled(){return enabled;}};
}
