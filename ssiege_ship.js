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
    return ring;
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

  function createCrane(engine) {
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

      const bar = engine.CreateCylinder({Radius: [armRadius, armRadius], Height: armLength}, "Ship Crane Bar" + label);
      engine.SetOrientation(bar, quarterX);
      engine.SetPosition(bar, [0, wheelRadius * .5, 0]);
      engine.SetParent(bar, wheel);
      const grip = createRing(engine, "Ship Crane Grip" + label, gripMin, gripMax, gripHeight, [0, ringSpin, -spin]);
      engine.SetPosition(grip, [gripMax, armLength, side * corner]);
      engine.SetParent(grip, bar);
    }
    return crane;
  }

  function create(engine, cameraPosition) {
    const {quat} = llcMath;
    const core = engine.CreateSphere({Radius: coreRadius}, "Ship Core");
    engine.SetRotation(core, [0, 0, spin]);
    const ring = createRing(engine, "Ship Ring", ringMin, ringMax, ringHeight, [0, ringSpin, 0]);
    const cranes = [], radius = (ringMin + ringMax) / 2;
    for(let i = 0; i < 6; ++i) {
      const crane = createCrane(engine), angle = Math.PI * 2 * i / 6;
      engine.SetPosition(crane, [radius * Math.cos(angle), 0, radius * Math.sin(angle)]);
      engine.SetOrientation(crane, quat.setAxisAngle(quat.create(), [0, 1, 0], -angle));
      engine.SetParent(crane, core);
      cranes.push(crane);
    }
    if(cameraPosition) engine.SetPosition(core, [cameraPosition[0] * .95 - .005, cameraPosition[1] * .95, cameraPosition[2] * .95]);
    const x = quat.setAxisAngle(quat.create(), [1, 0, 0], Math.PI / 4);
    const y = quat.setAxisAngle(quat.create(), [0, 1, 0], .25);
    const z = quat.setAxisAngle(quat.create(), [0, 0, 1], Math.PI / 2);
    engine.SetOrientation(core, quat.multiply(z, quat.multiply(z, z, y), x));
    engine.SetParent(ring, core);
    return {Core: core, Ring: ring, Cranes: cranes};
  }
  return {create};
})();
