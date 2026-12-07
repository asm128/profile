"use strict";

// SSiege's shipCreate, createShipRing and crane assembly from ssiege_game.cpp.
const ssiegeShip = (() => {
  const coreRadius = .001 * .5, ringHeight = 2 * coreRadius, ringMax = 10 * coreRadius;
  const ringMin = ringMax - coreRadius, thickness = Math.max(ringHeight, ringMax - ringMin);
  const boxHalf = .75 * thickness, ironHalf = boxHalf * .125 * .5, corner = boxHalf + ironHalf;
  const wheelRadius = boxHalf * .5, armRadius = coreRadius * .125, armLength = ringMax;
  const gripHeight = coreRadius * 5, gripMax = coreRadius * 3, gripMin = gripMax - armRadius;
  const spin = Math.PI * .5 * .15, ringSpin = Math.PI * .25;
  const quarterX = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];

  function createRing(engine, name, min, max, height, rotation) {
    const ring = engine.CreateTube({Origin: [0, height / 2, 0], CellCount: [32, 1],
      Height: height, RadiusYMin: [min, max], RadiusYMax: [min, max]}, name);
    // SSiege gives grip discs the same radius as the main energy disc.
    const disc = engine.CreateDisc({Radius: ringMin, Slices: 32}, "Energy Disc");
    engine.SetColorDiffuse(disc, [.2, .5, 1, .25]);
    engine.SetParent(disc, ring);
    engine.SetRotation(ring, rotation);
    return {ring, disc};
  }

  function createBox(engine) {
    const half = Array(3).fill(boxHalf);
    const box = engine.CreateBox({Origin: half, HalfSizes: half}, "Crane Base", true);
    engine.SetColorDiffuse(box, [1, 1, 1, .25]);
    for(let axis = 0; axis < 3; ++axis) {
      const sizes = Array(3).fill(ironHalf);
      sizes[axis] = boxHalf;
      for(let i = 0; i < 4; ++i) {
        const iron = engine.CreateBox({Origin: sizes, HalfSizes: sizes}, "Crane Base Iron", true);
        const position = [0, 0, 0], offset = boxHalf - ironHalf;
        position[(axis + 1) % 3] = i >= 2 ? offset : -offset;
        position[(axis + 2) % 3] = i % 2 ? offset : -offset;
        engine.SetPosition(iron, position);
        engine.SetParent(iron, box);
      }
    }
    return box;
  }

  function createCrane(engine, grips, arms) {
    const crane = engine.CreateSphere({Radius: coreRadius}, "Ship Crane");
    engine.SetColorDiffuse(crane, [.25, 1, 1, .5]);
    engine.SetParent(createBox(engine), crane);
    for(const side of [-1, 1]) {
      const label = side < 0 ? " Left" : " Right";
      const wheel = engine.CreateCylinder({Radius: [wheelRadius, wheelRadius], Height: wheelRadius}, "Ship Crane Wheel" + label);
      engine.SetOrientation(wheel, quarterX);
      engine.SetPosition(wheel, [corner, -boxHalf, side * corner]);
      engine.SetRotation(wheel, [0, 0, spin]);
      engine.SetParent(wheel, crane);

      const length = arms ? armLength / 2 : armLength;
      const link = {Radius: [armRadius, armRadius], Height: length};
      const bar = engine.CreateCylinder(link, "Ship Crane Bar" + label);
      engine.SetOrientation(bar, arms ? [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] : quarterX);
      engine.SetPosition(bar, [0, wheelRadius * .5, 0]);
      engine.SetParent(bar, wheel);
      const {ring: grip} = createRing(engine, "Ship Crane Grip" + label, gripMin, gripMax, gripHeight, [0, ringSpin, -spin]);
      if(arms) {
        const elbow = engine.CreateCylinder(link, "Ship Crane Forearm" + label);
        engine.SetPosition(elbow, [0, length, 0]);
        engine.SetParent(elbow, bar);
        engine.SetPosition(grip, [0, length, side * gripMax]);
        engine.SetParent(grip, elbow);
        engine.SetRotation(wheel, [0, 0, 0]);
        engine.SetRotation(grip, [0, 0, 0]);
        arms.push({wheel, elbow, grip});
      } else {
        engine.SetPosition(grip, [gripMax, armLength, side * corner]);
        engine.SetParent(grip, bar);
      }
      grips.push(grip);
    }
    return crane;
  }

  function create(engine, cameraPosition, articulated = false) {
    const {quat} = llcMath;
    const core = engine.CreateSphere({Radius: coreRadius}, "Ship Core");
    engine.SetRotation(core, [0, 0, spin]);
    const {ring, disc} = createRing(engine, "Ship Ring", ringMin, ringMax, ringHeight, [0, ringSpin, 0]);
    const cranes = [], grips = [], arms = [], radius = (ringMin + ringMax) / 2;
    for(let i = 0; i < 6; ++i) {
      const pair = [], links = [], crane = createCrane(engine, pair, articulated ? links : null), angle = Math.PI * 2 * i / 6;
      engine.SetPosition(crane, [radius * Math.cos(angle), 0, radius * Math.sin(angle)]);
      engine.SetOrientation(crane, quat.setAxisAngle(quat.create(), [0, 1, 0], -angle));
      engine.SetParent(crane, core);
      cranes.push(crane);
      grips.push(pair);
      arms.push(links);
    }
    if(cameraPosition) engine.SetPosition(core, [cameraPosition[0] * .95 - .005, cameraPosition[1] * .95, cameraPosition[2] * .95]);
    const x = quat.setAxisAngle(quat.create(), [1, 0, 0], Math.PI / 4);
    const y = quat.setAxisAngle(quat.create(), [0, 1, 0], .25);
    const z = quat.setAxisAngle(quat.create(), [0, 0, 1], Math.PI / 2);
    engine.SetOrientation(core, quat.multiply(z, quat.multiply(z, z, y), x));
    engine.SetParent(ring, core);
    return {Core: core, Ring: ring, RingDisc: disc, Cranes: cranes, Grips: grips, Arms: arms};
  }

  function poseArms(engine, part, slot, fold) {
    const {quat} = llcMath, centers = engine.Integrator.Centers;
    const core = centers[engine.GetRigidBody(part.Orbit)].Orientation;
    const crane = centers[engine.GetRigidBody(part.Entity)].Orientation;
    const mount = quat.multiply(quat.create(), core, crane);
    quat.set(mount, -mount[0], -mount[1], -mount[2], mount[3]);
    const lane = 2 * Math.atan2(core[1], core[3]) - slot * Math.PI / 3;
    const yaw = quat.setAxisAngle(quat.create(), [0, 1, 0], lane);
    const upper = fold * Math.PI * .70, lower = fold * Math.PI * .22;
    const pitch = quat.setAxisAngle(quat.create(), [0, 0, 1], -upper);
    const wheel = quat.multiply(mount, mount, yaw);
    quat.multiply(wheel, quat.multiply(wheel, wheel, pitch), quarterX);
    const elbow = quat.setAxisAngle(quat.create(), [0, 0, 1], upper - lower);
    part.Arms.forEach(arm => {
      engine.SetOrientation(arm.wheel, wheel);
      engine.SetOrientation(arm.elbow, elbow);
    });
  }

  function gripCenter(engine, grip, out) {
    const {n3} = llcMath, entities = engine.Entities.Entities;
    // createRing subtracts half the tube height, so its geometric center is the joint origin.
    n3.set(out, 0, 0, 0);
    for(let id = grip; id !== gpkEngine.EID_INVALID; id = entities[id].Parent)
      n3.transformMat4(out, out, engine.Integrator.GetTransform(entities[id].RigidBody));
    return out;
  }

  function worldRotation(engine, entity, out) {
    const {quat} = llcMath, entities = engine.Entities.Entities, centers = engine.Integrator.Centers;
    quat.copy(out, centers[entities[entity].RigidBody].Orientation);
    for(let id = entities[entity].Parent; id !== gpkEngine.EID_INVALID; id = entities[id].Parent)
      quat.multiply(out, centers[entities[id].RigidBody].Orientation, out);
    return quat.normalize(out, out);
  }

  function directionInParent(engine, grip, direction, out) {
    const {n3, quat} = llcMath, parent = engine.Entities.Entities[grip].Parent;
    const inverse = worldRotation(engine, parent, quat.create());
    quat.set(inverse, -inverse[0], -inverse[1], -inverse[2], inverse[3]);
    return n3.transformQuat(out, direction, inverse);
  }

  function gripDirection(engine, grip, out) {
    const {n3, quat} = llcMath;
    return n3.transformQuat(out, [0, 1, 0], worldRotation(engine, grip, quat.create()));
  }

  function gripReach(engine, grip, direction) {
    const local = directionInParent(engine, grip, direction, llcMath.n3.create());
    const length = llcMath.n3.length(local);
    return length ? Math.hypot(local[0], local[1]) / length : 0;
  }

  function alignGrips(engine, grips, direction, blend = 1) {
    const {n3, quat} = llcMath, entities = engine.Entities.Entities, centers = engine.Integrator.Centers;
    const rotation = quat.create(), local = n3.create();
    for(const grip of grips) {
      const orientation = centers[entities[grip].RigidBody].Orientation;
      quat.copy(rotation, orientation);
      for(let id = entities[grip].Parent; id !== gpkEngine.EID_INVALID; id = entities[id].Parent)
        quat.multiply(rotation, centers[entities[id].RigidBody].Orientation, rotation);
      quat.set(rotation, -rotation[0], -rotation[1], -rotation[2], rotation[3]);
      n3.transformQuat(local, direction, quat.normalize(rotation, rotation));
      const radial = Math.hypot(local[0], local[2]);
      if(radial > 1e-7) {
        const angle = Math.atan2(radial, local[1]);
        quat.setAxisAngle(rotation, n3.set(local, local[2] / radial, 0, -local[0] / radial), angle);
      } else if(local[1] < 0) quat.set(rotation, 1, 0, 0, 0);
      else continue;
      quat.multiply(rotation, orientation, rotation);
      quat.normalize(rotation, rotation);
      const sign = orientation[0] * rotation[0] + orientation[1] * rotation[1]
        + orientation[2] * rotation[2] + orientation[3] * rotation[3] < 0 ? -1 : 1;
      quat.set(rotation,
        orientation[0] + (sign * rotation[0] - orientation[0]) * blend,
        orientation[1] + (sign * rotation[1] - orientation[1]) * blend,
        orientation[2] + (sign * rotation[2] - orientation[2]) * blend,
        orientation[3] + (sign * rotation[3] - orientation[3]) * blend);
      engine.SetOrientation(grip, quat.normalize(rotation, rotation));
    }
  }
  return {create, gripCenter, gripDirection, gripReach, directionInParent, alignGrips, poseArms, gripHeight, gripMin, gripMax, ringSpin};
})();
