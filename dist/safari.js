'use strict';

const trailLength = 870;
const maxSpeed = 32;
const spottingSpeed = 7;
const wildlife = [
  { name:'Spotted deer', kind:'deer', z:145, side:-1, scale:.96, tone:'#a56a3e', position:'Creek crossing' },
  { name:'Indian elephants', kind:'elephant', z:307, side:1, scale:2.18, tone:'#646964', position:'Watering hole' },
  { name:'Indian gaur', kind:'gaur', z:442, side:-1, scale:1.55, tone:'#553d33', position:'Banyan clearing' },
  { name:'Indian peafowl', kind:'peafowl', z:520, side:1, scale:.64, tone:'#17655b', position:'Fern bank' },
  { name:'Bengal tiger', kind:'tiger', z:655, side:1, scale:1.19, tone:'#c27a39', position:'Rocky ridge' },
  { name:'Asiatic lion', kind:'lion', z:790, side:-1, scale:1.24, tone:'#ae8a55', position:'Teak woodland' },
];
const scenes = [
  {from:0,name:'Forest trail'}, {from:100,name:'Creek crossing'}, {from:250,name:'Watering hole'},
  {from:388,name:'Banyan clearing'}, {from:475,name:'Fern bank'}, {from:590,name:'Rocky ridge'}, {from:720,name:'Teak woodland'},
];
const canvas = document.getElementById('trail-view');
const ctx = canvas.getContext('2d');
let lane = 0;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
let W,H,horizon,focal;
const curve=z=>3.5*Math.sin(z*.020)+1.7*Math.sin(z*.037);
const rng=n=>{ const v=Math.sin(n*941.719)*43758.5453; return v-Math.floor(v); };
function project(x,y,z){
  const dz=z-distance;
  const k=focal/Math.max(.65,dz);
  return [W*.5+(x+curve(z)-curve(distance)-lane)*k-look*W*.29,horizon+(1.52-y)*k,k];
}
function path(points,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();}
function blob(x,y,rx,ry,fill,angle=0){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),angle,0,Math.PI*2);ctx.fill();}
function stroke(points,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.stroke();}
const plants=Array.from({length:500},(_,i)=>({z:i*1.87+1.4,side:i%2?1:-1,x:3.5+rng(i+3)*12,h:2+rng(i+17)*9,r:rng(i+83),s:rng(i+22)}));
function animalPose(animal){
  const dz=animal.z-distance;
  const p=clamp(animal.progress??0,0,1);
  const smooth=p*p*(3-2*p);
  const x=animal.side*(5.6-11.2*smooth);
  const glance=speed<.15 && dz>1 && dz<32 && p>.13 && p<.87 && Math.sin((animal.elapsed??0)*1.2)>-.15;
  return {dz,x,p,glance};
}
function wildlifeDrawing(a, pose){
  const [x,y,k]=project(pose.x,0,a.z);
  if(x<-k*5||x>W+k*5)return;
  const scale=k*a.scale;
  const phase=(a.elapsed??0)*(a.kind==='elephant'?4.2:7.8);
  const moving=pose.p>0&&pose.p<1, stride=moving?.20:0;
  const d=-a.side, h=a.kind==='peafowl'?.58:a.kind==='elephant'?1.12:1.0;
  const eyes=pose.glance;
  const body=a.tone; const dark={elephant:'#3c4742',deer:'#573a2b',gaur:'#392a25',peafowl:'#123d37',tiger:'#6b3c24',lion:'#60452d'}[a.kind];
  const paws=a.kind==='peafowl'?2:4;
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  blob(.06,.04,1.09,.18,'#07100cb0');
  ctx.scale(d,1);
  for(let n=0;n<paws;n++){
    const side=n%2?1:-1, off=n<2?0:.12;
    const hip=side*.46+off, sway=Math.sin(phase+(n===0||n===3?0:Math.PI))*stride;
    const leg=a.kind==='elephant'?.15:a.kind==='gaur'?.105:.068;
    stroke([[hip,-h*.68],[hip+sway*.38,-h*.33],[hip+sway,0]],n<2?dark:body,leg);
    if(a.kind!=='peafowl')stroke([[hip+sway-.04,-.025],[hip+sway+.09,-.025]],a.kind==='gaur'?'#d3b9a0':dark,leg*.6);
  }
  const paint=ctx.createLinearGradient(0,-h*1.2,0,-h*.45);
  paint.addColorStop(0,body);paint.addColorStop(.7,body);paint.addColorStop(1,dark);
  blob(0,-h*.81,a.kind==='elephant'?.84:.73,h*.36,paint);
  if(a.kind==='tiger')for(let j=0;j<5;j++){const t=-.55+j*.24;stroke([[t,-h*1.10],[t+.06,-h*.89],[t-.026,-h*.73]],'#352b22',.052);}
  if(a.kind==='deer')for(let j=0;j<10;j++)blob(-.56+rng(j+277)*1.08,-.71-rng(j+148)*.3,.023,.019,'#ecdfad');
  if(a.kind==='peafowl')for(let j=0;j<6;j++){blob(-.57-j*.085,-h*.92-j*.035,.31,.056,j%2?'#264a35':'#4a6650',-.24);}
  else stroke([[-.61,-h*.94],[-.87,-h*.79],[-1.00,-h*(.61+Math.sin(phase*.5)*.12)]],dark,a.kind==='lion'?.07:.047);
  const head=a.kind==='elephant'?.73:a.kind==='peafowl'?.52:.61;
  const neck=a.kind==='peafowl'?-1.14:a.kind==='elephant'?-1.19:a.kind==='deer'?-1.54:-1.14;
  stroke([[.43,-h*.82],[head,neck]],body,a.kind==='peafowl'?.15:.32);
  if(a.kind==='lion')blob(head,neck,.31,.37,'#755037');
  const cx=head+(eyes?-.085:.06);
  blob(cx,neck,eyes?.23:.27,a.kind==='elephant'?.26:.20,body);
  if(a.kind==='elephant'){
    blob(cx-.14,neck+.045,.21,.27,'#565e57',-.31);
    const dx=eyes?-.12:.17;
    stroke([[cx+dx,neck+.15],[cx+dx+.035,neck+.36],[cx+dx+.10,neck+.57+Math.sin(phase*.65)*.035]],body,.135);
    stroke([[cx+.14,neck+.11],[cx+.30,neck+.20]],'#d9ccac',.036);
  }else{
    blob(cx-.13,neck-.15,.088,.12,dark,-.28);
    if(eyes)blob(cx+.13,neck-.15,.088,.12,dark,.28);
    if(a.kind==='gaur'){stroke([[cx-.15,neck-.14],[cx-.28,neck-.31]],'#e0c7a2',.049);stroke([[cx+.1,neck-.17],[cx+.24,neck-.32]],'#e0c7a2',.049);}
    if(a.kind==='deer')for(const s of [-1,1])stroke([[cx+s*.10,neck-.15],[cx+s*.24,neck-.40],[cx+s*.22,neck-.56]],'#ad987c',.029);
    blob(cx+(eyes?0:.18),neck+.06,.115,.088,a.kind==='tiger'?'#eedcbb':dark);
    if(a.kind==='peafowl')path([[cx+.18,neck-.035],[cx+.38,neck],[cx+.18,neck+.045]],'#e8cea0');
  }
  for(const eye of eyes?[-.08,.08]:[.107]){blob(cx+eye,neck-.026,.026,.026,'#e3b677');blob(cx+eye,neck-.025,.013,.016,'#121613');}
  ctx.restore();
}
function drawTrail(){
  const rect=canvas.getBoundingClientRect(); if(!rect.width||!rect.height)return;
  const pixel=Math.min(1.75,window.devicePixelRatio||1);
  const ww=Math.round(rect.width*pixel),hh=Math.round(rect.height*pixel);
  if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;}
  W=rect.width;H=rect.height;focal=Math.min(W*.87,H*1.05);horizon=H*.39;
  ctx.setTransform(pixel,0,0,pixel,0,0);
  const sky=ctx.createLinearGradient(0,0,0,H*.74);sky.addColorStop(0,'#172d2b');sky.addColorStop(.57,'#99a892');sky.addColorStop(.58,'#506352');sky.addColorStop(1,'#152b21');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  for(let z=Math.floor(distance+105);z>distance+.8;z--){
    const l=project(-2.65,0,z),r=project(2.65,0,z),nl=project(-2.65,0,z-1),nr=project(2.65,0,z-1);
    path([[0,l[1]],[W,r[1]],[W,nr[1]+1],[0,nl[1]+1]],z%4<2?'#344631':'#394a34');
    path([l.slice(0,2),r.slice(0,2),[nr[0],nr[1]+1],[nl[0],nl[1]+1]],z%5<2?'#6c5b47':'#70604b');
    for(const track of [-.86,.86]){
      const a=project(track-.12,.003,z),b=project(track+.12,.003,z),c=project(track+.13,.003,z-1),d=project(track-.13,.003,z-1);
      path([a.slice(0,2),b.slice(0,2),[c[0],c[1]+1],[d[0],d[1]+1]],'#463d33');
    }
    if(z%7===0){const [x,y,k]=project(rng(z)*3.2-1.6,0,z);blob(x,y,k*.31,k*.053,'#8390879c',.03);}
  }
  const visible=plants.filter(p=>p.z>distance+1&&p.z<distance+98).map(p=>({...p,type:'plant'}));
  const active=wildlife.filter(a=>a.z>distance+1&&a.z<distance+61);
  for(const a of active)visible.push({...a,type:'animal'});
  for(const p of visible.sort((a,b)=>b.z-a.z)){
    if(p.type==='animal'){wildlifeDrawing(p,animalPose(p));continue;}
    const [x,y,k]=project(p.x*p.side,0,p.z),[tx,ty]=project(p.x*p.side+(p.r-.5)*1.3,p.h,p.z);
    if(x<-k*4||x>W+k*4)continue;
    const haze=clamp((p.z-distance)/125,.04,.78);
    ctx.globalAlpha=1-haze*.66;
    stroke([[x,y],[x+(tx-x)*.42,(y+ty)*.54],[tx,ty]],p.r>.52?'#2a3429':'#3a4534',k*(.12+p.s*.23));
    for(let n=0;n<5;n++){const side=n%2?1:-1;const yy=ty+(y-ty)*n*.091;const xx=tx+side*k*(.42+p.r*1.35);
      stroke([[tx,yy+k*.42],[xx,yy-k*.16]],'#303e2d',k*.085);
      blob(xx,yy-k*.19,k*(.8+p.s),k*(.30+p.r*.35),['#284c37','#33553b','#3c5d43','#203e2f','#4a6849'][n],(p.r-.5)*.5);
    }
    if(p.s>.52)for(let n=1;n<6;n++)stroke([[x,y],[x+k*(n-3)*.27,y-k*(.35+rng(n+p.z)*.46)]],'#6b7950',k*.045);
    ctx.globalAlpha=1;
  }
  const hood=ctx.createLinearGradient(0,H*.84,0,H);hood.addColorStop(0,'#495749');hood.addColorStop(1,'#191f1b');
  path([[W*.17,H],[W*.31,H*.912],[W*.69,H*.912],[W*.83,H]],hood);
  stroke([[W*.31,H*.912],[W*.69,H*.912]],'#808e7d',2);
  const shade=ctx.createRadialGradient(W*.5,H*.45,H*.26,W*.5,H*.45,Math.hypot(W,H)*.56);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#06140eba');ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
}
const sightingCount = wildlife.length;

const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(element => [element.id, element]));
const keyActions = new Map([
  ['KeyW', 'drive'], ['ArrowUp', 'drive'], ['KeyS', 'brake'], ['ArrowDown', 'brake'], ['Space', 'brake'],
  ['KeyA', 'left'], ['ArrowLeft', 'left'], ['KeyD', 'right'], ['ArrowRight', 'right'],
]);
const held = new Map();
const sightings = new Set();
const touchButtons = document.querySelectorAll('[data-drive]');
let distance = 0;
let speed = 0;
let steer = 0;
let look = 0;
let lastFrame = null;
let animation = null;
let mode = 'intro';
let activeScene = null;
let activeWildlife = null;
let wasParked = null;
function clearControls() {
  held.clear();
  for (const button of touchButtons) button.classList.remove('is-held');
}

function showScene(scene) {
  if (scene===activeScene) return;
  activeScene=scene;
  ui.sector.textContent=scene.name;
}
function render() {
  const scene = scenes.findLast(section => distance >= section.from);
  showScene(scene);
  drawTrail();
  ui.speed.textContent = Math.ceil(speed);
  ui.distance.textContent = `${Math.floor(distance)} / ${trailLength} m`;
  ui['route-progress'].value = distance;

  const present=wildlife.filter(a=>a.z-distance>2&&a.z-distance<34);
  const nearby=present.find(a=>{const pose=animalPose(a);return pose.p>.03&&pose.p<.98&&Math.abs(pose.x-(look*5+lane))<8;})??null;
  const parked=speed<.15;
  const hint=present.length ? (parked ? 'Watch the animal cross. Use A/D to look.' : 'Wildlife crossing ahead · Brake here') :
      (parked ? 'Look left or right, or drive on.' : 'Watch the trail ahead.');
  if (ui['camera-hint'].textContent !== hint) ui['camera-hint'].textContent = hint;
  if (parked !== wasParked) {
    wasParked = parked;
    for (const button of touchButtons) {
      const direction = button.dataset.drive;
      if (direction === 'left' || direction === 'right') {
        button.setAttribute('aria-label', `${parked ? 'Look' : 'Steer'} ${direction}`);
      }
    }
  }
  if (nearby !== activeWildlife) {
    activeWildlife = nearby;
    ui.encounter.hidden = !nearby;
    if (nearby) {
      ui['encounter-title'].textContent = nearby.name;
      ui['encounter-location'].textContent = nearby.position;
      ui.announcement.textContent = `${nearby.name}. ${nearby.position}.`;
    }
  }
  if (!nearby) return;

  const recorded = sightings.has(nearby.name);
  ui['encounter-hint'].textContent = recorded ? 'Added to your field journal.'
    : speed > spottingSpeed ? 'Slow to 7 km/h or below to record.' : 'Record this sighting in your field journal.';
  ui['spot-button'].hidden = recorded;
  ui['spot-button'].disabled = speed > spottingSpeed;
}

function recordSighting() {
  if (mode !== 'drive' || !activeWildlife || speed > spottingSpeed || sightings.has(activeWildlife.name)) return;
  sightings.add(activeWildlife.name);
  ui['log-count'].textContent = sightings.size;
  ui.announcement.textContent = `${activeWildlife.name} added to your field journal.`;
  render();
}

function frame(timestamp) {
  if (mode !== 'drive') return;
  const dt = lastFrame === null ? 0 : Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  const actions = new Set(held.values());
  const turn = Number(actions.has('right')) - Number(actions.has('left'));
  const acceleration = actions.has('brake') ? -21 : actions.has('drive') ? 8 : -2.4;
  speed = Math.max(0, Math.min(maxSpeed, speed + acceleration * dt));
  if (speed === 0) {
    look = Math.max(-1, Math.min(1, look + turn * dt * 1.55));
  } else {
    look *= Math.max(0, 1 - dt * 8);
    if (Math.abs(look) < 0.005) look = 0;
  }
  steer += ((speed > 0 ? turn : 0) - steer) * Math.min(1, dt * 4);
  const crossing=wildlife.find(a=>a.z-distance>0&&a.z-distance<3.5&&(a.progress??0)>.16&&(a.progress??0)<.84);
  if(crossing) speed=Math.max(0,speed-38*dt);
  distance = Math.min(trailLength, distance + speed * dt / 3.6);
  lane=clamp(lane+(speed>0?steer*speed*.018*dt:0),-1.65,1.65);
  for(const a of wildlife){
    const gap=a.z-distance;
    if(gap>1&&gap<37){a.elapsed=(a.elapsed??0)+dt;
      const hold=speed<.15&&(a.progress??0)>.36&&(a.progress??0)<.54&&Math.sin(a.elapsed*1.2)>.12;
      if(!hold&&a.elapsed>.65)a.progress=clamp((a.progress??0)+dt/(a.kind==='elephant'?13:10),0,1);
    }
  }
  if (distance === trailLength) speed = 0;
  render();
  if (distance === trailLength) {
    showPanel('finish');
    return;
  }
  animation = requestAnimationFrame(frame);
}

function resume() {
  mode = 'drive';
  lastFrame = null;
  ui['pause-button'].disabled = false;
  ui['log-button'].disabled = false;
  animation = requestAnimationFrame(frame);
}

function start() {
  distance = 0;
  speed = 0;
  steer = 0;
  look = 0;
  lane = 0;
  for(const a of wildlife){a.progress=0;a.elapsed=0;}
  sightings.clear();
  clearControls();
  ui['log-count'].textContent = 0;
  ui.intro.hidden = true;
  ui.hud.hidden = false;
  ui['touch-controls'].hidden = false;
  ui.safari.classList.add('is-driving');
  render();
  resume();
  ui['pause-button'].focus();
}

function showPanel(panel) {
  if (mode !== 'drive') return;
  mode = panel;
  cancelAnimationFrame(animation);
  clearControls();
  ui['panel-label'].textContent = panel === 'pause' ? 'Safari paused' : 'Field journal';
  ui['panel-title'].textContent = { pause: 'Take a break', journal: 'Your sightings', finish: 'Trail complete' }[panel];
  ui['panel-button'].textContent = panel === 'finish' ? 'Drive again' : 'Continue safari';
  const summary = document.createElement('p');
  summary.textContent = panel === 'pause'
    ? 'Your place on the trail is saved until you continue.'
    : `${sightings.size} of ${sightingCount} wildlife sightings recorded.`;
  ui['panel-body'].replaceChildren(summary);
  if (panel !== 'pause' && sightings.size) {
    const list = document.createElement('ul');
    for (const name of sightings) {
      const item = document.createElement('li');
      item.textContent = name;
      list.append(item);
    }
    ui['panel-body'].append(list);
  }
  ui.panel.showModal();
}

function closePanel() {
  const previous = mode;
  if (!ui.panel.open) return;
  ui.panel.close();
  if (previous === 'finish') start();
  else resume();
}

ui['start-button'].addEventListener('click', start);
ui['pause-button'].addEventListener('click', () => showPanel('pause'));
ui['log-button'].addEventListener('click', () => showPanel('journal'));
ui['spot-button'].addEventListener('click', recordSighting);
ui['panel-button'].addEventListener('click', closePanel);
ui.panel.addEventListener('cancel', event => {
  event.preventDefault();
  if (mode !== 'finish') closePanel();
});

window.addEventListener('keydown', event => {
  if (mode !== 'drive' || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.code === 'Escape') {
    event.preventDefault();
    showPanel('pause');
    return;
  }
  if (event.code === 'KeyE') {
    recordSighting();
    return;
  }
  const action = keyActions.get(event.code);
  if (!action) return;
  event.preventDefault();
  held.set(event.code, action);
});
window.addEventListener('keyup', event => held.delete(event.code));
window.addEventListener('blur', () => showPanel('pause'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) showPanel('pause');
});

for (const button of touchButtons) {
  button.addEventListener('pointerdown', event => {
    if (mode !== 'drive' || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    held.set(event.pointerId, button.dataset.drive);
    button.classList.add('is-held');
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => {
      held.delete(event.pointerId);
      button.classList.remove('is-held');
    });
  }
}
