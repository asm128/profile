"use strict";

// SSiege's shipCreate, createShipRing and crane assembly from ssiege_game.cpp.
const ssiegeShip = (() => {
  const coreRadius = .001 * .5, ringHeight = 2 * coreRadius, ringMax = 10 * coreRadius;
  const ringMin = ringMax - coreRadius, thickness = Math.max(ringHeight, ringMax - ringMin);
  const boxHalf = .75 * thickness, ironHalf = boxHalf * .125 * .5, corner = boxHalf + ironHalf;
  const wheelRadius = boxHalf * .5, armRadius = coreRadius * .125, armLength = ringMax;
  const gripHeight = coreRadius * 5, gripMax = coreRadius * 3, gripMin = gripMax - armRadius;
  const spin = Math.PI * .5 * .15, ringSpin = Math.PI * .25;
  const jointLimit = Math.PI / 6, jointTargetLimit = jointLimit - .01, wheelCenter = Math.PI / 2;
  const quarterX = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  const inverseQuarterX = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  const wheelRest = llcMath.quat.multiply(llcMath.quat.create(),
    llcMath.quat.setAxisAngle(llcMath.quat.create(), [0, 0, 1], wheelCenter), quarterX);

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

  function createCrane(engine, grips) {
    const crane = engine.CreateSphere({Radius: coreRadius}, "Ship Crane");
    engine.SetColorDiffuse(crane, [.25, 1, 1, .5]);
    engine.SetParent(createBox(engine), crane);
    for(const side of [-1, 1]) {
      if(side < 0) continue;
      const label = side < 0 ? " Left" : " Right";
      const wheel = engine.CreateCylinder({Radius: [wheelRadius, wheelRadius], Height: wheelRadius}, "Ship Crane Wheel" + label);
      engine.SetOrientation(wheel, wheelRest);
      engine.SetPosition(wheel, [corner, -boxHalf, side * corner]);
      engine.SetParent(wheel, crane);

      const bar = engine.CreateCylinder({Radius: [armRadius, armRadius], Height: armLength}, "Ship Crane Bar" + label);
      engine.SetOrientation(bar, quarterX);
      engine.SetPosition(bar, [0, wheelRadius * .5, 0]);
      engine.SetParent(bar, wheel);
      const {ring: grip} = createRing(engine, "Ship Crane Grip" + label, gripMin, gripMax, gripHeight, [0, ringSpin, -spin]);
      engine.SetPosition(grip, [gripMax, armLength, side * corner]);
      engine.SetParent(grip, bar);
      grips.push(grip);
    }
    return crane;
  }

  function create(engine, cameraPosition) {
    const {quat} = llcMath;
    const core = engine.CreateSphere({Radius: coreRadius}, "Ship Core");
    engine.SetRotation(core, [0, 0, spin]);
    const {ring, disc} = createRing(engine, "Ship Ring", ringMin, ringMax, ringHeight, [0, ringSpin, 0]);
    const cranes = [], grips = [], radius = (ringMin + ringMax) / 2;
    for(let i = 0; i < 6; ++i) {
      const pair = [], crane = createCrane(engine, pair), angle = Math.PI * 2 * i / 6;
      engine.SetPosition(crane, [radius * Math.cos(angle), 0, radius * Math.sin(angle)]);
      engine.SetOrientation(crane, quat.setAxisAngle(quat.create(), [0, 1, 0], -angle));
      engine.SetParent(crane, core);
      cranes.push(crane);
      grips.push(pair);
    }
    if(cameraPosition) engine.SetPosition(core, [cameraPosition[0] * .95 - .005, cameraPosition[1] * .95, cameraPosition[2] * .95]);
    const x = quat.setAxisAngle(quat.create(), [1, 0, 0], Math.PI / 4);
    const y = quat.setAxisAngle(quat.create(), [0, 1, 0], .25);
    const z = quat.setAxisAngle(quat.create(), [0, 0, 1], Math.PI / 2);
    engine.SetOrientation(core, quat.multiply(z, quat.multiply(z, z, y), x));
    engine.SetParent(ring, core);
    return {Core: core, Ring: ring, RingDisc: disc, Cranes: cranes, Grips: grips};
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
    const entities = engine.Entities.Entities, wheel = entities[entities[grip].Parent].Parent;
    const local = directionInParent(engine, wheel, direction, llcMath.n3.create());
    const length = llcMath.n3.length(local);
    if(!length) return 0;
    const angle = Math.atan2(local[0], -local[1]);
    const outward = Math.atan2(Math.sin(angle - wheelCenter), Math.cos(angle - wheelCenter));
    return Math.abs(outward) <= 2 * jointTargetLimit ? Math.hypot(local[0], local[1]) / length : 0;
  }

  function alignGrips(engine, grips, direction, folded = false) {
    const {n3, quat} = llcMath, entities = engine.Entities.Entities, centers = engine.Integrator.Centers;
    const current = n3.create(), target = n3.create(), relative = quat.create();
    for(const grip of grips) {
      const wheel = entities[entities[grip].Parent].Parent;
      const wheelOrientation = centers[entities[wheel].RigidBody].Orientation;
      quat.multiply(relative, wheelOrientation, inverseQuarterX);
      const wheelAngle = Math.atan2(Math.sin(2 * Math.atan2(relative[2], relative[3])), Math.cos(2 * Math.atan2(relative[2], relative[3])));
      directionInParent(engine, wheel, direction, target);
      const requestedWheel = Math.atan2(target[0], -target[1]);
      const wheelTarget = folded ? wheelCenter
        : Math.max(wheelCenter - jointTargetLimit, Math.min(wheelCenter + jointTargetLimit, requestedWheel));
      const wheelCorrection = Math.atan2(Math.sin(wheelTarget - wheelAngle), Math.cos(wheelTarget - wheelAngle));
      engine.SetRotation(wheel, [0, 0, Math.max(-2 * ringSpin, Math.min(2 * ringSpin, 2 * wheelCorrection))]);

      const orientation = centers[entities[grip].RigidBody].Orientation;
      directionInParent(engine, grip, direction, target);
      n3.transformQuat(current, [0, 1, 0], orientation);
      const gripAngle = Math.atan2(-current[0], current[1]);
      const requestedGrip = Math.atan2(-target[0], target[1]);
      const foldedCenter = requestedGrip < 0 ? -Math.PI : Math.PI;
      const foldedLimit = 2 * jointTargetLimit;
      const gripTarget = folded
        ? Math.max(foldedCenter - foldedLimit, Math.min(foldedCenter + foldedLimit, requestedGrip))
        : Math.max(-jointTargetLimit, Math.min(jointTargetLimit, requestedGrip));
      const correction = Math.atan2(Math.sin(gripTarget - gripAngle), Math.cos(gripTarget - gripAngle));
      // The original SSiege wheel and grip are counter-rotating same-axis joints. Keep both within
      // their outward crane sector, while retaining the grip ring's roll around its own bore.
      const hingeSpeed = Math.max(-2 * ringSpin, Math.min(2 * ringSpin, 2 * correction));
      engine.SetRotation(grip, [current[0] * ringSpin, current[1] * ringSpin, current[2] * ringSpin + hingeSpeed]);
    }
  }
  return {create, gripCenter, gripDirection, gripReach, alignGrips, gripHeight, gripMin, gripMax};
})();
