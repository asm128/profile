(function (llc) {
	"use strict";
	llc.ASTRONOMICAL_UNIT_SCALE = 1 / 149597870700;

	llc.SPlanetarySystemEntityMap = class SPlanetarySystemEntityMap {
		constructor() {
			this.GravityCenters = [];
			this.Orbits = [];
			this.Bodies = [];
			this.Clouds = [];
			this.Cameras = [];
			this.Camera = llc.EID_INVALID;
			this.Background = llc.EID_INVALID;
		}
	};

	llc.SEnginePlanetarySystem = class SEnginePlanetarySystem {
		constructor() {
			this.PlanetarySystem = new llc.SPlanetarySystem();
			this.EntityMap = new llc.SPlanetarySystemEntityMap();
		}
	};

	const createOrbiterOrbit = function createOrbiterOrbit(engine, shaderName) {
		const params = new llc.SParamsRingSide();
		params.Slices = 32;
		const iEntity = engine.CreateRingFlat(params);
		if (iEntity < 0) return iEntity;
		if (engine.SetColorDiffuse(iEntity, new llc.SColorFloat(1, 1, 1, .5)) < 0) return -1;
		if (engine.SetShader(iEntity, llc.psOrbit, shaderName === undefined ? "psOrbit" : shaderName) < 0) return -1;
		return iEntity;
	};

	const createGravityCenter = function createGravityCenter(engine, shaderName) {
		const params = new llc.SParamsSphere();
		params.CellCount = new llc.n2(8, 8, llc.u1_t);
		const iEntity = engine.CreateSphere(params);
		if (iEntity < 0) return iEntity;
		if (engine.SetColorDiffuse(iEntity, new llc.SColorFloat(0, 0, 1, .5)) < 0) return -1;
		if (engine.SetShader(iEntity, llc.psGravityCenter, shaderName === undefined ? "psGravityCenter" : shaderName) < 0) return -1;
		return iEntity;
	};

	const createOrbiterBody = function createOrbiterBody(engine, shaderName) {
		const params = new llc.SParamsSphere();
		params.CellCount = new llc.n2(32, 32, llc.u1_t);
		const iEntity = engine.CreateSphere(params);
		if (iEntity < 0) return iEntity;
		if (engine.SetColorDiffuse(iEntity, new llc.SColorFloat(1, 1, 1, 1)) < 0) return -1;
		if (engine.SetShader(iEntity, llc.psSphereSolid, shaderName === undefined ? "psSun" : shaderName) < 0) return -1;
		return iEntity;
	};

	llc.planetarySystemCreateEntities = function planetarySystemCreateEntities(solarSystem, entityMap, engine, imageFolder) {
		imageFolder = imageFolder === undefined ? "../llc_samples_data/llc_solar_system" : imageFolder;
		{
			const params = new llc.SParamsSphere();
			params.CellCount = new llc.n2(32, 32, llc.u1_t);
			params.Reverse = true;
			params.Circumference = 1;
			params.Radius = 2;
			entityMap.Background = engine.CreateSphere(params);
			if (entityMap.Background < 0) return entityMap.Background;
			if (engine.SetColorDiffuse(entityMap.Background, new llc.SColorFloat(1, 1, 1, .999)) < 0) return -1;
			if (engine.SetShader(entityMap.Background, llc.psBackgroundMilkyWay, "psBackgroundMilkyWay") < 0) return -1;
			const iImage = engine.CreateImageFromFile(imageFolder, "black.png");
			if (iImage < 0) return iImage;
			const renderNode = engine.Scene.RenderNodes.RenderNodes[engine.GetRenderNode(entityMap.Background)];
			engine.Scene.Graphics.Skins.Elements[renderNode.Skin].Textures.splice(0, 0, iImage);
		}

		let iEntity = createGravityCenter(engine);
		if (iEntity < 0) return iEntity;
		entityMap.GravityCenters.push(iEntity);
		for (let iOrbiter = 1; iOrbiter < solarSystem.Body.size; ++iOrbiter) {
			iEntity = engine.Clone(entityMap.GravityCenters[0], true, true, true);
			if (iEntity < 0) return iEntity;
			entityMap.GravityCenters.push(iEntity);
		}
		if (engine.SetShader(entityMap.GravityCenters[0], llc.psSunfire, "psSunfire") < 0) return -1;

		iEntity = createOrbiterBody(engine);
		if (iEntity < 0) return iEntity;
		entityMap.Bodies.push(iEntity);
		for (let iOrbiter = 1; iOrbiter < solarSystem.Body.size; ++iOrbiter) {
			iEntity = engine.Clone(entityMap.Bodies[0], true, true, true);
			if (iEntity < 0) return iEntity;
			entityMap.Bodies.push(iEntity);
		}

		for (let iOrbiter = 0; iOrbiter < solarSystem.Body.size; ++iOrbiter) {
			const fileName = solarSystem.ImageColor[iOrbiter].length ? solarSystem.ImageColor[iOrbiter] : solarSystem.Body.Keys[iOrbiter] + "_color.png";
			const iImage = engine.CreateImageFromFile(imageFolder, fileName);
			if (iImage < 0) return iImage;
			const renderNode = engine.Scene.RenderNodes.RenderNodes[engine.GetRenderNode(entityMap.Bodies[iOrbiter])];
			const skin = engine.Scene.Graphics.Skins.Elements[renderNode.Skin];
			skin.Textures.splice(0, 0, iImage);
			if (solarSystem.ImageLight[iOrbiter].length) {
				const iImageLight = engine.CreateImageFromFile(imageFolder, solarSystem.ImageLight[iOrbiter]);
				if (iImageLight < 0) return iImageLight;
				if (skin.Textures.length > 1) skin.Textures[1] = iImageLight;
				else skin.Textures.push(iImageLight);
			}
		}

		for (let iOrbiter = 0; iOrbiter < solarSystem.Body.size; ++iOrbiter) {
			if (solarSystem.ImageCloudColor[iOrbiter].length && solarSystem.ImageCloudAlpha[iOrbiter].length) {
				const params = new llc.SParamsSphere();
				params.CellCount = new llc.n2(32, 32, llc.u1_t);
				const iClouds = engine.CreateSphere(params, "Clouds");
				if (iClouds < 0) return iClouds;
				entityMap.Clouds.push(iClouds);
				if (engine.SetPhysicsActive(iClouds, true) < 0) return -1;
				if (engine.SetCollides(iClouds, false) < 0) return -1;
				if (engine.SetRotation(iClouds, new llc.n3(0, 1, .5, llc.f2_t)) < 0) return -1;
				if (engine.SetColorDiffuse(iClouds, new llc.SColorFloat(1, 1, 1, .999)) < 0) return -1;
				if (engine.SetShader(iClouds, llc.psCloud, "psCloud") < 0) return -1;
				const iImageColor = engine.CreateImageFromFile(imageFolder, solarSystem.ImageCloudColor[iOrbiter]);
				if (iImageColor < 0) return iImageColor;
				const iImageAlpha = engine.CreateImageFromFile(imageFolder, solarSystem.ImageCloudAlpha[iOrbiter]);
				if (iImageAlpha < 0) return iImageAlpha;
				const renderNode = engine.Scene.RenderNodes.RenderNodes[engine.GetRenderNode(iClouds)];
				const skin = engine.Scene.Graphics.Skins.Elements[renderNode.Skin];
				skin.Textures[0] = iImageColor;
				if (skin.Textures.length > 1) skin.Textures[1] = iImageAlpha;
				else skin.Textures.push(iImageAlpha);
			}
			else entityMap.Clouds.push(llc.EID_INVALID);
		}

		iEntity = createOrbiterOrbit(engine);
		if (iEntity < 0) return iEntity;
		entityMap.Orbits.push(iEntity);
		for (let iOrbiter = 1; iOrbiter < solarSystem.Body.size; ++iOrbiter) {
			iEntity = engine.Clone(entityMap.Orbits[0], true, false, false);
			if (iEntity < 0) return iEntity;
			entityMap.Orbits.push(iEntity);
		}

		for (let iOrbiter = 0; iOrbiter < solarSystem.Body.size; ++iOrbiter) {
			if (solarSystem.Parent[iOrbiter] !== -1)
				engine.Entities.SetParent(entityMap.Orbits[iOrbiter], entityMap.GravityCenters[solarSystem.Parent[iOrbiter]]);
			engine.Entities.SetParent(entityMap.GravityCenters[iOrbiter], entityMap.Orbits[iOrbiter]);
			engine.Entities.SetParent(entityMap.Bodies[iOrbiter], entityMap.GravityCenters[iOrbiter]);
			if (entityMap.Clouds[iOrbiter] !== llc.EID_INVALID)
				engine.Entities.SetParent(entityMap.Clouds[iOrbiter], entityMap.GravityCenters[iOrbiter]);
		}
		return 0;
	};

	const initOrbit = function initOrbit(engine, iOrbiter, iEntity, radius, distanceScale, trueScale = false) {
		if (engine.SetPhysicsActive(iEntity, Boolean(iOrbiter)) < 0) return -1;
		if (engine.SetCollides(iEntity, false) < 0) return -1;
		let scale = new llc.n3(radius, radius, radius, llc.f3_t);
		if (iOrbiter) scale.operatorMultiplyAssign(distanceScale * 2);
		else scale = new llc.n3(.01, .01, .01, llc.f3_t);
		if (engine.SetMeshScale(iEntity, (trueScale ? scale : new llc.n3(scale.x * 1.001, scale.y, scale.z * 1.001, llc.f3_t)).f2(), true) < 0) return -1;
		if (engine.SetHidden(iEntity, false) < 0) return -1;
		return 0;
	};

	const SUN_SCALE = new llc.n3(.00625, .00625, .00625, llc.f3_t);

	const initGravityCenter = function initGravityCenter(engine, iEntity, isStar, diameter, distanceScale, ringSystem) {
		if (engine.SetPhysicsActive(iEntity, true) < 0) return -1;
		if (engine.SetCollides(iEntity, false) < 0) return -1;
		let scale = isStar ? new llc.n3(SUN_SCALE.x, SUN_SCALE.y, SUN_SCALE.z, llc.f3_t) : new llc.n3(diameter, diameter, diameter, llc.f3_t).operatorMultiply(distanceScale);
		scale.operatorMultiplyAssign(2);
		if (engine.SetMeshScale(iEntity, scale.f2(), true) < 0) return -1;
		if (engine.SetHidden(iEntity, false) < 0) return -1;
		return 0;
	};

	const initBody = function initBody(engine, iEntity, isStar, subtype, diameter, distanceScale, shaderOverride, trueScale = false) {
		if (engine.SetPhysicsActive(iEntity, !isStar) < 0) return -1;
		if (engine.SetCollides(iEntity, false) < 0) return -1;
		const scale = isStar && !trueScale ? new llc.n3(SUN_SCALE.x, SUN_SCALE.y, SUN_SCALE.z, llc.f3_t) : new llc.n3(diameter, diameter, diameter, llc.f3_t).operatorMultiply(distanceScale);
		if (engine.SetMeshScale(iEntity, scale.f2(), true) < 0) return -1;
		let pixelShader = llc.psTerrestrial, shaderName = "psTerrestrial";
		if (isStar) { pixelShader = llc.psSun; shaderName = "psSun"; }
		else switch (subtype) {
		case llc.PLANET_TYPE.Dwarf: pixelShader = llc.psDwarf; shaderName = "psDwarf"; break;
		case llc.PLANET_TYPE.GasGiant: pixelShader = llc.psGasGiant; shaderName = "psGasGiant"; break;
		case llc.PLANET_TYPE.IceGiant: pixelShader = llc.psIceGiant; shaderName = "psIceGiant"; break;
		case llc.PLANET_TYPE.MassiveSolid: pixelShader = llc.psMassiveSolid; shaderName = "psMassiveSolid"; break;
		}
		if (shaderOverride.length) {
			const shaders = {psSun: llc.psSun, psTerrestrial: llc.psTerrestrial, psEarth: llc.psEarth, psGasGiant: llc.psGasGiant, psIceGiant: llc.psIceGiant, psDwarf: llc.psDwarf, psMassiveSolid: llc.psMassiveSolid};
			if (!shaders[shaderOverride]) return -1;
			pixelShader = shaders[shaderOverride];
			shaderName = shaderOverride;
		}
		if (engine.SetShader(iEntity, pixelShader, shaderName) < 0) return -1;
		if (engine.SetHidden(iEntity, false) < 0) return -1;
		return 0;
	};

	const initCloud = function initCloud(engine, iEntity, isStar, diameter, distanceScale) {
		const scale = isStar ? new llc.n3(SUN_SCALE.x, SUN_SCALE.y, SUN_SCALE.z, llc.f3_t) : new llc.n3(diameter, diameter, diameter, llc.f3_t).operatorMultiply(distanceScale);
		scale.operatorMultiplyAssign(1.01);
		if (engine.SetMeshScale(iEntity, scale.f2(), true) < 0) return -1;
		if (engine.SetHidden(iEntity, false) < 0) return -1;
		return 0;
	};

	const textureNumber = function textureNumber(surface, number, font) {
		const text = String(number);
		const metrics = surface.Desc.Dimensions.u2();
		const targetRect = new llc.rect2(new llc.n2(metrics.x / 2 - font.CharSize.x * text.length / 2, metrics.y / 2 - font.CharSize.y / 2, llc.s1_t), font.CharSize.s1(), llc.s1_t);
		const coords = [];
		if (llc.textLineRaster(metrics, font.CharSize, targetRect, font.Texture, text, coords) < 0) return -1;
		const black = llc.BLACK.ToBGRA();
		for (let iCoord = 0; iCoord < coords.length; ++iCoord) {
			const coord = coords[iCoord], offset = (coord.y * metrics.x + coord.x) * 4;
			surface.Data[offset + 0] = black.b;
			surface.Data[offset + 1] = black.g;
			surface.Data[offset + 2] = black.r;
			surface.Data[offset + 3] = black.a;
		}
		return 0;
	};

	const initSkin = function initSkin(engine, color, iOrbiter, iEntity) {
		const entity = engine.Entities.Entities[iEntity];
		const renderNode = engine.Scene.RenderNodes.RenderNodes[entity.RenderNode];
		const skin = engine.Scene.Graphics.Skins.Elements[renderNode.Skin];
		const surface = engine.Scene.Graphics.Surfaces.Elements[skin.Textures[0]];
		const material = skin.Material;
		material.Color.Specular = new llc.SColorFloat(llc.GRAY);
		material.Color.Diffuse = new llc.SColorFloat(color);
		material.Color.Ambient = color.operatorMultiply(.1);
		return textureNumber(surface, iOrbiter, engine.Scene.Graphics.Fonts.Fonts[8]);
	};

	llc.planetarySystemReset = function planetarySystemReset(solarSystem, entityMap, engine, colors) {
		const trueScale=Boolean(engine.WebTrueScale);
		let furthest = llc.f2_t(0);
		for (let iOrbiter = 0; iOrbiter < solarSystem.Body.size; ++iOrbiter)
			furthest = llc.f2_t(llc.max(furthest, solarSystem.Body.Values[iOrbiter].Orbit.Radius));
		const distanceScale = 1 / furthest * 10;
		const bodyDistanceScale=trueScale ? distanceScale/1000000 : distanceScale*.0001;
		if(trueScale)engine.KilometersToScene=distanceScale/1000000;
		const rotationUnit = 23.9;
		for (let iOrbiter = 0; iOrbiter < solarSystem.Body.size; ++iOrbiter) {
			const body = solarSystem.Body.Values[iOrbiter];
			const isStar = solarSystem.Type[iOrbiter] === llc.CELESTIAL_BODY.Star;
			const isMoon = solarSystem.Type[iOrbiter] === llc.CELESTIAL_BODY.Moon;
			const moonScale = trueScale ? 1 : 25;
			const diameter=trueScale && isStar ? solarSystem.Body.Values[iOrbiter].Detail.Star.VolumetricMeanRadius*2 : body.Diameter;
			let iEntity = entityMap.Orbits[iOrbiter];
			if (llc.initOrbiterOrbit(body, engine.Integrator, engine.GetRigidBody(iEntity), 1) < 0) return -1;
			let orbitRadius = body.Orbit.Radius;
			if (isMoon) orbitRadius *= moonScale;
			if (initOrbit(engine, iOrbiter, iEntity, orbitRadius, distanceScale, trueScale) < 0) return -1;
			if(trueScale && isStar)engine.SetHidden(iEntity,true);

			iEntity = entityMap.GravityCenters[iOrbiter];
			if (llc.initOrbiterCenter(body, engine.Integrator, engine.GetRigidBody(iEntity), distanceScale * (isMoon ? moonScale : 1)) < 0) return -1;
			if (initGravityCenter(engine, iEntity, isStar && !trueScale, diameter, bodyDistanceScale, body.Detail.Planet.RingSystem) < 0) return -1;

			iEntity = entityMap.Bodies[iOrbiter];
			if (llc.initOrbiterBody(body, engine.Integrator, engine.GetRigidBody(iEntity), rotationUnit) < 0) return -1;
			if (initBody(engine, iEntity, isStar, body.Detail.Planet.Subtype, diameter, bodyDistanceScale * (isMoon && !trueScale ? moonScale * .05 : 1), solarSystem.Shader[iOrbiter], trueScale) < 0) return -1;

			if (entityMap.Clouds[iOrbiter] !== llc.EID_INVALID) {
				iEntity = entityMap.Clouds[iOrbiter];
				if (llc.initOrbiterBody(body, engine.Integrator, engine.GetRigidBody(iEntity), rotationUnit) < 0) return -1;
				if (initCloud(engine, iEntity, isStar && !trueScale, diameter, bodyDistanceScale * (isMoon && !trueScale ? moonScale * .05 : 1)) < 0) return -1;
			}

			const color = new llc.SColorFloat(colors[iOrbiter]);
			const entities = [entityMap.Orbits[iOrbiter], entityMap.GravityCenters[iOrbiter], entityMap.Bodies[iOrbiter]];
			for (let i = 0; i < 3; ++i) {
				color.a = llc.f2_t(i ? (i === 2 ? 1 : .25) : .125);
				if (initSkin(engine, color, iOrbiter, entities[i]) < 0) return -1;
			}
		}
		engine.Update(365);
		return 0;
	};

	const planetarySystemSetupData = llc.planetarySystemSetup;
	const planetarySystemSetupEngine = function planetarySystemSetupEngine(solarSystem, entityMap, engine, imageFolder) {
		const colors = [llc.YELLOW, llc.ORANGE, llc.DARKRED.operatorMultiply(.5), llc.GREEN, llc.WHITE, llc.RED, llc.PURPLE, llc.BLUE, llc.BLACK, llc.ORANGE, llc.BLUE, llc.RED, llc.PURPLE, llc.DARKRED.operatorMultiply(.5), llc.GREEN, llc.YELLOW];
		if (llc.planetarySystemCreateEntities(solarSystem, entityMap, engine, imageFolder) < 0) return -1;
		return llc.planetarySystemReset(solarSystem, entityMap, engine, colors);
	};
	llc.planetarySystemSetup = function planetarySystemSetup(first, second, third, fourth) {
		if (first instanceof llc.SPlanetarySystem && second instanceof llc.SPlanetarySystemEntityMap && third instanceof llc.SEngine)
			return planetarySystemSetupEngine(first, second, third, fourth);
		if (first instanceof llc.SEnginePlanetarySystem) {
			if (planetarySystemSetupData(first.PlanetarySystem, third) < 0) return -1;
			return planetarySystemSetupEngine(first.PlanetarySystem, first.EntityMap, second, fourth);
		}
		return planetarySystemSetupData(first, second);
	};

    // Preserved WebGL atmosphere/corona draw, bound to the native planetary entity map.
    const planetaryShaderURI = document.currentScript.src;
    llc.drawPlanetaryHalos = function drawPlanetaryHalos(renderer,solarSystem,entityMap,engine,farPlane) {
        const gl=renderer.DeviceResources;
        if(!renderer.PlanetaryHaloProgram) {
            const bytes=[];if(llc.fileToMemory(new URL("llc_engine_planetary_system.glsl",planetaryShaderURI).href,bytes)<0)return -1;const source=bytes.map(function(value){return String.fromCharCode(value);}).join(""),vertex=gl.createShader(gl.VERTEX_SHADER),fragment=gl.createShader(gl.FRAGMENT_SHADER);gl.shaderSource(vertex,"#version 300 es\nprecision highp float;\n#define LLC_PLANETARY_HALO_VERTEX\n"+source);gl.shaderSource(fragment,"#version 300 es\n"+source);gl.compileShader(vertex);gl.compileShader(fragment);const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.error(gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment),gl.getProgramInfoLog(program));gl.deleteShader(vertex);gl.deleteShader(fragment);gl.deleteProgram(program);return -1;}gl.deleteShader(vertex);gl.deleteShader(fragment);renderer.PlanetaryHaloProgram=program;renderer.PlanetaryHaloUniforms={};for(const name of ["projection","center","radii","tint","lightDirection","solar"])renderer.PlanetaryHaloUniforms[name]=gl.getUniformLocation(program,name);
            renderer.PlanetaryHaloLayout=gl.createVertexArray();gl.bindVertexArray(renderer.PlanetaryHaloLayout);renderer.PlanetaryHaloBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,renderer.PlanetaryHaloBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);renderer.PlanetaryHaloProjection=new Float32Array(16);
            renderer.PlanetaryHaloBodies=[["Sun",[1,.65,.24]],["Venus",[.93,.72,.39]],["Earth",[.28,.57,1]],["Mars",[.75,.38,.24]],["Jupiter",[.76,.61,.44]],["Saturn",[.81,.69,.45]],["Uranus",[.31,.73,.78]],["Neptune",[.27,.45,1]]].map(function(item){const index=solarSystem.Body.Keys.indexOf(item[0]);return {index,tint:item[1]};}).filter(function(item){return item.index>=0;});
        }
        const nodes=engine.Scene.RenderNodes,scene=renderer.ConstantBufferScene,uniforms=renderer.PlanetaryHaloUniforms,projection=renderer.PlanetaryHaloProjection;projection.set(scene.Perspective.Value);for(let index=8;index<12;++index)projection[index]=-projection[index];gl.useProgram(renderer.PlanetaryHaloProgram);gl.uniformMatrix4fv(uniforms.projection,false,projection);gl.bindVertexArray(renderer.PlanetaryHaloLayout);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
        const sun=nodes.Transforms[engine.GetRenderNode(entityMap.Bodies[0])].Model.GetTranslation();let drawn=0;
        for(const body of renderer.PlanetaryHaloBodies) {
            const id=engine.GetRenderNode(entityMap.Bodies[body.index]);if(nodes.Flags[id].NoDraw)continue;const center=nodes.Transforms[id].Model.GetTranslation(),view=scene.View.Transform(center),vx=view.x,vy=view.y,vz=-view.z,radius=nodes.BaseTransforms[id].NodeSize.x*.5;if(-vz<=radius||-vz>farPlane)continue;const solar=body.index===0,dx=sun.x-center.x,dy=sun.y-center.y,dz=sun.z-center.z,length=Math.hypot(dx,dy,dz)||1,direction=scene.View.TransformDirection(new llc.n3(dx,dy,dz,llc.f2_t)),distance=Math.hypot(vx,vy,vz),limbRadius=radius/Math.sqrt(1-(radius/distance)**2);gl.uniform3f(uniforms.center,vx,vy,vz);gl.uniform2f(uniforms.radii,limbRadius,solar?3.5:1.16);gl.uniform3fv(uniforms.tint,body.tint);gl.uniform1f(uniforms.solar,solar?1:0);gl.uniform3f(uniforms.lightDirection,direction.x/length,direction.y/length,-direction.z/length);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);++drawn;
        }
        renderer.PlanetaryHaloCount=drawn;gl.depthMask(true);gl.disable(gl.BLEND);gl.depthFunc(gl.LESS);return 0;
    };

    const orbitColorGain=2,detailNearRadii=15,detailFarRadii=30,farPlane=440,EID_INVALID=llc.EID_INVALID;
  const orbitColors = new Map([
    ["Mercury", [1, .375, 0]], ["Venus", [.25, 0, 0]], ["Earth", [0, 1, 0]],
    ["Moon", [1, 1, 1]], ["Mars", [1, 0, 0]], ["Jupiter", [.5, .1, 1]],
    ["Saturn", [1, .647, 0]], ["Uranus", [.20, .70, .75]], ["Neptune", [0, 0, 1]],
    ["Pluto", [.42, .247, .19]], ["Io", [1, 0, 0]], ["Ganymede", [.5, .1, 1]],
  ]);
  function createPlanetReadouts(canvas, world, nodes, drawPanel) {
    const overlay = document.createElement("canvas");
    const context = overlay.getContext("2d");
    if(!context) return () => {};
    overlay.className = canvas.className;
    overlay.style.opacity = "1";
    overlay.setAttribute("aria-hidden", "true");

    let mouseX = -Infinity, mouseY = -Infinity;
    window.addEventListener("pointermove", event => {
      if(event.pointerType !== "mouse") return;
      mouseX = event.clientX;
      mouseY = event.clientY;
    }, {passive: true});
    document.documentElement.addEventListener("pointerleave", () => {
      mouseX = mouseY = -Infinity;
    });

    const font = new Image();
    // GPK rasterFontDefaults, indices 7 and 1. Each atlas band has 32 glyphs per row.
    const nameFont = {width: 8, height: 16, top: 0}, factFont = {width: 5, height: 12, top: 128};
    const leftFields = [
      ["Diameter", "diameter", " km"], ["Mass", "mass", " E24 kg"],
      ["Density", "density", " kg/m3"], ["Gravity", "gravity", " m/s2"],
      ["Escape", "escape_velocity", " km/s"], ["Rotation", "rotation_period", " h"],
      ["Day", "length_of_day", " h"], ["Mean temp", "mean_temperature", " °C"],
      ["Pressure", "surface_pressure", " bar"],
    ];
    const rightFields = [
      ["Sun dist", "distance_from_sun", " Mkm"], ["Perihelion", "perihelion", " Mkm"],
      ["Aphelion", "aphelion", " Mkm"], ["Year", "orbital_period", " d"],
      ["Orbit speed", "orbital_velocity", " km/s"], ["Inclination", "orbital_inclination", "°"],
      ["Eccentricity", "orbital_eccentricity", ""], ["Axial tilt", "obliquity_to_orbit", "°"],
      ["Moons", "number_of_moons", ""], ["Rings", "ring_system", ""],
      ["Mag field", "global_magnetic_field", ""],
    ];
    const makeRows = (body, fields) => fields.flatMap(([label, key, unit]) => {
      const value = body[key];
      if(value == null) return [];
      const text = typeof value === "number" ? value + unit : typeof value === "boolean" ? (value ? "Yes" : "No") : value === "unknown" ? "Unknown" : String(value);
      return [label + " " + text];
    });
    function makePanel(rows, face, orbitColor) {
      const {width: glyphWidth, height: glyphHeight, top} = face;
      const panel = document.createElement("canvas");
      panel.width = Math.max(0,...rows.map(row => row.length)) * glyphWidth + 12;
      panel.height = rows.length * glyphHeight + 8;
      const pixels = panel.getContext("2d");
      rows.forEach((row, y) => {
        for(let x = 0; x < row.length; ++x) {
          const code = row[x] === "°" ? 248 : row.charCodeAt(x);
          pixels.drawImage(font, code % 32 * glyphWidth, top + (code >> 5) * glyphHeight,
            glyphWidth, glyphHeight, 6 + x * glyphWidth, 4 + y * glyphHeight, glyphWidth, glyphHeight);
        }
      });
      if(orbitColor) {
        pixels.globalCompositeOperation = "source-in";
        // Match the orbit and link shader at the base of its brightness wave.
        const rgb = orbitColor.slice(0, 3).map(c => Math.round(255 * Math.min(1, c * orbitColorGain)));
        pixels.fillStyle = `rgb(${rgb.join(",")})`;
        pixels.fillRect(0, 0, panel.width, panel.height);
      }
      return panel;
    }

    const bodies = Array.from(world.Bodies.values(), body => {
      const node = world.Engine.GetRenderNode(body.Body);
      return {node, radius: nodes.BaseTransforms[node].NodeSize.x * .5};
    });
    const planets = world.ReadoutRenderer.PlanetaryReadoutLabels = [];
    font.onload = () => {
      for(const [name, body] of world.PlanetFacts) {
        const entities = world.Bodies.get(name);
        const node = world.Engine.GetRenderNode(entities.Body);
        const orbitColor = orbitColors.get(name);
        planets.push({node, name, parent: entities.Parent, moon: entities.Moon, radius: nodes.BaseTransforms[node].NodeSize.x * .5,
          title: makePanel([name], nameFont, orbitColor),
          left: makePanel(makeRows(body, leftFields), factFont),
          right: makePanel(makeRows(body, rightFields), factFont)});
      }
    };
    font.src = "data:image/png;base64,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";

    return (view, projection, near, width, height, target, closeUp, heightOpacity, fleetLocations, facts) => {
      world.ReadoutRenderer.PlanetaryReadoutCount = 0; world.ReadoutRenderer.PlanetaryReadoutBodies = planets.length;
      const cameraX = -(view[0] * view[12] + view[1] * view[13] + view[2] * view[14]);
      const cameraY = -(view[4] * view[12] + view[5] * view[13] + view[6] * view[14]);
      const cameraZ = -(view[8] * view[12] + view[9] * view[13] + view[10] * view[14]);
      const projected = [];
      for(const planet of planets) {
        const model = nodes.Transforms[planet.node].Model.Value;
        const x = model[12], y = model[13], z = model[14];
        const depth = -(view[2] * x + view[6] * y + view[10] * z + view[14]);
        if(depth <= Math.max(near, planet.radius) || depth >= farPlane) continue;
        const screenX = width * (.5 + .5 * projection[0] * (view[0] * x + view[4] * y + view[8] * z + view[12]) / depth);
        const screenY = height * (.5 - .5 * projection[5] * (view[1] * x + view[5] * y + view[9] * z + view[13]) / depth);
        const radius = height * .5 * projection[5] * planet.radius / Math.sqrt(depth * depth - planet.radius * planet.radius);
        if(screenX < 0 || screenX >= width || screenY < 0 || screenY >= height) continue;
        const dx = x - cameraX, dy = y - cameraY, dz = z - cameraZ;
        const distance = Math.hypot(dx, dy, dz);
        const rayX = dx / distance, rayY = dy / distance, rayZ = dz / distance;
        const hidden = bodies.some(body => {
          if(body.node === planet.node || body.radius <= planet.radius) return false;
          const blocker = nodes.Transforms[body.node].Model.Value;
          const bx = blocker[12] - cameraX, by = blocker[13] - cameraY, bz = blocker[14] - cameraZ;
          const along = bx * rayX + by * rayY + bz * rayZ;
          if(along <= 0 || along >= distance - planet.radius) return false;
          const clearance = body.radius - planet.radius;
          return (bx - along * rayX) ** 2 + (by - along * rayY) ** 2 + (bz - along * rayZ) ** 2 < clearance ** 2;
        });
        projected.push({planet, screenX, screenY, radius, depth, distance, hidden});
      }

      function draw(panel, x, y, depth = -Infinity, node = EID_INVALID) {
        drawPanel(panel, Math.round(x), Math.round(y), depth, context.globalAlpha, width, height);
        ++world.ReadoutRenderer.PlanetaryReadoutCount;
      }
      let hovered = null;
      for(const entry of projected) {
        if(entry.hidden) continue;
        const hitRadius = Math.max(6, entry.radius);
        if(Math.hypot(mouseX - entry.screenX, mouseY - entry.screenY) <= hitRadius
          && (!hovered || entry.distance < hovered.distance)) hovered = entry;
      }
      projected.sort((a, b) => a.radius - b.radius);
      const factBounds = [];
      for(const {planet, screenX, screenY, radius, depth, distance} of projected) {
        const isHovered = planet === hovered?.planet;
        if(planet.node !== target && !isHovered) continue;
        // Fade both columns between 15 and 30 planet radii from the center.
        const distanceFade = Math.max(0, Math.min(1, (detailFarRadii - distance / planet.radius) / (detailFarRadii - detailNearRadii)));
        const opacity = isHovered ? 1 : distanceFade * distanceFade * (3 - 2 * distanceFade);
        if(opacity === 0) continue;
        context.globalAlpha = opacity;
        const gap = Math.max(radius, planet.title.width / 2) + 8;
        for(const panel of [planet.left, planet.right]) {
          const x = Math.round(panel === planet.left ? screenX - gap - panel.width : screenX + gap);
          const y = Math.round(screenY - panel.height / 2);
          draw(panel, x, y, depth, planet.node);
          factBounds.push({left: x, top: y, right: x + panel.width, bottom: y + panel.height});
        }
      }

      projected.forEach(entry => {
        const {planet, screenX, screenY, radius} = entry;
        const title = planet.title;
        let x = Math.round(screenX - title.width / 2), y = Math.round(screenY - Math.max(5, radius) - 8 - title.height);
        x = Math.max(0, Math.min(x, width - title.width));
        y = Math.max(0, Math.min(y, height - title.height));
        const overlapsFacts = (cx, cy) => factBounds.some(r =>
          cx < r.right && cx + title.width > r.left && cy < r.bottom && cy + title.height > r.top);
        if(overlapsFacts(x, y)) {
          // A neighboring planet's facts may straddle this anchor. Find the nearest clear spot.
          const xs = [Math.max(0, Math.min(x, width - title.width))];
          const ys = [Math.max(0, Math.min(y, height - title.height))];
          for(const r of factBounds) {
            xs.push(r.left - title.width, r.right);
            ys.push(r.top - title.height, r.bottom);
          }
          const anchorX = x, anchorY = y;
          let bestArea = -1, bestDistance = Infinity;
          for(const cx of xs) for(const cy of ys) {
            if(overlapsFacts(cx, cy)) continue;
            const visibleWidth = Math.max(0, Math.min(width, cx + title.width) - Math.max(0, cx));
            const visibleHeight = Math.max(0, Math.min(height, cy + title.height) - Math.max(0, cy));
            const area = visibleWidth * visibleHeight, distance = (cx - anchorX) ** 2 + (cy - anchorY) ** 2;
            if(area > bestArea || (area === bestArea && distance < bestDistance)) {
              bestArea = area; bestDistance = distance; x = cx; y = cy;
            }
          }
        }
        entry.labelX = x; entry.labelY = y;
      });
      projected.forEach(entry => {
        const {planet, depth, hidden, labelX: x, labelY: y} = entry;
        let opacity = 1;
        if(planet.moon) {
          const parent = projected.find(other => other.planet.node === planet.parent);
          if(hidden) opacity = 0;
          else if(parent) {
            const horizontal = Math.max(x - parent.labelX - parent.planet.title.width, parent.labelX - x - planet.title.width);
            const vertical = Math.max(y - parent.labelY - parent.planet.title.height, parent.labelY - y - planet.title.height);
            const clearance = llc.clamped(Math.max(horizontal, vertical) / planet.title.height, 0, 1);
            opacity = clearance * clearance * (3 - 2 * clearance);
          }
        }
        entry.opacity = opacity;
        if(opacity === 0) return;
        context.globalAlpha = opacity;
        draw(planet.title, x, y, depth, planet.node);
      });
      context.globalAlpha = 1;
    };
  }


    // The existing WebGL raster-font panels, anchored at native planet depth.
    llc.createPlanetReadouts = function(renderer, canvas, solarSystem, entityMap, engine) {
        const gl=renderer.DeviceResources, bytes=[];
        if(llc.fileToMemory(new URL("llc_gui_text.glsl",planetaryShaderURI).href,bytes)<0)throw new Error("Planet text shader bytes missing");
        const source=bytes.map(function(value){return String.fromCharCode(value);}).join("");
        const vertex=gl.createShader(gl.VERTEX_SHADER),fragment=gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(vertex,"#version 300 es\n#define LLC_GUI_TEXT_VERTEX\n"+source);gl.shaderSource(fragment,"#version 300 es\n"+source);gl.compileShader(vertex);gl.compileShader(fragment);
        const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getShaderInfoLog(vertex)+gl.getShaderInfoLog(fragment)+gl.getProgramInfoLog(program));
        gl.deleteShader(vertex);gl.deleteShader(fragment);
        const layout=gl.createVertexArray(),buffer=gl.createBuffer(),textures=new Map(),uniforms={};
        gl.bindVertexArray(layout);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
        for(const name of ["rectangle","viewport","clipDepth","opacity","panelTexture"])uniforms[name]=gl.getUniformLocation(program,name);
        renderer.PlanetaryReadoutResources={program,layout,buffer,textures};
        const world={Bodies:new Map(),PlanetFacts:new Map(),Engine:engine,ReadoutRenderer:renderer};
        const file=new llc.SJSONFile();if(llc.jsonFileRead(file,new URL("ssiege/llc_solar_system.json",planetaryShaderURI).href)<0)throw new Error("Planet fact bytes missing");
        const reader=file.Reader,indices=[],names=[];llc.jsonObjectKeyList(reader,0,indices,names);
        names.forEach(function(name,index){
            const bodyIndex=solarSystem.Body.Keys.indexOf(name);if(bodyIndex<0)return;
            const parent=solarSystem.Parent[bodyIndex];
            world.Bodies.set(name,{Body:entityMap.Bodies[bodyIndex],Orbit:entityMap.Orbits[bodyIndex],Parent:parent<0?EID_INVALID:engine.GetRenderNode(entityMap.Bodies[parent]),Moon:solarSystem.Type[bodyIndex]===llc.CELESTIAL_BODY.Moon});
            const body={},keys=[],tokens=[];llc.jsonObjectKeyList(reader,indices[index]+2,tokens,keys);
            keys.forEach(function(key){
                const token=llc.jsonObjectValueGet(reader,indices[index]+2,key),out={Value:null};
                switch(reader.Token[token].Type){
                case llc.JSON_TYPE.INTEGER:llc.jsonObjectGetInteger(reader,token,out,llc.s3_t);out.Value=Number(out.Value);break;
                case llc.JSON_TYPE.DECIMAL:llc.jsonObjectGetDecimal(reader,token,out,llc.f3_t);break;
                case llc.JSON_TYPE.BOOLEAN:llc.jsonObjectGetBoolean(reader,token,out);out.Value=Boolean(out.Value);break;
                case llc.JSON_TYPE.STRING:llc.jsonObjectGetString(reader,token,out);break;
                case llc.JSON_TYPE.OBJECT:{const fields=[],fieldTokens=[];out.Value={};llc.jsonObjectKeyList(reader,token,fieldTokens,fields);fields.forEach(function(field){const value=llc.jsonObjectValueGet(reader,token,field);out.Value[field]=Number(reader.View[value]);});break;}
                }
                body[key]=out.Value;
            });
            world.PlanetFacts.set(name,body);
        });
        renderer.PlanetaryFacts=world.PlanetFacts;
        function drawPanel(panel,x,y,depth,opacity,width,height){
            let texture=textures.get(panel);
            gl.activeTexture(gl.TEXTURE0);gl.bindSampler(0,null);
            if(!texture){texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,panel);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);textures.set(panel,texture);}
            gl.useProgram(program);gl.bindVertexArray(layout);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(uniforms.panelTexture,0);gl.uniform4f(uniforms.rectangle,x,y,panel.width,panel.height);gl.uniform2f(uniforms.viewport,width,height);
            const projection=renderer.ConstantBufferScene.Perspective.Value;
            gl.uniform1f(uniforms.clipDepth,2*(projection[10]*depth+projection[14])/depth-1);gl.uniform1f(uniforms.opacity,opacity*(renderer.PlanetaryReferenceOpacity??1));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        }
        const draw=createPlanetReadouts(canvas,world,engine.Scene.RenderNodes,drawPanel),view=new Float32Array(16);
        return function(near,width,height,target){
            view.set(renderer.ConstantBufferScene.View.Value);for(const index of [2,6,10,14])view[index]=-view[index];
            gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
            draw(view,renderer.ConstantBufferScene.Perspective.Value,near,width,height,target,1,1,null,true);
            gl.depthMask(true);gl.disable(gl.BLEND);gl.depthFunc(gl.LESS);
        };
    };
  function orbitRing(slices) {
    const ring = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    const stride = slices + 1;
    for(let edge = 0; edge < 2; ++edge) {
      const radius = edge === 0 ? .5 : .45;
      for(let i = 0; i <= slices; ++i) {
        const u = i / slices, angle = u * 2 * Math.PI;
        ring.Positions.push(-radius * Math.sin(angle), 0, radius * Math.cos(angle));
        ring.Normals.push(0, 1, 0);
        ring.TextureCoords.push(u, edge);
      }
    }
    for(let i = 0; i < slices; ++i)
      ring.PositionIndices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride);
    const link = ring.Positions.length / 3;
    for(const end of [0, 1]) {
      for(const edge of [0, 1]) {
        ring.Positions.push(end * .5, 0, 0);
        ring.Normals.push(0, 1, 0);
        ring.TextureCoords.push(end, 2 + edge);
      }
    }
    ring.PositionIndices.push(link, link + 2, link + 1, link + 1, link + 2, link + 3);
    return ring;
  }


    llc.drawPlanetaryOrbits=function(renderer,solarSystem,entityMap,engine){
        const gl=renderer.DeviceResources;
        if(!renderer.PlanetaryOrbits){
            const bytes=[];if(llc.fileToMemory(new URL("llc_engine_orbit.glsl",planetaryShaderURI).href,bytes)<0)return -1;
            const source=bytes.map(value=>String.fromCharCode(value)).join(""),vertex=gl.createShader(gl.VERTEX_SHADER),fragment=gl.createShader(gl.FRAGMENT_SHADER),program=gl.createProgram();
            gl.shaderSource(vertex,"#version 300 es\n#define LLC_PLANETARY_ORBIT_VERTEX\n"+source);gl.shaderSource(fragment,"#version 300 es\n"+source);gl.compileShader(vertex);gl.compileShader(fragment);gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.error(gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment),gl.getProgramInfoLog(program));return -1;}gl.deleteShader(vertex);gl.deleteShader(fragment);
            const uniforms={};for(const name of ["mvp","modelView","orbitModel","orbitDialHalfWidth","orbitBodyRadius","orbitBandWidth","orbitBodyClip","orbitBodyPosition","orbitBodyPositionLow","orbitEccentricity","orbitOpacity","orbitGlow","orbitGlowRadius","orbitGlowStrength","effect","time","color","orbitParameters","orbitWaveFrequency","orbitWaveReference","orbitWavePhase","linkWaveFrequency","linkViewport"])uniforms[name]=gl.getUniformLocation(program,name);
            renderer.PlanetaryOrbits={program,uniforms,geometries:new Map(),glowGeometries:new Map(),matrix:new Float32Array(16)};
        }
        const orbit=renderer.PlanetaryOrbits,u=orbit.uniforms,nodes=engine.Scene.RenderNodes,scene=renderer.ConstantBufferScene;
        const reference=entityMap.Bodies.reduce((largest,entity,index)=>solarSystem.Type[index]===llc.CELESTIAL_BODY.Star?largest:largest<0||nodes.BaseTransforms[engine.GetRenderNode(entity)].NodeSize.x>nodes.BaseTransforms[engine.GetRenderNode(entityMap.Bodies[largest])].NodeSize.x?index:largest,-1);
        if(reference<0){renderer.PlanetaryOrbitCount=0;return 0;}
        const referenceRadius=nodes.BaseTransforms[engine.GetRenderNode(entityMap.Bodies[reference])].NodeSize.x*.5;
        const nearest=entityMap.Bodies.reduce((range,entity,index)=>{if(solarSystem.Type[index]===llc.CELESTIAL_BODY.Star)return range;const node=engine.GetRenderNode(entity),size=nodes.BaseTransforms[node].NodeSize,radius=Math.max(size.x,size.y,size.z)*.5;return radius>0?Math.min(range,nodes.Transforms[node].Model.GetTranslation().operatorSubtract(scene.CameraPosition).Length()/radius):range;},Infinity),proximity=llc.clamped((nearest-1)/5,0,1);
        renderer.PlanetaryReferenceOpacity=.5+.5*proximity*proximity*(3-2*proximity);
        gl.useProgram(orbit.program);gl.bindVertexArray(orbit.layout);gl.uniform1i(u.effect,7);gl.uniform1f(u.orbitOpacity,.75*renderer.PlanetaryReferenceOpacity);gl.uniform1f(u.time,scene.Time);gl.uniform2f(u.linkViewport,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        let count=0,glowCount=0;
        for(let index=1;index<solarSystem.Body.size;++index){
            const node=engine.GetRenderNode(entityMap.Orbits[index]),body=engine.GetRenderNode(entityMap.Bodies[index]);if(nodes.Flags[node].NoDraw||solarSystem.Parent[index]<0)continue;
            const model=nodes.BaseTransforms[node].Model.operatorMultiply(nodes.Transforms[node].Model),center=nodes.Transforms[body].Model.GetTranslation(),local=model.GetInverse().Transform(center),diameter=nodes.BaseTransforms[node].NodeSize.x,radius=nodes.BaseTransforms[body].NodeSize.x*.5,name=solarSystem.Body.Keys[index],skin=engine.Scene.Graphics.Skins.Elements[nodes.RenderNodes[node].Skin],color=orbitColors.get(name)||[skin.Material.Color.Diffuse.r,skin.Material.Color.Diffuse.g,skin.Material.Color.Diffuse.b];if(!(diameter>0&&radius>0))continue;
            orbit.matrix.set(model.operatorMultiply(scene.VP).Value);gl.uniformMatrix4fv(u.mvp,false,orbit.matrix);orbit.matrix.set(model.Value);gl.uniformMatrix4fv(u.orbitModel,false,orbit.matrix);orbit.matrix.set(model.operatorMultiply(scene.View).Value);gl.uniformMatrix4fv(u.modelView,false,orbit.matrix);
            gl.uniform1f(u.orbitBodyRadius,radius/diameter);const base=nodes.BaseTransforms[node],bodyPosition=base.OrbitBodyPosition||[local.x,local.z];gl.uniform2f(u.orbitBodyPosition,bodyPosition[0],bodyPosition[1]);gl.uniform2f(u.orbitBodyPositionLow,bodyPosition[0]-Math.fround(bodyPosition[0]),bodyPosition[1]-Math.fround(bodyPosition[1]));gl.uniform1f(u.orbitEccentricity,base.OrbitEccentricity||0);gl.uniform4f(u.color,color[0],color[1],color[2],Math.max(.27,Math.min(.62,.27*Math.sqrt(referenceRadius/radius))));gl.uniform3f(u.orbitParameters,diameter,1,name==="Pluto"?1:0);
            const bodyModel=nodes.BaseTransforms[body].Model.operatorMultiply(nodes.Transforms[body].Model),bodyMVP=bodyModel.operatorMultiply(scene.VP),radial=new llc.n3(bodyPosition[0],0,bodyPosition[1],llc.f3_t).Normalized(),worldRadial=model.TransformDirection(radial),tangent=model.TransformDirection(new llc.n3(-radial.z,0,radial.x,llc.f3_t)),across=model.TransformDirection(new llc.n3(0,1,0,llc.f3_t)).Cross(tangent).Normalized();
            const bodyInverse=bodyModel.GetInverse(),crossSection=1/bodyInverse.TransformDirection(across).Length(),linkRadial=new llc.n3(bodyPosition[0]-(base.OrbitEccentricity||0)*.5,0,bodyPosition[1],llc.f3_t),linkNormal=new llc.n3(-linkRadial.z,0,linkRadial.x,llc.f3_t).Normalized(),linkAcross=model.TransformDirection(new llc.n3(0,1,0,llc.f3_t)).Cross(model.TransformDirection(linkRadial)).Normalized(),linkSection=1/bodyInverse.TransformDirection(linkAcross).Length();
            const distant=llc.clamped((center.operatorSubtract(scene.CameraPosition).Length()/radius-30)/270,0,1),glowStrength=distant*distant*(3-2*distant);
            gl.uniform1f(u.orbitGlow,0);gl.uniform1f(u.orbitGlowStrength,glowStrength);
            const kilometersToScene=engine.KilometersToScene||crossSection/solarSystem.Body.Values[index].Diameter,origin=nodes.Transforms[engine.GetRenderNode(entityMap.Bodies[solarSystem.Parent[index]])].Model.GetTranslation(),fromCentre=center.operatorSubtract(origin),centreDistance=fromCentre.Length(),centreKilometers=centreDistance/kilometersToScene;
            gl.uniform1f(u.orbitWaveFrequency,1/(1000*kilometersToScene));gl.uniform1f(u.linkWaveFrequency,model.TransformDirection(linkRadial).Length()/(10000*kilometersToScene));gl.uniform4f(u.orbitWaveReference,fromCentre.x/centreDistance,fromCentre.y/centreDistance,fromCentre.z/centreDistance,1/centreDistance);gl.uniform3f(u.orbitWavePhase,(centreKilometers%1000)*(2*Math.PI/1000),(centreKilometers%10000)*(2*Math.PI/10000),(centreKilometers%100000)*(2*Math.PI/100000));
            gl.uniform1f(u.orbitBandWidth,2.5*crossSection/Math.abs(worldRadial.Dot(across)));gl.uniform1f(u.orbitDialHalfWidth,5*linkSection/(Math.PI*Math.abs(model.TransformDirection(linkNormal).Dot(linkAcross))));gl.uniform4f(u.orbitBodyClip,bodyMVP.MathElement(3,0),bodyMVP.MathElement(3,1),bodyMVP.MathElement(3,2),bodyMVP.MathElement(3,3));
            // Bound chord error by the body and visible pixel scale, independently of names or units.
            const error=Math.max(.0025*crossSection,.5*Math.abs(bodyMVP.MathElement(3,3))/(Math.abs(scene.Perspective.MathElement(1,1))*gl.drawingBufferHeight)),angle=2*Math.asin(Math.sqrt(Math.min(1,error/diameter))),slices=Math.max(256,Math.min(262144,2**Math.ceil(Math.log2(Math.PI/angle))));
            if(!orbit.geometries.has(slices)){
                const ring=orbitRing(slices),layout=gl.createVertexArray(),positions=gl.createBuffer(),positionsLow=gl.createBuffer(),uvs=gl.createBuffer(),indices=gl.createBuffer(),centers=Float64Array.from(ring.Positions,(value,component)=>value*(ring.TextureCoords[Math.floor(component/3)*2+1]===1?.5/.45:1));gl.bindVertexArray(layout);
                gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(centers),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,positionsLow);gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from(centers,value=>value-Math.fround(value)),gl.STATIC_DRAW);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,uvs);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(ring.TextureCoords),gl.STATIC_DRAW);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);const Index=centers.length/3>65536?Uint32Array:Uint16Array;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Index(ring.PositionIndices),gl.STATIC_DRAW);
                orbit.geometries.set(slices,{layout,positions,positionsLow,uvs,indices,count:ring.PositionIndices.length,indexType:Index===Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,slices});
            }
            Object.assign(orbit,orbit.geometries.get(slices));gl.bindVertexArray(orbit.layout);gl.drawElements(gl.TRIANGLES,orbit.count,orbit.indexType,0);++count;
            if(glowStrength>0){
                const glowSlices=Math.max(256,Math.min(2048,slices));
                if(!orbit.glowGeometries.has(glowSlices)){
                    const params=new llc.SParamsTorus();params.CellCount=new llc.n2(glowSlices,12,llc.u1_t);
                    const geometry=new llc.SGeometryBuffers();if(llc.geometryBuildTorus(geometry,params)<0)return -1;
                    const mesh={layout:gl.createVertexArray(),positions:gl.createBuffer(),normals:gl.createBuffer(),uvs:gl.createBuffer(),indices:gl.createBuffer(),count:geometry.PositionIndices.length};
                    gl.bindVertexArray(mesh.layout);
                    [["positions",0,3,geometry.Positions.flatMap(value=>[value.x,value.y,value.z])],["normals",1,3,geometry.Normals.flatMap(value=>[value.x,value.y,value.z])],["uvs",2,2,geometry.TextureCoords.flatMap(value=>[value.x,value.y])]].forEach(([key,attribute,size,data])=>{gl.bindBuffer(gl.ARRAY_BUFFER,mesh[key]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,size,gl.FLOAT,false,0,0);});
                    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(geometry.PositionIndices),gl.STATIC_DRAW);orbit.glowGeometries.set(glowSlices,mesh);
                }
                const glow=orbit.glowGeometries.get(glowSlices),glowRadius=Math.min(diameter*.04,Math.max(2.5*crossSection,20*Math.abs(bodyMVP.MathElement(3,3))/(Math.abs(scene.Perspective.MathElement(1,1))*gl.drawingBufferHeight)));
                gl.uniform1f(u.orbitGlow,1);gl.uniform1f(u.orbitGlowRadius,glowRadius/diameter);gl.bindVertexArray(glow.layout);gl.vertexAttrib3f(3,0,0,0);gl.drawElements(gl.TRIANGLES,glow.count,gl.UNSIGNED_SHORT,0);++glowCount;
            }
        }
        renderer.PlanetaryOrbitCount=count;renderer.PlanetaryOrbitGlowCount=glowCount;gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);return 0;
    };
    llc.drawPlanetarySky=function(renderer,seconds){
        const gl=renderer.DeviceResources;
        if(!renderer.PlanetarySky){
            const bytes=[];if(llc.fileToMemory(new URL("llc_engine_planetary_system.glsl",planetaryShaderURI).href,bytes)<0)return -1;const source=bytes.map(value=>String.fromCharCode(value)).join("");
            function shader(type,text){const handle=gl.createShader(type);gl.shaderSource(handle,text);gl.compileShader(handle);if(!gl.getShaderParameter(handle,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(handle));return handle;}
            const pixelShared=[];if(llc.fileToMemory(new URL("PixelShaderShared.glsl",planetaryShaderURI).href,pixelShared)<0)return -1;
            const vertex=shader(gl.VERTEX_SHADER,"#version 300 es\n#define LLC_PLANETARY_SKY_VERTEX\n"+source),fragment=shader(gl.FRAGMENT_SHADER,"#version 300 es\nprecision highp float;\n#define LLC_PLANETARY_SKY_FRAGMENT\n"+pixelShared.map(value=>String.fromCharCode(value)).join("")+source),program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.deleteShader(vertex);gl.deleteShader(fragment);
            const turn=2*Math.PI;
    let seed = (Math.random() * 4294967296) >>> 0;
    function skyRandom() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const size = 24, atlasWidth = size * 3, atlasHeight = size * 2;
    const cloudPixels = new Uint8Array(atlasWidth * atlasHeight);
    let originalSkySeed;
    for(let tile = 0; tile < 6; ++tile) {
      if(tile === 4) originalSkySeed = seed;
      const angle = skyRandom() * turn;
      const centerCount = 3 + Math.floor(skyRandom() * 4);
      const centers = Array.from({length: centerCount}, (_, i) => {
        const along = (i / (centerCount - 1) - .5) * (1.05 + .25 * skyRandom());
        const across = (skyRandom() - .5) * .46;
        return [along * Math.cos(angle) - across * Math.sin(angle),
          along * Math.sin(angle) + across * Math.cos(angle), .22 + .42 * skyRandom(),
          .42 + .58 * skyRandom()];
      });
      for(let y = 0; y < size; ++y) {
        for(let x = 0; x < size; ++x) {
          const u = x * 2 / (size - 1) - 1, v = y * 2 / (size - 1) - 1;
          let density = 0;
          for(const [cx, cy, radius, weight] of centers) {
            const fade = Math.max(0, 1 - Math.hypot(u - cx, v - cy) / radius);
            density += weight * fade * fade * (3 - 2 * fade);
          }
          const edge = Math.min(1, 5 * (1 - Math.max(Math.abs(u), Math.abs(v))));
          const atlasX = (tile % 3) * size + x, atlasY = Math.floor(tile / 3) * size + y;
          cloudPixels[atlasY * atlasWidth + atlasX] = 255 * edge * Math.min(1, density * (.68 + .32 * skyRandom()));
        }
      }
    }
    seed = originalSkySeed;
    const cloudTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, cloudTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, atlasWidth, atlasHeight, 0, gl.RED, gl.UNSIGNED_BYTE, cloudPixels);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const sky = [];
    const cloudDirections = [[1, .23, .64], [1, -.16, -.31], [-1, .2, .57], [-1, -.22, -.52]];
    for(let i = 0; i < cloudDirections.length; ++i) {
      const [x, baseY, baseZ] = cloudDirections[i];
      const y = baseY + (skyRandom() - .5) * .34;
      const z = baseZ + (skyRandom() - .5) * .5;
      const length = Math.hypot(x, y, z);
      sky.push(x / length, y / length, z / length, -(i + 1 + skyRandom() * .999));
    }
    for(let i = 0; i < 360; ++i) {
      const height = skyRandom() * 2 - 1;
      const azimuth = skyRandom() * turn;
      const radius = Math.sqrt(1 - height * height);
      const tint = i % 5 === 0 ? 1 + i % 3 : 0;
      sky.push(radius * Math.cos(azimuth), height, radius * Math.sin(azimuth), tint + skyRandom() * .999);
    }
    const extraClouds = [[.1, .46, 1], [.19, -.42, -.92]];
    for(let i = 0; i < extraClouds.length; ++i) {
      const [baseX, baseY, z] = extraClouds[i];
      const x = baseX + (skyRandom() - .5) * .36, y = baseY + (skyRandom() - .5) * .24;
      const length = Math.hypot(x, y, z);
      sky.push(x / length, y / length, z / length, -(5 + i + skyRandom() * .999));
    }
    for(let i = 0; i < 220; ++i) {
      const height = skyRandom() * 2 - 1;
      const azimuth = skyRandom() * turn;
      const radius = Math.sqrt(1 - height * height);
      const tint = i % 4 === 0 ? 1 + i % 3 : 0;
      sky.push(radius * Math.cos(azimuth), height, radius * Math.sin(azimuth), 4 + tint + skyRandom() * .999);
    }

            const layout=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(layout);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(sky),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
            renderer.PlanetarySky={program,layout,buffer,texture:cloudTexture,count:sky.length/4,view:new Float32Array(16),projection:new Float32Array(16),NoiseStrength:new Float32Array([.65,.35]),skyNoiseStrength:gl.getUniformLocation(program,"skyNoiseStrength"),skyView:gl.getUniformLocation(program,"skyView"),skyProjection:gl.getUniformLocation(program,"skyProjection"),skyTime:gl.getUniformLocation(program,"skyTime"),cloudMap:gl.getUniformLocation(program,"cloudMap")};
        }
        const sky=renderer.PlanetarySky;sky.view.set(renderer.ConstantBufferScene.View.Value);sky.projection.set(renderer.ConstantBufferScene.Perspective.Value);gl.useProgram(sky.program);gl.uniformMatrix4fv(sky.skyView,false,sky.view);gl.uniformMatrix4fv(sky.skyProjection,false,sky.projection);gl.uniform1f(sky.skyTime,seconds%1024);gl.uniform2fv(sky.skyNoiseStrength,sky.NoiseStrength);gl.activeTexture(gl.TEXTURE0);gl.bindSampler(0,null);gl.bindTexture(gl.TEXTURE_2D,sky.texture);gl.uniform1i(sky.cloudMap,0);gl.bindVertexArray(sky.layout);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.POINTS,0,sky.count);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);return 0;
    };
    // Recovered from aea532e (Saturday 2026-12-05): UTC J2000 initialization and elapsed simulation time.
    llc.createPlanetaryMotion=function(engine,solarSystem,entityMap,facts,startMilliseconds=Date.now()){
        const radians=Math.PI/180,turn=2*Math.PI,startupDays=38011;
        const j2000Centuries=(startMilliseconds-Date.UTC(2000,0,1,12))/(86400000*36525);
        const celestialRotations=[],localX=new llc.n3(1,0,0,llc.f2_t),localY=new llc.n3(0,1,0,llc.f2_t);
        const zero=new llc.n3(0,0,0,llc.f2_t);
        facts.forEach(function(body,name){
            const index=solarSystem.Body.Keys.indexOf(name);if(index<0)return;
            const orbit=entityMap.Orbits[index],center=entityMap.GravityCenters[index],entity=entityMap.Bodies[index],base=engine.Scene.RenderNodes.BaseTransforms[engine.GetRenderNode(orbit)];
            const perihelion=body.parent?(body.perihelion??body.distance_from_sun)*engine.KilometersToScene*1000000:0;
            const aphelion=body.parent?(body.aphelion??body.distance_from_sun)*engine.KilometersToScene*1000000:0;
            const semiMajor=(perihelion+aphelion)*.5,eccentricity=body.orbital_eccentricity||0,semiMinor=semiMajor*Math.sqrt(1-eccentricity*eccentricity);
            const epoch=body.orbit_epoch_j2000,rotationEpoch=body.rotation_epoch_j2000,inclination=(epoch?.inclination??body.orbital_inclination??0)*radians,tilt=(rotationEpoch?.obliquity??body.obliquity_to_orbit??0)*radians;
            engine.SetRotation(orbit,zero);engine.SetRotation(center,zero);engine.SetRotation(entity,zero);
            engine.SetOrientation(orbit,new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(localX,inclination));
            engine.SetOrientation(center,new llc.quat(0,0,0,1,llc.f2_t));
            const axialOrientation=new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(localX,tilt);engine.SetOrientation(entity,axialOrientation);
            if(semiMajor){
                engine.SetMeshScale(orbit,new llc.n3(semiMajor*2,semiMajor*2,semiMinor*2,llc.f2_t),true);
                engine.SetMeshPosition(orbit,new llc.n3(-semiMajor*eccentricity,0,0,llc.f2_t));
                base.OrbitEccentricity=eccentricity;base.OrbitBodyPosition=new Float64Array([.5,0]);
                if(body.orbital_period)celestialRotations.push({orbit,center,base,semiMajor,semiMinor,eccentricity,epoch,period:body.orbital_period,phaseDays:startupDays,position:new llc.n3(semiMajor,0,0,llc.f3_t)});
            }
            if(body.rotation_period)celestialRotations.push({entity,orbit,epoch:rotationEpoch,tilt:axialOrientation,period:body.rotation_period/24,phaseDays:0});
            if(entityMap.Clouds[index]!==llc.EID_INVALID){engine.SetParent(entityMap.Clouds[index],entity);engine.SetOrientation(entityMap.Clouds[index],new llc.quat(0,0,0,1,llc.f2_t));engine.GetBodyFlags(entityMap.Clouds[index]).TimeScale=1/60;}
        });
        engine.WebCelestialEpochMilliseconds=startMilliseconds;
        const updateCelestial=function(seconds){
            const days=seconds/86400,centuries=j2000Centuries+days/36525;
            celestialRotations.forEach(function(motion){
                if(motion.center!==undefined){
                    const epoch=motion.epoch;let meanAnomaly;
                    if(epoch){
                        const perihelion=epoch.longitude_perihelion+epoch.longitude_perihelion_rate*centuries;
                        const node=epoch.longitude_ascending_node+epoch.longitude_ascending_node_rate*centuries;
                        const inclination=(epoch.inclination+epoch.inclination_rate*centuries)*radians;
                        const correctionAngle=(epoch.anomaly_f||0)*centuries*radians;
                        const meanAnomalyDegrees=epoch.mean_longitude+epoch.mean_longitude_rate*centuries-perihelion
                            +(epoch.anomaly_b||0)*centuries*centuries
                            +(epoch.anomaly_c||0)*Math.cos(correctionAngle)
                            +(epoch.anomaly_s||0)*Math.sin(correctionAngle);
                        meanAnomaly=((((meanAnomalyDegrees+180)%360)+360)%360-180)*radians;
                        const rotation=new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(localY,node*radians);
                        const inclinationRotation=new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(localX,inclination);
                        const perihelionRotation=new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(localY,(perihelion-node)*radians);
                        engine.SetOrientation(motion.orbit,rotation.operatorMultiply(inclinationRotation.operatorMultiply(perihelionRotation)));
                    }else meanAnomaly=-turn*(((motion.phaseDays+days)%motion.period)/motion.period);
                    let eccentricAnomaly=meanAnomaly+motion.eccentricity*Math.sin(meanAnomaly);
                    eccentricAnomaly-=(eccentricAnomaly-motion.eccentricity*Math.sin(eccentricAnomaly)-meanAnomaly)/(1-motion.eccentricity*Math.cos(eccentricAnomaly));
                    eccentricAnomaly-=(eccentricAnomaly-motion.eccentricity*Math.sin(eccentricAnomaly)-meanAnomaly)/(1-motion.eccentricity*Math.cos(eccentricAnomaly));
                    eccentricAnomaly-=(eccentricAnomaly-motion.eccentricity*Math.sin(eccentricAnomaly)-meanAnomaly)/(1-motion.eccentricity*Math.cos(eccentricAnomaly));
                    const cosine=Math.cos(eccentricAnomaly),sine=Math.sin(eccentricAnomaly);
                    motion.position.x=motion.semiMajor*(cosine-motion.eccentricity);motion.position.z=-motion.semiMinor*sine;
                    motion.base.OrbitBodyPosition[0]=.5*cosine;motion.base.OrbitBodyPosition[1]=-.5*sine;
                    engine.SetPosition(motion.center,motion.position);return;
                }
                const {entity,tilt,period,phaseDays,epoch}=motion;
                // UTC approximates UT1 for the epoch model; the map's Greenwich meridian is at U=.5.
                const phase=epoch?((epoch.prime_meridian+epoch.texture_longitude_offset+epoch.rotation_rate*(j2000Centuries*36525+days))*radians)%turn:-turn*(((phaseDays+days)%period)/period);
                const rotation=new llc.quat(0,0,0,1,llc.f2_t).CreateFromAxisAngle(localY,phase);
                const orientation=tilt.operatorMultiply(rotation);
                engine.SetOrientation(entity,epoch?engine.GetBodyCenter(motion.orbit).Orientation.operatorConjugate().operatorMultiply(orientation):orientation);
            });
            engine.WebCelestialSeconds=seconds;
        };
        updateCelestial(0);return updateCelestial;
    };
    llc.restorePlanetaryTextures=function(renderer,graphics,table){
        if(!table)return 0;
        const gl=renderer.DeviceResources,reader=new llc.SJSONReader();if(llc.jsonParse(reader,table.textContent)<0)return -1;
        const sampler=gl.createSampler();gl.samplerParameteri(sampler,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.samplerParameteri(sampler,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.samplerParameteri(sampler,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.samplerParameteri(sampler,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);renderer.WebPresentation.Sampler=sampler;renderer.PlanetaryTextureCount=0;renderer.PlanetaryTextureExpected=0;renderer.PlanetaryTextureDimensions=[];
        graphics.Surfaces.Names.forEach(function(name,index){
            const surface=graphics.Surfaces.Elements[index],file=name.slice(name.lastIndexOf("/")+1).toLowerCase(),value=llc.jsonObjectValueGet(reader,0,file);if(value<0&&!surface.Source)return;
            ++renderer.PlanetaryTextureExpected;const image=new Image(),texture=renderer.ShaderResourceView[index];
            image.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);surface.Desc.Dimensions=new llc.n2(image.width,image.height,llc.u1_t);renderer.PlanetaryTextureDimensions.push({file,width:image.width,height:image.height});++renderer.PlanetaryTextureCount;};
            image.onerror=()=>{gl.canvas.dataset.error="Texture image load failed: "+file;console.error(gl.canvas.dataset.error);};
            image.src=surface.Source||reader.View[value];
        });
        return 0;
    };
})(globalThis.llc || (globalThis.llc = {}));
