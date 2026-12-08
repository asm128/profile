"use strict";

const cubeVertexShader = `
attribute vec4 aVertexPosition;
attribute vec2 aTextureCoord;
uniform mat4 uModelViewMatrix, uProjectionMatrix;
varying highp vec2 vTextureCoord;
void main() {
  gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition;
  vTextureCoord = aTextureCoord;
}
`;

const cubeFragmentShader = `
precision mediump float;
varying highp vec2 vTextureCoord;
uniform sampler2D uSampler;
void main() { gl_FragColor = texture2D(uSampler, vTextureCoord); }
`;

const circuitPaths = [
  [[18, 48], [92, 48], [92, 102], [119, 102]],
  [[18, 208], [72, 208], [72, 154], [119, 154]],
  [[238, 40], [172, 40], [172, 102], [137, 102]],
  [[238, 216], [184, 216], [184, 154], [137, 154]],
  [[34, 126], [86, 126], [86, 128], [119, 128]],
  [[222, 128], [170, 128], [137, 128]],
];

function pointOnCircuit(path, progress) {
  let total = 0;
  const lengths = [];
  for(let i = 1; i < path.length; ++i) {
    const length = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    lengths.push(length);
    total += length;
  }

  let distance = progress * total;
  for(let i = 0; i < lengths.length; ++i) {
    if(distance <= lengths[i]) {
      const ratio = lengths[i] ? distance / lengths[i] : 0;
      return [
        path[i][0] + (path[i + 1][0] - path[i][0]) * ratio,
        path[i][1] + (path[i + 1][1] - path[i][1]) * ratio,
      ];
    }
    distance -= lengths[i];
  }
  return path[path.length - 1];
}

function drawCubeTexture(context, size, time) {
  const scale = size / 256;
  context.save();
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const background = context.createLinearGradient(0, 0, 256, 256);
  background.addColorStop(0, "#07120d");
  background.addColorStop(1, "#0b0e12");
  context.fillStyle = background;
  context.fillRect(0, 0, 256, 256);

  context.strokeStyle = "rgba(97, 208, 149, 0.12)";
  context.lineWidth = 1;
  for(let coordinate = 16; coordinate < 256; coordinate += 16) {
    context.beginPath();
    context.moveTo(coordinate, 0);
    context.lineTo(coordinate, 256);
    context.moveTo(0, coordinate);
    context.lineTo(256, coordinate);
    context.stroke();
  }

  context.strokeStyle = "rgba(97, 208, 149, 0.72)";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.lineJoin = "round";
  for(const path of circuitPaths) {
    context.beginPath();
    context.moveTo(path[0][0], path[0][1]);
    for(let i = 1; i < path.length; ++i)
      context.lineTo(path[i][0], path[i][1]);
    context.stroke();
  }

  const pulse = (time * .24) % 1;
  for(let i = 0; i < circuitPaths.length; ++i) {
    const point = pointOnCircuit(circuitPaths[i], (pulse + i / circuitPaths.length) % 1);
    context.shadowColor = "#e3b341";
    context.shadowBlur = 12;
    context.fillStyle = "#e3b341";
    context.beginPath();
    context.arc(point[0], point[1], 5, 0, Math.PI * 2);
    context.fill();
  }
  context.shadowBlur = 0;

  context.fillStyle = "#101b17";
  context.strokeStyle = "#e8edf2";
  context.lineWidth = 3;
  context.fillRect(112, 92, 32, 72);
  context.strokeRect(112, 92, 32, 72);
  context.fillStyle = "#e8edf2";
  context.font = "700 18px Consolas, monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("IO", 128, 128);

  const scanY = (time * 42) % 256;
  const scan = context.createLinearGradient(0, scanY - 14, 0, scanY + 14);
  scan.addColorStop(0, "rgba(97, 208, 149, 0)");
  scan.addColorStop(.5, "rgba(97, 208, 149, 0.18)");
  scan.addColorStop(1, "rgba(97, 208, 149, 0)");
  context.fillStyle = scan;
  context.fillRect(0, scanY - 14, 256, 28);

  context.restore();
}

function compileCubeShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if(gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    return shader;
  console.error(gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

function createCubeProgram(gl) {
  const vertexShader = compileCubeShader(gl, gl.VERTEX_SHADER, cubeVertexShader);
  const fragmentShader = compileCubeShader(gl, gl.FRAGMENT_SHADER, cubeFragmentShader);
  if(!vertexShader || !fragmentShader)
    return null;

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if(gl.getProgramParameter(program, gl.LINK_STATUS))
    return program;
  console.error(gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

function createFrameStats() {
  const fps = document.getElementById("cube-fps");
  const frameTime = document.getElementById("cube-frame-time");
  const tooltip = document.getElementById("cube-tooltip");
  let previousFrame;
  return now => {
    if(previousFrame === undefined) {
      previousFrame = now;
      return;
    }
    const lastFrame = now - previousFrame;
    previousFrame = now;
    if(lastFrame <= 0)
      return;
    fps.textContent = `FPS ${(1000 / lastFrame).toFixed(2)}`;
    frameTime.textContent = `Frame ${lastFrame.toFixed(2)} ms`;
    tooltip.textContent = `${fps.textContent} · ${frameTime.textContent}`;
  };
}

function startCanvasFallback(canvas, frameStats) {
  const context = canvas.getContext("2d");
  if(!context)
    return 0;
  const render = now => {
    drawCubeTexture(context, canvas.width, now * .001);
    frameStats(now);
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
  return 1;
}

function startCube(gl, canvas, frameStats) {
  const engine=new llc.SEngine(),params=new llc.SParamsBox();
  params.Origin=new llc.n3(1,1,1,llc.f2_t);params.HalfSizes=new llc.n3(1,1,1,llc.f2_t);
  const cube=engine.CreateBox(params,"Logo cube");
  engine.SetPosition(cube,new llc.n3(0,0,12,llc.f2_t));
  const scene=engine.Scene,graphics=scene.Graphics,node=scene.RenderNodes.RenderNodes[engine.GetRenderNode(cube)],mesh=graphics.Meshes.Elements[node.Mesh];
  const indexBuffers=[],vertexBuffers=[];
  if(llc.d3dCreateBuffersFromEngineMeshes(gl,graphics.Meshes,graphics.Buffers,indexBuffers,vertexBuffers)<0)return 0;
  const program=createCubeProgram(gl);if(!program)return 0;gl.useProgram(program);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffers[node.Mesh]);gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffers[node.Mesh]);
  const position=gl.getAttribLocation(program,"aVertexPosition"),uv=gl.getAttribLocation(program,"aTextureCoord");
  gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,32,0);
  gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,32,24);
  const modelViewLocation=gl.getUniformLocation(program,"uModelViewMatrix"),projectionLocation=gl.getUniformLocation(program,"uProjectionMatrix");
  const textureCanvas=document.createElement("canvas");textureCanvas.width=textureCanvas.height=256;
  const textureContext=textureCanvas.getContext("2d"),texture=gl.createTexture();
  drawCubeTexture(textureContext,256,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas);gl.uniform1i(gl.getUniformLocation(program,"uSampler"),0);
  const projection=new llc.m4(null,llc.f2_t),axis=new llc.n3(1,1,1,llc.f2_t).Normalized();
  projection.FieldOfView(llc.math_pi/4,canvas.width/canvas.height,.1,100);
  gl.viewport(0,0,canvas.width,canvas.height);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);
  const indexCount=graphics.Buffers.Elements[mesh.GeometryBuffers[0]].Data.length/graphics.Buffers.Elements[mesh.GeometryBuffers[0]].Desc.Format.TotalBytes();
  const parts=Array.from({length:indexCount/3},(_,index)=>{
    const part=engine.Clone(cube,false,false,false),slice=new llc.SGeometrySlice();
    slice.Slice=new llc.range(index*3,3,llc.u2_t);
    scene.RenderNodes.RenderNodes[engine.GetRenderNode(part)].Slice=mesh.GeometrySlices.push(slice)-1;
    engine.SetPhysicsActive(part,false);return part;
  });
  const sparks=Array.from({length:20},()=>{const spark=engine.Clone(cube,false,false,false);engine.SetMeshScale(spark,new llc.n3(.035,.035,.035,llc.f2_t));engine.SetPhysicsActive(spark,false);return spark;});
  const sparkTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,sparkTexture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,192,66,255]));
  const launchOrientation=new llc.quat(0,0,0,1,llc.f2_t),hitPixel=new Uint8Array(4);
  let explosion=null,debris=null,explosionTime=0,pendingClick=null,activations=0;
  const startExplosion=()=>{
    if(explosion)return;
    const center=new llc.n3(0,0,0,llc.f2_t),fragments=new ghg.SDebris();engine.GetPosition(cube,center);engine.GetOrientation(cube,launchOrientation);
    fragments.SpawnSpherical(parts.length,center,13,2.8);explosion=new ghg.SExplosion();explosion.Particles=fragments.Particles;
    parts.forEach((part,index)=>explosion.Slices.push_back(new llc.range(index,1,llc.u1_t)));
    debris=new ghg.SDebris();debris.SpawnSpherical(sparks.length,center,13,2.8);explosionTime=0;canvas.dataset.explosions=String(++activations);
  };
  canvas.setAttribute("role","button");canvas.setAttribute("aria-label","Explode the rotating 3D cube");canvas.tabIndex=0;canvas.style.cursor="pointer";
  canvas.addEventListener("click",event=>{if(!explosion)pendingClick={x:event.clientX,y:event.clientY};});
  canvas.addEventListener("keydown",event=>{if(event.key!=="Enter"&&event.key!==" ")return;event.preventDefault();event.stopPropagation();startExplosion();});
  const drawEntity=entity=>{
    llc.updateEntityTransforms(entity,engine.Entities.Entities[entity],engine.Entities,engine.Integrator,scene.RenderNodes);
    const nodeId=engine.GetRenderNode(entity),renderNode=scene.RenderNodes.RenderNodes[nodeId],slice=mesh.GeometrySlices[renderNode.Slice].Slice;
    const model=scene.RenderNodes.BaseTransforms[nodeId].Model.operatorMultiply(scene.RenderNodes.Transforms[nodeId].Model);
    gl.uniformMatrix4fv(modelViewLocation,false,model.Value);gl.drawElements(gl.TRIANGLES,slice.Count,gl.UNSIGNED_SHORT,slice.Offset*Uint16Array.BYTES_PER_ELEMENT);
  };
  let textureTime=-1,frames=0,lastRenderTime;
  const render=now=>{
    const time=now*.001,duration=lastRenderTime===undefined?0:llc.clamped((now-lastRenderTime)*.001,0,.05);lastRenderTime=now;
    if(time-textureTime>=1/30){drawCubeTexture(textureContext,256,time);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas);textureTime=time;}
    gl.clearColor(.043,.055,.071,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    engine.SetOrientation(cube,new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(axis,time*.5));
    if(explosion){
      explosionTime+=duration;explosion.Update(duration);debris.Update(duration);
      explosion.Slices.forEach((slice,index)=>{
        const part=parts[slice.Offset],spinAxis=new llc.n3(0,0,0,llc.f2_t);if(slice.Offset%2)spinAxis.z=1;else if(slice.Offset%3)spinAxis.x=1;else if(slice.Offset%5)spinAxis.y=1;
        engine.SetPosition(part,explosion.Particles.Position[index]);engine.SetOrientation(part,launchOrientation.operatorMultiply(new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(spinAxis,spinAxis.LengthSquared()?explosionTime*2:0)));
      });
      debris.Particles.Position.forEach((position,index)=>{engine.SetPosition(sparks[index],position);engine.SetOrientation(sparks[index],launchOrientation);});
      if(!explosion.Slices.length&&!debris.Particles.Position.length){explosion=null;debris=null;}
    }
    gl.uniformMatrix4fv(projectionLocation,false,projection.Value);gl.bindTexture(gl.TEXTURE_2D,texture);
    if(explosion){explosion.Slices.forEach(slice=>drawEntity(parts[slice.Offset]));gl.bindTexture(gl.TEXTURE_2D,sparkTexture);debris.Particles.Position.forEach((_,index)=>drawEntity(sparks[index]));}
    else drawEntity(cube);
    if(pendingClick){
      const bounds=canvas.getBoundingClientRect(),x=Math.floor((pendingClick.x-bounds.left)*canvas.width/bounds.width),y=canvas.height-1-Math.floor((pendingClick.y-bounds.top)*canvas.height/bounds.height);pendingClick=null;
      if(x>=0&&x<canvas.width&&y>=0&&y<canvas.height){gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,hitPixel);if(hitPixel[0]!==11||hitPixel[1]!==14||hitPixel[2]!==18)startExplosion();}
    }
    const model=scene.RenderNodes.BaseTransforms[engine.GetRenderNode(cube)].Model.operatorMultiply(scene.RenderNodes.Transforms[engine.GetRenderNode(cube)].Model);
    canvas.dataset.exploding=String(Boolean(explosion));canvas.dataset.fragments=String(explosion?explosion.Slices.length:0);canvas.dataset.sparks=String(debris?debris.Particles.Position.length:0);canvas.setAttribute("aria-busy",String(Boolean(explosion)));
    canvas.dataset.renderer="WebGL";canvas.dataset.frame=String(++frames);canvas.dataset.orientation=JSON.stringify(model.Value.slice(0,12));frameStats(now);requestAnimationFrame(render);
  };
  requestAnimationFrame(render);return 1;
}
function initLogo(){const canvas=document.getElementById("hero-cube-canvas"),gl=canvas.getContext("webgl"),stats=createFrameStats();return gl?startCube(gl,canvas,stats):startCanvasFallback(canvas,stats);}
