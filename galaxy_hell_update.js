"use strict";

// Direct JavaScript translation of galaxy_hell_update.cpp.
const galaxyHellUpdate = (() => {
  const {
    f32, math_pi, math_2pi, n3f32, interpolateLinearN3, noise1DBase32,
    WEAPON_LOAD, WEAPON_TYPE, SHIP_ACTION,
  } = galaxyHellState;
  const {quatf32, m4f32} = galaxyHellPhysics;
  const {SScoreParticle, decoExplosionAdd, decoUpdate} = galaxyHellDeco;
  const {MAX_ORBITER_COUNT, stageSetup} = galaxyHellSetup;

  const UPDATE_STEP_TIME = .012;
  const FLOAT_MAX = 3.4028234663852886e+38;

  const applyDamage = (weaponDamage, healthPart, healthParent) => {
    const finalDamage = Math.min(weaponDamage, healthPart.Value);
    healthPart.Value -= finalDamage;
    healthParent.Health -= finalDamage;
    return 0 >= healthPart.Value;
  };

  const intersectRaySphere = (position, direction, radius, sphereCenter) => {
    const radiusF32 = f32(radius);
    if(radiusF32 < 0)
      return {t: 0, q: new n3f32()};
    const distanceX = position.x - sphereCenter.x;
    const distanceY = position.y - sphereCenter.y;
    const distanceZ = position.z - sphereCenter.z;
    const directionLengthSquared = direction.x * direction.x + direction.y * direction.y + direction.z * direction.z;
    const projection = distanceX * direction.x + distanceY * direction.y + distanceZ * direction.z;
    const distanceFromSurface = distanceX * distanceX + distanceY * distanceY + distanceZ * distanceZ - f32(radiusF32 * radiusF32);
    if(distanceFromSurface > 0 && projection >= 0)
      return null;
    let parameter = 0;
    if(distanceFromSurface > 0) {
      if(0 === directionLengthSquared)
        return null;
      const discriminant = projection * projection - directionLengthSquared * distanceFromSurface;
      if(discriminant < 0)
        return null;
      parameter = (-projection - Math.sqrt(discriminant)) / directionLengthSquared;
      if(parameter < 0)
        return null;
    }
    if(!Number.isFinite(parameter) || parameter > FLOAT_MAX)
      return {t: 0, q: new n3f32()};
    const pointX = position.x + direction.x * parameter;
    const pointY = position.y + direction.y * parameter;
    const pointZ = position.z + direction.z * parameter;
    if(!Number.isFinite(pointX) || !Number.isFinite(pointY) || !Number.isFinite(pointZ)
      || Math.abs(pointX) > FLOAT_MAX || Math.abs(pointY) > FLOAT_MAX || Math.abs(pointZ) > FLOAT_MAX)
      return {t: 0, q: new n3f32()};
    return {t: f32(parameter), q: new n3f32(pointX, pointY, pointZ)};
  };

  const collisionDetect = (shots, modelPosition, collisionPoints) => {
    collisionPoints.length = 0;
    for(let iShot = 0; iShot < shots.Particles.Position.length; ++iShot) {
      const segmentA = shots.PositionPrev[iShot];
      const segmentB = shots.Particles.Position[iShot];
      const direction = segmentB.Subtract(segmentA).Normalize();
      const intersection = intersectRaySphere(segmentA, direction, 1.2, modelPosition);
      if(intersection && intersection.t < 1) {
        collisionPoints.push(intersection.q);
        shots.Remove(iShot);
        --iShot;
      }
    }
    return 0;
  };

  const handleCollisionPoint = (solarSystem, weaponDamage, attackerScore, damagedScore, damagedPart, iAttackedPart, damagedShip, iAttackedShip, sphereCenter, collisionPoint) => {
    solarSystem.ShipState.SpaceshipManager.ShipOrbiterActionQueue[iAttackedShip].push(SHIP_ACTION.Hit);
    const bounceVector = collisionPoint.Subtract(sphereCenter).Normalize();
    solarSystem.DecoState.Debris.SpawnDirected(1 + Math.trunc(weaponDamage / 10), .3, bounceVector, collisionPoint, 50, 1);
    attackerScore.Hits += 1n;
    attackerScore.Score += BigInt(weaponDamage);
    solarSystem.DecoState.ScoreParticles.Create(collisionPoint, bounceVector, f32(10 + weaponDamage * .001), new SScoreParticle(weaponDamage, 1));
    attackerScore.DamageDone += BigInt(weaponDamage);
    damagedScore.DamageReceived += BigInt(weaponDamage);
    if(applyDamage(weaponDamage, damagedPart.Health, damagedShip)) {
      attackerScore.Score += BigInt(weaponDamage * 10);
      solarSystem.DecoState.ScoreParticles.Create(collisionPoint, bounceVector, f32(10 + weaponDamage * .001), new SScoreParticle(weaponDamage * 10, 2));
      attackerScore.KilledOrbiters += 1;
      damagedScore.OrbitersLost += 1;
      const entityGeometry = solarSystem.ShipState.GetNode(solarSystem.ShipState.GetShipPartEntity(iAttackedPart));
      const indexMesh = entityGeometry.Mesh;
      const mesh = solarSystem.ShipState.Engine.Scene.Graphics.Meshes.Elements[indexMesh];
      const countTriangles = mesh.GeometrySlices[0].Slice.Count / 3;
      decoExplosionAdd(solarSystem.DecoState.Explosions, indexMesh, entityGeometry.Skin, countTriangles, collisionPoint, 60);
      solarSystem.DecoState.Debris.SpawnSpherical(20, collisionPoint, 60, 2);
      if(0 >= damagedShip.Health) {
        attackerScore.Score += BigInt(weaponDamage * 50);
        solarSystem.DecoState.ScoreParticles.Create(collisionPoint, bounceVector, f32(10 + weaponDamage * .001), new SScoreParticle(weaponDamage * 50, 3));
        attackerScore.KilledShips += 1;
        const parentPosition = solarSystem.ShipState.GetShipPosition(iAttackedShip);
        decoExplosionAdd(solarSystem.DecoState.Explosions, indexMesh, entityGeometry.Skin, countTriangles, parentPosition, 13);
        solarSystem.DecoState.Debris.SpawnSpherical(80, parentPosition, 13, 2.8);
        solarSystem.PlayState.SimulatedTime.Step = solarSystem.PlayState.Slowing;
        solarSystem.PlayState.SimulatedTime.Scale = f32(1);
      }
      return 1;
    }
    if(0 < damagedShip.Health)
      damagedScore.HitsSurvived += 1n;
    return 0;
  };

  const updateShots = (solarSystem, secondsLastFrame) => {
    const spaceshipManager = solarSystem.ShipState.SpaceshipManager;
    const weaponManager = solarSystem.ShipState.WeaponManager;
    for(let iShip = 0; iShip < spaceshipManager.ShipCores.length; ++iShip) {
      const shipParts = spaceshipManager.ShipParts[iShip];
      for(let iPart = 0; iPart < shipParts.length; ++iPart)
        weaponManager.Shots[spaceshipManager.Orbiters[shipParts[iPart]].Weapon].Update(f32(secondsLastFrame));
    }
    const collisionPoints = [];
    for(let iShipAttacker = 0; iShipAttacker < spaceshipManager.ShipCores.length; ++iShipAttacker) {
      const shipAttackerScore = spaceshipManager.ShipScores[iShipAttacker];
      const shipAttacker = spaceshipManager.ShipCores[iShipAttacker];
      const shipAttackerParts = spaceshipManager.ShipParts[iShipAttacker];
      for(let iPartAttacker = 0; iPartAttacker < shipAttackerParts.length; ++iPartAttacker) {
        const shipPartAttacker = spaceshipManager.Orbiters[shipAttackerParts[iPartAttacker]];
        const weaponAttacker = weaponManager.Weapons[shipPartAttacker.Weapon];
        const shotsAttacker = weaponManager.Shots[shipPartAttacker.Weapon];
        for(let iShipAttacked = 0; iShipAttacked < spaceshipManager.ShipCores.length; ++iShipAttacked) {
          const shipAttacked = spaceshipManager.ShipCores[iShipAttacked];
          if(shipAttacked.Health <= 0 || shipAttacker.Team === shipAttacked.Team)
            continue;
          const shipAttackedParts = spaceshipManager.ShipParts[iShipAttacked];
          const shipAttackedScore = spaceshipManager.ShipScores[iShipAttacked];
          for(let iPartAttacked = 0; iPartAttacked < shipAttackedParts.length; ++iPartAttacked) {
            const attackedPart = shipAttackedParts[iPartAttacked];
            const shipPartAttacked = spaceshipManager.Orbiters[attackedPart];
            if(shipPartAttacked.Health.Value <= 0)
              continue;
            const iAttackedPartEntity = solarSystem.ShipState.ShipPartEntity[attackedPart];
            const entity = solarSystem.ShipState.Engine.Entities.Entities[iAttackedPartEntity];
            const node = solarSystem.ShipState.GetNode(iAttackedPartEntity);
            if(node.Mesh !== llcEngineDirect.INDEX_INVALID) {
              const attackedPosition = solarSystem.ShipState.GetTransform(iAttackedPartEntity).GetTranslation();
              collisionDetect(shotsAttacker, attackedPosition, collisionPoints);
              for(let iCollisionPoint = 0; iCollisionPoint < collisionPoints.length; ++iCollisionPoint)
                if(handleCollisionPoint(solarSystem, weaponAttacker.Shot.Damage, shipAttackerScore, shipAttackedScore, shipPartAttacked, attackedPart, shipAttacked, iShipAttacked, attackedPosition, collisionPoints[iCollisionPoint]))
                  break;
            }
            const entityChildren = solarSystem.ShipState.Engine.GetChildren(iAttackedPartEntity);
            for(let iEntity = 0; iEntity < entityChildren.length; ++iEntity) {
              const entityChild = solarSystem.ShipState.Engine.Entities.Entities[entityChildren[iEntity]];
              const nodeChild = solarSystem.ShipState.GetNode(entityChildren[iEntity]);
              if(llcEngineDirect.EID_INVALID === entityChild.Parent || llcEngineDirect.INDEX_INVALID === nodeChild.Mesh)
                continue;
              const attackedPosition = solarSystem.ShipState.GetTransform(entityChildren[iEntity]).GetTranslation();
              collisionDetect(shotsAttacker, attackedPosition, collisionPoints);
              for(let iCollisionPoint = 0; iCollisionPoint < collisionPoints.length; ++iCollisionPoint)
                if(handleCollisionPoint(solarSystem, weaponAttacker.Shot.Damage, shipAttackerScore, shipAttackedScore, shipPartAttacked, attackedPart, shipAttacked, iShipAttacked, attackedPosition, collisionPoints[iCollisionPoint]))
                  break;
            }
          }
        }
        if(weaponAttacker.Shot.Type === WEAPON_LOAD.Rocket) {
          for(let iShot = 0; iShot < shotsAttacker.Particles.Position.length; ++iShot) {
            const distances = shotsAttacker.DistanceToTargets[iShot];
            if(0 === distances.length || 2.5 > shotsAttacker.Lifetime[iShot])
              continue;
            for(let iTarget = 0; iTarget < distances.length; ++iTarget) {
              const target = n3f32.copy(distances[iTarget]).Normalize();
              const targetSeed = Number((solarSystem.PlayState.Constants.Seed + BigInt(iPartAttacker + iShot)) & 0xFFFFFFFFn);
              const distance = distances[noise1DBase32(targetSeed) % distances.length];
              if(distance.LengthSquared() > 10000)
                continue;
              if(shotsAttacker.Particles.Direction[iShot].Dot(target) > 0) {
                shotsAttacker.Particles.Direction[iShot] = interpolateLinearN3(shotsAttacker.Particles.Direction[iShot], distance, Math.min(secondsLastFrame * 2, 1)).Normalize();
                break;
              }
            }
          }
        }
        else if(weaponAttacker.Shot.Type === WEAPON_LOAD.Missile) {
          for(let iShot = 0; iShot < shotsAttacker.Particles.Position.length; ++iShot) {
            const distances = shotsAttacker.DistanceToTargets[iShot];
            if(0 === distances.length || 2.5 > shotsAttacker.Lifetime[iShot])
              continue;
            const targetSeed = Number((solarSystem.PlayState.Constants.Seed + BigInt(iPartAttacker + iShot)) & 0xFFFFFFFFn);
            const distance = distances[noise1DBase32(targetSeed) % distances.length];
            if(distance.LengthSquared() > 10000)
              continue;
            shotsAttacker.Particles.Direction[iShot] = interpolateLinearN3(shotsAttacker.Particles.Direction[iShot], distance, Math.min(secondsLastFrame, 1)).Normalize();
          }
        }
      }
    }
    return 0;
  };

  const updateDistancesToTargets = (solarSystem, team, iShipPart, orbiterDistancesToTargets, shots) => {
    orbiterDistancesToTargets.length = 0;
    for(let iShot = 0; iShot < shots.Particles.Position.length; ++iShot)
      shots.DistanceToTargets[iShot].length = 0;
    const manager = solarSystem.ShipState.SpaceshipManager;
    const weaponPosition = solarSystem.ShipState.GetTransform(solarSystem.ShipState.ShipPartEntity[iShipPart]).GetTranslation();
    for(let iShip = 0; iShip < manager.ShipCores.length; ++iShip) {
      const ship = manager.ShipCores[iShip];
      if(ship.Team === team || ship.Health <= 0)
        continue;
      for(let iPart = 0; iPart < manager.ShipParts[iShip].length; ++iPart) {
        const targetPartIndex = manager.ShipParts[iShip][iPart];
        const shipPartTarget = manager.Orbiters[targetPartIndex];
        if(0 >= shipPartTarget.Health.Value)
          continue;
        const targetPosition = solarSystem.ShipState.GetTransform(solarSystem.ShipState.ShipPartEntity[targetPartIndex]).GetTranslation();
        orbiterDistancesToTargets.push(targetPosition.Subtract(weaponPosition));
        for(let iShot = 0; iShot < shots.Particles.Position.length; ++iShot)
          shots.DistanceToTargets[iShot].push(targetPosition.Subtract(shots.Particles.Position[iShot]));
      }
    }
    return 0;
  };

  const updateShipOrbiter = (solarSystem, team, shipPart, iShip, iShipPart, shipPartDistancesToTargets, secondsLastFrame) => {
    const weapon = solarSystem.ShipState.WeaponManager.Weapons[shipPart.Weapon];
    const shots = solarSystem.ShipState.WeaponManager.Shots[shipPart.Weapon];
    for(let iParticle = 0; iParticle < shots.Particles.Position.length; ++iParticle)
      shots.Particles.Position[iParticle].x = f32(shots.Particles.Position[iParticle].x - f32(solarSystem.PlayState.BackgroundSpeed.Current * secondsLastFrame * .2));
    if(weapon.Shot.Type === WEAPON_LOAD.Rocket || weapon.Shot.Type === WEAPON_LOAD.Missile || weapon.Type === WEAPON_TYPE.Cannon)
      updateDistancesToTargets(solarSystem, team, iShipPart, shipPartDistancesToTargets, shots);
    if(!weapon.Trigger.Update(secondsLastFrame)) {
      const shipScore = solarSystem.ShipState.SpaceshipManager.ShipScores[iShip];
      shipScore.Shots += 1n;
      shipScore.Bullets += BigInt(weapon.Shot.ParticleCount);
      const moduleEntity = solarSystem.ShipState.GetShipPartEntity(iShipPart);
      const shipModuleMatrix = solarSystem.ShipState.GetTransform(moduleEntity);
      const positionGlobal = shipModuleMatrix.GetTranslation();
      let targetDistance = new n3f32();
      if(shipPartDistancesToTargets.length) {
        const seed32 = (Number(solarSystem.PlayState.Constants.Seed & 0xFFFFFFFFn) + iShip * MAX_ORBITER_COUNT + iShipPart) >>> 0;
        targetDistance = shipPartDistancesToTargets[noise1DBase32(seed32) % shipPartDistancesToTargets.length];
      }
      let targetPosition = targetDistance.Add(positionGlobal);
      if(weapon.Type === WEAPON_TYPE.Cannon) {
        if(1 < targetDistance.LengthSquared()) {
          const direction = n3f32.copy(targetDistance).Normalize();
          if(weapon.Shot.Type === WEAPON_LOAD.Rocket || weapon.Shot.Type === WEAPON_LOAD.Cannonball || weapon.Shot.Type === WEAPON_LOAD.Missile)
            weapon.Shoot(shots, positionGlobal, direction, 1, galaxyHellState.random);
          if(solarSystem.PlayState.TimeStage > 1) {
            solarSystem.ShipState.Engine.GetBodyForces(moduleEntity).Rotation = new n3f32();
            const inverseTransform = shipModuleMatrix.GetInverse();
            const shipModuleTransform = solarSystem.ShipState.GetOrbiterTransform(iShipPart);
            const up = new n3f32(1, 0, 0);
            const front = new n3f32(0, 1, 0);
            targetPosition = inverseTransform.Transform(targetPosition);
            const q = new quatf32();
            q.LookAt(shipModuleTransform.Position, targetPosition, up, front);
            shipModuleTransform.Orientation = q;
          }
        }
      }
      else if(weapon.Type === WEAPON_TYPE.Gun || weapon.Type === WEAPON_TYPE.Shotgun) {
        const direction = new n3f32(team ? -1 : 1, 0, 0);
        weapon.Shoot(shots, positionGlobal, direction, weapon.Shot.Type === WEAPON_LOAD.Ray ? .75 : 5, galaxyHellState.random);
      }
    }
    return 0;
  };

  const shipsUpdate = (solarSystem, secondsLastFrame) => {
    updateShots(solarSystem, secondsLastFrame);
    let playing = false;
    const manager = solarSystem.ShipState.SpaceshipManager;
    for(let iShip = 0; iShip < manager.ShipCores.length; ++iShip) {
      const ship = manager.ShipCores[iShip];
      if(0 >= ship.Health)
        continue;
      const shipParts = manager.ShipParts[iShip];
      const shipTransform = solarSystem.ShipState.GetShipPivot(iShip);
      if(ship.Team) {
        playing = true;
        shipTransform.Position.z = f32(Math.sin(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * (iShip * 5) * ((iShip % 2) ? -1 : 1));
        const backgroundSpeedSquared = f32(solarSystem.PlayState.BackgroundSpeed.Current * solarSystem.PlayState.BackgroundSpeed.Current);
        shipTransform.Position.x = f32(iShip * 5 - solarSystem.PlayState.GlobalState.Stage + 10 - backgroundSpeedSquared * .0005 * (solarSystem.PlayState.BackgroundSpeed.Current >= 0 ? 1 : -1));
        let timeWaveVertical = .1;
        if(0 === solarSystem.PlayState.GlobalState.Stage % 7) {
          if(iShip % 2)
            shipTransform.Position.z = f32(Math.cos(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * ((manager.ShipCores.length - 1 - iShip) * 4) * ((iShip % 2) ? -1 : 1));
          else
            shipTransform.Position.z = f32(Math.sin(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * (iShip * 4) * ((iShip % 2) ? -1 : 1));
          if(0 === iShip % 2) timeWaveVertical = .65;
          else if(0 === iShip % 3) timeWaveVertical = .80;
          else if(0 === iShip % 7) timeWaveVertical = .80;
        }
        else if(0 === solarSystem.PlayState.GlobalState.Stage % 5) {
          shipTransform.Position.z = f32(Math.cos(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * ((manager.ShipCores.length - 1 - iShip) * 3) * ((iShip % 2) ? -1 : 1));
          if(0 === iShip % 2) timeWaveVertical = .50;
          else if(0 === iShip % 3) timeWaveVertical = .75;
          else if(0 === iShip % 7) timeWaveVertical = .80;
        }
        else if(0 === solarSystem.PlayState.GlobalState.Stage % 3) {
          shipTransform.Position.z = f32(Math.cos(iShip + solarSystem.PlayState.SimulatedTime.Seconds) * ((manager.ShipCores.length - 1 - iShip) * 2) * ((iShip % 2) ? -1 : 1));
          if(0 === iShip % 2) timeWaveVertical = .25;
          else if(0 === iShip % 3) timeWaveVertical = .50;
          else if(0 === iShip % 7) timeWaveVertical = .75;
        }
        else {
          if(0 === iShip % 2) timeWaveVertical = .50;
          else if(0 === iShip % 3) timeWaveVertical = .25;
          else if(0 === iShip % 7) timeWaveVertical = .15;
        }
        shipTransform.Position.x = f32(shipTransform.Position.x + f32(Math.sin(solarSystem.PlayState.SimulatedTime.Seconds * timeWaveVertical * math_2pi) * ((iShip % 2) ? -1 : 1)));
      }
      for(let iPart = 0; iPart < shipParts.length; ++iPart) {
        const shipPartIndex = shipParts[iPart];
        const shipPart = manager.Orbiters[shipPartIndex];
        if(0 >= shipPart.Health.Value)
          continue;
        updateShipOrbiter(solarSystem, ship.Team, shipPart, iShip, shipPartIndex, solarSystem.ShipState.WeaponManager.WeaponTargets[shipPartIndex], secondsLastFrame);
      }
    }
    return playing;
  };

  const processInput = (solarSystem, secondsLastFrame, input) => {
    const controllers = solarSystem.ShipControllers;
    const keys = input && input.KeyboardCurrent ? input.KeyboardCurrent.KeyState : {};
    const keyCameraSwitch = !!keys.C;
    const keyCameraMoveFront = !!keys.Home;
    const keyCameraMoveBack = !!keys.End;
    const keyCameraMoveUp = !!keys.E;
    const keyCameraMoveDown = !!keys.Q;
    const keyCameraReset = !!keys.R;
    if(keyCameraReset)
      solarSystem.ShipState.Scene.Global.CameraReset();
    const speed = 40;
    if(solarSystem.ShipState.Engine.Entities.size()) {
      for(let iPlayer = 0; iPlayer < solarSystem.PlayState.Constants.Players; ++iPlayer) {
        const shipController = controllers[iPlayer];
        const playerBody = solarSystem.ShipState.GetShipPivot(iPlayer);
        const ship = solarSystem.ShipState.SpaceshipManager.ShipCores[iPlayer];
        const turbo = shipController.Turbo;
        let speedMultiplier = 1;
        if(ship.Nitro.Value < ship.Nitro.Limit)
          ship.Nitro.Value = f32(ship.Nitro.Value + f32(secondsLastFrame * .1));
        if(ship.Nitro.Value > 0 && turbo) {
          ship.Nitro.Value = f32(ship.Nitro.Value - f32(secondsLastFrame));
          speedMultiplier *= 2;
        }
        solarSystem.PlayState.BackgroundSpeed.AccelerationControl = shipController.Forward ? f32(1) : shipController.Back ? f32(-1) : f32(0);
        playerBody.Position.x = f32(playerBody.Position.x + f32(secondsLastFrame * speed * speedMultiplier * solarSystem.PlayState.BackgroundSpeed.AccelerationControl));
        if(shipController.Left)
          playerBody.Position.z = f32(playerBody.Position.z + f32(secondsLastFrame * speed * speedMultiplier));
        if(shipController.Right)
          playerBody.Position.z = f32(playerBody.Position.z - f32(secondsLastFrame * speed * speedMultiplier));
        playerBody.Orientation.Normalize();
      }
    }
    if(1 === solarSystem.PlayState.Constants.Players && solarSystem.ShipState.SpaceshipManager.ShipCores.length) {
      const shipPosition = solarSystem.ShipState.GetShipPosition(0);
      if(3 === solarSystem.ShipState.Scene.Global.CameraMode) {
        solarSystem.ShipState.Scene.Global.Camera[3].Position = shipPosition.Add(new n3f32(-80, 25, 0));
        solarSystem.ShipState.Scene.Global.Camera[3].Target = shipPosition.Add(new n3f32(1000, 0, 0));
      }
      else if(4 === solarSystem.ShipState.Scene.Global.CameraMode) {
        solarSystem.ShipState.Scene.Global.Camera[4].Position = shipPosition.Add(new n3f32());
        solarSystem.ShipState.Scene.Global.Camera[4].Target = shipPosition.Add(new n3f32(1, 0, 0));
      }
    }
    const camera = solarSystem.ShipState.Scene.Global.Camera[solarSystem.ShipState.Scene.Global.CameraMode];
    if(controllers.length) {
      if(keyCameraMoveUp) camera.Position.y = f32(camera.Position.y + f32(f32(secondsLastFrame) * (controllers[0].Turbo ? 20 : 10)));
      if(keyCameraMoveDown) camera.Position.y = f32(camera.Position.y - f32(f32(secondsLastFrame) * (controllers[0].Turbo ? 20 : 10)));
    }
    solarSystem.PlayState.GlobalState.CameraSwitchDelay += secondsLastFrame;
    if(keyCameraSwitch && solarSystem.PlayState.GlobalState.CameraSwitchDelay > .2) {
      solarSystem.PlayState.GlobalState.CameraSwitchDelay = 0;
      solarSystem.ShipState.Scene.Global.CameraMode = (solarSystem.ShipState.Scene.Global.CameraMode + 1) % (solarSystem.PlayState.Constants.Players > 1 ? 2 : 6);
    }
    if(camera.Position.y > .001)
      if(camera.Position.y > .001)
        if(keyCameraMoveFront) camera.Position.RotateZ(math_pi * secondsLastFrame);
    if(camera.Position.x < .001)
      if(camera.Position.x < .001)
        if(keyCameraMoveBack) camera.Position.RotateZ(math_pi * -secondsLastFrame);
    if(camera.Position.y < 0) camera.Position.y = f32(.0001);
    if(camera.Position.y < 0) camera.Position.y = f32(.0001);
    if(camera.Position.x > 0) camera.Position.x = f32(-.0001);
    if(camera.Position.x > 0) camera.Position.x = f32(-.0001);
    return 0;
  };

  const solarSystemUpdate = (solarSystem, actualSecondsLastFrame, input = {KeyboardCurrent: {KeyState: {}}}) => {
    if(solarSystem.PlayState.GlobalState.Paused)
      return 0;
    for(let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipOrbiterActionQueue.length; ++iShip)
      solarSystem.ShipState.SpaceshipManager.ShipOrbiterActionQueue[iShip].length = 0;
    const targetMetrics = solarSystem.DrawCache.RenderTargetMetrics;
    let secondsToProcess = Math.min(actualSecondsLastFrame, .15) * solarSystem.CustomTimeScale;
    for(let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
      const shipParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShip];
      const iBody = solarSystem.ShipState.Engine.GetRigidBody(solarSystem.ShipState.ShipCoreEntity[iShip]);
      solarSystem.ShipState.Engine.Integrator.SetActive(iBody, true);
      solarSystem.ShipState.Engine.Integrator.Flags[iBody].UpdatedTransform = false;
      for(let iPart = 0; iPart < shipParts.length; ++iPart) {
        const shipPart = solarSystem.ShipState.SpaceshipManager.Orbiters[shipParts[iPart]];
        const shots = solarSystem.ShipState.WeaponManager.Shots[shipPart.Weapon];
        for(let iShot = 0; iShot < shots.Particles.Position.length; ++iShot)
          shots.PositionDraw[iShot].Set(shots.Particles.Position[iShot]);
        const partBody = solarSystem.ShipState.Engine.GetRigidBody(solarSystem.ShipState.ShipPartEntity[shipParts[iPart]]);
        solarSystem.ShipState.Engine.Integrator.SetActive(partBody, true);
        solarSystem.ShipState.Engine.Integrator.Flags[partBody].UpdatedTransform = false;
      }
    }
    decoUpdate(solarSystem.DecoState, secondsToProcess, solarSystem.PlayState.BackgroundSpeed.Current, targetMetrics);
    processInput(solarSystem, secondsToProcess, input);
    solarSystem.PlayState.GlobalState.UserTime.Played += actualSecondsLastFrame;
    solarSystem.PlayState.TimeRealStage += actualSecondsLastFrame;
    while(secondsToProcess > 0) {
      const secondsLastFrameUnscaled = Math.min(UPDATE_STEP_TIME, secondsToProcess);
      const secondsLastFrameSimulated = solarSystem.PlayState.SimulatedTime.Update(secondsLastFrameUnscaled, solarSystem.PlayState.Fasting);
      solarSystem.PlayState.TimeStage += secondsLastFrameSimulated;
      solarSystem.PlayState.BackgroundSpeed.Update(secondsLastFrameSimulated);
      solarSystem.ShipState.Engine.Integrator.Integrate(secondsLastFrameSimulated);
      let playing = shipsUpdate(solarSystem, secondsLastFrameSimulated);
      if(!playing) {
        for(let iExplosion = 0; iExplosion < solarSystem.DecoState.Explosions.length; ++iExplosion)
          if(solarSystem.DecoState.Explosions[iExplosion].Slices.length) {
            playing = true;
            break;
          }
        if(!playing) {
          stageSetup(solarSystem);
          break;
        }
      }
      for(let iEntity = 0; iEntity < solarSystem.ShipState.Engine.Entities.size(); ++iEntity) {
        const entity = solarSystem.ShipState.Engine.Entities.Entities[iEntity];
        if(llcEngineDirect.EID_INVALID === entity.Parent)
          llcEngineDirect.updateEntityTransforms(iEntity, entity, solarSystem.ShipState.Engine.Entities, solarSystem.ShipState.Engine.Integrator, solarSystem.ShipState.Engine.Scene.RenderNodes);
      }
      secondsToProcess -= secondsLastFrameUnscaled;
    }
    solarSystem.DecoState.AnimationTime = solarSystem.PlayState.SimulatedTime.Seconds;
    solarSystem.ShipState.Scene.Global.LightVector.Normalize();
    const matrixProjection = solarSystem.ShipState.Scene.Global.MatrixProjection;
    matrixProjection.FieldOfView(math_pi * .25, targetMetrics.x / targetMetrics.y, .1, 5000);
    const matrixViewport = new m4f32();
    matrixViewport.ViewportLH(targetMetrics);
    matrixProjection.MultiplyInPlace(matrixViewport);
    return 0;
  };

  return {UPDATE_STEP_TIME, applyDamage, intersectRaySphere, collisionDetect, handleCollisionPoint, updateShots, updateDistancesToTargets, updateShipOrbiter, shipsUpdate, processInput, solarSystemUpdate};
})();
