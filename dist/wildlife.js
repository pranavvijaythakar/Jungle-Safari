'use strict';

// Models use metre-scale local coordinates. X points towards the head, Y up, Z across the body.
const wildlifeModels = {
  deer: {
    coat: '#a06539', legs: '#91603d', belly: '#d4ac80', shoulder: 1.08, hip: 0.96,
    torso: [0, 0.98, 0.61, 0.26, 0.22], front: 0.40, rear: -0.42, stance: 0.15, ankle: 0.047,
    neck: [0.50, 1.08, 0.68, 1.43, 0.12], head: [0.76, 1.46, 0.19, 0.103, 0.095],
    muzzle: [0.90, 1.42, 0.077, 0.066, 0.068], tail: [-0.59, 1.08, -0.76, 1.15],
    ear: [0.67, 1.57, 0.13, 0.056], markings: 'spots'
  },
  elephant: {
    coat: '#66615b', legs: '#67625a', belly: '#7b7268', shoulder: 2.3, hip: 2.18,
    torso: [-0.12, 2.04, 1.53, 0.93, 0.84], front: 0.88, rear: -1.04, stance: 0.53, ankle: 0.23,
    neck: [0.82, 2.08, 1.48, 2.28, 0.58], head: [1.48, 2.28, 0.63, 0.65, 0.52],
    muzzle: [1.85, 2.12, 0.24, 0.30, 0.26], tail: [-1.52, 2.14, -1.76, 1.39],
    ear: [1.22, 2.34, 0.46, 0.32]
  },
  gaur: {
    coat: '#3d3027', legs: '#3f3227', belly: '#64523e', shoulder: 1.61, hip: 1.37,
    torso: [-0.12, 1.40, 1.01, 0.53, 0.40], front: 0.64, rear: -0.78, stance: 0.26, ankle: 0.11,
    neck: [0.53, 1.52, 0.95, 1.56, 0.32], head: [1.04, 1.57, 0.32, 0.25, 0.22],
    muzzle: [1.29, 1.47, 0.13, 0.12, 0.16], tail: [-1.08, 1.46, -1.26, 0.78],
    ear: [0.95, 1.70, 0.22, 0.083]
  },
  tiger: {
    coat: '#be7437', legs: '#b57643', belly: '#ead6bc', shoulder: 0.87, hip: 0.83,
    torso: [-0.08, 0.86, 0.92, 0.31, 0.28], front: 0.60, rear: -0.67, stance: 0.19, ankle: 0.081,
    neck: [0.57, 0.90, 0.83, 1.01, 0.23], head: [0.91, 1.02, 0.29, 0.24, 0.22],
    muzzle: [1.13, 0.94, 0.12, 0.11, 0.16], tail: [-0.93, 0.96, -1.37, 0.95],
    ear: [0.85, 1.22, 0.102, 0.076], markings: 'stripes'
  },
  lion: {
    coat: '#ae885c', legs: '#a17d50', belly: '#c6a275', shoulder: 0.96, hip: 0.86,
    torso: [-0.14, 0.91, 0.94, 0.32, 0.28], front: 0.59, rear: -0.71, stance: 0.19, ankle: 0.076,
    neck: [0.55, 0.97, 0.81, 1.13, 0.24], head: [0.94, 1.10, 0.27, 0.24, 0.22],
    muzzle: [1.14, 1.01, 0.11, 0.11, 0.15], tail: [-1.01, 1.02, -1.40, 0.77],
    ear: [0.85, 1.30, 0.09, 0.07]
  }
};

// Stride is the distance between successive contacts of the same foot.
const wildlifeGaits = {
  deer:     { stride: 1.18, stance: 0.62, lift: 0.17, bob: 0.022 },
  elephant: { stride: 1.78, stance: 0.72, lift: 0.16, bob: 0.037 },
  gaur:     { stride: 1.48, stance: 0.68, lift: 0.14, bob: 0.028 },
  tiger:    { stride: 1.42, stance: 0.64, lift: 0.12, bob: 0.019 },
  lion:     { stride: 1.49, stance: 0.64, lift: 0.13, bob: 0.020 },
  peafowl:  { stride: 0.61, stance: 0.57, lift: 0.09, bob: 0.017 }
};

// During stance the foot travels backwards at body speed, holding its
// position on the trail. During swing it lifts and advances to the next contact.
function wildlifeFoot(gait, travelled, offset, blend) {
  const cycle = (travelled / gait.stride + offset) % 1;
  const reach = gait.stride * gait.stance / 2;
  if (cycle <= gait.stance) {
    return { forward: (reach - cycle * gait.stride) * blend, lift: 0 };
  }
  const swing = (cycle - gait.stance) / (1 - gait.stance);
  const eased = swing * swing * (3 - 2 * swing);
  const correction = gait.stride * (1 - gait.stance) * swing * (1 - swing) * (2 * swing - 1);
  return {
    forward: (-reach + 2 * reach * eased + correction) * blend,
    lift: gait.lift * Math.sin(Math.PI * swing) ** 2 * blend
  };
}

let paintWildlifeSurface;
const roundedMeshes = new Map();

function roundedMesh(columns, rows) {
  const key = columns * 100 + rows;
  if (!roundedMeshes.has(key)) {
    const strips = [];
    for (let row = 0; row <= rows; row++) {
      const pitch = Math.PI * (row / rows - 0.5);
      strips.push(Array.from({ length: columns + 1 }, (_, col) => {
        const yaw = 2 * Math.PI * col / columns;
        return [Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)];
      }));
    }
    roundedMeshes.set(key, strips);
  }
  return roundedMeshes.get(key);
}

function drawWildlife(ctx, item, project, distanceFog) {
  const { species, travelled, walkBlend, clock, yaw } = item;
  const gait = wildlifeGaits[species];
  const phase = travelled / gait.stride * 2 * Math.PI;
  const bob = Math.sin(phase * 2) * gait.bob * walkBlend;
  const parts = [];
  const faces = [];
  const cosine = Math.cos(yaw), sine = Math.sin(yaw);
  const furDetail = item.depth < 23 ? 1 : 0;

  function volume(x, y, z, rx, ry, rz, colour, angle = 0, detail = '', size = 0) {
    const skin = size === 2 || detail === "plumage" || (species !== "peafowl" && colour === wildlifeModels[species].coat && size === 1);
    parts.push({ skin, x, y, z, rx, ry, rz, colour, angle, detail, size });
  }

  function limb(ax, ay, bx, by, z, radius, colour) {
    volume((ax + bx) / 2, (ay + by) / 2, z, Math.hypot(bx - ax, by - ay) / 2 + radius * 0.45,
      radius, radius, colour, Math.atan2(by - ay, bx - ax));
  }

  if (species === 'peafowl') {
    for (const side of [-1, 1]) {
      const { forward, lift } = wildlifeFoot(gait, travelled, side === 1 ? 0.5 : 0, walkBlend);
      const z = side * 0.075;
      const foot = -0.10 + forward;
      const hock = -0.13 + forward * 0.42 - lift * 0.43;
      limb(-0.07, 0.34 + bob, hock, 0.16 + lift * 0.6, z, 0.023, '#69634b');
      limb(hock, 0.16 + lift * 0.6, foot, 0.021 + lift, z, 0.015, '#766f52');
      limb(foot, 0.021 + lift, foot + 0.11, 0.018 + lift, z, 0.013, '#82765c');
    }
    volume(-0.52, 0.29, 0, 0.69, 0.076, 0.12, '#2b674a', 0.12, 'plumage', 1);
    volume(-0.16, 0.37, 0, 0.34, 0.16, 0.16, '#355c55', 0, '', 1);
    for (const side of [-1, 1]) volume(-0.18, 0.38, side * 0.122, 0.22, 0.11, 0.061, '#878374', -0.10);
    limb(0.03, 0.41, 0.23, 0.78 + bob, 0, 0.062, '#165080');
    volume(0.25, 0.79 + bob, 0, 0.096, 0.074, 0.071, '#215b93');
    volume(0.34, 0.78 + bob, 0, 0.064, 0.027, 0.028, '#aaa59a');
    for (const side of [-1, 1]) volume(0.28, 0.81 + bob, side * 0.064, 0.025, 0.016, 0.009, '#e0dcd5');
    limb(0.22, 0.84 + bob, 0.19, 0.95 + bob, 0, 0.013, '#284b62');
    volume(0.183, 0.954 + bob, 0, 0.029, 0.018, 0.038, '#2b5875');
  } else {
    const model = wildlifeModels[species];
    // Same-side hind contact precedes front contact in the four-beat walk.
    const offsets = [0.75, 0.25, 0, 0.5];
    for (const [leg, base, top, side] of [
      [0, model.front, model.shoulder, -1], [1, model.front, model.shoulder, 1],
      [2, model.rear, model.hip, -1], [3, model.rear, model.hip, 1]
    ]) {
      const { forward, lift } = wildlifeFoot(gait, travelled, offsets[leg], walkBlend);
      const legZ = side * model.stance;
      const bend = leg > 1 ? -1 : 1;
      const jointX = base + forward * 0.45 + bend * (model.ankle * 0.7 + lift * 0.64);
      const jointY = top * 0.48 + lift * 0.74 + bob * 0.45;
      const foot = base + forward;
      const lower = species === 'gaur' ? '#c2b7a2' : model.legs;
      limb(base, top + bob, jointX, jointY, legZ, model.ankle * 1.39, model.legs);
      limb(jointX, jointY, foot, model.ankle * 0.58 + lift, legZ, model.ankle * 0.76, lower);
      volume(foot + model.ankle * 0.38, model.ankle * 0.63 + lift, legZ,
        model.ankle * 0.97, model.ankle * 0.62, model.ankle * 0.92, species === 'deer' || species === 'gaur' ? '#4c3b30' : model.legs);
    }
    const [tx, ty, rx, ry, rz] = model.torso;
    volume(tx, ty + bob, 0, rx, ry, rz, model.coat, 0, model.markings, 2);
    volume(tx + 0.012, ty - ry * 0.47 + bob, 0, rx * 0.85, ry * 0.60, rz * 0.87, model.belly, 0, '', 1);
    const [nx, ny, hx, hy, thickness] = model.neck;
    limb(nx, ny + bob, hx, hy + bob, 0, thickness, model.coat);
    if (species === 'lion') volume(0.61, 1.11 + bob, 0, 0.36, 0.39, 0.32, '#62432d', 0.20, 'mane', 2);
    if (species === 'gaur') volume(0.33, 1.66 + bob, 0, 0.58, 0.44, 0.33, '#382c23', -0.11, '', 1);
    const [headX, headY, headRX, headRY, headRZ] = model.head;
    volume(headX, headY + bob, 0, headRX, headRY, headRZ, model.coat, 0, model.markings, 1);
    const [mx, my, mrx, mry, mrz] = model.muzzle;
    volume(mx, my + bob, 0, mrx, mry, mrz, model.belly);
    if (species !== 'elephant') volume(mx + mrx * 0.72, my + mry * 0.18 + bob, 0, mrx * 0.42, mry * 0.45, mrz * 0.69, '#3b3027');
    const [ex, ey, ew, eh] = model.ear;
    for (const side of [-1, 1]) {
      const eyeX = headX + headRX * 0.43;
      volume(ex, ey + bob, side * headRZ * (species === 'elephant' ? 0.84 : 0.77),
        ew, eh, eh * (species === 'elephant' ? 0.41 : 0.60), species === 'elephant' ? '#7a6a62' : model.coat, -0.26);
      volume(eyeX, headY + headRY * 0.16 + bob, side * headRZ * 0.93,
        headRX * 0.116, headRY * 0.114, headRZ * 0.09, '#221c17');
      if (species === 'gaur') {
        limb(ex, 1.73 + bob, ex - 0.09, 1.91 + bob, side * 0.22, 0.072, '#c1b093');
        limb(ex - 0.09, 1.89 + bob, ex - 0.19, 2.01 + bob, side * 0.23, 0.045, '#b5a386');
      }
    }
    if (species === 'tiger' || species === 'lion') {
      for (const side of [-1, 1]) {
        volume(mx + mrx * 0.54, my + bob, side * mrz * 0.56,
          mrx * 0.72, mry * 0.71, mrz * 0.48, '#d5b99a');
        volume(headX + headRX * 0.49, headY + headRY * 0.21 + bob, side * headRZ * 0.99,
          0.008, 0.007, 0.006, '#d7ce99');
      }
    }
    if (species === 'elephant') {
      const sway = Math.sin(clock * 1.6) * 0.075 + Math.sin(phase) * walkBlend * 0.14;
      limb(1.81, 2.12, 2.01, 1.55, 0, 0.204, '#686159');
      limb(2.01, 1.58, 2.05 + sway, 0.93, 0, 0.153, '#69625a');
      limb(2.05 + sway, 0.96, 2.22 + sway, 0.67, 0, 0.11, '#746c62');
      for (const side of [-1, 1]) limb(1.75, 1.85, 2.45, 1.76, side * 0.28, 0.072, '#ddd1b3');
    }
    const [tailX, tailY, tipX, tipY] = model.tail;
    const tailWave = Math.sin(clock * 1.8 + phase * 0.3) * (species === 'deer' ? 0.035 : 0.12);
    limb(tailX, tailY + bob, tipX, tipY + tailWave, 0, model.ankle * 0.48, model.coat);
    if (species === 'tiger' || species === 'lion') {
      limb(tipX, tipY + tailWave, tipX - 0.39, tipY - 0.18 + tailWave, 0,
        model.ankle * 0.38, species === 'tiger' ? '#885431' : '#745033');
      volume(tipX - 0.39, tipY - 0.17 + tailWave, 0, 0.066, 0.048, 0.043, '#473324');
    }
  }

  if (paintWildlifeSurface === undefined) paintWildlifeSurface = createWildlifeSurface();
  if (paintWildlifeSurface && paintWildlifeSurface(ctx, item, parts, project, distanceFog)) return;

  for (const part of parts) {
    const [columns, rows] = item.depth > 48 ? [7, 5]
      : part.detail === 'stripes' ? [28, 15]
      : part.detail === 'spots' ? [23, 14]
      : part.size === 2 ? [16 + furDetail * 3, 10] : part.size === 1 ? [13, 8] : [9, 6];
    const mesh = roundedMesh(columns, rows);
    const colour = Number.parseInt(part.colour.slice(1), 16);
    const partsRGB = [colour >> 16, (colour >> 8) & 255, colour & 255];
    const cx = Math.cos(part.angle), sx = Math.sin(part.angle);
    const projected = mesh.map(row => row.map(([px, py, pz]) => {
      const x = part.x + px * part.rx * cx - py * part.ry * sx;
      const y = part.y + px * part.rx * sx + py * part.ry * cx;
      const v = part.z + pz * part.rz;
      return project(item.x + x * cosine + v * sine, y, item.depth - x * sine + v * cosine);
    }));
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const a = projected[row][column], b = projected[row + 1][column];
        const c = projected[row + 1][column + 1], d = projected[row][column + 1];
        if (!a || !b || !c || !d) continue;
        const area = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x);
        if (area < 0.0001) continue;
        const normal = mesh[row][column];
        let shade = 0.79 + 0.19 * normal[1] + 0.11 * normal[0] - 0.09 * normal[2];
        if (part.detail === 'stripes' && Math.abs(normal[0]) < 0.9 && row > rows * 0.27) {
          if (Math.abs(Math.sin(normal[0] * 24 + normal[1] * 2.1 + normal[2] * 0.8)) < 0.37) shade *= 0.28;
        }
        const spotted = part.detail === 'spots' && row > rows * 0.30 && row < rows * 0.88 &&
          (column * 5 + row * 8 + column * row) % 13 < 3;
        if (part.detail === 'mane' || part.detail === 'plumage') shade += Math.sin(column * 4 + row * 7) * 0.075;
        const base = spotted ? [225, 194, 156] : partsRGB;
        const fogRGB = [129, 144, 115];
        const rgb = base.map((value, index) => Math.round(Math.min(255, value * shade) * (1 - distanceFog) + fogRGB[index] * distanceFog));
        faces.push({ a, b, c, d, order: (a.depth + b.depth + c.depth + d.depth) / 4, colour: `rgb(${rgb.join(',')})` });
      }
    }
  }
  faces.sort((first, second) => second.order - first.order);
  ctx.lineWidth = 0.42;
  for (const {a, b, c, d, colour} of faces) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    ctx.fill();
    ctx.stroke();
  }
}
