(function (ghg,llc) {
	"use strict";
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
	ghg.solarSystemReset = function solarSystemReset(solarSystem) {
		solarSystem.ShipControllers.clear(); if (solarSystem.ShipState.Clear() < 0) return -1; solarSystem.DecoState = new ghg.SDecoState(); solarSystem.PlayState = new ghg.SPlayState(); llc.rasterFontDefaults(solarSystem.DecoState.FontManager); solarSystem.PilotsReset(); return 0;
	};
	ghg.stageSetup = function stageSetup(solarSystem) {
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
			while (solarSystem.ShipState.SpaceshipManager.ShipCores.length - solarSystem.PlayState.Constants.Players - 1 < solarSystem.PlayState.GlobalState.Stage + solarSystem.PlayState.PlaySetup.OffsetStage) {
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
