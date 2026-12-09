(function (ghg,llc) {
	"use strict";
	ghg.applyDamage = function applyDamage(weaponDamage,healthPart,healthParent) { const finalDamage = llc.u2_t(llc.min(weaponDamage,healthPart[0])); healthPart[0] = llc.s2_t(healthPart[0] - finalDamage); healthParent[0] = llc.s2_t(healthParent[0] - finalDamage); return healthPart[0] <= 0 ? 1 : 0; };
	ghg.collisionDetect = function collisionDetect(shots,modelPosition,collisionPoints) {
		collisionPoints.clear();
		for (let iShot = 0; iShot < shots.Particles.Position.length; ++iShot) {
			const shotStart = shots.PositionPrev[iShot], shotEnd = shots.Particles.Position[iShot], t = new Float32Array(1), collisionPoint = new llc.n3(0,0,0,llc.f2_t);
			if (llc.intersectRaySphere(shotStart,shotEnd.operatorSubtract(shotStart).Normalize(),new llc.sphere(1.2,modelPosition,llc.f2_t),t,collisionPoint) && t[0] < 1) { collisionPoints.push_back(collisionPoint); shots.Remove(iShot); --iShot; }
		}
		return 0;
	};
	ghg.handleCollisionPoint = function handleCollisionPoint(solarSystem,weaponDamage,attackerScore,damagedScore,damagedPart,iAttackedPart,damagedShip,iAttackedShip,sphereCenter,collisionPoint) {
		solarSystem.ShipState.SpaceshipManager.ShipOrbiterActionQueue[iAttackedShip].push_back(llc.SHIP_ACTION.Hit);
		const bounceVector = collisionPoint.operatorSubtract(sphereCenter).Normalize();
		solarSystem.DecoState.Debris.SpawnDirected(1 + Math.trunc(weaponDamage / 10),.3,bounceVector,collisionPoint,50,1); attackerScore.Hits = llc.u3_t(attackerScore.Hits + 1n); attackerScore.Score = llc.u3_t(attackerScore.Score + BigInt(weaponDamage));
		const scoreSpeed = llc.f2_t(10 + llc.f2_t(weaponDamage * llc.f2_t(.001)));
		solarSystem.DecoState.ScoreParticles.Create(collisionPoint,bounceVector,scoreSpeed,new ghg.SScoreParticle(weaponDamage,1)); attackerScore.DamageDone = llc.u3_t(attackerScore.DamageDone + BigInt(weaponDamage)); damagedScore.DamageReceived = llc.u3_t(damagedScore.DamageReceived + BigInt(weaponDamage));
		const healthPart = new Int32Array([damagedPart.Health.Value]), healthParent = new Int32Array([damagedShip.Health]), destroyed = ghg.applyDamage(weaponDamage,healthPart,healthParent); damagedPart.Health.Value = healthPart[0]; damagedShip.Health = healthParent[0];
		if (destroyed) {
			attackerScore.Score = llc.u3_t(attackerScore.Score + BigInt(llc.s2_t(weaponDamage * 10))); solarSystem.DecoState.ScoreParticles.Create(collisionPoint,bounceVector,scoreSpeed,new ghg.SScoreParticle(llc.s2_t(weaponDamage * 10),2)); attackerScore.KilledOrbiters = llc.u2_t(attackerScore.KilledOrbiters + 1); damagedScore.OrbitersLost = llc.u2_t(damagedScore.OrbitersLost + 1);
			const entityGeometry = solarSystem.ShipState.GetNode(solarSystem.ShipState.GetShipPartEntity(iAttackedPart)), indexMesh = entityGeometry.Mesh, countTriangles = Math.trunc(solarSystem.ShipState.Engine.Scene.Graphics.Meshes.Elements[indexMesh].GeometrySlices[0].Slice.Count / 3);
			ghg.decoExplosionAdd(solarSystem.DecoState.Explosions,indexMesh,entityGeometry.Skin,countTriangles,collisionPoint,60); solarSystem.DecoState.Debris.SpawnSpherical(20,collisionPoint,60,2);
			if (damagedShip.Health <= 0) {
				attackerScore.Score = llc.u3_t(attackerScore.Score + BigInt(llc.s2_t(weaponDamage * 50))); solarSystem.DecoState.ScoreParticles.Create(collisionPoint,bounceVector,scoreSpeed,new ghg.SScoreParticle(llc.s2_t(weaponDamage * 50),3)); attackerScore.KilledShips = llc.u2_t(attackerScore.KilledShips + 1);
				const parentPosition = solarSystem.ShipState.GetShipPosition(iAttackedShip); ghg.decoExplosionAdd(solarSystem.DecoState.Explosions,indexMesh,entityGeometry.Skin,countTriangles,parentPosition,13); solarSystem.DecoState.Debris.SpawnSpherical(80,parentPosition,13,2.8); solarSystem.PlayState.SimulatedTime.Step = ghg.SPlayState.Slowing; solarSystem.PlayState.SimulatedTime.Scale = 1;
			}
			return 1;
		}
		else if (damagedShip.Health > 0) damagedScore.HitsSurvived = llc.u3_t(damagedScore.HitsSurvived + 1n);
		return 0;
	};
	ghg.updateShots = function updateShots(solarSystem,secondsLastFrame) {
		for (let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShip) { const shipParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShip]; for (let iPart = 0; iPart < shipParts.length; ++iPart) solarSystem.ShipState.WeaponManager.Shots[solarSystem.ShipState.SpaceshipManager.Orbiters[shipParts[iPart]].Weapon].Update(llc.f2_t(secondsLastFrame)); }
		const collisionPoints = new llc.array_pod();
		for (let iShipAttacker = 0; iShipAttacker < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShipAttacker) {
			const shipAttackerScore = solarSystem.ShipState.SpaceshipManager.ShipScores[iShipAttacker], shipAttacker = solarSystem.ShipState.SpaceshipManager.ShipCores[iShipAttacker], shipAttackerParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShipAttacker];
			for (let iPartAttacker = 0; iPartAttacker < shipAttackerParts.length; ++iPartAttacker) {
				const shipPartAttacker = solarSystem.ShipState.SpaceshipManager.Orbiters[shipAttackerParts[iPartAttacker]], weaponAttacker = solarSystem.ShipState.WeaponManager.Weapons[shipPartAttacker.Weapon], shotsAttacker = solarSystem.ShipState.WeaponManager.Shots[shipPartAttacker.Weapon];
				for (let iShipAttacked = 0; iShipAttacked < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShipAttacked) {
					const shipAttacked = solarSystem.ShipState.SpaceshipManager.ShipCores[iShipAttacked]; if (shipAttacked.Health <= 0 || shipAttacker.Team === shipAttacked.Team) continue;
					const shipAttackedParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShipAttacked], shipAttackedScore = solarSystem.ShipState.SpaceshipManager.ShipScores[iShipAttacked];
					for (let iPartAttacked = 0; iPartAttacked < shipAttackedParts.length; ++iPartAttacked) {
						const attackedPart = shipAttackedParts[iPartAttacked], shipPartAttacked = solarSystem.ShipState.SpaceshipManager.Orbiters[attackedPart]; if (shipPartAttacked.Health.Value <= 0) continue;
						const iAttackedPartEntity = solarSystem.ShipState.ShipPartEntity[attackedPart], entity = solarSystem.ShipState.GetNode(iAttackedPartEntity);
						if (entity.Mesh !== 0xffffffff) { const attackedPosition = solarSystem.ShipState.GetTransform(iAttackedPartEntity).GetTranslation(); ghg.collisionDetect(shotsAttacker,attackedPosition,collisionPoints); for (let iCollisionPoint = 0; iCollisionPoint < collisionPoints.length; ++iCollisionPoint) if (ghg.handleCollisionPoint(solarSystem,weaponAttacker.Shot.Damage,shipAttackerScore,shipAttackedScore,shipPartAttacked,attackedPart,shipAttacked,iShipAttacked,attackedPosition,collisionPoints[iCollisionPoint])) break; }
						const entityChildren = solarSystem.ShipState.Engine.Entities.GetChildren(iAttackedPartEntity);
						for (let iEntity = 0; iEntity < entityChildren.length; ++iEntity) {
							const entityChild = solarSystem.ShipState.GetNode(entityChildren[iEntity]); if (solarSystem.ShipState.Engine.Entities.Entities[entityChildren[iEntity]].Parent === llc.EID_INVALID) continue; if (entityChild.Mesh === 0xffffffff) continue;
							const attackedPosition = solarSystem.ShipState.GetTransform(entityChildren[iEntity]).GetTranslation(); ghg.collisionDetect(shotsAttacker,attackedPosition,collisionPoints); for (let iCollisionPoint = 0; iCollisionPoint < collisionPoints.length; ++iCollisionPoint) if (ghg.handleCollisionPoint(solarSystem,weaponAttacker.Shot.Damage,shipAttackerScore,shipAttackedScore,shipPartAttacked,attackedPart,shipAttacked,iShipAttacked,attackedPosition,collisionPoints[iCollisionPoint])) break;
						}
					}
				}
				if (weaponAttacker.Shot.Type === llc.WEAPON_LOAD.Rocket) {
					for (let iShot = 0; iShot < shotsAttacker.Particles.Position.length; ++iShot) {
						const distances = shotsAttacker.DistanceToTargets[iShot]; if (distances.length === 0) continue; if (shotsAttacker.Lifetime[iShot] < 2.5) continue;
						for (let iTarget = 0; iTarget < distances.length; ++iTarget) {
							const target = distances[iTarget].f2(); target.Normalize(); const targetSeed = llc.u3_t(solarSystem.PlayState.Constants.Seed + BigInt(iPartAttacker) + BigInt(iShot)), distance = distances[llc.noise1DBase32(llc.u2_t(targetSeed)) % distances.length]; if (distance.LengthSquared() > 10000) continue;
							if (shotsAttacker.Particles.Direction[iShot].Dot(target) > 0) { shotsAttacker.Particles.Direction[iShot] = llc.interpolate_linear(shotsAttacker.Particles.Direction[iShot],distance,llc.min(secondsLastFrame * 2,1)).Normalize(); break; }
						}
					}
				}
				else if (weaponAttacker.Shot.Type === llc.WEAPON_LOAD.Missile) {
					for (let iShot = 0; iShot < shotsAttacker.Particles.Position.length; ++iShot) {
						const distances = shotsAttacker.DistanceToTargets[iShot]; if (distances.length === 0) continue; if (shotsAttacker.Lifetime[iShot] < 2.5) continue; const targetSeed = llc.u3_t(solarSystem.PlayState.Constants.Seed + BigInt(iPartAttacker) + BigInt(iShot)), distance = distances[llc.noise1DBase32(llc.u2_t(targetSeed)) % distances.length]; if (distance.LengthSquared() > 10000) continue; shotsAttacker.Particles.Direction[iShot] = llc.interpolate_linear(shotsAttacker.Particles.Direction[iShot],distance,llc.min(secondsLastFrame,1)).Normalize();
					}
				}
			}
		}
		return 0;
	};
	ghg.updateDistancesToTargets = function updateDistancesToTargets(solarSystem,team,iShipPart,orbiterDistancesToTargets,shots) {
		if (orbiterDistancesToTargets) orbiterDistancesToTargets.clear();
		for (let iShot = 0; iShot < shots.Particles.Position.length; ++iShot) shots.DistanceToTargets[iShot].clear();
		const orbiters = solarSystem.ShipState.SpaceshipManager.Orbiters, shipCores = solarSystem.ShipState.SpaceshipManager.ShipCores, shipCoresParts = solarSystem.ShipState.SpaceshipManager.ShipParts;
		const weaponPosition = solarSystem.ShipState.GetTransform(solarSystem.ShipState.ShipPartEntity[iShipPart]).GetTranslation();
		for (let iShip = 0; iShip < shipCores.length; ++iShip) {
			const ship = shipCores[iShip]; if (ship.Team === team || ship.Health <= 0) continue;
			for (let iPart = 0; iPart < shipCoresParts[iShip].length; ++iPart) {
				const shipPartTarget = orbiters[shipCoresParts[iShip][iPart]]; if (shipPartTarget.Health.Value <= 0) continue;
				const targetPosition = solarSystem.ShipState.GetTransform(solarSystem.ShipState.ShipPartEntity[shipCoresParts[iShip][iPart]]).GetTranslation();
				orbiterDistancesToTargets.push_back(targetPosition.operatorSubtract(weaponPosition));
				for (let iShot = 0; iShot < shots.Particles.Position.length; ++iShot) shots.DistanceToTargets[iShot].push_back(targetPosition.operatorSubtract(shots.Particles.Position[iShot]));
			}
		}
		return 0;
	};
	ghg.updateShipOrbiter = function updateShipOrbiter(solarSystem,team,shipPart,iShip,iShipPart,shipPartDistancesToTargets,secondsLastFrame) {
		const weapon = solarSystem.ShipState.WeaponManager.Weapons[shipPart.Weapon], shots = solarSystem.ShipState.WeaponManager.Shots[shipPart.Weapon];
		for (let iParticle = 0; iParticle < shots.Particles.Position.length; ++iParticle) shots.Particles.Position[iParticle].x = llc.f2_t(shots.Particles.Position[iParticle].x - llc.f2_t(solarSystem.PlayState.BackgroundSpeed.Current * secondsLastFrame * .2));
		if (weapon.Shot.Type === llc.WEAPON_LOAD.Rocket || weapon.Shot.Type === llc.WEAPON_LOAD.Missile || weapon.Type === llc.WEAPON_TYPE.Cannon) ghg.updateDistancesToTargets(solarSystem,team,iShipPart,shipPartDistancesToTargets,shots);
		if (weapon.Trigger.Update(secondsLastFrame)) {}
		else {
			solarSystem.ShipState.SpaceshipManager.ShipScores[iShip].Shots = llc.u3_t(solarSystem.ShipState.SpaceshipManager.ShipScores[iShip].Shots + 1n); solarSystem.ShipState.SpaceshipManager.ShipScores[iShip].Bullets = llc.u3_t(solarSystem.ShipState.SpaceshipManager.ShipScores[iShip].Bullets + BigInt(weapon.Shot.ParticleCount));
			const shipModuleMatrix = solarSystem.ShipState.GetTransform(solarSystem.ShipState.GetShipPartEntity(iShipPart)), positionGlobal = shipModuleMatrix.GetTranslation();
			const targetDistance = shipPartDistancesToTargets && shipPartDistancesToTargets.length ? shipPartDistancesToTargets[llc.noise1DBase32(llc.u2_t(llc.u2_t(solarSystem.PlayState.Constants.Seed) + iShip * ghg.MAX_ORBITER_COUNT + iShipPart)) % shipPartDistancesToTargets.length].f2() : new llc.n3(0,0,0,llc.f2_t);
			let targetPosition = targetDistance.operatorAdd(positionGlobal);
			if (weapon.Type === llc.WEAPON_TYPE.Cannon) {
				if (targetDistance.LengthSquared() > 1) {
					const direction = targetDistance.f2(); direction.Normalize();
					if (weapon.Shot.Type === llc.WEAPON_LOAD.Rocket) weapon.Shoot(shots,positionGlobal,direction,1); else if (weapon.Shot.Type === llc.WEAPON_LOAD.Cannonball) weapon.Shoot(shots,positionGlobal,direction,1); else if (weapon.Shot.Type === llc.WEAPON_LOAD.Missile) weapon.Shoot(shots,positionGlobal,direction,1);
					if (solarSystem.PlayState.TimeStage > 1) {
						solarSystem.ShipState.Engine.Integrator.Forces[solarSystem.ShipState.Engine.GetRigidBody(solarSystem.ShipState.GetShipPartEntity(iShipPart))].Rotation = new llc.n3(0,0,0,llc.f2_t);
						const inverseTransform = shipModuleMatrix.GetInverse(), shipModuleTransform = solarSystem.ShipState.GetOrbiterTransform(iShipPart), up = new llc.n3(1,0,0,llc.f2_t), front = new llc.n3(0,1,0,llc.f2_t); targetPosition = inverseTransform.Transform(targetPosition); const q = new llc.quat(0,0,0,1,llc.f2_t); q.LookAt(shipModuleTransform.Position,targetPosition,up,front); shipModuleTransform.Orientation = q;
					}
				}
			}
			else if (weapon.Type === llc.WEAPON_TYPE.Gun) { const direction = new llc.n3(team ? -1 : 1,0,0,llc.f2_t); if (weapon.Shot.Type === llc.WEAPON_LOAD.Ray) weapon.Shoot(shots,positionGlobal,direction,.75); else weapon.Shoot(shots,positionGlobal,direction,5); }
			else if (weapon.Type === llc.WEAPON_TYPE.Shotgun) { const direction = new llc.n3(team ? -1 : 1,0,0,llc.f2_t); if (weapon.Shot.Type === llc.WEAPON_LOAD.Ray) weapon.Shoot(shots,positionGlobal,direction,.75); else weapon.Shoot(shots,positionGlobal,direction,5); }
		}
		return 0;
	};
	ghg.shipsUpdate = function shipsUpdate(solarSystem,secondsLastFrame) {
		ghg.updateShots(solarSystem,secondsLastFrame); let playing = false;
		for (let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
			const ship = solarSystem.ShipState.SpaceshipManager.ShipCores[iShip]; if (ship.Health <= 0) continue;
			const shipParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShip], shipTransform = solarSystem.ShipState.Engine.Integrator.Centers[solarSystem.ShipState.Engine.GetRigidBody(solarSystem.ShipState.ShipCoreEntity[iShip])];
			if (ship.Team) {
				playing = true; shipTransform.Position.z = llc.f2_t(Math.sin(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * (iShip * 5) * (iShip % 2 ? -1 : 1));
				shipTransform.Position.x = llc.f2_t(iShip * 5 - solarSystem.PlayState.GlobalState.Stage + 10 - llc.f2_t(solarSystem.PlayState.BackgroundSpeed.Current * solarSystem.PlayState.BackgroundSpeed.Current) * .0005 * (solarSystem.PlayState.BackgroundSpeed.Current >= 0 ? 1 : -1)); let timeWaveVertical = .1;
				if (solarSystem.PlayState.GlobalState.Stage % 7 === 0) { if (iShip % 2) shipTransform.Position.z = llc.f2_t(Math.cos(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * ((solarSystem.ShipState.SpaceshipManager.ShipCores.length - 1 - iShip) * 4) * (iShip % 2 ? -1 : 1)); else shipTransform.Position.z = llc.f2_t(Math.sin(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * (iShip * 4) * (iShip % 2 ? -1 : 1)); if (iShip % 2 === 0) timeWaveVertical = .65; else if (iShip % 3 === 0) timeWaveVertical = .8; else if (iShip % 7 === 0) timeWaveVertical = .8; }
				else if (solarSystem.PlayState.GlobalState.Stage % 5 === 0) { shipTransform.Position.z = llc.f2_t(Math.cos(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * ((solarSystem.ShipState.SpaceshipManager.ShipCores.length - 1 - iShip) * 3) * (iShip % 2 ? -1 : 1)); if (iShip % 2 === 0) timeWaveVertical = .5; else if (iShip % 3 === 0) timeWaveVertical = .75; else if (iShip % 7 === 0) timeWaveVertical = .8; }
				else if (solarSystem.PlayState.GlobalState.Stage % 3 === 0) { shipTransform.Position.z = llc.f2_t(Math.cos(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * ((solarSystem.ShipState.SpaceshipManager.ShipCores.length - 1 - iShip) * 2) * (iShip % 2 ? -1 : 1)); if (iShip % 2 === 0) timeWaveVertical = .25; else if (iShip % 3 === 0) timeWaveVertical = .5; else if (iShip % 7 === 0) timeWaveVertical = .75; }
				else { if (iShip % 2 === 0) timeWaveVertical = .5; else if (iShip % 3 === 0) timeWaveVertical = .25; else if (iShip % 7 === 0) timeWaveVertical = .15; }
				shipTransform.Position.x = llc.f2_t(shipTransform.Position.x + llc.f2_t(Math.sin(solarSystem.PlayState.SimulatedTime.Seconds * timeWaveVertical * llc.math_2pi) * (iShip % 2 ? -1 : 1)));
			}
			for (let iPart = 0; iPart < shipParts.length; ++iPart) { const shipPart = solarSystem.ShipState.SpaceshipManager.Orbiters[shipParts[iPart]]; if (shipPart.Health.Value <= 0) continue; ghg.updateShipOrbiter(solarSystem,ship.Team,shipPart,iShip,shipParts[iPart],solarSystem.ShipState.WeaponManager.WeaponTargets[shipParts[iPart]],secondsLastFrame); }
		}
		return playing ? 1 : 0;
	};
	ghg.processInput = function processInput(solarSystem,secondsLastFrame,input,frameEvents) {
		const controllers = solarSystem.ShipControllers, keyState = input.KeyboardCurrent.KeyState, key_camera_switch = keyState[67], key_camera_move_front = keyState[36], key_camera_move_back = keyState[35], key_camera_move_up = keyState[69], key_camera_move_down = keyState[81], key_camera_reset = keyState[82];
		if (key_camera_reset) solarSystem.ShipState.Scene.Global.CameraReset();
		const speed = 40;
		if (solarSystem.ShipState.Engine.Entities.size) {
			for (let iPlayer = 0; iPlayer < solarSystem.PlayState.Constants.Players; ++iPlayer) {
				const shipController = controllers[iPlayer], playerBody = solarSystem.ShipState.Engine.Integrator.Centers[solarSystem.ShipState.Engine.GetRigidBody(solarSystem.ShipState.ShipCoreEntity[iPlayer])], ship = solarSystem.ShipState.SpaceshipManager.ShipCores[iPlayer], turbo = shipController.Turbo; let speedMultiplier = 1;
				if (ship.Nitro.Value < ship.Nitro.Limit) ship.Nitro.Value = llc.f2_t(ship.Nitro.Value + llc.f2_t(secondsLastFrame * .1));
				if (ship.Nitro.Value > 0 && turbo) { ship.Nitro.Value = llc.f2_t(ship.Nitro.Value - llc.f2_t(secondsLastFrame)); speedMultiplier *= 2; }
				solarSystem.PlayState.BackgroundSpeed.AccelerationControl = shipController.Forward ? 1 : shipController.Back ? -1 : 0;
				playerBody.Position.x = llc.f2_t(playerBody.Position.x + llc.f2_t(secondsLastFrame * speed * speedMultiplier * solarSystem.PlayState.BackgroundSpeed.AccelerationControl));
				if (shipController.Left) playerBody.Position.z = llc.f2_t(playerBody.Position.z + llc.f2_t(secondsLastFrame * speed * speedMultiplier)); if (shipController.Right) playerBody.Position.z = llc.f2_t(playerBody.Position.z - llc.f2_t(secondsLastFrame * speed * speedMultiplier)); playerBody.Orientation.Normalize();
			}
		}
		if (solarSystem.PlayState.Constants.Players === 1 && solarSystem.ShipState.SpaceshipManager.ShipCores.length) {
			const shipPosition = new llc.n3(0,0,0,llc.f2_t); solarSystem.ShipState.GetShipPosition(0,shipPosition);
			if (solarSystem.ShipState.Scene.Global.CameraMode === ghg.CAMERA_MODE_FOLLOW) { solarSystem.ShipState.Scene.Global.Camera[ghg.CAMERA_MODE_FOLLOW].Position = shipPosition.operatorAdd(new llc.n3(-80,25,0,llc.f2_t)); solarSystem.ShipState.Scene.Global.Camera[ghg.CAMERA_MODE_FOLLOW].Target = shipPosition.operatorAdd(new llc.n3(1000,0,0,llc.f2_t)); }
			else if (solarSystem.ShipState.Scene.Global.CameraMode === ghg.CAMERA_MODE_FRONT) { solarSystem.ShipState.Scene.Global.Camera[ghg.CAMERA_MODE_FRONT].Position = shipPosition.operatorAdd(new llc.n3(0,0,0,llc.f2_t)); solarSystem.ShipState.Scene.Global.Camera[ghg.CAMERA_MODE_FRONT].Target = shipPosition.operatorAdd(new llc.n3(1,0,0,llc.f2_t)); }
		}
		const camera = solarSystem.ShipState.Scene.Global.Camera[solarSystem.ShipState.Scene.Global.CameraMode];
		if (controllers.length) { if (key_camera_move_up) camera.Position.y = llc.f2_t(camera.Position.y + llc.f2_t(llc.f2_t(secondsLastFrame) * (controllers[0].Turbo ? 20 : 10))); if (key_camera_move_down) camera.Position.y = llc.f2_t(camera.Position.y - llc.f2_t(llc.f2_t(secondsLastFrame) * (controllers[0].Turbo ? 20 : 10))); }
		solarSystem.PlayState.GlobalState.CameraSwitchDelay += secondsLastFrame;
		if (key_camera_switch && solarSystem.PlayState.GlobalState.CameraSwitchDelay > .2) { solarSystem.PlayState.GlobalState.CameraSwitchDelay = 0; solarSystem.ShipState.Scene.Global.CameraMode = (solarSystem.ShipState.Scene.Global.CameraMode + 1) % (solarSystem.PlayState.Constants.Players > 1 ? ghg.CAMERA_MODE_PERSPECTIVE + 1 : ghg.CAMERA_MODE_COUNT); }
		if (camera.Position.y > llc.f2_t(.001)) if (camera.Position.y > llc.f2_t(.001)) if (key_camera_move_front) camera.Position.RotateZ(llc.math_pi * secondsLastFrame);
		if (camera.Position.x < llc.f2_t(.001)) if (camera.Position.x < llc.f2_t(.001)) if (key_camera_move_back) camera.Position.RotateZ(llc.math_pi * -secondsLastFrame);
		if (camera.Position.y < 0) camera.Position.y = llc.f2_t(.0001); if (camera.Position.y < 0) camera.Position.y = llc.f2_t(.0001); if (camera.Position.x > 0) camera.Position.x = llc.f2_t(-.0001); if (camera.Position.x > 0) camera.Position.x = llc.f2_t(-.0001); return 0;
	};
	const UPDATE_STEP_TIME = .012;
	ghg.solarSystemUpdate = function solarSystemUpdate(solarSystem,actualSecondsLastFrame,input,frameEvents) {
		if (solarSystem.PlayState.GlobalState.Paused) return 0;
		for (let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipOrbiterActionQueue.length; ++iShip) solarSystem.ShipState.SpaceshipManager.ShipOrbiterActionQueue[iShip].clear();
		const targetMetrics = solarSystem.DrawCache.RenderTargetMetrics;
		let secondsToProcess = llc.min(actualSecondsLastFrame,.15) * solarSystem.CustomTimeScale;
		for (let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
			const shipParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShip], iBody = solarSystem.ShipState.Engine.GetRigidBody(solarSystem.ShipState.ShipCoreEntity[iShip]); solarSystem.ShipState.Engine.Integrator.SetActive(iBody,true); solarSystem.ShipState.Engine.Integrator.Flags[iBody].UpdatedTransform = false;
			for (let iPart = 0; iPart < shipParts.length; ++iPart) { const shipPart = solarSystem.ShipState.SpaceshipManager.Orbiters[shipParts[iPart]], shots = solarSystem.ShipState.WeaponManager.Shots[shipPart.Weapon]; for (let iShot = 0; iShot < shots.Particles.Position.length; ++iShot) shots.PositionDraw[iShot] = shots.Particles.Position[iShot].f2(); const partBody = solarSystem.ShipState.Engine.GetRigidBody(solarSystem.ShipState.ShipPartEntity[shipParts[iPart]]); solarSystem.ShipState.Engine.Integrator.SetActive(partBody,true); solarSystem.ShipState.Engine.Integrator.Flags[partBody].UpdatedTransform = false; }
		}
		ghg.decoUpdate(solarSystem.DecoState,secondsToProcess,solarSystem.PlayState.BackgroundSpeed.Current,targetMetrics); ghg.processInput(solarSystem,secondsToProcess,input,frameEvents); solarSystem.PlayState.GlobalState.UserTime.Played += actualSecondsLastFrame; solarSystem.PlayState.TimeRealStage += actualSecondsLastFrame;
		while (secondsToProcess > 0) {
			const secondsLastFrameUnscaled = llc.min(UPDATE_STEP_TIME,secondsToProcess), secondsLastFrameSimulated = solarSystem.PlayState.SimulatedTime.Update(secondsLastFrameUnscaled,ghg.SPlayState.Fasting); solarSystem.PlayState.TimeStage += secondsLastFrameSimulated; solarSystem.PlayState.BackgroundSpeed.Update(secondsLastFrameSimulated); solarSystem.ShipState.Engine.Integrator.Integrate(secondsLastFrameSimulated);
			let playing = Boolean(ghg.shipsUpdate(solarSystem,secondsLastFrameSimulated));
			if (!playing) { playing = false; for (let iExplosion = 0; iExplosion < solarSystem.DecoState.Explosions.length; ++iExplosion) if (solarSystem.DecoState.Explosions[iExplosion].Slices.length) { playing = true; break; } if (!playing) { ghg.stageSetup(solarSystem); playing = true; break; } }
			for (let iEntity = 0; iEntity < solarSystem.ShipState.Engine.Entities.size; ++iEntity) { const entity = solarSystem.ShipState.Engine.Entities.Entities[iEntity]; if (entity.Parent === llc.EID_INVALID) if (llc.updateEntityTransforms(iEntity,entity,solarSystem.ShipState.Engine.Entities,solarSystem.ShipState.Engine.Integrator,solarSystem.ShipState.Engine.Scene.RenderNodes) < 0) return -1; }
			secondsToProcess -= secondsLastFrameUnscaled;
		}
		solarSystem.DecoState.AnimationTime = solarSystem.PlayState.SimulatedTime.Seconds; solarSystem.ShipState.Scene.Global.LightVector.Normalize(); const matrixProjection = solarSystem.ShipState.Scene.Global.MatrixProjection; matrixProjection.FieldOfView(llc.math_pi * .25,targetMetrics.x / targetMetrics.y,.1,5000); const matrixViewport = new llc.m4(null,llc.f2_t); matrixViewport.ViewportLH(targetMetrics.u1()); matrixProjection.Assign(matrixProjection.operatorMultiply(matrixViewport)); return 0;
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
