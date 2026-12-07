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

	const initOrbit = function initOrbit(engine, iOrbiter, iEntity, radius, distanceScale) {
		if (engine.SetPhysicsActive(iEntity, Boolean(iOrbiter)) < 0) return -1;
		if (engine.SetCollides(iEntity, false) < 0) return -1;
		let scale = new llc.n3(radius, radius, radius, llc.f3_t);
		if (iOrbiter) scale.operatorMultiplyAssign(distanceScale * 2);
		else scale = new llc.n3(.01, .01, .01, llc.f3_t);
		if (engine.SetMeshScale(iEntity, new llc.n3(scale.x * 1.001, scale.y, scale.z * 1.001, llc.f3_t).f2(), true) < 0) return -1;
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

	const initBody = function initBody(engine, iEntity, isStar, subtype, diameter, distanceScale, shaderOverride) {
		if (engine.SetPhysicsActive(iEntity, !isStar) < 0) return -1;
		if (engine.SetCollides(iEntity, false) < 0) return -1;
		const scale = isStar ? new llc.n3(SUN_SCALE.x, SUN_SCALE.y, SUN_SCALE.z, llc.f3_t) : new llc.n3(diameter, diameter, diameter, llc.f3_t).operatorMultiply(distanceScale);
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
		let furthest = llc.f2_t(0);
		for (let iOrbiter = 0; iOrbiter < solarSystem.Body.size; ++iOrbiter)
			furthest = llc.f2_t(llc.max(furthest, solarSystem.Body.Values[iOrbiter].Orbit.Radius));
		const distanceScale = 1 / furthest * 10;
		const rotationUnit = 23.9;
		for (let iOrbiter = 0; iOrbiter < solarSystem.Body.size; ++iOrbiter) {
			const body = solarSystem.Body.Values[iOrbiter];
			const isStar = solarSystem.Type[iOrbiter] === llc.CELESTIAL_BODY.Star;
			const isMoon = solarSystem.Type[iOrbiter] === llc.CELESTIAL_BODY.Moon;
			const moonScale = 25;
			let iEntity = entityMap.Orbits[iOrbiter];
			if (llc.initOrbiterOrbit(body, engine.Integrator, engine.GetRigidBody(iEntity), 1) < 0) return -1;
			let orbitRadius = body.Orbit.Radius;
			if (isMoon) orbitRadius *= moonScale;
			if (initOrbit(engine, iOrbiter, iEntity, orbitRadius, distanceScale) < 0) return -1;

			iEntity = entityMap.GravityCenters[iOrbiter];
			if (llc.initOrbiterCenter(body, engine.Integrator, engine.GetRigidBody(iEntity), distanceScale * (isMoon ? moonScale : 1)) < 0) return -1;
			if (initGravityCenter(engine, iEntity, isStar, body.Diameter, distanceScale * .0001, body.Detail.Planet.RingSystem) < 0) return -1;

			iEntity = entityMap.Bodies[iOrbiter];
			if (llc.initOrbiterBody(body, engine.Integrator, engine.GetRigidBody(iEntity), rotationUnit) < 0) return -1;
			if (initBody(engine, iEntity, isStar, body.Detail.Planet.Subtype, body.Diameter, distanceScale * .0001 * (isMoon ? moonScale * .05 : 1), solarSystem.Shader[iOrbiter]) < 0) return -1;

			if (entityMap.Clouds[iOrbiter] !== llc.EID_INVALID) {
				iEntity = entityMap.Clouds[iOrbiter];
				if (llc.initOrbiterBody(body, engine.Integrator, engine.GetRigidBody(iEntity), rotationUnit) < 0) return -1;
				if (initCloud(engine, iEntity, isStar, body.Diameter, distanceScale * .0001 * (isMoon ? moonScale * .05 : 1)) < 0) return -1;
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
		if (first instanceof llc.SEnginePlanetarySystem && third && typeof third === "object") {
			if (planetarySystemSetupData(first.PlanetarySystem, third) < 0) return -1;
			return planetarySystemSetupEngine(first.PlanetarySystem, first.EntityMap, second, fourth);
		}
		return planetarySystemSetupData(first, second);
	};
})(globalThis.llc || (globalThis.llc = {}));
