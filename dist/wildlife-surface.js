'use strict';

// Draw the posed body parts with smooth surface normals and photographic coat detail.
// Coordinates identify opaque patches in the six-species reference atlas (420-unit grid).
const coatRegions = {
  deer: [[53,57,121,85],[145,38,162,52]],
  elephant: [[255,31,304,77],[337,18,360,46]],
  gaur: [[52,179,116,216],[151,177,180,192]],
  peafowl: [[296,209,328,233],[374,163,384,184]],
  tiger: [[43,303,131,340],[163,301,184,322]],
  lion: [[260,319,321,345],[371,306,394,331]]
};

function createWildlifeSurface() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true, premultipliedAlpha:false});
  if (!gl || typeof gl.VERTEX_SHADER !== 'number') return null;
  const vertex = `
    attribute vec3 unit;
    uniform mat4 camera;
    uniform vec3 centre, radii;
    uniform vec2 rotation;
    varying vec3 normal, surface;
    void main() {
      mat3 turn = mat3(rotation.x,rotation.y,0., -rotation.y,rotation.x,0., 0.,0.,1.);
      normal = turn * (unit / radii);
      surface = unit;
      gl_Position = camera * vec4(centre + turn * (unit * radii),1.);
    }`;
  const fragment = `
    precision mediump float;
    varying vec3 normal, surface;
    uniform vec3 colour;
    uniform vec4 region;
    uniform sampler2D atlas;
    uniform float textureMix, fog, facing;
    void main() {
      vec3 n = normalize(normal);
      vec2 uv = clamp(vec2(surface.x,-surface.y)*0.5+0.5,0.,1.);
      vec3 coat = mix(colour,texture2D(atlas,mix(region.xy,region.zw,uv)).rgb,textureMix);
      float light = 0.68 + 0.38 * max(0.,dot(n,normalize(vec3(-0.28*facing,0.82,-0.50*facing))));
      gl_FragColor = vec4(mix(coat*light,vec3(0.50,0.56,0.45),fog),1.);
    }`;
  function compile(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    return shader;
  }
  const program = gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const uniforms = Object.fromEntries('camera centre radii rotation region colour textureMix fog facing'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
  const vertices = [], indices = [];
  const rings = 20, slices = 36;
  for (let i=0; i<=rings; i++) {
    const v=Math.PI*(i/rings-0.5);
    for (let j=0; j<=slices; j++) {
      const u=2*Math.PI*j/slices;
      vertices.push(Math.cos(v)*Math.cos(u),Math.sin(v),Math.cos(v)*Math.sin(u));
      if (i<rings && j<slices) {
        const a=i*(slices+1)+j, b=a+slices+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const sphereVertices = gl.createBuffer(), sphereIndices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,sphereVertices);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const location=gl.getAttribLocation(program,'unit');
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,sphereIndices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const atlas = new Image();
  let loaded=false;
  atlas.onload=()=>{
    try {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
      loaded=true;
    } catch { /* Some browsers restrict image uploads from local files. */ }
  };
  atlas.src=wildlifeCoatImage;
  gl.enable(gl.DEPTH_TEST);
  const drawChital = createChitalRenderer(gl, compile);
  return function paint(ctx,item,parts,project,fog) {
    if (gl.isContextLost()) return false;
    const c=Math.cos(item.yaw), s=Math.sin(item.yaw);
    const origin=project(item.x,0,item.depth);
    if (!origin) return false;
    const extent=item.species==='elephant'?4:item.species==='deer'?1.6:2.2;
    const half=Math.ceil(origin.scale*extent*1.25);
    const target=Math.max(32,Math.min(1536,2*half));
    if (canvas.width!==target) canvas.width=canvas.height=target;
    const left=origin.x-half, top=origin.y-half*1.65;
    const homogeneous=(x,y,z)=>{
      const p=project(item.x+x*c+z*s,y,item.depth-x*s+z*c);
      if (!p) return null;
      const w=p.depth;
      return [((p.x-left)/half-1)*w,(1-(p.y-top)/half)*w,w-1,w];
    };
    const base=homogeneous(0,0,0);
    const axes=[homogeneous(1,0,0),homogeneous(0,1,0),homogeneous(0,0,1)];
    if (axes.some(a=>!a)) return false;
    gl.viewport(0,0,target,target);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const matrix = new Float32Array([...axes.flatMap(a=>a.map((v,i)=>v-base[i])),...base]);
    if (item.species === 'deer' && drawChital) {
      const mesh = buildChital(item);
      drawChital(mesh,matrix,fog);
      for (const [x,y,z] of mesh.hooves) {
        const p = project(item.x+x,0,item.depth+z);
        if (!p || y > 0.10) continue;
        ctx.fillStyle = `rgba(24,18,9,${.54*(1-y/.10)})`;
        ctx.beginPath();
        ctx.ellipse(p.x,p.y,p.scale*.071,p.scale*.018,0,0,2*Math.PI);
        ctx.fill();
      }
      ctx.drawImage(canvas,left,top,half*2,half*2);
      return true;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,sphereVertices);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,sphereIndices);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,3,gl.FLOAT,false,0,0);
    gl.uniformMatrix4fv(uniforms.camera,false,matrix);
    gl.uniform1f(uniforms.fog,fog);
    gl.uniform1f(uniforms.facing,c);
    for (const p of parts) {
      const rgb=parseInt(p.colour.slice(1),16);
      const region=coatRegions[item.species][p.size===1 && p.skin && item.species!=='peafowl'?1:0];
      gl.uniform4fv(uniforms.region,region.map(v=>v/420));
      gl.uniform1f(uniforms.textureMix,loaded && p.skin ? 0.92 : 0);
      gl.uniform3f(uniforms.centre,p.x,p.y,p.z);
      gl.uniform3f(uniforms.radii,p.rx,p.ry,p.rz);
      gl.uniform2f(uniforms.rotation,Math.cos(p.angle),Math.sin(p.angle));
      gl.uniform3f(uniforms.colour,(rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    }
    ctx.drawImage(canvas,left,top,half*2,half*2);
    return true;
  };
}
