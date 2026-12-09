(function (llc) {
	"use strict";
	const shaderSourceURI = document.currentScript.src;
	llc.Sample3DSceneRenderer = class Sample3DSceneRenderer {
		constructor() {
			this.DeviceResources = null;
			this.VertexBuffer = []; this.IndexBuffer = []; this.InputLayout = []; this.VertexShader = []; this.PixelShader = []; this.ConstantBuffer = []; this.SamplerStates = []; this.ShaderResourceView = [];
			this.BlendState = []; this.RasterizerState = []; this.DepthStencilState = []; this.BoundShaderResourceCount = 0;
			this.ConstantBufferScene = new llc.SEngineSceneConstants(); this.TotalSecondsElapsed = 0;
			this.LinkedPrograms = []; this.DepthClamp = null; this.RenderCache = new llc.SEngineRenderCache(); this.LightBuffer = null; this.LightHeight = 0; this.LightData = new Float32Array(24); this.FragmentClip = false; this.FragmentVertexBuffer = []; this.CannonballMode = 0;
			this.ConstantBufferModelData = new Float32Array(84); this.ConstantBufferSceneData = new Float32Array(96);
		}
		Initialize(deviceResources) {
			this.DeviceResources = deviceResources;
			if (this.CreateDeviceResources(deviceResources) < 0) return -1;
			const orientation = new llc.m4(null, llc.f2_t); orientation.Identity();
			return this.CreateSizeDependentResources(new llc.n2(deviceResources.drawingBufferWidth, deviceResources.drawingBufferHeight, llc.f2_t), orientation);
		}
		ReleaseDeviceResources() {
			if(this.DeviceResources&&this.WebGuidedShots){const gl=this.DeviceResources;gl.deleteProgram(this.WebGuidedShots.program);gl.deleteVertexArray(this.WebGuidedShots.layout);gl.deleteBuffer(this.WebGuidedShots.buffer);}this.WebGuidedShots=null;
			if(this.DeviceResources&&this.WebShotTrail){const gl=this.DeviceResources;gl.deleteProgram(this.WebShotTrail.program);gl.deleteVertexArray(this.WebShotTrail.layout);gl.deleteBuffer(this.WebShotTrail.buffer);}this.WebShotTrail=null;
			if(this.DeviceResources&&this.WebPresentation&&this.WebPresentation.Sampler)this.DeviceResources.deleteSampler(this.WebPresentation.Sampler);if(this.WebPresentation)this.WebPresentation.Sampler=null;
			if(this.DeviceResources&&this.PlanetarySky){const gl=this.DeviceResources,p=this.PlanetarySky;gl.deleteProgram(p.program);gl.deleteVertexArray(p.layout);gl.deleteBuffer(p.buffer);gl.deleteTexture(p.texture);}this.PlanetarySky=null;
            if(this.DeviceResources&&this.PlanetaryOrbits){const gl=this.DeviceResources,p=this.PlanetaryOrbits;gl.deleteProgram(p.program);(p.geometries?Array.from(p.geometries.values()):[p]).concat(p.glowGeometries?Array.from(p.glowGeometries.values()):[]).forEach(mesh=>{gl.deleteVertexArray(mesh.layout);["positions","positionsLow","normals","uvs","indices"].forEach(key=>{if(mesh[key])gl.deleteBuffer(mesh[key]);});});}this.PlanetaryOrbits=null;
			if(this.DeviceResources&&this.WebPlumes){const gl=this.DeviceResources,p=this.WebPlumes;gl.deleteProgram(p.program);gl.deleteVertexArray(p.layout);gl.deleteBuffer(p.corners);gl.deleteBuffer(p.buffer);}this.WebPlumes=null;
			if(this.DeviceResources&&this.PlanetaryReadoutResources){const gl=this.DeviceResources,r=this.PlanetaryReadoutResources;gl.deleteProgram(r.program);gl.deleteBuffer(r.buffer);gl.deleteVertexArray(r.layout);for(const texture of r.textures.values())gl.deleteTexture(texture);}this.PlanetaryReadoutResources=null;
			if(this.DeviceResources){const gl=this.DeviceResources;if(this.PlanetaryHaloProgram)gl.deleteProgram(this.PlanetaryHaloProgram);if(this.PlanetaryHaloBuffer)gl.deleteBuffer(this.PlanetaryHaloBuffer);if(this.PlanetaryHaloLayout)gl.deleteVertexArray(this.PlanetaryHaloLayout);}this.PlanetaryHaloProgram=this.PlanetaryHaloBuffer=this.PlanetaryHaloLayout=this.PlanetaryHaloUniforms=this.PlanetaryHaloProjection=this.PlanetaryHaloBodies=null;
			const device = this.DeviceResources;
			if (device) {
				for (const buffer of this.VertexBuffer) device.deleteBuffer(buffer);
				for (const buffer of this.FragmentVertexBuffer) if (buffer) device.deleteBuffer(buffer);
				for (const buffer of this.IndexBuffer) device.deleteBuffer(buffer);
				for (const layout of this.InputLayout) device.deleteVertexArray(layout);
				for (const shader of this.VertexShader) device.deleteShader(shader);
				for (const shader of this.PixelShader) device.deleteShader(shader);
				for (const buffer of this.ConstantBuffer) device.deleteBuffer(buffer);
				for (const sampler of this.SamplerStates) device.deleteSampler(sampler);
				for (const texture of this.ShaderResourceView) device.deleteTexture(texture);
				for (const program of this.LinkedPrograms) if (program) device.deleteProgram(program);
				if (this.LightBuffer) device.deleteTexture(this.LightBuffer);
				if (this.CannonballProducts) device.deleteTexture(this.CannonballProducts); if (this.CannonballTarget) device.deleteTexture(this.CannonballTarget);
				if (this.LabelProgram) device.deleteProgram(this.LabelProgram); if (this.LabelBuffer) device.deleteBuffer(this.LabelBuffer); if (this.LabelLayout) device.deleteVertexArray(this.LabelLayout);
				if (this.ShotProgram) device.deleteProgram(this.ShotProgram); if (this.ShotReadProgram) device.deleteProgram(this.ShotReadProgram); if (this.ShotLayout) device.deleteVertexArray(this.ShotLayout);
				if (this.ShotRenderTarget) { for (const name of ["Depth","SnapshotDepth","SnapshotColor"]) device.deleteTexture(this.ShotRenderTarget[name]); for (const name of ["DepthTarget","FrameTarget"]) device.deleteFramebuffer(this.ShotRenderTarget[name]); }
				if (this.ShotPixels) { const pixels=this.ShotPixels;if(pixels.LineProgram)device.deleteProgram(pixels.LineProgram);if(pixels.LineDepthProgram)device.deleteProgram(pixels.LineDepthProgram);if(pixels.LineLayout)device.deleteVertexArray(pixels.LineLayout);if(pixels.LineCountTarget)device.deleteFramebuffer(pixels.LineCountTarget);if(pixels.LineCountTexture)device.deleteTexture(pixels.LineCountTexture);pixels.LineCountTarget=pixels.LineCountTexture=null;if(pixels.LineTarget)device.deleteFramebuffer(pixels.LineTarget);if(pixels.LineTexture)device.deleteTexture(pixels.LineTexture);if(pixels.LineCurveProgram)device.deleteProgram(pixels.LineCurveProgram);for(const name of ["LineCurveTexture","LineIndexTexture"])if(pixels[name])device.deleteTexture(pixels[name]);for(const name of ["LineCurveTarget","LineIndexTarget"])if(pixels[name])device.deleteFramebuffer(pixels[name]);pixels.LineCurveProgram=pixels.LineCurveTexture=pixels.LineIndexTexture=pixels.LineCurveTarget=pixels.LineIndexTarget=null;pixels.LineProgram=pixels.LineDepthProgram=pixels.LineLayout=pixels.LineTarget=pixels.LineTexture=null; }
			}
			this.VertexBuffer.length = 0; this.IndexBuffer.length = 0; this.InputLayout.length = 0; this.VertexShader.length = 0; this.PixelShader.length = 0; this.ConstantBuffer.length = 0; this.SamplerStates.length = 0; this.ShaderResourceView.length = 0;
			this.BlendState.length = 0; this.RasterizerState.length = 0; this.DepthStencilState.length = 0; this.LinkedPrograms.length = 0; this.BoundShaderResourceCount = 0;
			this.LightBuffer = null; this.LightHeight = 0; this.FragmentVertexBuffer.length = 0; this.FragmentClip = false;
			this.CannonballProducts = this.CannonballTarget = null; this.CannonballWidth = this.CannonballHeight = 0; this.CannonballProductData = null;
			this.CannonballBoundsData = this.CannonballBounds = null; this.CannonballCopiedPixels = 0;
			this.LabelProgram = this.LabelBuffer = this.LabelLayout = this.LabelMetrics = this.LabelColor = null; this.LabelPixels = null;
			this.ShotProgram=this.ShotReadProgram=this.ShotLayout=this.ShotUniforms=this.ShotRenderTarget=this.ShotSourceTarget=this.ShotPixels=this.ProjectileDepthInfo=this.ProjectileDepthRectangle=this.CannonballSphereBounds=this.CannonballSphereBoundsData=null;
		}
		CreateDeviceResources(device) {
			this.ReleaseDeviceResources();
			this.DepthClamp = device.getExtension("EXT_depth_clamp");
			{
				const sampler = device.createSampler(); if (!sampler) return -1;
				device.samplerParameteri(sampler, device.TEXTURE_MIN_FILTER, device.NEAREST);
				device.samplerParameteri(sampler, device.TEXTURE_MAG_FILTER, device.NEAREST);
				device.samplerParameteri(sampler, device.TEXTURE_WRAP_S, device.CLAMP_TO_EDGE);
				device.samplerParameteri(sampler, device.TEXTURE_WRAP_T, device.CLAMP_TO_EDGE);
				device.samplerParameteri(sampler, device.TEXTURE_WRAP_R, device.CLAMP_TO_EDGE);
				this.SamplerStates.push(sampler);
			}
			{
				const sampler = device.createSampler(); if (!sampler) return -1;
				device.samplerParameteri(sampler, device.TEXTURE_MIN_FILTER, device.LINEAR_MIPMAP_LINEAR);
				device.samplerParameteri(sampler, device.TEXTURE_MAG_FILTER, device.LINEAR);
				device.samplerParameteri(sampler, device.TEXTURE_WRAP_S, device.REPEAT);
				device.samplerParameteri(sampler, device.TEXTURE_WRAP_T, device.REPEAT);
				device.samplerParameteri(sampler, device.TEXTURE_WRAP_R, device.REPEAT);
				this.SamplerStates.push(sampler);
			}
			{
				const shared = [], source = [];
				if (llc.fileToMemory(new URL("ShaderShared.glsl", shaderSourceURI).href, shared) < 0 || llc.fileToMemory(new URL("SampleVertexShader.glsl", shaderSourceURI).href, source) < 0) return -1;
				const shader = device.createShader(device.VERTEX_SHADER); if (!shader) return -1;
				device.shaderSource(shader, "#version 300 es\nprecision highp float;\nprecision highp int;\n" + shared.concat(source).map(function (value) { return String.fromCharCode(value); }).join(""));
				device.compileShader(shader);
				if (!device.getShaderParameter(shader, device.COMPILE_STATUS)) { console.error(device.getShaderInfoLog(shader)); return -1; }
				this.VertexShader.push(shader);
				const layout = device.createVertexArray(); if (!layout) return -1; this.InputLayout.push(layout);
			}
			{
				const buffer = device.createBuffer(); if (!buffer) return -1;
				device.bindBuffer(device.UNIFORM_BUFFER, buffer); device.bufferData(device.UNIFORM_BUFFER, 336, device.DYNAMIC_DRAW); this.ConstantBuffer.push(buffer);
			}
			{
				const buffer = device.createBuffer(); if (!buffer) return -1;
				device.bindBuffer(device.UNIFORM_BUFFER, buffer); device.bufferData(device.UNIFORM_BUFFER, 384, device.DYNAMIC_DRAW); this.ConstantBuffer.push(buffer);
			}
			this.BlendState.push({Enabled: false}, {Enabled: true, Src: device.SRC_ALPHA, Dest: device.ONE_MINUS_SRC_ALPHA}, {Enabled: true, Src: device.ONE, Dest: device.ONE_MINUS_SRC_ALPHA}, {Enabled: true, Src: device.SRC_ALPHA, Dest: device.ONE});
			this.RasterizerState.push({Cull: device.BACK}, {Cull: device.FRONT}, {Cull: null});
			this.DepthStencilState.push({Enabled: true, Write: true, Func: device.LESS}, {Enabled: true, Write: false, Func: device.LESS}, {Enabled: false, Write: false, Func: device.NEVER});
			return device.getError() === device.NO_ERROR ? 0 : -1;
		}
		CreateSizeDependentResources(outputSize, orientation) {
			const aspectRatio = llc.f2_t(outputSize.x / outputSize.y);
			let angle = llc.f2_t(llc.f2_t(70 * llc.f2_t(llc.math_pi)) / 180);
			if (aspectRatio < 1) angle = llc.f2_t(angle * 2);
			const perspective = new llc.m4(null, llc.f2_t); perspective.FieldOfView(angle, aspectRatio, llc.f2_t(.01), 100);
			this.ConstantBufferScene.Perspective = perspective.operatorMultiply(orientation).GetTranspose();
			const eye = new llc.n3(0, llc.f2_t(llc.f2_t(Math.sin(this.TotalSecondsElapsed)) * 5), 5.5, llc.f2_t);
			const view = new llc.m4(null, llc.f2_t); view.LookAt(eye, new llc.n3(0, -.1, 0, llc.f2_t), new llc.n3(0, 1, 0, llc.f2_t));
			this.ConstantBufferScene.View = view.GetTranspose();
			return 0;
		}
		CreateVertexShader(name) { const shared = [], source = [], device = this.DeviceResources; if (llc.fileToMemory(new URL("ShaderShared.glsl",shaderSourceURI).href,shared) < 0 || llc.fileToMemory(new URL(name + ".glsl",shaderSourceURI).href,source) < 0) return -1; if (name === "vsGalaxyHell") { const geometry = []; if (llc.fileToMemory(new URL("gsGalaxyHellFragment.glsl",shaderSourceURI).href,geometry) < 0) return -1; shared.push(...geometry); } const shader = device.createShader(device.VERTEX_SHADER); if (!shader) return -1; device.shaderSource(shader,"#version 300 es\nprecision highp float;\nprecision highp int;\n" + shared.concat(source).map(function (value) { return String.fromCharCode(value); }).join("")); device.compileShader(shader); if (!device.getShaderParameter(shader,device.COMPILE_STATUS)) { console.error(device.getShaderInfoLog(shader)); return -1; } return this.VertexShader.push(shader) - 1; }
		SetLights(lights) {
			if (lights.length > Math.floor(0xffffffff / 96)) return -1;
			const device = this.DeviceResources, height = llc.max(1,lights.length), values = this.LightData.length < height*24 ? new Float32Array(height*24) : this.LightData, fields = new DataView(values.buffer,values.byteOffset,values.byteLength);
			for (let i = 0; i < lights.length; ++i) { const light = lights[i], color = light.Color, offset = i * 24; values.set([color.Diffuse.r,color.Diffuse.g,color.Diffuse.b,color.Diffuse.a,color.Ambient.r,color.Ambient.g,color.Ambient.b,color.Ambient.a,color.Specular.r,color.Specular.g,color.Specular.b,color.Specular.a,light.Position.x,light.Position.y,light.Position.z,light.Range,light.Direction.x,light.Direction.y,light.Direction.z,light.SpotPower],offset); fields.setUint32(i*96+80,light.Type,true); fields.setUint32(i*96+84,light.Padding[0],true); fields.setUint32(i*96+88,light.Padding[1],true); fields.setUint32(i*96+92,light.Padding[2],true); }
			if (!this.LightBuffer) { this.LightBuffer = device.createTexture(); if (!this.LightBuffer) return -1; }
			device.activeTexture(device.TEXTURE2); device.bindTexture(device.TEXTURE_2D,this.LightBuffer); device.bindSampler(2,null); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MIN_FILTER,device.NEAREST); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MAG_FILTER,device.NEAREST); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MAX_LEVEL,0); if (height > this.LightHeight) { if (height > device.getParameter(device.MAX_TEXTURE_SIZE)) return -1; device.texImage2D(device.TEXTURE_2D,0,device.RGBA32F,6,height,0,device.RGBA,device.FLOAT,null); this.LightHeight = height; } if (lights.length) device.texSubImage2D(device.TEXTURE_2D,0,0,0,6,lights.length,device.RGBA,device.FLOAT,values); this.LightData = values; return 0;
		}
		Render(iMesh, indexRange, iTextures, iShader, alpha, constantBufferModel,lights,vertexShader = 0,cullMode = llc.CULL_MODE.CCW,instances = null) {
			if (cullMode > llc.CULL_MODE.NONE || cullMode >= this.RasterizerState.length || iTextures.length > 128 || iShader >= this.PixelShader.length || vertexShader >= this.VertexShader.length || iMesh >= this.IndexBuffer.length || iMesh >= this.VertexBuffer.length) return -9;
			const device = this.DeviceResources, model = constantBufferModel, scene = this.ConstantBufferScene;
			const material = model.Material, color = material.Color;
			const nodeBytes = this.ConstantBufferModelData;
			nodeBytes.set([color.Diffuse.r, color.Diffuse.g, color.Diffuse.b, color.Diffuse.a, color.Ambient.r, color.Ambient.g, color.Ambient.b, color.Ambient.a, color.Specular.r, color.Specular.g, color.Specular.b, color.Specular.a, material.Emission.x, material.Emission.y, material.Emission.z, material.SpecularPower]);
			nodeBytes.set(model.MVP.Value, 16); nodeBytes.set(model.Model.Value, 32); nodeBytes.set(model.ModelInverse.Value, 48); nodeBytes.set(model.ModelInverseTranspose.Value, 64); nodeBytes.set([model.NodeSize.x, model.NodeSize.y, model.NodeSize.z, model.PaddingC], 80);
			device.bindBuffer(device.UNIFORM_BUFFER, this.ConstantBuffer[0]); device.bufferSubData(device.UNIFORM_BUFFER, 0, nodeBytes);
			const sceneBytes = this.ConstantBufferSceneData;
			sceneBytes.set(scene.View.Value, 0); sceneBytes.set(scene.Perspective.Value, 16); sceneBytes.set(scene.Screen.Value, 32); sceneBytes.set(scene.VP.Value, 48); sceneBytes.set(scene.VPS.Value, 64);
			sceneBytes.set([scene.CameraPosition.x, scene.CameraPosition.y, scene.CameraPosition.z, scene.CameraAngle, scene.CameraFront.x, scene.CameraFront.y, scene.CameraFront.z, scene.Time, scene.LightDirection.x, scene.LightDirection.y, scene.LightDirection.z, scene.LightSpotPower, scene.LightPosition.x, scene.LightPosition.y, scene.LightPosition.z, scene.PaddingB], 80);
			device.bindBuffer(device.UNIFORM_BUFFER, this.ConstantBuffer[1]); device.bufferSubData(device.UNIFORM_BUFFER, 0, sceneBytes);
			device.bindVertexArray(this.InputLayout[0]); device.bindBuffer(device.ARRAY_BUFFER, this.FragmentClip ? this.FragmentVertexBuffer[iMesh] : this.VertexBuffer[iMesh]); device.bindBuffer(device.ELEMENT_ARRAY_BUFFER, this.IndexBuffer[iMesh]);
			const stride = this.FragmentClip ? 56 : 32;
			device.enableVertexAttribArray(0); device.vertexAttribPointer(0, 3, device.FLOAT, false, stride, 0);
			device.enableVertexAttribArray(1); device.vertexAttribPointer(1, 3, device.FLOAT, false, stride, 12);
			device.enableVertexAttribArray(2); device.vertexAttribPointer(2, 2, device.FLOAT, false, stride, 24);
			if (this.FragmentClip) { device.enableVertexAttribArray(3); device.vertexAttribPointer(3,3,device.FLOAT,false,56,32); device.enableVertexAttribArray(4); device.vertexAttribPointer(4,3,device.FLOAT,false,56,44); } else { device.disableVertexAttribArray(3); device.disableVertexAttribArray(4); }
			const programIndex = this.PixelShader.indexOf(this.PixelShader[iShader]) + vertexShader * this.PixelShader.length;
			let program = this.LinkedPrograms[programIndex];
			if (!program) {
				program = device.createProgram(); if (!program) return -1;
				device.attachShader(program, this.VertexShader[vertexShader]); device.attachShader(program, this.PixelShader[iShader]); device.linkProgram(program);
				if (!device.getProgramParameter(program, device.LINK_STATUS)) { console.error(device.getProgramInfoLog(program)); return -1; }
				const nodeBlock = device.getUniformBlockIndex(program, "SRenderNodeConstants"), sceneBlock = device.getUniformBlockIndex(program, "SEngineSceneConstants");
				if (nodeBlock !== device.INVALID_INDEX) device.uniformBlockBinding(program, nodeBlock, 0);
				if (sceneBlock !== device.INVALID_INDEX) device.uniformBlockBinding(program, sceneBlock, 1);
				device.useProgram(program);
				device.uniform1i(device.getUniformLocation(program, "texDiffuse"), 0); device.uniform1i(device.getUniformLocation(program, "texAuxiliary"), 1);
				program.EngineLights = device.getUniformLocation(program,"EngineLights"); program.EngineLightCount = device.getUniformLocation(program,"EngineLightCount"); program.FragmentClip = device.getUniformLocation(program,"FragmentClip"); program.CannonballMode = device.getUniformLocation(program,"CannonballMode"); program.CannonballProducts = device.getUniformLocation(program,"CannonballProducts"); device.uniform1i(program.EngineLights,2); device.uniform1i(program.CannonballProducts,3);
				program.ProjectileDepthMode = device.getUniformLocation(program,"ProjectileDepthMode"); program.ProjectileDepthSnapshot = device.getUniformLocation(program,"ProjectileDepthSnapshot"); device.uniform1i(program.ProjectileDepthSnapshot,6);
				program.WebReactorLight=device.getUniformLocation(program,"WebReactorLight");program.WebReactorAxis=device.getUniformLocation(program,"WebReactorAxis");program.WebSurfaceKind=device.getUniformLocation(program,"WebSurfaceKind");program.WebBoltState=device.getUniformLocation(program,"WebBoltState[0]");
				program.WebReactorPhase=device.getUniformLocation(program,"WebReactorPhase");
				program.WebShotCamera=device.getUniformLocation(program,"WebShotCamera");
				program.ProjectileInstances=device.getUniformLocation(program,"ProjectileInstances");
				this.LinkedPrograms[programIndex] = program;
			}
			else device.useProgram(program);
			if(this.WebPresentation){const web=this.WebPresentation;device.uniform4fv(program.WebReactorLight,web.Light);device.uniform3fv(program.WebReactorAxis,web.Axis);device.uniform1i(program.WebSurfaceKind,model.WebSurfaceKind||10);device.uniform4fv(program.WebBoltState,web.BoltState);device.uniform1f(program.WebReactorPhase,web.Phase);}
			device.uniform1i(program.FragmentClip,this.FragmentClip ? 1 : 0);
			device.uniform1i(program.CannonballMode,this.CannonballMode);
			if(this.WebProjectilePresentation&&this.WebShotCamera)device.uniform3f(program.WebShotCamera,this.WebShotCamera.x,this.WebShotCamera.y,this.WebShotCamera.z);
			device.bindBufferBase(device.UNIFORM_BUFFER, 0, this.ConstantBuffer[0]); device.bindBufferBase(device.UNIFORM_BUFFER, 1, this.ConstantBuffer[1]);
			const resourceCount = llc.max(iTextures.length, this.BoundShaderResourceCount);
			for (let iTexture = 0; iTexture < resourceCount; ++iTexture) {
				if (iTexture < iTextures.length && iTextures[iTexture] >= this.ShaderResourceView.length) return -1;
				device.activeTexture(device.TEXTURE0 + iTexture); device.bindTexture(device.TEXTURE_2D, iTexture < iTextures.length ? this.ShaderResourceView[iTextures[iTexture]] : null); device.bindSampler(iTexture, this.WebPresentation&&this.WebPresentation.Sampler?this.WebPresentation.Sampler:this.SamplerStates[0]);
			}
			this.BoundShaderResourceCount = iTextures.length;
			if (lights !== undefined) { if (this.SetLights(lights) < 0) return -1; device.uniform1ui(program.EngineLightCount,lights.length); }
			if (program.CannonballMode !== null && iTextures.length < 2) { device.activeTexture(device.TEXTURE1); device.bindTexture(device.TEXTURE_2D,this.CannonballTarget || this.ShaderResourceView[0] || this.LightBuffer); device.bindSampler(1,null); }
			if (program.CannonballMode !== null && iTextures.length === 0) { device.activeTexture(device.TEXTURE0); device.bindTexture(device.TEXTURE_2D,this.ShaderResourceView[0] || this.LightBuffer); device.bindSampler(0,null); }
			if (program.CannonballProducts !== null) { device.activeTexture(device.TEXTURE3); device.bindTexture(device.TEXTURE_2D,this.CannonballProducts || null); device.bindSampler(3,null); }
			if (this.RasterizerState[cullMode].Cull === null) device.disable(device.CULL_FACE); else { device.enable(device.CULL_FACE); device.cullFace(this.RasterizerState[cullMode].Cull); } device.frontFace(this.WebPresentation||this.WebProjectilePresentation ? device.CW : device.CCW);
			if (this.DepthClamp) { if(this.WebPresentation||this.WebProjectilePresentation)device.disable(this.DepthClamp.DEPTH_CLAMP_EXT);else device.enable(this.DepthClamp.DEPTH_CLAMP_EXT); }
			const blend = this.BlendState[alpha ? 1 : 0];
			if (blend.Enabled) { device.enable(device.BLEND); device.blendEquation(device.FUNC_ADD); device.blendFunc(blend.Src, blend.Dest); }
			else device.disable(device.BLEND);
			const depth = this.DepthStencilState[alpha ? 1 : 0];
			if (depth.Enabled) device.enable(device.DEPTH_TEST); else device.disable(device.DEPTH_TEST);
			device.depthMask(depth.Write); device.depthFunc(depth.Func); device.disable(device.STENCIL_TEST);
			if(this.WebProjectilePresentation&&this.CannonballMode){device.frontFace(device.CW);device.enable(device.BLEND);device.blendFunc(device.SRC_ALPHA,device.ONE);device.depthMask(false);}
			const integerDepth = this.ProjectileDepthInfo && this.CannonballMode !== 0; device.uniform1i(program.ProjectileDepthMode,integerDepth ? 1 : 0);
			if (integerDepth) { const target=this.ProjectileDepthInfo, bounds=this.ProjectileDepthRectangle || {x:0,y:0,width:target.Width,height:target.Height}; device.bindFramebuffer(device.READ_FRAMEBUFFER,target.DepthTarget); device.readBuffer(device.COLOR_ATTACHMENT0); device.activeTexture(device.TEXTURE6); device.bindTexture(device.TEXTURE_2D,target.SnapshotDepth); device.bindSampler(6,null); if(bounds.width>0 && bounds.height>0) device.copyTexSubImage2D(device.TEXTURE_2D,0,bounds.x,bounds.y,bounds.x,bounds.y,bounds.width,bounds.height); device.bindFramebuffer(device.FRAMEBUFFER,target.FrameTarget); device.drawBuffers([device.COLOR_ATTACHMENT0,device.COLOR_ATTACHMENT1]); device.disable(device.DEPTH_TEST); device.depthMask(false); }
			device.uniform1i(program.ProjectileInstances,instances ? 1 : 0);
			if(instances) {
				device.bindBuffer(device.ARRAY_BUFFER,instances.Buffer);device.enableVertexAttribArray(3);device.vertexAttribPointer(3,3,device.FLOAT,false,instances.Stride,0);device.vertexAttribDivisor(3,1);
				device.drawElementsInstanced(device.TRIANGLES,indexRange.Count,device.UNSIGNED_SHORT,indexRange.Offset*2,instances.Count);
				device.vertexAttribDivisor(3,0);device.disableVertexAttribArray(3);device.uniform1i(program.ProjectileInstances,0);
			} else if (this.FragmentClip) device.drawArrays(device.TRIANGLES,indexRange.Offset,indexRange.Count); else device.drawElements(device.TRIANGLES, indexRange.Count, device.UNSIGNED_SHORT, indexRange.Offset * 2);
			return 0;
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
