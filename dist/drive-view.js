'use strict';

// Project the trail and roadside plants into a first-person view.
function createDriveView(canvas, wildlife) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const TAU = 2 * Math.PI;
  const STEP = 4;
  const SIGHT = 132;
  const ROAD_WIDTH = 2.7;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, focal, horizon;
  let needsResize = true;

  window.addEventListener('resize', () => { needsResize = true; });

  function resize() {
    if (!needsResize) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const resolution = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt(3600000 / (bounds.width * bounds.height)));
    width = Math.max(1, Math.round(bounds.width * resolution));
    height = Math.max(1, Math.round(bounds.height * resolution));
    canvas.width = width;
    canvas.height = height;
    focal = Math.min(width * 1.1, height * 1.04);
    horizon = height * 0.45;
    needsResize = false;
  }

  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function trailAt(depth) {
    return 5.4 * Math.sin(depth / 25) + 2.8 * Math.sin(depth / 11);
  }

  function groundAt(depth) {
    return 0.46 * Math.sin(depth / 19) + 0.23 * Math.sin(depth / 8.1);
  }

  function sprite(width, height, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext("2d"));
    return canvas;
  }

  function ellipse(context, x, y, width, height, paint, angle = 0) {
    context.beginPath();
    context.ellipse(x, y, width, height, angle, 0, TAU);
    context.fillStyle = paint;
    context.fill();
  }

  function shape(context, paint, points) {
    context.beginPath();
    context.moveTo(points[0], points[1]);
    for (let index = 2; index < points.length; index += 2) {
      context.lineTo(points[index], points[index + 1]);
    }
    context.closePath();
    context.fillStyle = paint;
    context.fill();
  }

  function tree(seed) {
    return sprite(300, 400, c => {
      const rng = random(seed);
      const lean = (rng() - 0.5) * 60;
      function branch(x, y, endX, endY, thickness) {
        const bark = c.createLinearGradient(x - thickness / 2, y, x + thickness / 2, y);
        bark.addColorStop(0, "#262b1d");
        bark.addColorStop(0.53, "#686239");
        bark.addColorStop(1, "#383820");
        shape(c, bark, [x - thickness / 2, y, x + thickness / 2, y, endX + thickness / 6, endY, endX - thickness / 6, endY]);
      }
      branch(150, 394, 145 + lean, 86, 42);
      shape(c, "#414831", [119,398,135,366,154,370,178,399,156,393,139,397]);
      for (let i = 0; i < 70; i++) {
        const y = 145 + rng() * 245;
        const x = 149 + lean * (394 - y) / 308 + (rng() - 0.5) * (11 + (y - 145) * 0.092);
        c.fillStyle = i % 4 ? "#292a1c9a" : "#a991527d";
        c.fillRect(x, y, 0.7 + rng() * 2.2, 4 + rng() * 14);
      }
      for (let i = 0; i < 8; i++) {
        const x = 47 + rng() * 204;
        const y = 57 + rng() * 80;
        const start = 190 + rng() * 38;
        branch(149 + lean * (394 - start) / 308, start, x, y, 7 + rng() * 18);
        const shade = ["#192f21","#253c22","#344b25","#435b2d","#566733","#687a3c"];
        for (let layer = 0; layer < shade.length; layer++) {
          for (let j = 0; j < 23; j++) {
            const angle = rng() * TAU, spread = Math.sqrt(rng());
            const leafX = x + Math.cos(angle) * 49 * spread;
            const leafY = y + Math.sin(angle) * 31 * spread - layer * 4;
            ellipse(c, leafX, leafY, 6 + rng() * 14, 2 + rng() * 4, shade[layer], (rng() - 0.5) * 2.2);
          }
        }
      }
    });
  }

  function fern(seed) {
    return sprite(140, 94, c => {
      const rng = random(seed);
      const colours = ["#3a5328", "#496838", "#68833c", "#7d9549"];
      for (let frond = 0; frond < 11; frond++) {
        const sweep = (frond - 5) * (8 + rng() * 5);
        const rise = 47 + rng() * 40;
        let lastX = 70, lastY = 91;
        for (let leaf = 1; leaf <= 13; leaf++) {
          const t = leaf / 13;
          const x = 70 + sweep * t, y = 91 - rise * Math.sin(t * 1.28);
          c.strokeStyle = "#849252";
          c.lineWidth = 0.8;
          c.beginPath(); c.moveTo(lastX, lastY); c.lineTo(x, y); c.stroke();
          const size = (1.12 - t) * (6 + rng() * 8);
          const angle = Math.atan2(y - lastY, x - lastX);
          for (const side of [-1, 1]) {
            const tilt = angle + side * 0.9;
            ellipse(c, x + Math.cos(tilt) * size / 2, y + Math.sin(tilt) * size / 2,
              size * 0.65, size * 0.18, colours[(frond + leaf) % colours.length], tilt);
          }
          lastX = x; lastY = y;
        }
      }
    });
  }

  const trees = [tree(19), tree(52), tree(99), tree(137)];
  const ferns = [fern(7), fern(23), fern(53)];
  const foliage = new Image();
  foliage.onload = () => {
    const crops = [[0, 0, .314, 1], [.316, 0, .379, 1], [.667, .60, .333, .40]];
    for (const [i, canvas] of [...trees, ...ferns].entries()) {
      const [x, y, w, h] = crops[i < trees.length ? i % 2 : 2];
      const painter = canvas.getContext('2d');
      painter.clearRect(0, 0, canvas.width, canvas.height);
      painter.save();
      if (i % 2) { painter.translate(canvas.width, 0); painter.scale(-1, 1); }
      painter.drawImage(foliage, x * foliage.width, y * foliage.height,
        w * foliage.width, h * foliage.height, 0, 0, canvas.width, canvas.height);
      painter.restore();
    }
  };
  foliage.src = 'assets/foliage.png';
  const clay = new Image();
  clay.src = 'assets/clay.jpg';
  const forest = new Image();
  forest.src = 'assets/forest-trail.jpg';
  const vehicle = new Image();
  let dashboard;
  vehicle.onload = () => {
    dashboard = sprite(vehicle.width, vehicle.height, c => {
      c.scale(vehicle.width, vehicle.height);
      const outline = [[0,.906],[.105,.897],[.21,.83],[.258,.784],[.355,.767],
        [.55,.766],[.677,.772],[.718,.784],[.754,.815],[.818,.80],[.89,.799],
        [.95,.813],[1,.844],[1,1],[0,1]];
      c.beginPath();
      outline.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
      c.closePath();
      c.clip();
      c.drawImage(vehicle, 0, 0, 1, 1);
    });
  };
  vehicle.src = 'assets/creek-crossing.jpg';

  const terrain = Array.from({ length: 192 }, (_, index) => {
    const rng = random(249 + index * 1413);
    return {
      offset: rng() * STEP,
      puddle: index % 3 === 2 ? { x: (rng() - 0.5) * 3.3, size: 0.34 + rng() * 0.63 } : null,
      plants: [-1, 1].flatMap(side => [
        { x: side * (4.9 + rng() * 5), art: trees[index % trees.length], tall: 8 + rng() * 6 },
        { x: side * (13 + rng() * 14), art: trees[(index + 1) % trees.length], tall: 12 + rng() * 6 },
        { x: side * (3.45 + rng() * 6), art: ferns[index % ferns.length], tall: 0.56 + rng() * 1.08 }
      ]),
      stones: Array.from({ length: 12 }, () => ({ x: (rng() - 0.5) * 8, size: 0.046 + rng() * 0.16 }))
    };
  });


  function render(z, speed, offset, steer, look, clock, encounters) {
    resize();
    if (!width || !height) return [];
    const creek = clamp(1 - Math.max(0,Math.abs(z-137)-12)/15,0,1);
    const vehicleHeading = (trailAt(z + 2) - trailAt(z - 2)) / 4 + steer * 0.10;
    const heading = vehicleHeading + look * 0.63;
    const eyeX = trailAt(z) + offset;
    const eyeY = groundAt(z) + 1.72;
    const bob = reduceMotion.matches ? 0 : Math.sin(z * 4.7) * speed * height * 0.00016;
    const cosine = Math.cos(heading), sine = Math.sin(heading);
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#41513a");
    sky.addColorStop(0.7, "#8d9c6f");
    sky.addColorStop(1, "#b6b991");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    if (forest.naturalWidth) {
      const sw = forest.width * 0.62;
      const sx = (forest.width - sw) * (0.5 + 0.49 * Math.sin(heading));
      ctx.globalAlpha = 0.66;
      ctx.drawImage(forest, sx, 0, sw, forest.height * 0.48, 0, 0, width, horizon + 2);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#777d4e";
    ctx.fillRect(0, horizon, width, height - horizon);

    const nearClip = 0.42;

    function relative(x, y, depth) {
      const side = x - eyeX;
      return { side: side * cosine - depth * sine, y, depth: depth * cosine + side * sine };
    }

    function screen(point) {
      const scale = focal / point.depth;
      return {
        x: width / 2 + point.side * scale,
        y: horizon + (eyeY - point.y) * scale + bob,
        scale, depth: point.depth
      };
    }

    function groundPoint(depth, lateral) {
      return relative(trailAt(z + depth) + lateral, groundAt(z + depth), depth);
    }

    function project(depth, lateral) {
      const point = groundPoint(depth, lateral);
      return point.depth >= nearClip ? screen(point) : null;
    }

    function ribbon(near, far, left, right, paint) {
      const corners = [groundPoint(near, left), groundPoint(near, right), groundPoint(far, right), groundPoint(far, left)];
      const clipped = [];
      for (let index = 0; index < corners.length; index++) {
        const a = corners[index], b = corners[(index + 1) % corners.length];
        if (a.depth >= nearClip) clipped.push(a);
        if ((a.depth >= nearClip) !== (b.depth >= nearClip)) {
          const t = (nearClip - a.depth) / (b.depth - a.depth);
          clipped.push({ side: a.side + t * (b.side - a.side), y: a.y + t * (b.y - a.y), depth: nearClip });
        }
      }
      if (clipped.length < 3) return;
      const points = clipped.flatMap(point => {
        const pixel = screen(point);
        return [pixel.x, pixel.y];
      });
      shape(ctx, paint, points);
    }

    function roadTexture(depth) {
      if (!clay.naturalWidth || depth > 72) return;
      const divisions = depth < 12 ? 8 : depth < 28 ? 3 : 1;
      const stripHeight = clay.height / divisions;
      for (let i = 0; i < divisions; i++) {
        const start = depth + STEP * i / divisions;
        const end = start + STEP / divisions;
        const a = project(start, -ROAD_WIDTH), b = project(start, ROAD_WIDTH);
        const c = project(end, ROAD_WIDTH), d = project(end, -ROAD_WIDTH);
        if (!a || !b || !c || !d) continue;
        // Each pair of triangles maps a strip of clay to its fixed place on the trail.
        for (const [origin, right, bottom, opposite] of [[a,b,d,false],[c,d,b,true]]) {
          ctx.save();
          ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.lineTo(right.x, right.y);
          ctx.lineTo(bottom.x, bottom.y); ctx.closePath(); ctx.clip();
          ctx.transform(right.x-origin.x, right.y-origin.y, bottom.x-origin.x,
            bottom.y-origin.y, origin.x, origin.y);
          if (opposite) { ctx.translate(1,1); ctx.scale(-1,-1); }
          ctx.drawImage(clay, 0, i * stripHeight, clay.width, stripHeight, 0, 0, 1, 1);
          ctx.restore();
        }
      }
    }

    const nearStart = Math.floor(z / STEP);
    for (let segment = nearStart + Math.floor(SIGHT / STEP); segment >= Math.max(0, nearStart - 5); segment--) {
      const depth = segment * STEP - z;
      const tile = terrain[segment % terrain.length];
      const near = depth - 0.025, far = depth + STEP + 0.025;
      const distant = clamp(depth / SIGHT, 0, 1);
      const tint = (segment * 43 % 17) * 0.35;
      ribbon(near, far, -240, 240, `rgb(${52 + tint + distant * 104},${67 + tint + distant * 91},${36 + distant * 84})`);
      ribbon(near, far, -ROAD_WIDTH - 0.29, ROAD_WIDTH + 0.29, "#655634");
      ribbon(near, far, -ROAD_WIDTH, ROAD_WIDTH, `rgb(${119 + tint + distant * 41},${83 + tint + distant * 65},${54 + distant * 64})`);
      for (const track of [-1.06, 1.06]) {
        ribbon(near, far, track - 0.24, track + 0.24, distant > 0.4 ? "#8f7853" : "#674831");
      }
      roadTexture(depth);
      const trailMetre = segment * STEP;
      if (trailMetre >= 66 && trailMetre <= 235) {
        ribbon(near, far, -7.02, -4.76, "#5d624a");
        ribbon(near, far, -6.82, -4.96, tint ? "#55716a" : "#587970");
        const shimmer = -6.25 + Math.sin(segment * 1.31) * 0.32;
        ribbon(near, far, shimmer, shimmer + 0.12, "#a0ab90");
      }
      const mark = tile.puddle && depth < 62 ? project(depth + 1.1, tile.puddle.x) : null;
      if (mark) {
        const spread = tile.puddle.size * mark.scale;
        ellipse(ctx, mark.x, mark.y, spread, spread * 0.17, "#4b4c35");
        ellipse(ctx, mark.x + spread * 0.08, mark.y - spread * 0.018, spread * 0.88, spread * 0.115, "#8a8b62");
      }
      if (creek && depth > 1 && depth < 42) {
        // Broad pools of shadow are fixed to the forest floor as the jeep moves.
        for (let i=0;i<5;i++) {
          const patch = project(depth+i*.78, 3.4*Math.sin(segment*3.1+i*1.76));
          if (!patch) continue;
          const shade = ctx.createRadialGradient(patch.x,patch.y,0,patch.x,patch.y,patch.scale*2);
          shade.addColorStop(0, `rgba(12,26,14,${creek*.31})`);
          shade.addColorStop(1,'rgba(12,26,14,0)');
          ctx.save();
          ctx.translate(0,patch.y);
          ctx.scale(1,Math.min(.65,2.6/patch.depth));
          ctx.translate(0,-patch.y);
          ellipse(ctx,patch.x,patch.y,patch.scale*2,patch.scale*2,shade);
          ctx.restore();
        }
      }
      if (depth > 70 || (clay.naturalWidth && !creek)) continue;
      for (let index = 0; index < tile.stones.length; index++) {
        const stone = tile.stones[index];
        const stoneDepth = depth + (index + 1) * STEP / (tile.stones.length + 1);
        const point = project(stoneDepth, stone.x);
        if (!point || point.depth < 1.15) continue;
        const size = stone.size * point.scale * (clay.naturalWidth ? .35 : 1);
        ellipse(ctx, point.x, point.y, size, size * 0.32, index % 2 ? "#4c4030" : "#a78357");
      }
    }

    const objects = [];
    const visible = [];
    for (let segment = Math.max(0, nearStart - 5); segment < nearStart + SIGHT / STEP; segment++) {
      const tile = terrain[segment % terrain.length];
      const depth = segment * STEP + tile.offset - z;
      if (creek && depth > 1 && depth < 50) {
        const rng = random(segment*71+19);
        for (const side of [-1,1]) {
          for (let k=0; k<15; k++) {
            const d = depth + rng()*STEP;
            const bank = 2.9 + rng()*6;
            const point = project(d,side*bank);
            if (!point || point.depth < 1 || Math.abs(z+d-145)<1.1) continue;
            const art = ferns[k%ferns.length];
            const tall = (.26 + rng()*.89) * point.scale * creek;
            objects.push({point,art,tall,wide:tall*1.61,order:point.depth});
          }
        }
      }
      for (const plant of tile.plants) {
        // Give the animals open banks and room to walk between the trees.
        if (Math.abs(plant.x) < 12 && wildlife.some(animal => Math.abs(animal.at - z - depth) < 9)) continue;
        const point = project(depth, plant.x);
        if (!point || point.depth < 1.10) continue;
        const tall = plant.tall * point.scale;
        const wide = tall * plant.art.width / plant.art.height;
        if (point.x + wide / 2 < 0 || point.x - wide / 2 > width || point.y - tall > height) continue;
        objects.push({ ...plant, point, tall, wide, order: point.depth });
      }
    }
    for (const animal of wildlife) {
      if (Math.abs(animal.at - z) > 75) continue;
      const encounter = encounters.find(item => item.animal === animal);
      if (encounter.state === 'gone') continue;
      for (let index = 0; index < animal.count; index++) {
        const trailDepth = animal.at + index * 3.3;
        const deer = animal.species === 'deer';
        const progress = deer ? clamp((encounter.progress-index*.085)/.83,0,1) : encounter.progress;
        const crossing = encounter.state === 'crossing';
        const bank = deer ? 4.35 + index*.32 : 5.8 + index*1.2;
        const travelled = bank * 2 * progress;
        const lateral = animal.side * (bank - travelled);
        const x = trailAt(trailDepth) + lateral;
        const depth = trailDepth - z;
        const ground = groundAt(trailDepth);
        const point = relative(x, ground, depth);
        if (point.depth < 1.5 || point.depth > 68) continue;
        const base = screen(point);
        const radius = base.scale * (animal.species === 'elephant' ? 3.5 : 1.75);
        if (base.x + radius < 0 || base.x - radius > width || base.y < horizon - height * 0.2) continue;
        const watching = encounter.state === 'watching' || encounter.state === 'resting';
        const yaw = deer ? 0 : watching ? (animal.side < 0 ? 0.9 : 2.24)
          : animal.side < 0 ? 0 : Math.PI;
        const walkBlend = crossing ? Math.min(1, travelled / 0.4, (2 * bank - travelled) / 0.4) : 0;
        objects.push({
          species: animal.species, x, depth, yaw, travelled, walkBlend, clock,
          attention: watching ? Math.min(1,encounter.timer*2) : crossing ? Math.max(0,1-progress*6) : 0,
          stag: index === 0, base, ground, order: point.depth
        });
        if (base.x >= width * 0.11 && base.x <= width * 0.89 &&
          base.y >= height * 0.26 && base.y < height * 0.94 && point.depth < 34) {
          visible.push({ animal, centre: Math.abs(base.x - width / 2) / width });
        }
      }
    }
    objects.sort((a, b) => b.order - a.order);
    for (const item of objects) {
      const fog = clamp((item.order - 18) / 170, 0, 0.65);
      if (item.species) {
        const size = item.base.scale * (item.species === 'elephant' ? 1.32 : 0.62);
        if (item.species === 'deer') {
          for (let i=0;i<7;i++) {
            ellipse(ctx,item.base.x+size*.35,item.base.y-size*.08,size*(.93+i*.09),size*(.095+i*.027),'#160e0715',-.065);
          }
        } else {
          ellipse(ctx, item.base.x, item.base.y, size, size * 0.22, '#20251872');
        }
        const projectVertex = (x, y, depth) => {
          const vertex = relative(x, item.ground + y, depth);
          return vertex.depth >= nearClip ? screen(vertex) : null;
        };
        drawWildlife(ctx, item, projectVertex, fog);
      } else {
        ctx.globalAlpha = 1 - fog;
        const {point, tall, wide, art} = item;
        ctx.drawImage(art, point.x - wide / 2, point.y - tall, wide, tall);
        ctx.globalAlpha = 1;
      }
    }

    const vignette = ctx.createRadialGradient(width * 0.53, height * 0.48, height * 0.17, width * 0.53, height * 0.48, Math.hypot(width, height) * 0.57);
    vignette.addColorStop(0, "#14201400");
    vignette.addColorStop(1, "#111d18b2");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
    const headYaw = heading - vehicleHeading;
    if (dashboard) {
      // Each strip is fixed in the jeep. Rotate its camera coordinates about the seat.
      const strips = 64, strip = dashboard.width / strips;
      const cos = Math.cos(headYaw), sin = Math.sin(headYaw);
      for (let i = 0; i < strips; i++) {
        const left = (i / strips - 0.5) * width / focal;
        const right = left + width / (strips * focal);
        const zl = cos + left * sin, zr = cos + right * sin;
        if (Math.min(zl,zr) <= 0.05) continue;
        const x1 = width / 2 + focal * (left * cos - sin) / zl;
        const x2 = width / 2 + focal * (right * cos - sin) / zr;
        if (x2 < 0 || x1 > width) continue;
        const scale = 2 / (zl + zr);
        ctx.drawImage(dashboard, i * strip, 0, strip, dashboard.height,
          x1, horizon * (1-scale), x2-x1+0.5, height * scale);
      }
    } else {
      ctx.save();
      ctx.translate(-focal * Math.tan(headYaw), 0);
      cockpit(0, steer);
      ctx.restore();
    }
    visible.sort((a, b) => a.centre - b.centre);
    return [...new Set(visible.map(item => item.animal))];
  }

  function cockpit(bob, steer) {
    const edge = height * 0.88 - bob * 0.3;
    const hood = ctx.createLinearGradient(0, edge, 0, height);
    hood.addColorStop(0, "#666747");
    hood.addColorStop(0.46, "#3e4733");
    hood.addColorStop(0.48, "#181e18");
    hood.addColorStop(1, "#111612");
    shape(ctx, hood, [0,height,0,edge + height * 0.042,width * 0.19,edge,width * 0.73,edge,width,edge + height * 0.065,width,height]);
    ctx.strokeStyle = "#92927480";
    ctx.lineWidth = Math.max(1, height * 0.002);
    ctx.beginPath();
    ctx.moveTo(width * 0.14, edge + height * 0.058); ctx.lineTo(width * 0.29, edge + height * 0.011);
    ctx.moveTo(width * 0.78, edge + height * 0.058); ctx.lineTo(width * 0.65, edge + height * 0.011);
    ctx.stroke();
    const wheelX = width * 0.77, wheelY = height * 1.04 - bob * 0.35;
    const radius = height * 0.115;
    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate(steer * 0.64);
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU);
    ctx.strokeStyle = "#121613"; ctx.lineWidth = height * 0.026; ctx.stroke();
    ctx.strokeStyle = "#5d6054"; ctx.lineWidth = Math.max(1, height * 0.003); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-radius, -radius * 0.20); ctx.lineTo(0, 0); ctx.lineTo(radius, -radius * 0.20);
    ctx.strokeStyle = "#242823"; ctx.lineWidth = height * 0.016; ctx.stroke();
    ctx.restore();
  }

  return render;
}
