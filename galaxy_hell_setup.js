(function (ghg,llc) {
	"use strict";
	ghg.shipGeometryBuildEngine = function shipGeometryBuildEngine(geometry) { llc.geometryBuildHelix(geometry,8,8,.15,new llc.n3(0,1.1,0,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,1,8,.35,.25,new llc.n3(0,1,0,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,1,8,.35,.25,new llc.n3(0,1,0,llc.f2_t),new llc.n3(-1,1,1,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildWafer = function shipGeometryBuildWafer(geometry) { ghg.shipGeometryBuildEngine(geometry); llc.geometryBuildCube(geometry,new llc.n3(1.2,.5,1.2,llc.f2_t)); llc.geometryBuildGrid(geometry,new llc.n2(1,1,llc.u1_t),new llc.n2(.75,.75,llc.f2_t),new llc.n3(1.5,1,1.5,llc.f2_t)); llc.geometryBuildGrid(geometry,new llc.n2(1,1,llc.u1_t),new llc.n2(-.75,.75,llc.f2_t),new llc.n3(-1.5,1,1.5,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildWaferShotgun = function shipGeometryBuildWaferShotgun(geometry) { ghg.shipGeometryBuildEngine(geometry); llc.geometryBuildCube(geometry,new llc.n3(.3,1.5,.3,llc.f2_t),new llc.n3(-.25,0,-.25,llc.f2_t)); llc.geometryBuildCube(geometry,new llc.n3(.3,1.5,.3,llc.f2_t),new llc.n3(-.25,0,.25,llc.f2_t)); llc.geometryBuildCube(geometry,new llc.n3(.3,1.5,.3,llc.f2_t),new llc.n3(.25,0,-.25,llc.f2_t)); llc.geometryBuildCube(geometry,new llc.n3(.3,1.5,.3,llc.f2_t),new llc.n3(.25,0,.25,llc.f2_t)); llc.geometryBuildGrid(geometry,new llc.n2(1,1,llc.u1_t),new llc.n2(.75,.75,llc.f2_t),new llc.n3(1.5,1,1.5,llc.f2_t)); llc.geometryBuildGrid(geometry,new llc.n2(1,1,llc.u1_t),new llc.n2(-.75,.75,llc.f2_t),new llc.n3(-1.5,1,1.5,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildGun = function shipGeometryBuildGun(geometry) { ghg.shipGeometryBuildEngine(geometry); llc.geometryBuildSphere(geometry,8,5,.7,new llc.n3(0,0,0,llc.f2_t)); llc.geometryBuildFigure0(geometry,2,8,1,new llc.n3(0,0,0,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.125,.1,new llc.n3(0,0,0,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.125,.1,new llc.n3(0,0,0,llc.f2_t),new llc.n3(-1,1,1,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildShotgun = function shipGeometryBuildShotgun(geometry) { ghg.shipGeometryBuildEngine(geometry); llc.geometryBuildSphere(geometry,8,5,.35,new llc.n3(0,0,0,llc.f2_t)); llc.geometryBuildFigure0(geometry,2,8,1,new llc.n3(0,0,0,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.25,.125,new llc.n3(0,0,.25,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.25,.125,new llc.n3(0,0,.25,llc.f2_t),new llc.n3(-1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.25,.125,new llc.n3(0,0,-.25,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.25,.125,new llc.n3(0,0,-.25,llc.f2_t),new llc.n3(-1,1,1,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildCannon = function shipGeometryBuildCannon(geometry) { ghg.shipGeometryBuildEngine(geometry); llc.geometryBuildSphere(geometry,8,5,.8,new llc.n3(0,0,0,llc.f2_t)); llc.geometryBuildTender(geometry,8,8,.75,new llc.n3(0,-.5,0,llc.f2_t),new llc.n3(.25,.8,.25,llc.f2_t)); llc.geometryBuildTender(geometry,8,8,.75,new llc.n3(0,-.5,0,llc.f2_t),new llc.n3(-.25,.8,.25,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildCannonball = function shipGeometryBuildCannonball(geometry) { llc.geometryBuildSphere(geometry,6,4,.5,new llc.n3(0,0,0,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildRocket = function shipGeometryBuildRocket(geometry) { llc.geometryBuildCylinder(geometry,2,8,.125,.125,new llc.n3(0,0,0,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.125,.125,new llc.n3(0,0,0,llc.f2_t),new llc.n3(-1,1,1,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildMissile = function shipGeometryBuildMissile(geometry) { llc.geometryBuildCylinder(geometry,2,8,.125,.125,new llc.n3(0,0,0,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.125,.125,new llc.n3(0,0,0,llc.f2_t),new llc.n3(-1,1,1,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildBullet = function shipGeometryBuildBullet(geometry) { llc.geometryBuildCylinder(geometry,2,8,.125,.125,new llc.n3(0,0,0,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.125,.001,new llc.n3(0,0,0,llc.f2_t),new llc.n3(-1,1,1,llc.f2_t)); return 0; };
	ghg.shipGeometryBuildShred = function shipGeometryBuildShred(geometry) { llc.geometryBuildCylinder(geometry,2,8,.125,.125,new llc.n3(0,0,0,llc.f2_t),new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildCylinder(geometry,2,8,.125,.001,new llc.n3(0,0,0,llc.f2_t),new llc.n3(-1,1,1,llc.f2_t)); return 0; };
	  function buildModuleGeometry(type,mesh) {

    const turn=2*Math.PI;

    function surface(stacks,slices,vertex,uv,winding,radialNormals=false,seenFaces=null){
      for(let row=0;row<stacks;++row)for(let column=0;column<slices;++column){
        const corners=[[column,row],[column+1,row],[column,row+1],[column+1,row+1]],quad=corners.map(([x,y])=>new llc.n3(...vertex(x,y)));
        const quadNormal=quad[3].operatorSubtract(quad[0]).Cross(quad[winding[2]].operatorSubtract(quad[winding[1]])).Normalize();
        for(let first=0;first<winding.length;first+=3){const a=winding[first],b=winding[first+1],c=winding[first+2],normal=quad[b].operatorSubtract(quad[a]).Cross(quad[c].operatorSubtract(quad[a]));if(normal.LengthSquared()<1e-20)continue;
          if(seenFaces){const key=[a,b,c].map(i=>[quad[i].x,quad[i].y,quad[i].z].map(value=>Math.round(value*1e7)).join(',')).sort().join(';');if(seenFaces.has(key))continue;seenFaces.add(key);}
          normal.Normalize();for(const i of[a,b,c]){mesh.PositionIndices.push(mesh.Positions.length);mesh.Positions.push(quad[i]);mesh.Normals.push(radialNormals?quad[i].Normalized():quadNormal.LengthSquared()===0?normal:quadNormal);mesh.TextureCoords.push(new llc.n2(...uv(...corners[i],i),llc.f2_t));}
        }
      }
    }
    const vertical = [0, 1, 2, 1, 3, 2], horizontal = [0, 2, 1, 1, 2, 3];
    function buildEngineHelix(mirror, seenFaces) {
      surface(4, 8, (x, y) => {
        const profile = Math.sin(Math.PI * y / 8);
        return [.15 * mirror * profile * Math.sin(turn * x / 8),
          .15 * profile * Math.cos(Math.PI * x / 8) - 1.1,
          .15 * mirror * (Math.cos(turn * x / 8) - 1)];
      }, (x, y) => [x / 8, y / 8], vertical, false, seenFaces);
    }

    function buildCylinder(stacks, radiusMin, radiusMax, centerY, offsetZ = 0) {
      surface(stacks, 8, (x, y) => {
        const radius = radiusMin + (radiusMax - radiusMin) * y / stacks;
        return [radius * Math.cos(turn * x / 8), y - centerY, radius * Math.sin(turn * x / 8) - offsetZ];
      }, (x, y) => [x / 8, y / stacks], horizontal);
    }

    function buildEngine() {
      const helixFaces = new Set();
      for(const mirror of [1, -1]) buildEngineHelix(mirror, helixFaces);
      buildCylinder(1, .35, .25, 1);
    }

    function buildSphere(radius, latitudes = 5, longitudes = 8) {
      surface(longitudes, latitudes, (x, y) => {
        const latitude = Math.PI * x / latitudes, longitude = turn * y / longitudes;
        return [radius * Math.sin(latitude) * Math.cos(longitude), radius * Math.cos(latitude),
          radius * Math.sin(latitude) * Math.sin(longitude)];
      }, (x, y) => [y / longitudes, x / latitudes], horizontal, true);
    }

    function buildFigure() {
      surface(1, 8, (x, y) => {
        const profile = Math.sin(Math.PI * y / 2);
        return [profile * Math.cos(turn * x / 8), profile * Math.sin(turn * x / 8), Math.cos(Math.PI * x / 8)];
      }, (x, y, i) => [i >> 1, i & 1], vertical);
    }

    function buildBox(size,x=0,z=0){
      const params=new llc.SParamsBox();params.HalfSizes=new llc.n3(...size).operatorMultiply(.5);params.Origin=params.HalfSizes.operatorSubtract(new llc.n3(x,0,z));
      llc.geometryBuildBox(mesh,params);
    }
    function buildWaferPanels() {
      surface(1, 1, (x, y) => [1.5 * y - .75, 0, 1.5 * x - .75],
        (x, y) => [y, x], vertical);
    }

  function buildGun() {
      buildSphere(.7);
      buildFigure();
      buildCylinder(2, .125, .1, 0);
    }

    function buildShotgun() {
      buildSphere(.35);
      buildFigure();
      for(const offset of [.25, -.25])
        buildCylinder(2, .25, .125, 0, offset);
    }

    function buildWafer() {
      buildBox([1.2, .5, 1.2]);
      buildWaferPanels();
    }

    function buildWaferShotgun() {
      for(const x of [-.25, .25])
        for(const z of [-.25, .25]) buildBox([.3, 1.5, .3], x, z);
      buildWaferPanels();
    }

    function buildCannon() {
      buildSphere(.8);
      surface(8, 8, (x, y) => {
        const length = Math.hypot(.75, y);
        return [.25 * .75 * Math.cos(turn * x / 8) / length, .5 + .8 * y / length,
          .25 * .75 * Math.sin(turn * x / 8) / length];
      }, (x, y) => [y / 8, x / 8], horizontal);
    }

    buildEngine();
    const builders = {Gun: buildGun, Shotgun: buildShotgun, Wafer: buildWafer,
      "Wafer Shotgun": buildWaferShotgun, Cannon: buildCannon};
    builders[type]?.();
    return mesh;
  }


ghg.modelsSetup = function modelsSetup(shipState,presentation=false) {
		if (shipState.ModelNodes.size) return 0;
		const engine = shipState.Engine, graphics = engine.Scene.Graphics, geometryQuads = Array.from({length:llc.SHIP_GEOMETRY.Nitro + 1},function () { return new llc.SGeometryQuads(); });
		if(!presentation){ghg.shipGeometryBuildEngine(geometryQuads[llc.SHIP_GEOMETRY.Engine]); ghg.shipGeometryBuildGun(geometryQuads[llc.SHIP_GEOMETRY.Gun]); ghg.shipGeometryBuildWafer(geometryQuads[llc.SHIP_GEOMETRY.Wafer]); ghg.shipGeometryBuildCannon(geometryQuads[llc.SHIP_GEOMETRY.Cannon]); ghg.shipGeometryBuildShotgun(geometryQuads[llc.SHIP_GEOMETRY.Shotgun]); ghg.shipGeometryBuildWaferShotgun(geometryQuads[llc.SHIP_GEOMETRY.WaferShotgun]);} ghg.shipGeometryBuildCannonball(geometryQuads[llc.SHIP_GEOMETRY.Cannonball]); ghg.shipGeometryBuildRocket(geometryQuads[llc.SHIP_GEOMETRY.Rocket]); ghg.shipGeometryBuildMissile(geometryQuads[llc.SHIP_GEOMETRY.Missile]); ghg.shipGeometryBuildBullet(geometryQuads[llc.SHIP_GEOMETRY.Bullet]); ghg.shipGeometryBuildShred(geometryQuads[llc.SHIP_GEOMETRY.Shred]);
		llc.geometryBuildCube(geometryQuads[llc.SHIP_GEOMETRY.Cube],new llc.n3(1,1,1,llc.f2_t)); llc.geometryBuildSphere(geometryQuads[llc.SHIP_GEOMETRY.Sphere],16,16,.5,new llc.n3(0,0,0,llc.f2_t)); llc.geometryBuildCylinder(geometryQuads[llc.SHIP_GEOMETRY.Cylinder],1,32,.5,.5,new llc.n3(0,0,0,llc.f2_t),new llc.n3(1,1,1,llc.f2_t));
		for (let iModel = 0; iModel < geometryQuads.length; ++iModel) {
			const source=geometryQuads[iModel],name=presentation&&iModel>=llc.SHIP_GEOMETRY.Engine&&iModel<=llc.SHIP_GEOMETRY.WaferShotgun?Object.keys(llc.SHIP_GEOMETRY).find(name=>llc.SHIP_GEOMETRY[name]===iModel):null,presentationType=name==="WaferShotgun"?"Wafer Shotgun":name;if(source.Triangles.length===0&&!presentationType)continue;
			const entity = engine.CreateEntityFromGeometry(Object.keys(llc.SHIP_GEOMETRY).find(function (name) { return llc.SHIP_GEOMETRY[name] === iModel; }),new llc.n3(.5,.5,.5,llc.f2_t),false,iModel,shipState.ModelNodes,function (geometry) {
				if(presentationType){buildModuleGeometry(presentationType,geometry);return 0;}
for (let iTriangle = 0; iTriangle < source.Triangles.length; ++iTriangle) { const triangle = source.Triangles[iTriangle], uv = source.TextureCoords[iTriangle], first = geometry.Positions.length; geometry.Positions.push(triangle.A.f2(),triangle.B.f2(),triangle.C.f2()); geometry.TextureCoords.push(uv.A.f2(),uv.B.f2(),uv.C.f2()); const normal = source.Normals[Math.trunc(iTriangle / 2)]; geometry.Normals.push(normal && normal.f2(),normal && normal.f2(),normal && normal.f2()); geometry.PositionIndices.push(first,first+1,first+2); } return 0;
			});
			if (entity < 0) return -1;
			const node = shipState.GetNode(entity), slice = new llc.SGeometrySlice(); const indices=graphics.Buffers.Elements[graphics.Meshes.Elements[node.Mesh].GeometryBuffers[0]];slice.Slice=new llc.range(0,indices.Data.length/indices.Desc.Format.TotalBytes(),llc.u2_t); graphics.Meshes.Elements[node.Mesh].GeometrySlices.push(slice); node.Slice = 0; if (engine.SetHidden(entity,true) < 0) return -1;
		}
		engine.Entities.clear(); engine.Integrator.Clear(); if (shipState.BindShaders() < 0) return -1;
		const baseColors = new llc.array_pod(); for (let i = 0; i < 4096; ++i) baseColors.push_back(new llc.SColorFloat(llc.f2_t(llc.noiseNormal1D(llc.rand())),llc.f2_t(llc.noiseNormal1D(llc.rand())),llc.f2_t(llc.noiseNormal1D(llc.rand())),1));
		while (graphics.Surfaces.size < 256) { if (graphics.Surfaces.Create() < 0 || graphics.Skins.Create() < 0) return -1; }
		for (let iImage = 0; iImage < graphics.Surfaces.size; ++iImage) {
			const surface = graphics.Surfaces.Elements[iImage], skin = graphics.Skins.Elements[iImage]; skin.Material.Color.Diffuse = new llc.SColorFloat(llc.WHITE); skin.Material.Color.Ambient = llc.WHITE.operatorMultiply(llc.f2_t(.1)); skin.Textures.push(iImage); if (surface.Data.length) continue; surface.Desc.ColorType = llc.COLOR_TYPE.BGRA; surface.Desc.BitDepth = 8; surface.Desc.Dimensions = new llc.n2(32,5,llc.u1_t); surface.Data = new Uint8Array(32 * 5 * 4); const image = new Uint32Array(surface.Data.buffer);
			for (let y = 0; y < 5; ++y) { const xAffect = y % 2, lineColor = new llc.SColorFloat(baseColors[(iImage + llc.rand() % 4) % (baseColors.length - 4)]); for (let x = 0; x < 32; ++x) image[y*32+x] = lineColor.operatorMultiplyF3(xAffect ? llc.max(.25,Math.sin(x * (1 / 32 * llc.math_pi))) : 1).Clamp().ToBGRA().ToUInt32(); }
		}
		return 0;
	};
	ghg.shipCreate = function shipCreate(shipState,teamId,iGeometry,iImage) {
		const engine = shipState.Engine, countParts = 6, ship = new llc.SSpaceshipCore();
		let iEntityMain;
		if ((iEntityMain = engine.Entities.Create()) < 0) return -1;
		if ((engine.Entities.Entities[iEntityMain].RenderNode = engine.Scene.RenderNodes.Create()) < 0) return -1;
		if ((engine.Entities.Entities[iEntityMain].RigidBody = engine.Integrator.Create()) < 0) return -1;
		if (engine.SetHidden(iEntityMain,true) < 0) return -1;
		if (shipState.ShipCoreEntity.push_back(iEntityMain) < 0) return -1;
		ship.Team = llc.s2_t(teamId);
		const indexShip = shipState.SpaceshipManager.ShipCores.push_back(ship);
		shipState.SpaceshipManager.ShipParts.push_back(new llc.array_pod()); shipState.SpaceshipManager.ShipScores.push_back(new llc.SSpaceshipScore());
		for (let iPart = 0; iPart < countParts; ++iPart) {
			let iEntityOrbit;
			if ((iEntityOrbit = engine.Entities.Create()) < 0) return -1;
			if ((engine.Entities.Entities[iEntityOrbit].RenderNode = engine.Scene.RenderNodes.Create()) < 0) return -1;
			if ((engine.Entities.Entities[iEntityOrbit].RigidBody = engine.Integrator.Create()) < 0) return -1;
			if (engine.SetHidden(iEntityOrbit,true) < 0) return -1;
			if (llc.initOrbiterOrbit(engine.GetBodyCenter(iEntityOrbit),engine.GetBodyForces(iEntityOrbit),0,6,1) < 0) return -1;
			engine.GetBodyCenter(iEntityOrbit).Orientation.MakeFromEuler(0,llc.f2_t(llc.math_2pi/countParts*iPart),0);
			if (engine.SetPhysicsActive(iEntityOrbit,true) < 0) return -1;
			const model = iGeometry <= 0 ? llc.SHIP_GEOMETRY.Engine : iGeometry;
			const indexEntityPart = engine.CreateEntityFromGeometry("Ship module",new llc.n3(.5,.5,.5,llc.f2_t),false,model,shipState.ModelNodes,function () { return -1; });
			if (indexEntityPart < 0) return -1;
			if (llc.initOrbitCenter(engine.GetBodyCenter(indexEntityPart),llc.AXIS.X_POSITIVE,0,2.5) < 0) return -1;
			if (llc.initOrbitRotation(engine.GetBodyForces(indexEntityPart),llc.AXIS.Y_NEGATIVE,engine.GetBodyCenter(indexEntityPart).Orientation,1,2) < 0) return -1;
			if (engine.SetParent(indexEntityPart,iEntityOrbit) < 0) return -1;
			if (engine.SetPhysicsActive(indexEntityPart,true) < 0) return -1;
			if (engine.SetHidden(indexEntityPart,iGeometry <= 0) < 0) return -1;
			shipState.GetNode(indexEntityPart).Skin = llc.u2_t(iImage) % engine.Scene.Graphics.Skins.size; shipState.GetNode(indexEntityPart).Shader = 0;
			const shipPart = new llc.SSpaceshipOrbiter(); shipState.ShipPartEntity.push_back(iEntityOrbit); shipState.SpaceshipManager.ShipParts[indexShip].push_back(llc.u1_t(shipState.SpaceshipManager.Orbiters.push_back(shipPart))); shipState.SpaceshipManager.ShipOrbiterActionQueue.push_back(new llc.array_pod());
			if (engine.SetParent(iEntityOrbit,iEntityMain) < 0) return -1;
		}
		return indexShip;
	};
	ghg.solarSystemSetup = function solarSystemSetup(solarSystem,windowSize,presentation=false) { if (ghg.modelsSetup(solarSystem.ShipState,presentation) < 0) return -1; solarSystem.DecoState.FontManager.Fonts.length = 0; if (llc.rasterFontDefaults(solarSystem.DecoState.FontManager) < 0 || ghg.stageSetup(solarSystem) < 0) return -1; const matrixProjection = solarSystem.ShipState.Scene.Global.MatrixProjection; matrixProjection.FieldOfView(llc.math_pi * .25,windowSize.x/windowSize.y,.01,500); const matrixViewport = new llc.m4(null,llc.f2_t); matrixViewport.ViewportLH(windowSize.u1()); matrixProjection.Assign(matrixProjection.operatorMultiply(matrixViewport)); return 0; };
	ghg.solarSystemReset = function solarSystemReset(solarSystem) {
		solarSystem.ShipControllers.clear(); if (solarSystem.ShipState.Clear() < 0) return -1; solarSystem.DecoState = new ghg.SDecoState(); solarSystem.PlayState = new ghg.SPlayState(); llc.rasterFontDefaults(solarSystem.DecoState.FontManager); solarSystem.PilotsReset(); return 0;
	};
	ghg.stageSetup = function stageSetup(solarSystem, enemyCount) {
		solarSystem.PlayState.TimeStage = 0; solarSystem.PlayState.TimeRealStage = 0;
		if (solarSystem.PlayState.GlobalState.Stage === 0) {
			solarSystem.DecoState.Stars.Reset(solarSystem.DrawCache.RenderTargetMetrics); solarSystem.PlayState.GlobalState.UserTime = new llc.SStageTime(); solarSystem.PlayState.GlobalState.UserTime.Started = solarSystem.PlayState.GlobalState.UserTime.Loaded = llc.timeCurrent();
			for (let iScore = 0; iScore < solarSystem.ShipState.SpaceshipManager.ShipScores.length; ++iScore) solarSystem.ShipState.SpaceshipManager.ShipScores[iScore] = new llc.SSpaceshipScore();
			while (solarSystem.Pilots.length < solarSystem.PlayState.Constants.Players) { const pilot = new ghg.SShipPilot(); pilot.Name = "Player " + (solarSystem.Pilots.length + 1); pilot.Color = ghg.PLAYER_COLORS[solarSystem.Pilots.length % ghg.PLAYER_COLORS.length]; solarSystem.Pilots.push_back(pilot); }
			solarSystem.ShipControllers.resize(solarSystem.PlayState.Constants.Players,new ghg.SShipController());
		}
		const type = llc.SHIP_PART_TYPE, weaponType = llc.WEAPON_TYPE, load = llc.WEAPON_LOAD, damage = llc.DAMAGE_TYPE;
		const weaponDefinitions = [
			[type.Gun,128,weaponType.Gun,.08,.975,load.Bullet,256,20,1,0,0,1.5,damage.Pierce],
			[type.Shotgun,128,weaponType.Shotgun,.16,.925,load.Bullet,160,10,6,0,0,1.5,damage.Impact],
			[type.Wafer,128,weaponType.Gun,.24,.99,load.Ray,480,30,1,1,.5,1,damage.Pierce|damage.Burn],
			[type.ShotgunWafer,128,weaponType.Shotgun,.32,.98,load.Ray,640,15,6,1,.5,.6,damage.Pierce|damage.Burn],
			[type.Cannon,160,weaponType.Cannon,2,1,load.Cannonball,48,156,1,0,0,10,damage.Impact],
			[type.Cannon,128,weaponType.Cannon,2,.9,load.Rocket,64,80,1,0,0,5,damage.Impact|damage.Burn|damage.Wave],
			[type.Cannon,128,weaponType.Cannon,2.5,.8,load.Missile,72,112,1,0,0,5,damage.Burn|damage.Wave],
			[type.Shotgun,160,weaponType.Shotgun,3,.95,load.Cannonball,72,112,7,0,0,5,damage.Impact],
			[type.Shotgun,128,weaponType.Shotgun,3,.75,load.Rocket,80,80,6,0,0,5,damage.Pierce|damage.Burn|damage.Wave],
			[type.Shotgun,128,weaponType.Shotgun,3.5,.5,load.Missile,88,128,5,0,0,7.5,damage.Burn|damage.Wave],
			[type.Gun,128,weaponType.Gun,.12,.98,load.Cannonball,160,128,1,1,.25,5,damage.Impact],
			[type.Gun,128,weaponType.Gun,.12,.75,load.Rocket,160,80,1,1,.25,5,damage.Pierce|damage.Burn|damage.Wave],
			[type.Gun,128,weaponType.Gun,.12,.5,load.Missile,160,112,1,1,.25,5,damage.Burn|damage.Wave]
		];
		const stageFile = new llc.SJSONFile(), stageFileName = "./levels/" + llc.u2_t(solarSystem.PlayState.GlobalState.Stage + solarSystem.PlayState.PlaySetup.OffsetStage) + ".json";
		if (llc.fileToMemory(stageFileName,stageFile.Bytes) >= 0 && stageFile.Bytes.length) { llc.jsonParse(stageFile.Reader,stageFile.Bytes); }
		else {
			if (solarSystem.PlayState.GlobalState.Stage === 0) { solarSystem.ShipState.ShipCoreEntity.clear(); solarSystem.ShipState.ShipPartEntity.clear(); solarSystem.PlayState.SimulatedTime = new llc.SRelativeTime(); solarSystem.PlayState.TimeStage = 0; solarSystem.PlayState.TimeRealStage = 0; if (solarSystem.ShipState.Clear() < 0) return -1; }
			solarSystem.ShipState.WeaponManager.Weapons.clear(); solarSystem.ShipState.WeaponManager.Shots.clear();
			if (solarSystem.ShipState.SpaceshipManager.ShipCores.length === 0) {
				solarSystem.PlayState.GlobalState.CameraSwitchDelay = 0; solarSystem.ShipState.Scene.Global.CameraReset();
				for (let iPlayer = 0; iPlayer < solarSystem.PlayState.Constants.Players; ++iPlayer) {
					const indexShip = ghg.shipCreate(solarSystem.ShipState,0,0,iPlayer), shipPivot = solarSystem.ShipState.GetShipPivot(indexShip); shipPivot.Orientation.MakeFromEuler(0,0,llc.f2_t(-llc.math_pi_2)); shipPivot.Position = new llc.n3(-30,0,0,llc.f2_t); shipPivot.Position.z = llc.f2_t(llc.f2_t(solarSystem.PlayState.Constants.Players * 30) / 2 - iPlayer * 30);
				}
			}
			while (solarSystem.ShipState.SpaceshipManager.ShipCores.length - solarSystem.PlayState.Constants.Players < (enemyCount === undefined ? solarSystem.PlayState.GlobalState.Stage + solarSystem.PlayState.PlaySetup.OffsetStage + 1 : enemyCount)) {
				const indexShip = ghg.shipCreate(solarSystem.ShipState,1,-1,solarSystem.PlayState.GlobalState.Stage + solarSystem.ShipState.SpaceshipManager.ShipCores.length), shipPivot = solarSystem.ShipState.GetShipPivot(indexShip); shipPivot.Orientation.MakeFromEuler(0,0,llc.f2_t(llc.math_pi_2)); shipPivot.Position = new llc.n3(llc.f2_t(5 + 5 * solarSystem.ShipState.SpaceshipManager.ShipCores.length),0,0,llc.f2_t);
				const enemyShipOrbiters = solarSystem.ShipState.SpaceshipManager.ShipParts[indexShip]; for (let iPart = 0; iPart < enemyShipOrbiters.length; ++iPart) { const force = solarSystem.ShipState.Engine.Integrator.Forces[solarSystem.ShipState.Engine.GetRigidBody(solarSystem.ShipState.ShipPartEntity[enemyShipOrbiters[iPart]])]; force.Rotation.y = llc.f2_t(force.Rotation.y * llc.f2_t(1 + indexShip * .35)); }
			}
			const DEFAULT_NITRO = 1;
			for (let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
				const ship = solarSystem.ShipState.SpaceshipManager.ShipCores[iShip], shipParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShip]; ship.Health = 0; ship.Nitro = new llc.gaugemax(DEFAULT_NITRO,DEFAULT_NITRO,llc.f2_t);
				for (let iPart = 0; iPart < shipParts.length; ++iPart) {
					const shipPart = solarSystem.ShipState.SpaceshipManager.Orbiters[shipParts[iPart]]; let weapon = 0;
					if (ship.Team === 0) { const minWeapon = Math.trunc(solarSystem.PlayState.GlobalState.Stage / 4), maxWeapon = llc.min(solarSystem.PlayState.GlobalState.Stage,weaponDefinitions.length - 1); weapon = llc.s2_t(llc.clamped(minWeapon + iPart,minWeapon,maxWeapon)); solarSystem.ShipState.SpaceshipManager.ShipOrbiterActionQueue[shipParts[0]].push_back(llc.SHIP_ACTION.Spawn); }
					else { if (iShip < 4 || (iShip - 1 - solarSystem.PlayState.Constants.Players - solarSystem.PlayState.PlaySetup.OffsetStage) % 3 !== 0 || iPart !== 0) weapon = 4; else weapon = Math.trunc((iShip - 5) / 3); weapon %= weaponDefinitions.length >> 1; }
					const partCreationData = weaponDefinitions[weapon], newWeapon = new llc.SWeapon(); shipPart.Health.Value = shipPart.Health.Limit = llc.s2_t(partCreationData[1]); shipPart.Type = partCreationData[0]; newWeapon.Trigger.Delay.Limit = llc.f2_t(partCreationData[3]); if (ship.Team !== 0) newWeapon.Trigger.Delay.Limit = llc.f2_t(newWeapon.Trigger.Delay.Limit * (1 + 2 * iPart)); newWeapon.Type = partCreationData[2]; newWeapon.Trigger.Delay.Value = llc.f2_t(llc.f2_t(newWeapon.Trigger.Delay.Limit / shipParts.length) * iPart); newWeapon.Trigger.Overheat.Limit = llc.f2_t(partCreationData[9]); newWeapon.Trigger.OverheatPerShot = llc.f2_t(partCreationData[10]); newWeapon.Shot.Type = partCreationData[5]; newWeapon.Shot.Damage = partCreationData[7]; newWeapon.Shot.Speed = llc.f2_t(partCreationData[6]); newWeapon.Shot.Stability = llc.f2_t(partCreationData[4]); newWeapon.Shot.ParticleCount = partCreationData[8]; newWeapon.Shot.Lifetime = llc.f2_t(partCreationData[11]);
					shipPart.Weapon = solarSystem.ShipState.WeaponManager.Weapons.push_back(newWeapon); solarSystem.ShipState.WeaponManager.Shots.push_back(new llc.SShots()); solarSystem.ShipState.WeaponManager.WeaponTargets.push_back(new llc.array_pod());
					const moduleEntity = solarSystem.ShipState.GetShipPartEntity(shipParts[iPart]), node = solarSystem.ShipState.GetNode(moduleEntity);
					if (shipPart.Type === type.Gun) node.Mesh = solarSystem.ShipState.GetModelMesh(llc.SHIP_GEOMETRY.Gun); else if (shipPart.Type === type.Wafer) node.Mesh = solarSystem.ShipState.GetModelMesh(llc.SHIP_GEOMETRY.Wafer); else if (shipPart.Type === type.Shotgun) node.Mesh = solarSystem.ShipState.GetModelMesh(llc.SHIP_GEOMETRY.Shotgun); else if (shipPart.Type === type.Cannon) node.Mesh = solarSystem.ShipState.GetModelMesh(llc.SHIP_GEOMETRY.Cannon); else if (shipPart.Type === type.ShotgunWafer) node.Mesh = solarSystem.ShipState.GetModelMesh(llc.SHIP_GEOMETRY.WaferShotgun);
					if (solarSystem.ShipState.Engine.SetHidden(moduleEntity,false) < 0) return -1; ship.Health = llc.s2_t(ship.Health + shipPart.Health.Value);
					const width = Object.keys(llc.WEAPON_LOAD).length, height = Object.keys(llc.WEAPON_TYPE).length, depth = Object.keys(llc.SHIP_PART_TYPE).length;
					node.Skin = llc.u2_t(iShip * width * height * depth + shipPart.Type * width * height + newWeapon.Type * width + newWeapon.Shot.Type); node.Skin %= solarSystem.ShipState.Engine.Scene.Graphics.Skins.size; solarSystem.ShipState.Engine.Integrator.Centers[solarSystem.ShipState.Engine.GetRigidBody(moduleEntity)].Orientation = new llc.quat(0,0,0,1,llc.f2_t);
				}
			}
		}
		solarSystem.PlayState.GlobalState.Stage = llc.u2_t(solarSystem.PlayState.GlobalState.Stage + 1); solarSystem.PlayState.SimulatedTime.Step = ghg.SPlayState.Slowing; return 0;
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
