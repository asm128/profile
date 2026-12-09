"use strict";

// Direct JavaScript translation of the ship construction in ssiege_game.cpp.
const ssiegeDirect = (() => {
  const {math_pi, math_pi_2, math_2pi, f32, n3f32} = galaxyHellState;
  const {quatf32} = galaxyHellPhysics;

  const DEFAULT_ARM_COUNT = 6;
  const SCALE_SHIP = f32(.001);
  const SHIP_CORE_RADIUS = f32(SCALE_SHIP * f32(.5));
  const SHIP_RING_HEIGHT = f32(SHIP_CORE_RADIUS * 2);
  const SHIP_RING_RADIUS_MAX = f32(SHIP_CORE_RADIUS * 10);
  const SHIP_RING_RADIUS = Object.freeze({Min: f32(SHIP_RING_RADIUS_MAX - SHIP_CORE_RADIUS), Max: SHIP_RING_RADIUS_MAX});
  const SHIP_RING_BORDER = f32(SHIP_RING_RADIUS.Max - SHIP_RING_RADIUS.Min);
  const SHIP_RING_THICKNESS = f32(Math.max(SHIP_RING_HEIGHT, SHIP_RING_BORDER));
  const SHIP_CRANE_BOX = f32(SHIP_RING_THICKNESS + f32(SHIP_RING_THICKNESS * f32(.5)));
  const SHIP_CRANE_BOX_HALF = f32(SHIP_CRANE_BOX * f32(.5));
  const SHIP_CRANE_IRON = f32(SHIP_CRANE_BOX_HALF * f32(.125));
  const SHIP_CRANE_IRON_HALF = f32(SHIP_CRANE_IRON * f32(.5));
  const SHIP_CRANE_WHEEL_RADIUS = f32(SHIP_CRANE_BOX_HALF * f32(.5));
  const SHIP_CRANE_WHEEL_HEIGHT = f32(SHIP_CRANE_BOX_HALF * f32(.5));
  const SHIP_ARM_RADIUS = f32(SHIP_CORE_RADIUS * f32(.125));
  const SHIP_ARM_LENGTH = SHIP_RING_RADIUS_MAX;
  const SHIP_GRIP_HEIGHT = f32(SHIP_CORE_RADIUS * 5);
  const SHIP_GRIP_RADIUS_MAX = f32(SHIP_CORE_RADIUS * 3);
  const SHIP_GRIP_RADIUS = Object.freeze({Min: f32(SHIP_GRIP_RADIUS_MAX - f32(SHIP_CORE_RADIUS * f32(.125))), Max: SHIP_GRIP_RADIUS_MAX});

  const names = Object.freeze({
    ShipCore: Uint8Array.of(83,104,105,112,32,67,111,114,101),
    ShipRing: Uint8Array.of(83,104,105,112,32,82,105,110,103),
    EnergyDisc: Uint8Array.of(69,110,101,114,103,121,32,68,105,115,99),
    CraneBase: Uint8Array.of(67,114,97,110,101,32,66,97,115,101),
    CraneBaseIron: Uint8Array.of(67,114,97,110,101,32,66,97,115,101,32,73,114,111,110),
    CraneBar: Uint8Array.of(67,114,97,110,101,32,66,97,114),
    CraneWheel: Uint8Array.of(67,114,97,110,101,32,87,104,101,101,108),
    CraneGrip: Uint8Array.of(67,114,97,110,101,32,71,114,105,112),
    ShipCrane: Uint8Array.of(83,104,105,112,32,67,114,97,110,101),
    ShipCraneWheelRight: Uint8Array.of(83,104,105,112,32,67,114,97,110,101,32,87,104,101,101,108,32,82,105,103,104,116,63),
    ShipCraneBarRight: Uint8Array.of(83,104,105,112,32,67,114,97,110,101,32,66,97,114,32,82,105,103,104,116,63),
    ShipCraneGripRight: Uint8Array.of(83,104,105,112,32,67,114,97,110,101,32,71,114,105,112,32,82,105,103,104,116,63),
  });

  const createShipCore = engine => {
    const iShip = engine.CreateSphere({Radius: SHIP_CORE_RADIUS}, names.ShipCore);
    if(iShip < 0) return iShip;
    engine.SetRotation(iShip, new n3f32(0, 0, f32(math_pi_2 * .15)));
    return iShip;
  };

  const createShipRing = (engine, entityName = names.ShipRing) => {
    const ring = {
      Origin: new n3f32(0, f32(SHIP_RING_HEIGHT * f32(.5)), 0),
      Height: SHIP_RING_HEIGHT,
      RadiusYMin: {Min: SHIP_RING_RADIUS.Min, Max: SHIP_RING_RADIUS.Max},
      RadiusYMax: {Min: SHIP_RING_RADIUS.Min, Max: SHIP_RING_RADIUS.Max},
      CellCount: {x: 32, y: 1},
    };
    const iShipRing = engine.CreateTube(ring, entityName);
    if(iShipRing < 0) return iShipRing;
    const iRingEnergy = engine.CreateDisc({Radius: SHIP_RING_RADIUS.Min, Slices: 32}, names.EnergyDisc);
    if(iRingEnergy < 0) return iRingEnergy;
    engine.SetColorDiffuse(iRingEnergy, {r: f32(.2), g: f32(.5), b: f32(1), a: f32(.25)});
    engine.Entities.SetParent(iRingEnergy, iShipRing);
    engine.SetRotation(iShipRing, new n3f32(0, f32(math_pi * .25), 0));
    return iShipRing;
  };

  const createShipCraneBox = engine => {
    const halfSizes = n3f32.from(SHIP_CRANE_BOX_HALF);
    const iArmRoot = engine.CreateBox({HalfSizes: halfSizes, Origin: n3f32.copy(halfSizes)}, names.CraneBase);
    if(iArmRoot < 0) return iArmRoot;
    engine.SetColorDiffuse(iArmRoot, {r: f32(1), g: f32(1), b: f32(1), a: f32(.25)});
    for(let iAxis = 0; iAxis < 3; ++iAxis) {
      for(let iIron = 0; iIron < 4; ++iIron) {
        const iRow = Math.trunc(iIron / 2), iCol = iIron % 2;
        const ironHalfSizes = n3f32.from(SHIP_CRANE_IRON_HALF);
        if(iAxis === 0) ironHalfSizes.x = SHIP_CRANE_BOX_HALF;
        else if(iAxis === 1) ironHalfSizes.y = SHIP_CRANE_BOX_HALF;
        else ironHalfSizes.z = SHIP_CRANE_BOX_HALF;
        const iArmBaseBorder = engine.CreateBox({HalfSizes: ironHalfSizes, Origin: n3f32.copy(ironHalfSizes)}, names.CraneBaseIron);
        if(iArmBaseBorder < 0) return iArmBaseBorder;
        const position = new n3f32();
        const offset = f32(SHIP_CRANE_BOX_HALF - SHIP_CRANE_IRON_HALF);
        const rowAxis = (iAxis + 1) % 3, columnAxis = (iAxis + 2) % 3;
        const rowValue = f32(offset * (iRow ? 1 : -1)), columnValue = f32(offset * (iCol ? 1 : -1));
        if(rowAxis === 0) position.x = rowValue; else if(rowAxis === 1) position.y = rowValue; else position.z = rowValue;
        if(columnAxis === 0) position.x = columnValue; else if(columnAxis === 1) position.y = columnValue; else position.z = columnValue;
        engine.SetPosition(iArmBaseBorder, position);
        const parentResult = engine.Entities.SetParent(iArmBaseBorder, iArmRoot);
        if(parentResult < 0) return parentResult;
      }
    }
    return iArmRoot;
  };

  const createShipCraneBar = (engine, entityName = names.CraneBar) => {
    const iBar = engine.CreateCylinder({Radius: {Min: SHIP_ARM_RADIUS, Max: SHIP_ARM_RADIUS}, Height: SHIP_ARM_LENGTH}, entityName);
    if(iBar < 0) return iBar;
    engine.SetOrientation(iBar, new quatf32(1, 0, 0, 1).Normalize());
    engine.SetPosition(iBar, new n3f32(0, f32(SHIP_CRANE_WHEEL_RADIUS * f32(.5)), 0));
    return iBar;
  };

  const createShipCraneWheel = (engine, entityName = names.CraneWheel) => {
    const iWheel = engine.CreateCylinder({Radius: {Min: SHIP_CRANE_WHEEL_RADIUS, Max: SHIP_CRANE_WHEEL_RADIUS}, Height: SHIP_CRANE_WHEEL_HEIGHT}, entityName);
    if(iWheel < 0) return iWheel;
    engine.SetOrientation(iWheel, new quatf32(1, 0, 0, 1).Normalize());
    return iWheel;
  };

  const createShipCraneGrip = (engine, entityName = names.CraneGrip) => {
    const ring = {
      Origin: new n3f32(0, f32(SHIP_GRIP_HEIGHT * f32(.5)), 0),
      Height: SHIP_GRIP_HEIGHT,
      RadiusYMin: {Min: SHIP_GRIP_RADIUS.Min, Max: SHIP_GRIP_RADIUS.Max},
      RadiusYMax: {Min: SHIP_GRIP_RADIUS.Min, Max: SHIP_GRIP_RADIUS.Max},
      CellCount: {x: 32, y: 1},
    };
    const iShipRing = engine.CreateTube(ring, entityName);
    if(iShipRing < 0) return iShipRing;
    const iRingEnergy = engine.CreateDisc({Radius: SHIP_RING_RADIUS.Min, Slices: 32}, names.EnergyDisc);
    if(iRingEnergy < 0) return iRingEnergy;
    engine.SetColorDiffuse(iRingEnergy, {r: f32(.2), g: f32(.5), b: f32(1), a: f32(.25)});
    engine.Entities.SetParent(iRingEnergy, iShipRing);
    engine.SetRotation(iShipRing, new n3f32(0, f32(math_pi * .25), f32(-f32(math_pi_2 * f32(.15)))));
    return iShipRing;
  };

  const createShipCrane = engine => {
    const iCrane = engine.CreateSphere({Radius: SHIP_CORE_RADIUS}, names.ShipCrane);
    if(iCrane < 0) return iCrane;
    engine.SetColorDiffuse(iCrane, {r: f32(.25), g: f32(1), b: f32(1), a: f32(.5)});
    const iBox = createShipCraneBox(engine);
    if(iBox < 0) return iBox;
    let parentResult = engine.Entities.SetParent(iBox, iCrane);
    if(parentResult < 0) return parentResult;
    const offsetCorner = f32(SHIP_CRANE_BOX_HALF + SHIP_CRANE_IRON_HALF);
    for(let iArm = 0; iArm < 2; ++iArm) {
      const isLeft = (1 + iArm) % 2;
      if(isLeft) continue;
      const iWheel = createShipCraneWheel(engine, names.ShipCraneWheelRight);
      if(iWheel < 0) return iWheel;
      engine.SetPosition(iWheel, new n3f32(offsetCorner, -SHIP_CRANE_BOX_HALF, offsetCorner));
      engine.SetRotation(iWheel, new n3f32(0, 0, f32(math_pi_2 * .15)));
      parentResult = engine.Entities.SetParent(iWheel, iCrane);
      if(parentResult < 0) return parentResult;
      const iBar = createShipCraneBar(engine, names.ShipCraneBarRight);
      if(iBar < 0) return iBar;
      parentResult = engine.Entities.SetParent(iBar, iWheel);
      if(parentResult < 0) return parentResult;
      const iGrip = createShipCraneGrip(engine, names.ShipCraneGripRight);
      if(iGrip < 0) return iGrip;
      engine.SetPosition(iGrip, new n3f32(SHIP_GRIP_RADIUS_MAX, SHIP_ARM_LENGTH, offsetCorner));
      parentResult = engine.Entities.SetParent(iGrip, iBar);
      if(parentResult < 0) return parentResult;
    }
    return iCrane;
  };

  const shipCreate = world => {
    world.ShipCore = createShipCore(world.Engine);
    if(world.ShipCore < 0) return world.ShipCore;
    world.ShipRing = createShipRing(world.Engine);
    if(world.ShipRing < 0) return world.ShipRing;
    for(let iArm = 0; iArm < DEFAULT_ARM_COUNT; ++iArm) {
      const iArmRoot = createShipCrane(world.Engine);
      if(iArmRoot < 0) return iArmRoot;
      const position = new n3f32(f32((SHIP_RING_RADIUS.Min + SHIP_RING_RADIUS.Max) * f32(.5)), 0, 0);
      const angle = f32(f32(f32(math_2pi) * f32(f32(1) / DEFAULT_ARM_COUNT)) * iArm);
      position.RotateY(angle);
      world.Engine.SetOrientation(iArmRoot, new quatf32().MakeFromEuler(0, -angle, 0).Normalize());
      world.Engine.SetPosition(iArmRoot, position);
      const parentResult = world.Engine.Entities.SetParent(iArmRoot, world.ShipCore);
      if(parentResult < 0) return parentResult;
    }
    world.Engine.SetPosition(world.ShipCore, world.Camera.Position.Scaled(f32(.95)).Add(new n3f32(f32(-.005), 0, 0)));
    world.Engine.SetOrientation(world.ShipCore, new quatf32().MakeFromEuler(f32(math_pi_2 * .5), f32(.25), f32(math_pi_2)));
    const parentResult = world.Engine.Entities.SetParent(world.ShipRing, world.ShipCore);
    return parentResult < 0 ? parentResult : 0;
  };

  return Object.freeze({
    DEFAULT_ARM_COUNT, SCALE_SHIP, SHIP_CORE_RADIUS, SHIP_RING_HEIGHT, SHIP_RING_RADIUS_MAX, SHIP_RING_RADIUS,
    SHIP_RING_BORDER, SHIP_RING_THICKNESS, SHIP_CRANE_BOX, SHIP_CRANE_BOX_HALF, SHIP_CRANE_IRON,
    SHIP_CRANE_IRON_HALF, SHIP_CRANE_WHEEL_RADIUS, SHIP_CRANE_WHEEL_HEIGHT, SHIP_ARM_RADIUS, SHIP_ARM_LENGTH,
    SHIP_GRIP_HEIGHT, SHIP_GRIP_RADIUS_MAX, SHIP_GRIP_RADIUS,
    createShipCore, createShipRing, createShipCraneBox, createShipCraneBar, createShipCraneWheel,
    createShipCraneGrip, createShipCrane, shipCreate,
  });
})();
