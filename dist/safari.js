'use strict';

const trailLength = 870;
const maxSpeed = 26;
const spottingSpeed = 7;
const scenes = [
  { from: 0, name: 'Forest trail' },
  {
    from: 78, name: 'Creek crossing',
    wildlife: [{ species: 'deer', name: 'Spotted deer', position: 'By the creek on your left', at: 145, side: -1, count: 3 }],
  },
  {
    from: 240, name: 'Watering hole',
    wildlife: [{ species: 'elephant', name: 'Indian elephants', position: 'At the watering hole on your right', at: 304, side: 1, count: 2 }],
  },
  {
    from: 390, name: 'Banyan clearing',
    wildlife: [
      { species: 'gaur', name: 'Indian gaur', position: 'Among the ferns on your left', at: 446, side: -1, count: 2 },
      { species: 'peafowl', name: 'Indian peafowl', position: 'On the mossy bank to your right', at: 447, side: 1, count: 1 },
    ],
  },
  {
    from: 550, name: 'Rocky ridge',
    wildlife: [{ species: 'tiger', name: 'Bengal tiger', position: 'Among the rocks on your right', at: 615, side: 1, count: 1 }],
  },
  {
    from: 705, name: 'Teak woodland',
    wildlife: [{ species: 'lion', name: 'Asiatic lion', position: 'In the grass on your left', at: 763, side: -1, count: 1 }],
  },
];
const allWildlife = scenes.flatMap(scene => scene.wildlife ?? []);
const sightingCount = allWildlife.length;

const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(element => [element.id, element]));
const jungleAudio = createJungleAudio(ui['sound-button']);
ui['route-progress'].max = trailLength;
const drawTrail = createDriveView(ui['drive-view'], allWildlife);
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
let lateral = 0;
let look = 0;
let lastFrame = null;
let animation = null;
let mode = 'intro';
let activeScene = null;
let activeWildlife = null;
let wasParked = null;
let wildlifeClock = 0;
const encounters = allWildlife.map(animal => ({ animal, state: 'waiting', progress: 0, timer: 0 }));

function updateWildlife(dt) {
  for (const encounter of encounters) {
    const ahead = encounter.animal.at - distance;
    if (encounter.state === 'waiting' && ahead < 43 && ahead > -8) {
      encounter.state = 'watching';
      encounter.timer = 0;
    }
    if (encounter.state === 'watching') {
      encounter.timer += dt;
      // Let the driver watch the entire first crossing from a stationary jeep.
      const ready = encounter.animal.species === 'deer'
        ? speed === 0 && ahead <= 24
        : ahead <= 24;
      if (encounter.timer >= 2.2 && ready) {
        encounter.state = 'crossing';
        encounter.timer = 0;
      }
    } else if (encounter.state === 'crossing') {
      encounter.progress = Math.min(1, encounter.progress + dt / (['elephant', 'deer'].includes(encounter.animal.species) ? 10 : 7));
      if (encounter.progress === 1) {
        encounter.state = 'resting';
        encounter.timer = 0;
      }
    } else if (encounter.state === 'resting') {
      encounter.timer += dt;
      if (encounter.timer > 12) encounter.state = 'gone';
    }
  }
}

function clearControls() {
  held.clear();
  for (const button of touchButtons) button.classList.remove('is-held');
}

function showScene(scene) {
  if (scene === activeScene) return;
  activeScene = scene;
  ui.sector.textContent = scene.name;
}

function render() {
  const scene = scenes.findLast(section => distance >= section.from);
  showScene(scene);
  ui.speed.textContent = Math.ceil(speed);
  ui.distance.textContent = `${Math.floor(distance)} / ${trailLength} m`;
  ui['route-progress'].value = distance;

  const parked = speed === 0;
  const visible = drawTrail(distance, speed, lateral, steer, look, wildlifeClock, encounters);
  const nearby = visible.find(animal => !sightings.has(animal.name)) ?? visible[0] ?? null;
  const cameraHint = parked ? 'Hold Drive to move · Use left or right to look'
    : Math.abs(lateral) > 1.55 ? 'Soft verge · Steer back towards the trail' : 'Brake to stop and look around';
  const unseen = (scene.wildlife ?? []).filter(animal =>
    distance >= animal.at - 43 && distance <= animal.at + 10 && !sightings.has(animal.name));
  let hint = cameraHint;
  if (unseen.length && !nearby) {
    const direction = unseen.length > 1 ? 'left and right' : unseen[0].side < 0 ? 'left' : 'right';
    hint = parked ? `Look ${direction} for wildlife` : `Wildlife nearby · Slow down and look ${direction}`;
  }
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
    : speed <= spottingSpeed ? 'Record this sighting in your field journal.' : 'Slow to 7 km/h or below to record this sighting.';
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
  wildlifeClock += dt;
  updateWildlife(dt);
  const actions = new Set(held.values());
  const turn = Number(actions.has('right')) - Number(actions.has('left'));
  const acceleration = actions.has('brake') ? -25 : actions.has('drive') ? 14 : -3.8;
  const crossing = encounters.find(({animal, state}) =>
    (state === 'watching' || state === 'crossing') &&
    animal.at - distance > 0 && animal.at - distance < 16);
  const speedLimit = Math.abs(lateral) > 1.55 ? 14 : maxSpeed;
  speed = Math.max(0, Math.min(maxSpeed, speed + acceleration * dt));
  if (crossing) {
    const clearance = crossing.animal.at - distance - 8;
    speed = clearance <= 0.15 ? 0 : Math.min(speed, 3.6 * Math.sqrt(8 * clearance));
  }
  if (speed > speedLimit) speed = Math.max(speedLimit, speed - 24 * dt);
  if (speed === 0 || (speed < 0.8 && !actions.has('drive'))) {
    speed = 0;
    look = Math.max(-1, Math.min(1, look + turn * dt * 1.55));
    steer = 0;
  } else {
    look *= Math.max(0, 1 - dt * 8);
    if (Math.abs(look) < 0.005) look = 0;
    steer += (turn - steer) * Math.min(1, dt * 4);
    lateral = Math.max(-2, Math.min(2, lateral + steer * speed * dt / 13));
  }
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

function start(preview = false) {
  jungleAudio.begin();
  distance = preview ? encounters[0].animal.at - 8.1 : 0;
  wildlifeClock = 0;
  for (const encounter of encounters) {
    encounter.state = 'waiting';
    encounter.progress = 0;
    encounter.timer = 0;
  }
  speed = 0;
  steer = 0;
  lateral = 0;
  look = 0;
  sightings.clear();
  clearControls();
  ui['log-count'].textContent = 0;
  ui['end-button'].hidden = false;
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
  const ended = panel === 'finish';
  if (ended) jungleAudio.stop();
  ui['panel-end'].hidden = ended;
  mode = panel;
  cancelAnimationFrame(animation);
  clearControls();
  ui['panel-label'].textContent = panel === 'pause' ? 'Safari paused' : 'Field journal';
  ui['panel-title'].textContent = { pause: 'Take a break', journal: 'Your sightings', finish: distance === trailLength ? 'Trail complete' : 'Safari ended' }[panel];
  ui['panel-button'].textContent = panel === 'finish' ? 'Drive again' : 'Continue safari';
  const summary = document.createElement('p');
  summary.textContent = panel === 'pause'
    ? 'Your place on the trail is saved until you continue.'
    : `${ended ? Math.floor(distance) + " metres travelled. " : ""}${sightings.size} of ${sightingCount} wildlife sightings recorded.`;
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

const exitDialog = ui['exit-dialog'];

function requestExit() {
  if (mode === 'drive') {
    cancelAnimationFrame(animation);
    clearControls();
    mode = 'exit';
  }
  exitDialog.showModal();
}

function cancelExit() {
  exitDialog.close();
  if (mode === 'exit') resume();
}

function exitToTitle() {
  mode = 'intro';
  cancelAnimationFrame(animation);
  clearControls();
  jungleAudio.stop();
  exitDialog.close();
  if (ui.panel.open) ui.panel.close();
  sightings.clear();
  ui['log-count'].textContent = 0;
  ui['pause-button'].disabled = ui['log-button'].disabled = true;
  ui['end-button'].hidden = ui.hud.hidden = ui.encounter.hidden = true;
  ui['touch-controls'].hidden = true;
  activeWildlife = null;
  ui.safari.classList.remove('is-driving');
  ui.intro.hidden = false;
  ui['start-button'].focus();
}

ui['end-button'].addEventListener('click', requestExit);
ui['panel-end'].addEventListener('click', requestExit);
ui['exit-confirm'].addEventListener('click', exitToTitle);
ui['exit-cancel'].addEventListener('click', cancelExit);
exitDialog.addEventListener('cancel', event => {
  event.preventDefault();
  cancelExit();
});
ui['start-button'].addEventListener('click', () => start());
ui['preview-button'].addEventListener('click', () => start(true));
ui['pause-button'].addEventListener('click', () => showPanel('pause'));
ui['log-button'].addEventListener('click', () => showPanel('journal'));
ui['spot-button'].addEventListener('click', recordSighting);
ui['panel-button'].addEventListener('click', closePanel);
ui.panel.addEventListener('cancel', event => {
  event.preventDefault();
  if (mode !== 'finish') closePanel();
});

window.addEventListener('keydown', event => {
  if (exitDialog.open || mode !== 'drive' || event.metaKey || event.ctrlKey || event.altKey) return;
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
