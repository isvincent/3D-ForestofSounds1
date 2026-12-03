import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { trailX } from './trail.js';

const streamX = z => 6.4+.9*Math.cos((z+14)*.23);
const hill = (x,z) => .17*Math.sin(z*.27)+.15*Math.cos(x*.4+z*.13)+Math.min(1.8,Math.max(0,Math.abs(x)-8)*.067)*(.7+.6*Math.sin(x*.29-z*.11));
const groundY = (x,z) => {
  const d=Math.abs(x-streamX(z));
  const channel=T.MathUtils.smoothstep(1-d/2,0,1);
  return hill(x,z)-channel*.92;
};
const wood=0x64503a;
const v = (x,y,z) => new T.Vector3(x,y,z);
let seed=3012;
function rnd() {
  seed=(1664525*seed+1013904223)>>>0;
  return seed/4294967296;
}
function range(min,max){return min+(max-min)*rnd();}

function groundTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#858276';ctx.fillRect(0,0,256,256);
  for(let i=0;i<20000;i++){
    const tone=Math.round(range(93,200));
    ctx.fillStyle='rgba('+tone+','+tone+','+Math.round(tone*.9)+',.46)';
    const size=range(.5,4);
    ctx.fillRect(range(0,256),range(0,256),size,size*.65);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.anisotropy=4;
  return texture;
}

function mesh(parent,geometry,material,x,y,z) {
  const result=new T.Mesh(geometry,material);
  result.position.set(x,y,z);
  result.castShadow=true;result.receiveShadow=true;
  parent.add(result);
  return result;
}

function instances(scene,geometry,records,options={}) {
  const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.95,...options}),records.length);
  const item=new T.Object3D();
  records.forEach(([x,y,z,sx,sy,sz,rx,ry,rz,color],i)=>{
    item.position.set(x,y,z);item.scale.set(sx,sy,sz);item.rotation.set(rx,ry,rz);item.updateMatrix();
    mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,new T.Color(color));
  });
  mesh.castShadow=true;mesh.receiveShadow=true;
  scene.add(mesh);
  return mesh;
}

function terrain(scene,compact) {
  const geometry=new T.PlaneGeometry(130,172,compact?142:210,compact?165:245).rotateX(-Math.PI/2).translate(0,0,-34);
  const position=geometry.attributes.position;
  const uv=geometry.attributes.uv;
  const colors=[];
  const dirt=new T.Color(),loam=new T.Color(),color=new T.Color();
  const moss=new T.Color(0x647142), sand=new T.Color(0xaa9672), bank=new T.Color(0x576153);
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    position.setY(i,groundY(x,z));
    uv.setXY(i,x*.75,z*.75);
    const edge=Math.abs(x-trailX(z))+.22*Math.sin(z*2.2+x*4)+range(-.15,.15);
    const noise=.54+.22*Math.sin(x*.9+Math.sin(z*.8))+.19*Math.cos(x*.42-z*.84)+range(-.17,.17);
    loam.set(0x2a3c23).lerp(moss,T.MathUtils.clamp(noise,0,1));
    dirt.set(0x91856b).lerp(sand,rnd());
    color.copy(dirt).lerp(loam,T.MathUtils.smoothstep(edge,1.02,2.3));
    if(Math.abs(x-streamX(z))<1.9) color.lerp(bank,.45);
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const land=mesh(scene,geometry,new T.MeshStandardMaterial({vertexColors:true,map:groundTexture(),roughness:1}),0,0,0);
  land.castShadow=false;
}

function barkTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#b9a68d';
  ctx.fillRect(0,0,128,256);
  for(let i=0;i<260;i++){
    const x=range(0,128),y=range(-80,255);
    ctx.strokeStyle=rnd()<.59?'#4b3a2a63':'#e8dec65f';
    ctx.lineWidth=range(.65,3.6);
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(x+range(-5,5),y+28,x+range(-5,5),y+61,x+range(-7,7),y+range(64,160));
    ctx.stroke();
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(2,2);
  return texture;
}

function forestPlants(scene,compact) {
  const trunks=[], canopy=[], shrubs=[], pebbles=[], blades=[], branches=[], flowers=[];
  const leaves=[0x405633,0x4a6439,0x51693c,0x647747,0x354f37,0x6e7f48,0x435b32];
  const bark=[0x493d31,0x4c4336,0x605244,0x544836,0x6a5a43];
  const choose=items=>items[Math.floor(rnd()*items.length)];
  function tree(x,z,scale=1) {
    const y=groundY(x,z), height=range(7,16)*scale, radius=range(.17,.43)*scale;
    const trunkColor=choose(bark);
    trunks.push([x,y+height*.45,z,radius,height*.93,radius,range(-.025,.025),rnd()*7,range(-.03,.03),trunkColor]);
    for(let b=0;b<4;b++){
      const a=range(0,6.28), span=range(1.75,3.5)*scale, yBase=y+height*range(.47,.77);
      const start=v(x,yBase,z),end=v(x+Math.cos(a)*span,yBase+span*.76,z+Math.sin(a)*span);
      const model=new T.Quaternion().setFromUnitVectors(v(0,1,0),end.clone().sub(start).normalize());
      const euler=new T.Euler().setFromQuaternion(model);
      const mid=start.clone().lerp(end,.5);
      branches.push([mid.x,mid.y,mid.z,radius*.43,start.distanceTo(end),radius*.43,euler.x,euler.y,euler.z,trunkColor]);
      canopy.push([end.x,end.y+.7,end.z,span*range(.8,1.26),span*range(.42,.68),span*range(.7,1.1),range(-.3,.3),rnd()*7,range(-.22,.22),choose(leaves)]);
      if(b<2) canopy.push([end.x+range(-.8,.8),end.y+1.6,end.z+range(-.9,.9),span*.83,span*.52,span*.77,.2,rnd()*7,0,choose(leaves)]);
    }
    canopy.push([x,y+height*.94,z,height*.23,height*.15,height*.22,0,rnd()*7,.16,choose(leaves)]);
  }
  for(let i=0;i<(compact?240:360);i++){
    const x=range(-55,55),z=range(-102,46);
    if(Math.abs(x-trailX(z))>3.3 && Math.abs(x-streamX(z))>2.2 && !(z<-13&&z>-24&&x>2&&x<12) && !(z<-27&&z>-37&&x<-2&&x>-9)) tree(x,z);
  }
  for(const [x,z,s] of [[-5.7,16,1.38],[4.4,15,1.15],[-2.8,6.8,.95],[-7.7,3,1.1],[4.5,1.4,1.18],[-4.9,-6,1.1],[3.4,-8,.86],[-6.9,-14,1.1],[2.8,-22,.95],[12,-8,1.2],[-9,13,1.25],[11,19,1.3]])tree(x,z,s);
  for(let i=0;i<(compact?3200:4900);i++){
    const z=range(-67,39), x=range(-31,33),y=groundY(x,z);
    const path=Math.abs(x-trailX(z)), channel=Math.abs(x-streamX(z));
    if(channel<1.21) continue;
    if(path<1.37){
      if(rnd()<.31) pebbles.push([x,y+.012,z,range(.048,.17),range(.025,.064),range(.07,.2),0,rnd()*7,0,choose([0x817961,0x9a8a70,0x7b785f])]);
      continue;
    }
    if(z<-17&&z>-22&&x>6&&x<11 || z<-28&&z>-34&&x<-3&&x>-8) continue;
    const size=range(.12,.54);
    blades.push([x,y+.17,z,size,range(.33,.78),size,0,rnd()*7,0,choose(leaves)]);
    if(path<6 && rnd()<.13 && channel>2.16) {
      const s=range(.17,.75);
      shrubs.push([x,y+s*.35,z,s*1.5,s*.76,s,0,rnd()*7,0,choose(leaves)]);
    }
    if(path<3.2 && rnd()<.12) flowers.push([x,y+.32,z,.045,.05,.045,0,0,0,choose([0xdad5a6,0xe0c478,0xaea8b6])]);
    if(channel<2.5 && rnd()<.47 || rnd()<.045) {
      const size=range(.09,.64);
      pebbles.push([x,y+.045,z,size,size*range(.37,.7),size*range(.75,1.28),rnd(),rnd()*7,rnd(),choose([0x656b61,0x7e8172,0x546456,0x8f8a75])]);
    }
  }
  const grass=new T.BufferGeometry();
  const grassPoints=[];
  for(let i=0;i<7;i++){
    const a=i*2.4;
    const x=Math.cos(a),z=Math.sin(a);
    grassPoints.push(x*.1,0,z*.1, x*.34-z*.15,.30,z*.34+x*.15, x*.7,range(.43,.9),z*.7, x*.1,0,z*.1, x*.34+z*.15,.24,z*.34-x*.15, x*.7,range(.43,.9),z*.7);
  }
  grass.setAttribute('position',new T.Float32BufferAttribute(grassPoints,3));grass.computeVertexNormals();
  instances(scene,new T.CylinderGeometry(.48,1,1,12),trunks,{map:barkTexture()});
  instances(scene,new T.CylinderGeometry(.32,1,1,6),branches);
  instances(scene,new T.IcosahedronGeometry(1,compact?1:2),canopy,{flatShading:true});
  instances(scene,new T.IcosahedronGeometry(1,1),shrubs,{flatShading:true});
  instances(scene,new T.IcosahedronGeometry(1,0),pebbles,{flatShading:true});
  instances(scene,grass,blades,{side:T.DoubleSide}).castShadow=false;
  instances(scene,new T.IcosahedronGeometry(1,0),flowers).castShadow=false;
}

function waterTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#62918b';ctx.fillRect(0,0,256,256);
  for(let i=0;i<1250;i++){
    const x=range(0,255),z=range(0,255);
    ctx.strokeStyle=rnd()<.32?'#eff4cf42':'#285d6342';
    ctx.lineWidth=range(.4,2.3);ctx.beginPath();ctx.moveTo(x,z);
    ctx.quadraticCurveTo(x+range(2,12),z+range(-2,2),x+range(5,26),z+range(-2,2));ctx.stroke();
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(1,17);
  return texture;
}

function creek(scene) {
  const ribbon=new T.PlaneGeometry(1,1,8,170);
  const pos=ribbon.attributes.position;
  for(let i=0;i<pos.count;i++){
    const z=pos.getY(i)*126-25, x=streamX(z)+pos.getX(i)*(2.28+.3*Math.sin(z*.32));
    pos.setXYZ(i,x,hill(streamX(z),z)-.48,z);
  }
  ribbon.computeVertexNormals();
  const texture=waterTexture();
  const material=new T.MeshStandardMaterial({map:texture,roughness:.38,metalness:.22,side:T.DoubleSide,color:0xc0dacf});
  mesh(scene,ribbon,material,0,0,0).castShadow=false;
  return texture;
}

// 共用材質與幾何體快取：相同顏色／尺寸只建立一次，減少 GPU 記憶體與 draw 準備成本
const mats=new Map();
function mat(color) {
  if(!mats.has(color)) mats.set(color,new T.MeshStandardMaterial({color,roughness:.83}));
  return mats.get(color);
}
const geometries=new Map();
function shared(key,create) {
  if(!geometries.has(key)) geometries.set(key,create());
  return geometries.get(key);
}
const unitBox=new T.BoxGeometry(1,1,1);
function box(parent,x,y,z,w,h,d,color){
  const object=mesh(parent,unitBox,mat(color),x,y,z);
  object.scale.set(w,h,d);return object;
}
function cyl(parent,x,y,z,rt,rb,h,color,segments=10){
  const geometry=shared('c'+rt+'/'+rb+'/'+h+'/'+segments,()=>new T.CylinderGeometry(rt,rb,h,segments));
  return mesh(parent,geometry,mat(color),x,y,z);
}
const unitBall=new T.SphereGeometry(1,14,10);
function ball(parent,x,y,z,r,color){
  const object=mesh(parent,unitBall,mat(color),x,y,z);
  object.scale.setScalar(r);return object;
}
function labelTexture(width,height){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return [canvas.getContext('2d'),texture];
}
function sign(scene,x,z,heading,sub) {
  const y=groundY(x,z);
  const frame=new T.Group();
  scene.add(frame);frame.position.set(x,y,z);
  box(frame,-.7,.94,0,.11,1.88,.14,wood);box(frame,.7,.94,0,.11,1.88,.14,wood);
  box(frame,0,1.53,0,1.78,.59,.13,0x514533);
  const [ctx,texture]=labelTexture(512,160);
  ctx.fillStyle='#e0d8b9';ctx.fillRect(0,0,512,160);
  ctx.strokeStyle='#7a8464';ctx.lineWidth=3;ctx.strokeRect(12,11,488,138);
  ctx.textAlign='center';ctx.fillStyle='#263f2c';ctx.font='bold 57px "Microsoft JhengHei", sans-serif';
  ctx.fillText(heading,256,79);ctx.font='25px Arial';ctx.fillText(sub,256,123);
  const face=mesh(frame,new T.PlaneGeometry(1.69,.51),new T.MeshStandardMaterial({map:texture,roughness:.85}),0,1.53,.071);
  face.castShadow=false;
  return frame;
}

function buildings(scene) {
  const z=-17,x=streamX(z)+3.35;
  const mill=new T.Group();mill.position.set(x,groundY(x,z),z);scene.add(mill);
  box(mill,0,.18,0,3.8,.36,3.3,0x6b7061);
  box(mill,0,1.37,0,3.51,2.14,3.04,0x755544);
  for(let i=0;i<12;i++) {
    const y=.38+i*.182;
    box(mill,0,y,1.54,3.57,.151,.08,i%2?0x8a6850:0x937154);
    box(mill,-1.77,y,0,.08,.151,3.08,i%2?0x8a6850:0x937154);
  }
  const roofShape=new T.Shape().moveTo(-2.12,2.38).lineTo(0,3.68).lineTo(2.12,2.38).closePath();
  mesh(mill,new T.ExtrudeGeometry(roofShape,{depth:3.65,bevelEnabled:false}),mat(0x4e4735),0,0,-1.82);
  for(const side of [-1,1]){
    for(let i=0;i<14;i++){
      const slat=box(mill,side*(.078+i*.155),3.69-i*.097,0,.19,.1,3.76,i%2?0x4b5747:0x56614e);
      slat.rotation.z=-side*.55;
    }
  }
  box(mill,-.55,1.09,1.6,.67,1.49,.1,0x403c2d);
  ball(mill,-.36,1.04,1.67,.043,0xc9ad70);
  box(mill,.74,1.65,1.59,.85,.68,.11,0x493f2d);
  box(mill,.74,1.65,1.66,.67,.51,.035,0xbfa96b);
  box(mill,.74,1.65,1.69,.046,.54,.04,wood);
  const wheel=new T.Group();wheel.position.set(-3.02,.62,.63);mill.add(wheel);
  const wheelRadius=1.16;
  for(const lx of [-.22,.22]){
    const ring=mesh(wheel,new T.TorusGeometry(wheelRadius,.064,8,36),mat(0x584132),lx,0,0);
    ring.rotation.y=Math.PI*.5;
  }
  const hub=cyl(wheel,0,0,0,.17,.17,.68,0x49392e);hub.rotation.z=Math.PI/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const beam=box(wheel,0,Math.cos(a)*.56,Math.sin(a)*.56,.1,1.06,.09,0x76543a);
    beam.rotation.x=a;
    const paddle=box(wheel,0,Math.cos(a)*1.12,Math.sin(a)*1.12,.57,.23,.11,0x8d6243);
    paddle.rotation.x=a;
  }
  const lever=box(mill,-1.12,.74,1.82,.07,.82,.08,0x403b31);lever.rotation.x=.45;
  ball(lever,0,.53,0,.10,0xb58a51).scale.multiply(v(1.4,1,1));
  for(let i=0;i<19;i++){
    const bx=streamX(-13)+2.55-i*.29;
    box(scene,bx,.39+Math.sin(i/18*Math.PI)*.20,-13,.275,.11,1.66,i%2?0x7e6448:0x907553);
  }
  for(const side of [-1,1]){
    for(const dx of [-2.43,0,2.43])box(scene,streamX(-13)+dx,.77,-13+side*.82,.11,.83,.12,wood);
    box(scene,streamX(-13),1.18,-13+side*.82,5.14,.11,.13,wood);
  }

  const deck=new T.Group();deck.position.set(-5.2,groundY(-5.2,-31),-31);scene.add(deck);
  for(let i=0;i<17;i++)box(deck,-2.4+i*.30,.68,0,.287,.12,3.65,i%2?0x886c4e:0x997d58);
  for(const xx of [-2.42,2.42])for(const zz of [-1.74,1.74])box(deck,xx,.51,zz,.22,1.03,.22,wood);
  for(const zz of [-1.7,1.7]) {
    for(let i=0;i<6;i++)box(deck,-2.35+i*.94,1.1,zz,.10,.83,.10,wood);
    box(deck,0,1.52,zz,4.87,.09,.11,0x7c6248);
  }
  const monitor=new T.Group();monitor.position.set(.23,1.6,-.78);deck.add(monitor);
  box(monitor,0,-.46,0,.14,1,.18,0x49574b);
  box(monitor,0,0,0,.92,.58,.18,0x31473d);
  const [ctx,texture]=labelTexture(256,140);
  mesh(monitor,new T.PlaneGeometry(.81,.47),new T.MeshBasicMaterial({map:texture}),0,0,.094);
  function screen(isOn,levels=[0,0,0,0]) {
    ctx.fillStyle=isOn?'#17382d':'#182b26';ctx.fillRect(0,0,256,140);
    ctx.fillStyle=isOn?'#cfedac':'#769382';ctx.font='bold 24px sans-serif';
    ctx.fillText(isOn?'森林感測站':'待機',14,32);
    if(isOn) {
      const labels=['鳥','蟲','水','風'];
      ctx.font='17px sans-serif';
      levels.forEach((level,i)=>{
        const y=43+i*22;
        ctx.fillStyle='#cfedac';
        ctx.fillText(labels[i],14,y+13);
        ctx.fillText(Math.round(level*100)+'%',197,y+13);
        ctx.fillStyle='#355847';
        ctx.fillRect(40,y+3,145,11);
        ctx.fillStyle='#8dc670';
        ctx.fillRect(40,y+3,145*level,11);
      });
    }
   texture.needsUpdate=true;
  }
  screen(false);
  return {wheel,lever,screen,wheelPosition:v(x-3.02,mill.position.y+2.0,z+.63),stationPosition:v(-4.97,deck.position.y+2.18,-31.78)};
}
 
function rangerModel(scene){
  const z=10.1,x=trailX(z)+2.5;
  const person=new T.Group();person.position.set(x,groundY(x,z),z);person.rotation.y=-.32;scene.add(person);
  const skin=0xbd8d65,jacket=0x64765a,pants=0x414d41;
  for(const dx of [-.13,.13]){
    cyl(person,dx,.43,0,.096,.082,.68,pants);
    box(person,dx,.103,.054,.165,.16,.29,0x413b31);
  }
  const torso=cyl(person,0,1.025,0,.25,.22,.57,jacket);torso.scale.z=.68;
  box(person,0,.77,0,.41,.083,.3,0x514836);
  box(person,.008,.773,.161,.098,.061,.025,0xa89965);
  box(person,0,1.055,-.155,.39,.47,.18,0x7e7354);
  ball(person,0,1.479,0,.151,skin).scale.multiply(v(1,1.13,.95));
  for(const side of [-1,1]){
    ball(person,side*.143,1.485,0,.035,skin);
    ball(person,side*.054,1.512,.135,.016,0x3c3026);
  }
  ball(person,0,1.47,.146,.031,skin);
  cyl(person,0,1.618,0,.138,.179,.128,0x6d6347);
  cyl(person,0,1.58,0,.244,.241,.034,0x806f4e).scale.z=.84;
  const arms=[];
  for(const side of [-1,1]){
    const arm=new T.Group();arm.position.set(side*.238,1.21,0);arm.rotation.z=side*.13;person.add(arm);
    cyl(arm,0,-.175,0,.076,.071,.32,jacket);
    cyl(arm,0,-.415,.015,.071,.058,.22,jacket);
    ball(arm,0,-.557,.026,.061,skin);arms.push(arm);
  }
  return {person,arm:arms[1],position:v(x,person.position.y+1.94,z)};
}

function atmosphere(scene,compact) {
  scene.fog=new T.FogExp2(0x9dab7c,.032);
  const sky=new T.Mesh(new T.SphereGeometry(105,24,14),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;
      void main(){
        vec3 d=normalize(p);
        float a=pow(max(dot(d,normalize(vec3(-.36,.29,-.85))),0.),12.);
        float b=smoothstep(-.06,.65,d.y);
        vec3 c=mix(vec3(.61,.67,.49),vec3(.51,.65,.65),b);
        c=mix(c,vec3(.98,.89,.64),a*.85);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  scene.add(new T.HemisphereLight(0xe4eccb,0x8c9a72,2.2));
  const sun=new T.DirectionalLight(0xffe1a4,2.4);
  sun.position.set(-24,27,8);
  sun.target.position.set(0,0,-8);
  sun.castShadow=true;const shadowSize=compact?1024:2048;
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:34,bottom:-34,near:.5,far:72});
  sun.shadow.bias=-.00035;sun.shadow.normalBias=.027;
  scene.add(sun,sun.target);

  const positions=[];
  for(let i=0;i<160;i++)positions.push(range(-15,15),range(.3,5),range(-47,21));
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const motes=new T.Points(geometry,new T.PointsMaterial({size:.04,color:0xffe1a4,transparent:true,opacity:.52,depthWrite:false}));
  scene.add(motes);
  return motes;
}

/**
 * 建立互動 3D 森林。
 * 效能策略：
 *  - 依裝置（觸控／小螢幕／低記憶體）選擇幾何細節、陰影解析度與像素比上限
 *  - 自適應像素比：持續偵測幀時間，過慢時自動降低解析度，順暢時再回升
 *  - 閒置降幀：無操作 2.5 秒後降為約 30 FPS；場景離開視窗或分頁隱藏時暫停
 *  - 靜態物件關閉 matrixAutoUpdate；陰影只在物體移動時更新；熱點只在改變時寫入 DOM
 */
export function createForest(element,hotspotLayer,onInteract,onPosition){
  seed=3012;
  const scene=new T.Scene();
  const compact=matchMedia('(pointer: coarse), (max-width: 760px)').matches;
  const lowMemory=(navigator.deviceMemory??8)<=4||(navigator.hardwareConcurrency??8)<=4;
  const renderer=new T.WebGLRenderer({antialias:!compact,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
  renderer.domElement.setAttribute('aria-hidden','true');
  element.append(renderer.domElement);
  const camera=new T.PerspectiveCamera(55,1,.13,180);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.11;
  controls.enablePan=false;
  controls.minDistance=2.05;controls.maxDistance=24;
  controls.minPolarAngle=.18;controls.maxPolarAngle=Math.PI*.53;

  terrain(scene,compact);
  forestPlants(scene,compact);
  const water=creek(scene);
  const objects=buildings(scene);
  const ranger=rangerModel(scene);
  sign(scene,trailX(13)-2.45,12,'森林小徑','FOREST SOUND TRAIL');
  sign(scene,trailX(-2)-2.3,-2,'鳥鳴林地','BIRDSONG GROVE');
  const motes=atmosphere(scene,compact||lowMemory);

  // 靜態物件只計算一次矩陣，之後每幀略過
  const animated=new Set([motes,objects.lever]);
  objects.wheel.traverse(object=>animated.add(object));
  ranger.arm.traverse(object=>animated.add(object));
  scene.traverse(object=>{
    if(animated.has(object))return;
    object.updateMatrix();object.matrixAutoUpdate=false;
  });
  scene.updateMatrixWorld(true);

  const hotspots=[
    ['ranger','巡林員',ranger.position],
    ['wheel','水車控制',objects.wheelPosition],
    ['station','感測站',objects.stationPosition]
  ].map(([key,label,position])=>{
    const button=document.createElement('button');
    button.className='hotspot';
    button.type='button';
    button.innerHTML='<span></span>'+label;
    button.hidden=true;
    button.addEventListener('click',()=>onInteract(key));
    hotspotLayer.append(button);
    return {button,position,shown:false,left:-1,top:-1};
  });
  const startZ=14,startX=trailX(startZ);
  const initialOffset=v(-.55,2.8,6.2);
  let x=startX,z=startZ,dest=null,wheelOn=false,stationOn=false,wavingUntil=0;
  let screenTime=-1,last=0,lastShadow=0,lastActive=0,levels=[0,0,0,0];
  let visible=true,dragging=false,contextLost=false;
  let width=0,height=0;
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});
  observer.observe(element);
  const pressed=new Set();
  const keys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const forward=v(0,0,0),right=v(0,0,0),move=v(0,0,0),target=v(0,0,0),project=v(0,0,0);

  // ── 自適應像素比 ──
  const maxRatio=Math.min(window.devicePixelRatio||1,compact?1.5:2);
  const minRatio=Math.min(.75,maxRatio);
  let ratio=Math.min(maxRatio,compact||lowMemory?1.15:1.6);
  let sampleTime=0,sampleFrames=0,sampleStart=0;

  function wake(){lastActive=performance.now();}
  controls.addEventListener('start',()=>{dragging=true;wake();});
  controls.addEventListener('end',()=>{dragging=false;wake();});

  function moveTarget(nextX,nextZ) {
    x=nextX;z=nextZ;
    target.set(x,Math.max(groundY(x,z),hill(x,z)-.25)+1.9,z);
    camera.position.add(move.copy(target).sub(controls.target));
    controls.target.copy(target);
  }
  function reset() {
    dest=null;
    moveTarget(startX,startZ);
    camera.position.copy(controls.target).add(initialOffset);
    controls.update();wake();
  }
  function applySize(){
    renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);
  }
  function resize(){
    const w=element.clientWidth,h=element.clientHeight;
    if(!w||!h||(w===width&&h===height))return;
    width=w;height=h;
    camera.aspect=width/height;
    // 直式畫面加寬視角，避免左右被裁切太多
    camera.fov=camera.aspect<.8?66:camera.aspect<1.12?61:55;
    camera.updateProjectionMatrix();
    applySize();wake();
  }
  function adapt(delta,interval){
    // 只在全速模式量測，避免把刻意降幀誤判為效能不足
    if(interval>0||delta>250||!delta)return;
    sampleTime+=delta;sampleFrames++;
    if(!sampleStart)sampleStart=performance.now();
    if(sampleFrames<45)return;
    const average=sampleTime/sampleFrames;
    sampleTime=0;sampleFrames=0;
    let next=ratio;
    if(average>30)next=Math.max(minRatio,ratio*.82);
    else if(average<15&&performance.now()-sampleStart>4000)next=Math.min(maxRatio,ratio+.1);
    if(Math.abs(next-ratio)>.02){ratio=next;applySize();sampleStart=performance.now();}
  }
  function travel(qx,qz,faceForward=false){
    if(faceForward){camera.position.copy(controls.target).add(initialOffset);controls.update();}
    const endZ=T.MathUtils.clamp(qz,-39,23);
    dest={x:T.MathUtils.clamp(qx,trailX(endZ)-6,trailX(endZ)+8),z:endZ};
    wake();
  }
  function step(dir) {
    const nextZ=(dest?.z??z)+dir*2.35;
    travel(trailX(nextZ),nextZ);
  }
  reset();
  resize();
  new ResizeObserver(resize).observe(element);
  renderer.domElement.addEventListener('pointerdown',()=>element.focus({preventScroll:true}));
  renderer.domElement.addEventListener('wheel',wake,{passive:true});
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();contextLost=true;
    renderer.setAnimationLoop(null);
    element.dispatchEvent(new CustomEvent('forest:contextlost',{bubbles:true}));
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    contextLost=false;renderer.shadowMap.needsUpdate=true;last=0;
    renderer.setAnimationLoop(frame);
    element.dispatchEvent(new CustomEvent('forest:contextrestored',{bubbles:true}));
  });
  window.addEventListener('keydown',event=>{
    const key=event.key.toLowerCase();
    if(!keys.has(key)||event.altKey||event.ctrlKey||event.metaKey||event.target?.closest('button,a,input,textarea,select,[contenteditable]'))return;
    event.preventDefault();pressed.add(key);dest=null;wake();
  });
  window.addEventListener('keyup',event=>pressed.delete(event.key.toLowerCase()));
  window.addEventListener('blur',()=>pressed.clear());
  const held=(a,b)=>Number(pressed.has(a)||pressed.has(b));

  function placeHotspots(){
    for(const spot of hotspots){
      const {button,position}=spot;
      project.copy(position).project(camera);
      const show=project.z>-1&&project.z<1&&Math.abs(project.x)<.94&&Math.abs(project.y)<.88&&camera.position.distanceTo(position)<24;
      if(show!==spot.shown){spot.shown=show;button.hidden=!show;}
      if(!show)continue;
      const left=Math.round((project.x*.5+.5)*width),top=Math.round((-project.y*.5+.5)*height);
      if(left!==spot.left||top!==spot.top){
        spot.left=left;spot.top=top;
        button.style.transform=`translate3d(${left}px,${top}px,0) translate(-50%,-50%)`;
      }
    }
  }

  function frame(time) {
    if(contextLost)return;
    if(!visible&&!pressed.size&&!dest){
      if(time-last>=100){last=time;onPosition(x,z,time,camera);}
      return;
    }
    const busy=pressed.size||dest||dragging||time<wavingUntil||time-lastActive<2500;
    // 互動中：桌機全速、行動裝置約 33 FPS；閒置：約 30 FPS 以節省電量
    const interval=busy?(compact?30:0):32;
    const delta=last?time-last:0;
    if(interval&&delta&&delta<interval)return;
    adapt(delta,interval);
    const seconds=time/1000;
    const dt=Math.min(.085,delta/1000);
    last=time;
    if(pressed.size){
      camera.getWorldDirection(forward);forward.y=0;forward.normalize();
      right.set(-forward.z,0,forward.x);
      const north=held('w','arrowup')-held('s','arrowdown');
      const east=held('d','arrowright')-held('a','arrowleft');
      const dz=(forward.z*north+right.z*east)*dt*4.55;
      const dx=(forward.x*north+right.x*east)*dt*4.55;
      const nextZ=T.MathUtils.clamp(z+dz,-39,23);
      moveTarget(T.MathUtils.clamp(x+dx,trailX(nextZ)-6,trailX(nextZ)+8),nextZ);
    } else if(dest) {
      const gap=Math.hypot(dest.x-x,dest.z-z);
      if(gap<.055||reduced){moveTarget(dest.x,dest.z);dest=null;}
      else {
        const progress=Math.min(1,dt*(gap>5?8:5)/gap);
        const nextZ=T.MathUtils.lerp(z,dest.z,progress);
        const nextX=Math.abs(dest.z-z)>4?T.MathUtils.lerp(x,trailX(nextZ),dt*5):T.MathUtils.lerp(x,dest.x,progress);
        moveTarget(nextX,nextZ);
      }
    }
    if(!reduced) {
      water.offset.y=(seconds*.22)%1;
      motes.position.x=Math.sin(seconds*.32)*.75;
      motes.position.y=Math.cos(seconds*.4)*.12;
    }
    if(wheelOn) objects.wheel.rotation.x+=dt*1.28;
    const waving=time<wavingUntil;
    if(waving||ranger.arm.rotation.z!==.13) {
      ranger.arm.rotation.z=waving?1.97+Math.sin(seconds*11)*.32:.13;
    }
    if((wheelOn||waving||time-wavingUntil<200)&&time-lastShadow>(compact?130:80)){
      renderer.shadowMap.needsUpdate=true;
      lastShadow=time;
    }
    if(stationOn&&time-screenTime>100){objects.screen(true,levels);screenTime=time;}
    controls.update();
    camera.position.y=Math.max(camera.position.y,groundY(camera.position.x,camera.position.z)+.38);
    camera.updateMatrixWorld();
    placeHotspots();
    renderer.render(scene,camera);
    onPosition(x,z,time,camera);
  }
  document.addEventListener('visibilitychange',()=>{
    last=0;
    if(document.hidden)pressed.clear();
    if(!contextLost)renderer.setAnimationLoop(document.hidden?null:frame);
  });
  renderer.setAnimationLoop(frame);
  return {
    reset,travel,step,resize,
    setLevels(values){levels=values;},
    zoom(scale){
      const direction=camera.position.clone().sub(controls.target);
      direction.setLength(T.MathUtils.clamp(direction.length()*scale,controls.minDistance,controls.maxDistance));
      camera.position.copy(controls.target).add(direction);
      controls.update();wake();
    },
    get wheelOn(){return wheelOn;},
    get stationOn(){return stationOn;},
    get pixelRatio(){return ratio;},
    interact(id){
      wake();
      if(id==='ranger') wavingUntil=performance.now()+2100;
      if(id==='wheel'){wheelOn=!wheelOn;objects.lever.rotation.x=wheelOn?-.5:.45;renderer.shadowMap.needsUpdate=true;}
      if(id==='station'){stationOn=!stationOn;objects.screen(stationOn,levels);}
    }
  };
}
