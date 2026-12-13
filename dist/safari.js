'use strict';

const trailLength = 565;
const maxSpeed = 26;
const spottingSpeed = 7;
const scenes = [
  { from: 0, name: 'Forest trail', image: 'forest-trail.jpg', frame: '60%' },
  {
    from: 78, name: 'Creek crossing', image: 'creek-crossing.jpg', frame: '37%',
    wildlife: [{ name: 'Spotted deer', position: 'By the creek on your left', from: 100, until: 218 }],
  },
  {
    from: 240, name: 'Watering hole', image: 'watering-hole.jpg', frame: '74%',
    wildlife: [{ name: 'Indian elephants', position: 'At the watering hole on your right', from: 265, until: 385 }],
  },
  {
    from: 390, name: 'Banyan clearing', image: 'banyan-clearing.jpg', frame: '50%',
    wildlife: [
      { name: 'Indian gaur', position: 'Among the ferns on your left', from: 400, until: 537, direction: -1 },
      { name: 'Indian peafowl', position: 'On the mossy bank to your right', from: 400, until: 537, direction: 1 },
    ],
  },
];
const sightingCount = scenes.reduce((total, scene) => total + (scene.wildlife?.length ?? 0), 0);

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
let front = ui['scene-front'];
let back = ui['scene-back'];

for (const scene of scenes) {
  const image = new Image();
  image.src = `assets/${scene.image}`;
  scene.preload = image;
}

function clearControls() {
  held.clear();
  for (const button of touchButtons) button.classList.remove('is-held');
}

function showScene(scene) {
  if (scene === activeScene) return;
  activeScene = scene;
  ui.sector.textContent = scene.name;
  ui.safari.classList.toggle('at-trailhead', scene === scenes[0]);
  back.src = scene.preload.src;
  back.style.setProperty('--frame', scene.frame);
  back.classList.add('is-visible');
  front.classList.remove('is-visible');
  [front, back] = [back, front];
}

function render() {
  const scene = scenes.findLast(section => distance >= section.from);
  showScene(scene);
  ui.safari.style.setProperty('--steer', `${steer * 1.7}%`);
  ui.safari.style.setProperty('--pan', `${-look * 12}%`);
  ui.safari.style.setProperty('--pan-frame', `${look * 23}%`);
  ui.safari.style.setProperty('--bob', `${Math.sin(distance * 1.9) * speed * 0.013}%`);
  ui.safari.style.setProperty('--zoom', 1.045 + (distance - scene.from) * 0.00048 + Math.abs(look) * 0.27);
  ui.speed.textContent = Math.ceil(speed);
  ui.distance.textContent = `${Math.floor(distance)} / ${trailLength} m`;
  ui['route-progress'].value = distance;

  const present = scene.wildlife?.filter(animal => distance >= animal.from && distance <= animal.until) ?? [];
  const nearby = present.find(animal => !animal.direction || (speed === 0 && look * animal.direction >= 0.55)) ?? null;
  const parked = speed === 0;
  const cameraHint = parked ? 'Use the left and right controls to look around' : 'Stop to look around';
  const clearingHint = parked ? 'Look left and right for wildlife' : 'Wildlife nearby · Stop to look around';
  const hint = present.some(animal => animal.direction && !sightings.has(animal.name)) && !nearby
    ? clearingHint : cameraHint;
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
    : nearby.direction ? 'Record this sighting in your field journal.' : 'Slow to 7 km/h or below to record this sighting.';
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
  distance = Math.min(trailLength, distance + speed * dt / 3.6);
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
