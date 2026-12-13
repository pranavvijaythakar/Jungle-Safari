'use strict';

// Build connected cross-sections in metres. Each ring follows the skeleton,
// so the silhouette, spots, lighting and hoof positions move together.
function buildChital(item) {
  const { travelled, clock, walkBlend, attention } = item;
  const gait = wildlifeGaits.deer;
  const phase = travelled * 2 * Math.PI / gait.stride;
  const sway = Math.sin(phase) * walkBlend;
  const rise = -0.017 * Math.cos(2 * phase) * walkBlend;
  const breath = 0.006 * Math.sin(clock * 2.4);
  const vertices = [], indices = [], hooves = [];
  const chestnut = [0.69, 0.37, 0.16], buff = [0.83, 0.60, 0.37];
  const ivory = [0.93, 0.85, 0.70], dark = [0.13, 0.085, 0.056];
  const horn = [0.53, 0.40, 0.25];
  const stride = 10;

  // Each row gives the centre, lateral radius and depth of one cross-section.
  function sweep(rows, colour, segments = 12, spotted = false) {
    const first = vertices.length / stride;
    for (let i = 0; i < rows.length; i++) {
      const [x,y,z,r,w] = rows[i];
      const a = rows[Math.max(0,i-1)], b = rows[Math.min(i+1,rows.length-1)];
      const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2];
      const length = Math.hypot(dx,dy,dz) || 1;
      const planar = Math.hypot(dx,dy) || 1;
      const ux = -dy/planar, uy = dx/planar;
      const vx = -uy*dz/length, vy = ux*dz/length, vz = planar/length;
      const taper = (a[3]-b[3])/length;
      for (let j = 0; j < segments; j++) {
        const t = j*2*Math.PI/segments, c = Math.cos(t), s = Math.sin(t);
        const nx = ux*c + vx*s, ny = uy*c + vy*s, nz = vz*s;
        const tone = spotted && c < -0.68 ? ivory : colour;
        vertices.push(x+ux*r*c+vx*w*s, y+uy*r*c+vy*w*s, z+vz*w*s,
          nx+taper*dx/length,ny+taper*dy/length,nz+taper*dz/length,
          ...tone, spotted ? 1 : 0);
        if (i === 0) continue;
        const k = first + i*segments, m = k+j, n = k+(j+1)%segments;
        indices.push(m-segments,m,n,n,n-segments,m-segments);
      }
    }
  }

  sweep([
    [-.68,1.01,.03*sway,.015,.018],[-.63,1.02,.03*sway,.159,.126],
    [-.52,1.01,.03*sway,.235,.193],[-.36,.99,.024*sway,.228,.19],
    [-.2,.977,.01*sway,.206,.18],[.04,.95+breath,0,.237,.209],
    [.24,.963,-.016*sway,.271,.213],[.39,1.004,-.02*sway,.26,.186],
    [.5,1.05,-.02*sway,.189,.145],[.55,1.09,0,.069,.078]
  ].map(([x,y,z,r,w])=>[x,y+rise,z,r,w]),chestnut,32,true);

  for (const side of [-1,1]) {
    for (const hind of [false,true]) {
      const offset = (side === 1 ? .5 : 0) + (hind ? 0 : .75);
      const foot = wildlifeFoot(gait,travelled,offset,walkBlend);
      const base = hind ? -.433 : .366;
      const x = base+foot.forward, y = foot.lift;
      const z = side*.127, muscle = side*.026*sway*(hind ? 1 : -1);
      const joint = base + foot.forward*.42 + (hind ? -.112 : .026);
      const jointY = .374 + y*.74;
      const knee = base + foot.forward*.2 + (hind ? .092 : -.056) + muscle;
      sweep([
        [base,1.17+rise,z,.012,.012],
        [base+muscle,.99+rise,z,hind?.165:.12,.092],
        [base+muscle,.84+rise,z,hind?.149:.098,.083],
        [knee,.64+y*.5,z,.061,.051],
        [joint,jointY+.037,z,.038,.031],
        [joint,jointY,z,.033,.028],
        [x-.018,.126+y,z,.019,.022],
        [x-.015,.094+y,z,.028,.025],
        [x,.054+y,z,.021,.021]
      ], side > 0 ? [0.43,0.25,0.13] : chestnut);
      sweep([[x,.075+y,z,.019,.019],[x+.008,.041+y,z,.034,.027],
        [x+.021,.005+y,z,.044,.028],[x+.021,y,z,.001,.001]],dark,10);
      hooves.push([x,y,z]);
    }
  }
  const headY = 1.485+rise+.014*sway+.009*Math.sin(clock*2.2);
  const turn = attention*.98 + .11*Math.sin(clock*1.4);
  const head = ([x,y,z,r,w]) => [.657+x*Math.cos(turn)+z*Math.sin(turn),
    headY+y,-x*Math.sin(turn)+z*Math.cos(turn),r,w];
  sweep([[.30,1.03+rise,0,.188,.145],[.456,1.134+rise,0,.176,.141],
    [.553,1.28+rise,0,.124,.101],[.608,headY-.05,0,.098,.086],
    [.682,headY,.002,.064,.065]],chestnut,20);
  sweep([[-.089,.018,0,.016,.018],[-.055,.025,0,.091,.084],
    [.024,.006,0,.115,.093],[.102,-.01,0,.088,.078],
    [.168,-.05,0,.059,.054],[.235,-.077,0,.052,.046],[.261,-.08,0,.025,.032]].map(head),buff,22);
  sweep([[.206,-.067,0,.018,.03],[.246,-.07,0,.038,.049],[.271,-.077,0,.008,.02]].map(head),dark);
  sweep([[.065,-.072,0,.016,.035],[.154,-.107,0,.024,.047],[.241,-.118,0,.011,.033]].map(head),ivory);
  for (const side of [-1,1]) {
    const flick = .042*Math.cos(clock*4+side)*Math.pow(Math.cos(clock*1.7),8);
    sweep([[-.014,.069,.05*side,.02,.012],[-.06,.134,.119*side,.047,.026],
      [-.108,.189+flick,.176*side,.036,.017],[-.136,.21+flick,.205*side,.001,.001]].map(head),chestnut);
    for (const [radius,col,z,dy] of [[.027,ivory,.083,0],[.019,dark,.089,.003],[.004,ivory,.102,.011]]) {
      sweep([[-1,.001],[0,radius],[1,.001]].map(([k,r])=>head([.071+k*radius*1.24,.025+dy,z*side,r,r*.67])),col);
    }
    if (item.stag) {
      const tine = rows => sweep(rows.map(([x,y,z,r])=>head([x,y,z*side,r,r])),horn,9);
      tine([[0,.086,.04,.025],[-.015,.202,.072,.021],[-.132,.355,.15,.015],
        [-.24,.49,.206,.01],[-.23,.602,.235,.001]]);
      tine([[-.026,.206,.076,.016],[.065,.279,.102,.01],[.098,.369,.108,.001]]);
      tine([[-.169,.408,.173,.013],[-.102,.497,.203,.008],[-.074,.581,.227,.001]]);
    }
  }
  sweep([[-.592,1.125+rise,0,.036,.042],[-.694,1.064+rise,.022*sway,.056,.038],
    [-.735,.93+rise,.035*sway,.004,.005]],ivory);
  return { vertices:new Float32Array(vertices), indices:new Uint16Array(indices), hooves };
}

function createChitalRenderer(gl, compile) {
  const program = gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,`
    attribute vec3 position, normal, tint;
    attribute float spots;
    uniform mat4 camera;
    varying vec3 n, coat, local;
    varying float patterned;
    void main(){
      n=normal; coat=tint; local=position; patterned=spots;
      gl_Position=camera*vec4(position,1.);
    }`));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 n, coat, local;
    varying float patterned;
    uniform float fog;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec3 N=normalize(n);
      vec3 colour=coat;
      if (patterned>0.5){
        vec2 uv=vec2(local.x,local.y+0.06*sin(local.x*6.0))*vec2(11.,13.);
        uv.x+=floor(uv.y)*0.53;
        vec2 cell=floor(uv);
        vec2 d=fract(uv)-0.5+0.31*(vec2(hash(cell),hash(cell+5.))-0.5);
        float dotSize=0.12+0.12*hash(cell-2.);
        float mark=1.-smoothstep(dotSize-0.055,dotSize+0.055,length(d));
        colour=mix(colour,vec3(.99,.91,.76),mark*smoothstep(.83,.96,local.y));
        colour*=1.-0.28*smoothstep(.80,1.,N.y);
      }
      float grain=hash(floor(vec2(local.x*320.,local.y*680.)));
      float sun=max(0.,dot(N,normalize(vec3(-.42,.84,-.33))));
      vec3 lit=colour*(vec3(.50,.54,.55)+sun*vec3(.67,.60,.48)+.065*(grain-.5));
      gl_FragColor=vec4(mix(lit,vec3(.50,.56,.45),fog),1.);
    }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  const positionBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
  const camera = gl.getUniformLocation(program,'camera'), fog = gl.getUniformLocation(program,'fog');
  const attributes = ['position','normal','tint','spots'].map(name=>gl.getAttribLocation(program,name));
  return (mesh,matrix,haze) => {
    gl.useProgram(program);
    gl.uniformMatrix4fv(camera,false,matrix);
    gl.uniform1f(fog,haze);
    gl.bindBuffer(gl.ARRAY_BUFFER,positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.DYNAMIC_DRAW);
    attributes.forEach((location,i)=>{
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,i===3?1:3,gl.FLOAT,false,40,i*12);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
    for (const location of attributes) gl.disableVertexAttribArray(location);
  };
}
