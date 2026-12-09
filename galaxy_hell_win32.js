(function (ghg,llc) {
	"use strict";
	const sourceURI = document.currentScript.src;
	ghg.drawDebrisGPU = function drawDebrisGPU(renderer,game) {
		const debris=game.DecoState.Debris,count=debris.Particles.Position.length,device=renderer.DeviceResources;
		if(!count){if(renderer.WebDebris)renderer.WebDebris.count=0;return 0;}
		const previous={program:device.getParameter(device.CURRENT_PROGRAM),layout:device.getParameter(device.VERTEX_ARRAY_BINDING),buffer:device.getParameter(device.ARRAY_BUFFER_BINDING),blend:device.isEnabled(device.BLEND),depth:device.isEnabled(device.DEPTH_TEST),cull:device.isEnabled(device.CULL_FACE),depthMask:device.getParameter(device.DEPTH_WRITEMASK),depthFunc:device.getParameter(device.DEPTH_FUNC),srcRGB:device.getParameter(device.BLEND_SRC_RGB),dstRGB:device.getParameter(device.BLEND_DST_RGB),srcAlpha:device.getParameter(device.BLEND_SRC_ALPHA),dstAlpha:device.getParameter(device.BLEND_DST_ALPHA),equationRGB:device.getParameter(device.BLEND_EQUATION_RGB),equationAlpha:device.getParameter(device.BLEND_EQUATION_ALPHA)};
		try{
			if(!renderer.WebDebris){
				const bytes=[];if(llc.fileToMemory(new URL("galaxy_hell_win32.glsl",sourceURI).href,bytes)<0)return -1;
				const source=bytes.map(value=>String.fromCharCode(value)).join(""),vertex=device.createShader(device.VERTEX_SHADER),pixel=device.createShader(device.FRAGMENT_SHADER),program=device.createProgram();
				device.shaderSource(vertex,"#version 300 es\n#define GALAXY_HELL_DEBRIS_VERTEX\n"+source);device.shaderSource(pixel,"#version 300 es\n#define GALAXY_HELL_DEBRIS_PIXEL\n"+source);device.compileShader(vertex);device.compileShader(pixel);device.attachShader(program,vertex);device.attachShader(program,pixel);device.linkProgram(program);
				if(!device.getProgramParameter(program,device.LINK_STATUS)){console.error(device.getShaderInfoLog(vertex),device.getShaderInfoLog(pixel),device.getProgramInfoLog(program));device.deleteShader(vertex);device.deleteShader(pixel);device.deleteProgram(program);return -1;}device.deleteShader(vertex);device.deleteShader(pixel);
				const layout=device.createVertexArray(),buffer=device.createBuffer();if(!layout||!buffer)return -1;
				device.bindVertexArray(layout);device.bindBuffer(device.ARRAY_BUFFER,buffer);device.enableVertexAttribArray(0);device.vertexAttribPointer(0,4,device.FLOAT,false,32,0);device.enableVertexAttribArray(1);device.vertexAttribPointer(1,4,device.FLOAT,false,32,16);
				renderer.WebDebris={program,layout,buffer,data:new Float32Array(0),count:0,projection:device.getUniformLocation(program,"DebrisProjection"),pixels:device.getUniformLocation(program,"DebrisPixels")};
			}
			const stream=renderer.WebDebris;device.bindVertexArray(stream.layout);device.bindBuffer(device.ARRAY_BUFFER,stream.buffer);
			if(stream.data.length<count*8){stream.data=new Float32Array(Math.max(count*8,stream.data.length*2));device.bufferData(device.ARRAY_BUFFER,stream.data.byteLength,device.DYNAMIC_DRAW);}
			for(let i=0;i<count;++i){const position=debris.Particles.Position[i],color=ghg.DEBRIS_COLORS[i%ghg.DEBRIS_COLORS.length],offset=i*8;stream.data[offset]=position.x;stream.data[offset+1]=position.y;stream.data[offset+2]=position.z;stream.data[offset+3]=debris.Brightness[i];stream.data[offset+4]=((color>>>16)&255)/255;stream.data[offset+5]=((color>>>8)&255)/255;stream.data[offset+6]=(color&255)/255;stream.data[offset+7]=1;}
			device.bufferSubData(device.ARRAY_BUFFER,0,stream.data.subarray(0,count*8));device.useProgram(stream.program);device.uniformMatrix4fv(stream.projection,false,renderer.WebShotProjection.Value);
			const projection=renderer.WebShotProjection.Value;device.uniform1f(stream.pixels,Math.hypot(projection[1],projection[5],projection[9])*renderer.ShotSourceTarget.Metrics.y);
			device.enable(device.DEPTH_TEST);device.depthFunc(device.LEQUAL);device.depthMask(false);device.disable(device.CULL_FACE);device.enable(device.BLEND);device.blendEquation(device.FUNC_ADD);device.blendFunc(device.SRC_ALPHA,device.ONE);device.drawArrays(device.POINTS,0,count);stream.count=count;return 0;
		}finally{device.useProgram(previous.program);device.bindVertexArray(previous.layout);device.bindBuffer(device.ARRAY_BUFFER,previous.buffer);device.depthMask(previous.depthMask);device.depthFunc(previous.depthFunc);device.blendFuncSeparate(previous.srcRGB,previous.dstRGB,previous.srcAlpha,previous.dstAlpha);device.blendEquationSeparate(previous.equationRGB,previous.equationAlpha);for(const [cap,enabled]of[[device.BLEND,previous.blend],[device.DEPTH_TEST,previous.depth],[device.CULL_FACE,previous.cull]])if(enabled)device.enable(cap);else device.disable(cap);}
	};
	ghg.drawShipLabelGPU = function drawShipLabelGPU(renderer,game,iShip,matrixVP,targetMetrics) {
		const pixels = renderer.LabelPixels || (renderer.LabelPixels = new llc.array_pod());
		if(renderer.WebGaugesOnly||renderer.WebShowPilotLabels===false)pixels.clear();
		else if (ghg.getShipLabelCoords(game,iShip,matrixVP,targetMetrics,game.DecoState.FontManager.Fonts[10],pixels) < 0) return -1;
		if (pixels.length === 0&&!renderer.WebGaugesOnly&&(iShip!==0||!game.DecoState.ScoreParticles.Scores.length)) return 0;
		const device = renderer.DeviceResources;
		const manager=game.ShipState.SpaceshipManager,parts=manager.ShipParts[iShip],compact=renderer.WebGaugesOnly&&game.PlayState.Constants.Players===1,scale=Math.min(devicePixelRatio||1,targetMetrics.x/(game.PlayState.Constants.Players>2?parts.length*149+24:compact?170:350),targetMetrics.y/(compact?parts.length*52+40:480));
		const bottom=Math.max(100*scale,110*(devicePixelRatio||1)),font=game.DecoState.FontManager.Fonts[1],legend="Life  Delay / Heat",legendX=Math.max(4,Math.min(targetMetrics.x-font.CharSize.x*legend.length-4,iShip<2?(iShip?targetMetrics.x-157*scale:12*scale):(targetMetrics.x-parts.length*149*scale)*.5)),legendY=iShip<2?(targetMetrics.y-parts.length*52*scale)*.5-font.CharSize.y-3:(iShip===2?targetMetrics.y-bottom-font.CharSize.y-3:62*scale);
		if(renderer.WebShowGauges!==false)llc.textLineRaster(targetMetrics,font.CharSize,new llc.rect2(new llc.n2(legendX,legendY,llc.s1_t),new llc.n2(font.CharSize.x*legend.length,font.CharSize.y,llc.s1_t),llc.s1_t),font.Texture,legend,pixels);
		const color = new llc.SColorBGRA(game.Pilots[iShip].Color); color.a = manager.ShipCores[iShip].Health > 0 ? 255 : 51;
		const textBatches=[{pixels,color:[color.r/255,color.g/255,color.b/255,color.a/255],depth:null}];
		if(iShip===0&&!renderer.WebGaugesOnly){
			const scores=game.DecoState.ScoreParticles,scoreFont=game.DecoState.FontManager.Fonts[8],cache=renderer.ScorePixels||(renderer.ScorePixels=[]);
			scores.Scores.forEach(function(score,index){
				const point=matrixVP.Transform(scores.Particles.Position[index]);if(point.z<0||point.z>1||point.x<0||point.x>=targetMetrics.x||point.y<0||point.y>=targetMetrics.y)return;
				const text=String(score.Score),coords=cache[index]||(cache[index]=new llc.array_pod()),rectangle=new llc.rect2(new llc.n2(Math.trunc(point.x)-Math.trunc(scoreFont.CharSize.x*text.length/2),Math.trunc(point.y)-Math.trunc(scoreFont.CharSize.y/2),llc.s1_t),new llc.n2(scoreFont.CharSize.x*text.length,scoreFont.CharSize.y,llc.s1_t),llc.s1_t);coords.clear();
				llc.textLineRaster(targetMetrics,scoreFont.CharSize,rectangle,scoreFont.Texture,text,coords);const brightness=llc.clamped(score.Brightness,0,1);textBatches.push({pixels:coords,color:[1-brightness,brightness,0,brightness],depth:point.z});
			});
			renderer.ScoreParticleDrawCount=textBatches.length-1;
		}
		if (!renderer.LabelProgram) {
			const bytes = []; if (llc.fileToMemory(new URL("galaxy_hell_win32.glsl",sourceURI).href,bytes) < 0) return -1;
			const source = bytes.map(function (value) { return String.fromCharCode(value); }).join(""), vertex = device.createShader(device.VERTEX_SHADER), pixel = device.createShader(device.FRAGMENT_SHADER);
			device.shaderSource(vertex,"#version 300 es\n#define GALAXY_HELL_LABEL_VERTEX\n"+source); device.shaderSource(pixel,"#version 300 es\n"+source); device.compileShader(vertex); device.compileShader(pixel);
			if (!device.getShaderParameter(vertex,device.COMPILE_STATUS) || !device.getShaderParameter(pixel,device.COMPILE_STATUS)) { console.error(device.getShaderInfoLog(vertex),device.getShaderInfoLog(pixel)); device.deleteShader(vertex); device.deleteShader(pixel); return -1; }
			const program = device.createProgram(); device.attachShader(program,vertex); device.attachShader(program,pixel); device.linkProgram(program); device.deleteShader(vertex); device.deleteShader(pixel);
			if (!device.getProgramParameter(program,device.LINK_STATUS)) { console.error(device.getProgramInfoLog(program)); device.deleteProgram(program); return -1; }
			renderer.LabelProgram = program; renderer.LabelMetrics = device.getUniformLocation(program,"LabelTargetMetrics"); renderer.LabelColor = device.getUniformLocation(program,"LabelColor"); renderer.LabelBuffer = device.createBuffer(); renderer.LabelLayout = device.createVertexArray(); if (!renderer.LabelBuffer || !renderer.LabelLayout) return -1;
			renderer.LabelGaugeMode=device.getUniformLocation(program,"LabelGaugeMode");renderer.LabelGaugeRect=device.getUniformLocation(program,"LabelGaugeRect");renderer.LabelGaugeRatios=device.getUniformLocation(program,"LabelGaugeRatios");
			renderer.LabelDepth=device.getUniformLocation(program,"LabelDepth");
		}
		const previous = {program:device.getParameter(device.CURRENT_PROGRAM),layout:device.getParameter(device.VERTEX_ARRAY_BINDING),buffer:device.getParameter(device.ARRAY_BUFFER_BINDING),blend:device.isEnabled(device.BLEND),depth:device.isEnabled(device.DEPTH_TEST),cull:device.isEnabled(device.CULL_FACE),depthMask:device.getParameter(device.DEPTH_WRITEMASK),depthFunc:device.getParameter(device.DEPTH_FUNC),srcRGB:device.getParameter(device.BLEND_SRC_RGB),dstRGB:device.getParameter(device.BLEND_DST_RGB),srcAlpha:device.getParameter(device.BLEND_SRC_ALPHA),dstAlpha:device.getParameter(device.BLEND_DST_ALPHA),equationRGB:device.getParameter(device.BLEND_EQUATION_RGB),equationAlpha:device.getParameter(device.BLEND_EQUATION_ALPHA)};
		try {
			device.useProgram(renderer.LabelProgram);device.uniform2f(renderer.LabelMetrics,targetMetrics.x,targetMetrics.y);device.bindVertexArray(renderer.LabelLayout);device.bindBuffer(device.ARRAY_BUFFER,renderer.LabelBuffer);device.enableVertexAttribArray(0);device.vertexAttribPointer(0,2,device.UNSIGNED_SHORT,false,4,0);
			device.viewport(0,0,targetMetrics.x,targetMetrics.y);device.depthMask(false);device.disable(device.CULL_FACE);device.enable(device.BLEND);device.blendEquation(device.FUNC_ADD);device.blendFuncSeparate(device.SRC_ALPHA,device.ONE_MINUS_SRC_ALPHA,device.ONE,device.ONE_MINUS_SRC_ALPHA);device.uniform1i(renderer.LabelGaugeMode,0);
			textBatches.forEach(function(batch){const coordinates=new Uint16Array(batch.pixels.length*2);batch.pixels.forEach((point,index)=>{coordinates[index*2]=point.x;coordinates[index*2+1]=point.y;});device.bufferData(device.ARRAY_BUFFER,coordinates,device.DYNAMIC_DRAW);device.uniform4fv(renderer.LabelColor,batch.color);device.uniform1f(renderer.LabelDepth,batch.depth===null?0:2*batch.depth-1);if(batch.depth===null)device.disable(device.DEPTH_TEST);else{device.enable(device.DEPTH_TEST);device.depthFunc(device.LEQUAL);}device.drawArrays(device.POINTS,0,batch.pixels.length);});
			// Original guiUpdatePlayerPlay module gauges, sharing the existing GPU overlay program.
			device.disable(device.DEPTH_TEST);device.uniform1f(renderer.LabelDepth,0);
			device.uniform1i(renderer.LabelGaugeMode,1);
			if(renderer.WebShowGauges!==false)for(let iOrbiter=0;iOrbiter<parts.length;++iOrbiter){
				const orbiter=manager.Orbiters[parts[iOrbiter]],weapon=game.ShipState.WeaponManager.Weapons[orbiter.Weapon];
				const healthRatio=llc.f2_t(llc.clamped(orbiter.Health.Weight(),0,1)),ratioOverheat=orbiter.Health.Value>0&&weapon.Trigger.Overheat.Limit>0?llc.f2_t(weapon.Trigger.Overheat.WeightClamp()):0,ratioDelay=orbiter.Health.Value>0?(weapon.Trigger.Delay.Limit>0?llc.f2_t(weapon.Trigger.Delay.WeightClamp()):1):0;
				const x=iShip<2?(iShip?targetMetrics.x-157*scale:12*scale):(targetMetrics.x-parts.length*149*scale)*.5+iOrbiter*149*scale,y=iShip<2?(targetMetrics.y-parts.length*52*scale)*.5+iOrbiter*52*scale:(iShip===2?targetMetrics.y-bottom:12*scale);
				device.uniform3f(renderer.LabelGaugeRect,x,y,scale);device.uniform3f(renderer.LabelGaugeRatios,healthRatio,ratioOverheat,ratioDelay);device.drawArrays(device.TRIANGLE_STRIP,0,4);
			}
			device.uniform1i(renderer.LabelGaugeMode,0);return 0;
		} finally { device.useProgram(previous.program); device.bindVertexArray(previous.layout); device.bindBuffer(device.ARRAY_BUFFER,previous.buffer); device.depthMask(previous.depthMask);device.depthFunc(previous.depthFunc); device.blendFuncSeparate(previous.srcRGB,previous.dstRGB,previous.srcAlpha,previous.dstAlpha); device.blendEquationSeparate(previous.equationRGB,previous.equationAlpha); for (const [cap,enabled] of [[device.BLEND,previous.blend],[device.DEPTH_TEST,previous.depth],[device.CULL_FACE,previous.cull]]) if (enabled) device.enable(cap); else device.disable(cap); }
	};
	ghg.drawExplosionGPU = function drawExplosionGPU(renderer,game,explosion) {
		if (explosion.Slices.length === 0) return 0;
		const graphics = game.ShipState.Engine.Scene.Graphics;
		if (llc.u2_t(explosion.IndexMesh) >= graphics.Meshes.size || llc.u2_t(explosion.IndexImage) >= graphics.Skins.size || explosion.Slices.length !== explosion.Particles.Position.length) return -1;
		const mesh = graphics.Meshes.Elements[explosion.IndexMesh], skin = graphics.Skins.Elements[explosion.IndexImage]; if (mesh.GeometryBuffers.length === 0) return -1;
		const indices = graphics.Buffers.Elements[mesh.GeometryBuffers[0]], indexCount = indices.Data.length / indices.Desc.Format.TotalBytes(), shader = graphics.Shaders.Names.indexOf("psGalaxyHellFragment"); if (shader < 0) return -1;
		for (let iPart = 0; iPart < explosion.Particles.Position.length; ++iPart) {
			const slice = new llc.range(llc.u2_t(explosion.Slices[iPart].Offset * 3),llc.u2_t(explosion.Slices[iPart].Count * 3),llc.u2_t); if (slice.Offset > indexCount || slice.Count > indexCount - slice.Offset) return -1; if (slice.Count === 0) continue;
			const constants = new llc.SRenderNodeConstants(); constants.Model.Identity(); if (iPart % 5) constants.Model.RotationY(game.DecoState.AnimationTime * 2); if (iPart % 3) constants.Model.RotationX(game.DecoState.AnimationTime * 2); if (iPart % 2) constants.Model.RotationZ(game.DecoState.AnimationTime * 2); constants.Model.SetTranslation(explosion.Particles.Position[iPart],false);
			if (llc.lightFilter(constants.Model.GetTranslation(),renderer.RenderCache.LightsWorld,renderer.RenderCache.LightsNode) < 0) return -1;
			constants.MVP = constants.Model.operatorMultiply(renderer.ConstantBufferScene.View).operatorMultiply(renderer.ConstantBufferScene.Perspective).GetTranspose();
			if(renderer.WebProjectilePresentation){constants.ModelInverseTranspose=constants.Model.GetInverse();constants.ModelInverse=constants.ModelInverseTranspose.GetTranspose();}
			constants.Model = constants.Model.GetTranspose();
			if (renderer.Render(explosion.IndexMesh,slice,skin.Textures,shader,false,constants,renderer.RenderCache.LightsNode,renderer.WebProjectilePresentation?0:1,llc.CULL_MODE.NONE) < 0) return -1;
		}
		return 0;
	};
	ghg.drawExplosionsGPU = function drawExplosionsGPU(renderer,game) {
		if (game.DecoState.Explosions.length === 0) return 0;
		if(renderer.WebProjectilePresentation){for(const explosion of game.DecoState.Explosions)if(ghg.drawExplosionGPU(renderer,game,explosion)<0)return -1;return 0;}
		const graphics = game.ShipState.Engine.Scene.Graphics, device = renderer.DeviceResources;
		for (const explosion of game.DecoState.Explosions) {
			if (explosion.Slices.length === 0 || renderer.FragmentVertexBuffer[explosion.IndexMesh]) continue;
			if (llc.u2_t(explosion.IndexMesh) >= graphics.Meshes.size) return -1;
			const mesh = graphics.Meshes.Elements[explosion.IndexMesh]; if (mesh.GeometryBuffers.length < 4) return -1;
			const buffers = mesh.GeometryBuffers.map(function (index) { return graphics.Buffers.Elements[index]; }), views = buffers.map(function (buffer) { return new DataView(buffer.Data.buffer,buffer.Data.byteOffset,buffer.Data.byteLength); }), indexSize = buffers[0].Desc.Format.TotalBytes(), count = buffers[0].Data.length / indexSize, expanded = new Float32Array(count * 14);
			for (let first = 0; first < count; first += 3) {
				const triangle = [0,1,2].map(function (corner) { const at = (first+corner)*indexSize; return indexSize === 1 ? views[0].getUint8(at) : indexSize === 2 ? views[0].getUint16(at,true) : views[0].getUint32(at,true); });
				for (let corner = 0; corner < 3; ++corner) { const index = triangle[corner], next = triangle[(corner+1)%3], last = triangle[(corner+2)%3], at = (first+corner)*14; expanded.set([views[1].getFloat32(index*12,true),views[1].getFloat32(index*12+4,true),views[1].getFloat32(index*12+8,true),views[2].getFloat32(index*12,true),views[2].getFloat32(index*12+4,true),views[2].getFloat32(index*12+8,true),views[3].getFloat32(index*8,true),views[3].getFloat32(index*8+4,true),views[1].getFloat32(next*12,true),views[1].getFloat32(next*12+4,true),views[1].getFloat32(next*12+8,true),views[1].getFloat32(last*12,true),views[1].getFloat32(last*12+4,true),views[1].getFloat32(last*12+8,true)],at); }
			}
			const buffer = device.createBuffer(); if (!buffer) return -1; device.bindBuffer(device.ARRAY_BUFFER,buffer); device.bufferData(device.ARRAY_BUFFER,expanded,device.STATIC_DRAW); renderer.FragmentVertexBuffer[explosion.IndexMesh] = buffer;
		}
		renderer.FragmentClip = true;
		try { for (const explosion of game.DecoState.Explosions) if (ghg.drawExplosionGPU(renderer,game,explosion) < 0) return -1; return 0; } finally { renderer.FragmentClip = false; }
	};
	ghg.drawShipsGPU = function drawShipsGPU(renderer,game,cache,matrixVP,metrics,replacedPlayer = -1) {
		const scene = game.ShipState.Engine.Scene, graphics = scene.Graphics, device = renderer.DeviceResources;
		if (renderer.VertexBuffer.length !== graphics.Meshes.size || renderer.ShaderResourceView.length !== graphics.Surfaces.size || renderer.PixelShader.length !== graphics.Shaders.size) {
			for (const buffer of renderer.IndexBuffer) device.deleteBuffer(buffer); for (const buffer of renderer.VertexBuffer) device.deleteBuffer(buffer); for (const buffer of renderer.FragmentVertexBuffer) if (buffer) device.deleteBuffer(buffer); for (const texture of renderer.ShaderResourceView) device.deleteTexture(texture); for (const shader of renderer.PixelShader) device.deleteShader(shader); for (const program of renderer.LinkedPrograms) if (program) device.deleteProgram(program);
			renderer.IndexBuffer.length = renderer.VertexBuffer.length = renderer.FragmentVertexBuffer.length = renderer.ShaderResourceView.length = renderer.PixelShader.length = renderer.LinkedPrograms.length = 0;
			if (llc.d3dCreateBuffersFromEngineMeshes(device,graphics.Meshes,graphics.Buffers,renderer.IndexBuffer,renderer.VertexBuffer) < 0 || llc.d3dCreateTexturesFromEngineSurfaces(device,graphics.Surfaces,renderer.ShaderResourceView) < 0 || llc.d3dCreatePixelShadersFromEngineShaders(device,graphics.Shaders,renderer.PixelShader,renderer.WebProjectilePresentation ? "#define LLC_WEB_PROJECTILE_PRESENTATION\n#define LLC_WEB_ENGINE_SCENE\n" : "") < 0) return -1;
		}
		if (!renderer.WebProjectilePresentation&&renderer.VertexShader.length === 1) if (renderer.CreateVertexShader("vsGalaxyHell") < 0) return -1;
		const constants = renderer.ConstantBufferScene = new llc.SEngineSceneConstants(); constants.View.Identity(); constants.Screen.ViewportLH(metrics.u1()); constants.Perspective = matrixVP.operatorMultiply(constants.Screen.GetInverse()); constants.LightDirection = game.ShipState.Scene.Global.LightVector.f2(); constants.Time = llc.f2_t(game.DecoState.AnimationTime);
		if(renderer.WebSunDirection){constants.LightDirection=renderer.WebSunDirection.f2();constants.CameraPosition=renderer.WebShotCamera.f2();if(renderer.WebCameraFront)constants.CameraFront=renderer.WebCameraFront.f2();}
		if (scene.BuildLightList(renderer.RenderCache.LightsWorld) < 0) return -1;
		for (let iLight = 0; iLight < cache.LightPointsWorld.length; ++iLight) { const light = new llc.SRenderLight(); light.Position = cache.LightPointsWorld[iLight].f2(); light.Color.Diffuse = new llc.SColorFloat(new llc.SColorBGRA(cache.LightColorsWorld[iLight])); light.Range = 10; if (renderer.RenderCache.LightsWorld.push_back(light) < 0) return -1; }
		const pulse = Math.abs(llc.f2_t(Math.sin(llc.f2_t(llc.f2_t(game.DecoState.AnimationTime) * 3)))); let drawn = 0;
		for (let iShip = 0; iShip < game.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
			const ship = game.ShipState.SpaceshipManager.ShipCores[iShip]; if (ship.Health <= 0 && ship.Team) continue; const color = new llc.SColorFloat(iShip < game.PlayState.Constants.Players ? new llc.SColorBGRA(game.Pilots[iShip].Color) : llc.RED), emission = pulse < .5 ? new llc.SColorFloat() : color.operatorMultiplyF3(pulse * .5);
			if (iShip !== replacedPlayer) {
				if (ghg.getShipRenderNodes(game,iShip,cache.ShipNodes) < 0) return -1;
				let shipNodes=cache.ShipNodes;
				if(renderer.WebProjectilePresentation&&renderer.WebClipView){const order=renderer.RenderCache.ShipOrder||(renderer.RenderCache.ShipOrder=new llc.SRenderNodeList());if(scene.BuildRenderList(constants.CameraPosition,constants.CameraFront,order,true,{Nodes:shipNodes,View:renderer.WebClipView,Perspective:renderer.WebClipPerspective,NearFar:renderer.WebClipNearFar,Bounds:renderer.VertexBuffer.Bounds,PixelHeight:metrics.y})<0)return -1;shipNodes=order.Solid.concat(order.Alpha);}
				for (const node of shipNodes) { const material = new llc.SRenderMaterial(graphics.Skins.Elements[scene.RenderNodes.RenderNodes[node].Skin].Material); material.Emission = new llc.n3(emission.r,emission.g,emission.b,llc.f2_t); if (llc.d3dDrawEngineNode(renderer,scene,node,renderer.RenderCache.LightsWorld,material,renderer.WebProjectilePresentation?0:1) < 0) return -1; ++drawn; }
			}
			if (iShip < game.PlayState.Constants.Players && !ship.Team && (renderer.WebShowPilotLabels!==false||(iShip===0&&game.DecoState.ScoreParticles.Scores.length))) if (ghg.drawShipLabelGPU(renderer,game,iShip,matrixVP,metrics) < 0) return -1;
		}
		if (ghg.drawExplosionsGPU(renderer,game) < 0) return -1;
		renderer.DrawnNodes = drawn; return 0;
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
