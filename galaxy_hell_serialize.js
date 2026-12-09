"use strict";

// Direct JavaScript translation of the LLC byte serialization used by Galaxy Hell:
// llc_packed_int.h, llc_view_serialize.h, llc_apod_serialize.h,
// llc_game.h, llc_game_stage.h and llc_galaxy_hell.h.
const galaxyHellSerialize = (() => {
  const PACKED_U32_MAX = 0x3FFFFFFF;
  const SIZE_SPLAYSTATE = 107;
  const SIZE_SSPACESHIP_ORBITER = 17;
  const SIZE_SSPACESHIP_SCORE = 68;
  const SIZE_SSPACESHIP_CORE = 28;
  const SIZE_SWEAPON_TRIGGER = 21;
  const SIZE_SWEAPON_SHOT = 24;
  const SIZE_SWEAPON = 46;
  const SIZE_SSHIP_SCENE_GLOBAL = 224;

  const uintTailWidth = value => {
    value >>>= 0;
    return value > 0x3FFFFF ? 3
      : value > 0x3FFF ? 2
        : value > 0x3F ? 1
          : 0;
  };

  const uintTailMultiplier = value => {
    value >>>= 0;
    return value > 0x3FFFFF ? (value >>> 24) & 0xFF
      : value > 0x3FFF ? (value >>> 16) & 0xFF
        : value > 0x3F ? (value >>> 8) & 0xFF
          : value;
  };

  const uintTailBase = value => {
    value >>>= 0;
    return value > 0x3FFFFF ? value & 0xFFFFFF
      : value > 0x3FFF ? value & 0xFFFF
        : value > 0x3F ? value & 0xFF
          : value;
  };

  const savePacked = (output, value) => {
    if(!Number.isInteger(value) || value < 0 || value > PACKED_U32_MAX)
      throw new RangeError("packedu32 value exceeds its representable range.");
    value >>>= 0;
    const tailWidth = uintTailWidth(value);
    const multiplier = uintTailMultiplier(value);
    const tail = uintTailBase(value);
    output.push(((multiplier << 2) | tailWidth) & 0xFF);
    for(let iByte = 0; iByte < tailWidth; ++iByte)
      output.push((tail >>> (iByte * 8)) & 0xFF);
    return 1 + tailWidth;
  };

  const loadPacked = input => {
    if(input.Offset >= input.Data.length)
      throw new RangeError("Invalid packedu32 input.");
    const packedHead = input.Data[input.Offset++];
    const tailWidth = packedHead & 0x03;
    const multiplier = packedHead >>> 2;
    if(input.Offset + tailWidth > input.Data.length)
      throw new RangeError("Invalid packedu32 tail.");
    let tail = 0;
    for(let iByte = 0; iByte < tailWidth; ++iByte)
      tail = (tail | (input.Data[input.Offset++] << (iByte * 8))) >>> 0;
    return (multiplier * (2 ** (tailWidth * 8)) + tail) >>> 0;
  };

  const savePOD = (output, input) => {
    for(let iByte = 0; iByte < input.length; ++iByte)
      output.push(input[iByte]);
    return input.length;
  };

  const loadPOD = (input, byteCount) => {
    if(input.Offset + byteCount > input.Data.length)
      throw new RangeError("Invalid POD input.");
    const output = input.Data.subarray(input.Offset, input.Offset + byteCount);
    input.Offset += byteCount;
    return output;
  };

  const saveView = (output, elementCount, input) => {
    const counterWidth = savePacked(output, elementCount);
    return counterWidth + savePOD(output, input);
  };

  const loadView = (input, elementSize) => {
    const elementCount = loadPacked(input);
    return {ElementCount: elementCount, Data: loadPOD(input, elementCount * elementSize)};
  };

  const saveU0 = (output, value) => {
    output.push(value & 0xFF);
    return 1;
  };
  const saveU1 = (output, value) => {
    value >>>= 0;
    output.push(value & 0xFF, (value >>> 8) & 0xFF);
    return 2;
  };
  const saveU2 = (output, value) => {
    value >>>= 0;
    output.push(value & 0xFF, (value >>> 8) & 0xFF, (value >>> 16) & 0xFF, (value >>> 24) & 0xFF);
    return 4;
  };
  const saveU3 = (output, value) => {
    value = BigInt.asUintN(64, BigInt(value));
    for(let iByte = 0n; iByte < 8n; ++iByte)
      output.push(Number((value >> (iByte * 8n)) & 0xFFn));
    return 8;
  };
  const saveS2 = (output, value) => saveU2(output, value >>> 0);
  const saveF2 = (output, value) => {
    const bytes = new Uint8Array(4);
    new DataView(bytes.buffer).setFloat32(0, value, true);
    return savePOD(output, bytes);
  };
  const saveF3 = (output, value) => {
    const bytes = new Uint8Array(8);
    new DataView(bytes.buffer).setFloat64(0, value, true);
    return savePOD(output, bytes);
  };
  const saveBool = (output, value) => saveU0(output, value ? 1 : 0);

  const loadU0 = input => loadPOD(input, 1)[0];
  const loadU1 = input => {
    const bytes = loadPOD(input, 2);
    return bytes[0] | (bytes[1] << 8);
  };
  const loadU2 = input => {
    const bytes = loadPOD(input, 4);
    return (bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24)) >>> 0;
  };
  const loadU3 = input => {
    const bytes = loadPOD(input, 8);
    let value = 0n;
    for(let iByte = 0; iByte < 8; ++iByte)
      value |= BigInt(bytes[iByte]) << (BigInt(iByte) * 8n);
    return value;
  };
  const loadS2 = input => loadU2(input) | 0;
  const loadF2 = input => {
    const bytes = loadPOD(input, 4);
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getFloat32(0, true);
  };
  const loadF3 = input => {
    const bytes = loadPOD(input, 8);
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getFloat64(0, true);
  };
  const loadBool = input => !!loadU0(input);

  const saveGaugeMaxF2 = (output, gauge) => {
    saveF2(output, gauge.Limit);
    saveF2(output, gauge.Value);
    return 8;
  };

  const loadGaugeMaxF2 = input => ({Limit: loadF2(input), Value: loadF2(input)});

  const saveGaugeMaxS2 = (output, gauge) => {
    saveS2(output, gauge.Limit);
    saveS2(output, gauge.Value);
    return 8;
  };

  const loadGaugeMaxS2 = input => ({Limit: loadS2(input), Value: loadS2(input)});

  const saveSpaceshipOrbiter = (output, orbiter) => {
    const offset = output.length;
    saveU0(output, orbiter.Type);
    saveGaugeMaxS2(output, orbiter.Health);
    saveU2(output, orbiter.Weapon);
    saveU2(output, orbiter.ActiveAction);
    if(output.length - offset !== SIZE_SSPACESHIP_ORBITER)
      throw new RangeError("SSpaceshipOrbiter byte size differs from the packed LLC definition.");
    return SIZE_SSPACESHIP_ORBITER;
  };

  const loadSpaceshipOrbiter = (input, orbiter) => {
    const offset = input.Offset;
    orbiter.Type = loadU0(input);
    orbiter.Health = loadGaugeMaxS2(input);
    orbiter.Weapon = loadU2(input);
    orbiter.ActiveAction = loadU2(input);
    if(input.Offset - offset !== SIZE_SSPACESHIP_ORBITER)
      throw new RangeError("SSpaceshipOrbiter byte size differs from the packed LLC definition.");
    return SIZE_SSPACESHIP_ORBITER;
  };

  const saveSpaceshipScore = (output, score) => {
    const offset = output.length;
    saveU3(output, score.Score);
    saveU3(output, score.Hits);
    saveU3(output, score.Shots);
    saveU3(output, score.Bullets);
    saveU3(output, score.DamageDone);
    saveU3(output, score.DamageReceived);
    saveU3(output, score.HitsSurvived);
    saveU2(output, score.OrbitersLost);
    saveU2(output, score.KilledShips);
    saveU2(output, score.KilledOrbiters);
    if(output.length - offset !== SIZE_SSPACESHIP_SCORE)
      throw new RangeError("SSpaceshipScore byte size differs from the packed LLC definition.");
    return SIZE_SSPACESHIP_SCORE;
  };

  const loadSpaceshipScore = (input, score) => {
    const offset = input.Offset;
    score.Score = loadU3(input);
    score.Hits = loadU3(input);
    score.Shots = loadU3(input);
    score.Bullets = loadU3(input);
    score.DamageDone = loadU3(input);
    score.DamageReceived = loadU3(input);
    score.HitsSurvived = loadU3(input);
    score.OrbitersLost = loadU2(input);
    score.KilledShips = loadU2(input);
    score.KilledOrbiters = loadU2(input);
    if(input.Offset - offset !== SIZE_SSPACESHIP_SCORE)
      throw new RangeError("SSpaceshipScore byte size differs from the packed LLC definition.");
    return SIZE_SSPACESHIP_SCORE;
  };

  const saveSpaceshipCore = (output, core) => {
    const offset = output.length;
    saveS2(output, core.Team);
    saveGaugeMaxF2(output, core.Nitro);
    saveS2(output, core.Health);
    saveU2(output, core.AvailableNitros);
    saveF3(output, core.TimePlayed);
    if(output.length - offset !== SIZE_SSPACESHIP_CORE)
      throw new RangeError("SSpaceshipCore byte size differs from the packed LLC definition.");
    return SIZE_SSPACESHIP_CORE;
  };

  const loadSpaceshipCore = (input, core) => {
    const offset = input.Offset;
    core.Team = loadS2(input);
    core.Nitro = loadGaugeMaxF2(input);
    core.Health = loadS2(input);
    core.AvailableNitros = loadU2(input);
    core.TimePlayed = loadF3(input);
    if(input.Offset - offset !== SIZE_SSPACESHIP_CORE)
      throw new RangeError("SSpaceshipCore byte size differs from the packed LLC definition.");
    return SIZE_SSPACESHIP_CORE;
  };

  const saveWeaponTrigger = (output, trigger) => {
    const offset = output.length;
    saveGaugeMaxF2(output, trigger.Delay);
    saveGaugeMaxF2(output, trigger.Overheat);
    saveF2(output, trigger.OverheatPerShot);
    saveBool(output, trigger.CoolingDown);
    if(output.length - offset !== SIZE_SWEAPON_TRIGGER)
      throw new RangeError("SWeaponTrigger byte size differs from the packed LLC definition.");
    return SIZE_SWEAPON_TRIGGER;
  };

  const loadWeaponTrigger = (input, trigger) => {
    const offset = input.Offset;
    trigger.Delay = loadGaugeMaxF2(input);
    trigger.Overheat = loadGaugeMaxF2(input);
    trigger.OverheatPerShot = loadF2(input);
    trigger.CoolingDown = loadBool(input);
    if(input.Offset - offset !== SIZE_SWEAPON_TRIGGER)
      throw new RangeError("SWeaponTrigger byte size differs from the packed LLC definition.");
    return SIZE_SWEAPON_TRIGGER;
  };

  const saveWeaponShot = (output, shot) => {
    const offset = output.length;
    saveU2(output, shot.Type);
    saveU1(output, shot.DamageType);
    saveU1(output, shot.ParticleCount);
    saveS2(output, shot.Damage);
    saveF2(output, shot.Stability);
    saveF2(output, shot.Lifetime);
    saveF2(output, shot.Speed);
    if(output.length - offset !== SIZE_SWEAPON_SHOT)
      throw new RangeError("SWeaponShot byte size differs from the packed LLC definition.");
    return SIZE_SWEAPON_SHOT;
  };

  const loadWeaponShot = (input, shot) => {
    const offset = input.Offset;
    shot.Type = loadU2(input);
    shot.DamageType = loadU1(input);
    shot.ParticleCount = loadU1(input);
    shot.Damage = loadS2(input);
    shot.Stability = loadF2(input);
    shot.Lifetime = loadF2(input);
    shot.Speed = loadF2(input);
    if(input.Offset - offset !== SIZE_SWEAPON_SHOT)
      throw new RangeError("SWeaponShot byte size differs from the packed LLC definition.");
    return SIZE_SWEAPON_SHOT;
  };

  const saveWeapon = (output, weapon) => {
    const offset = output.length;
    saveU0(output, weapon.Type);
    saveWeaponTrigger(output, weapon.Trigger);
    saveWeaponShot(output, weapon.Shot);
    if(output.length - offset !== SIZE_SWEAPON)
      throw new RangeError("SWeapon byte size differs from the packed LLC definition.");
    return SIZE_SWEAPON;
  };

  const loadWeapon = (input, weapon) => {
    const offset = input.Offset;
    weapon.Type = loadU0(input);
    loadWeaponTrigger(input, weapon.Trigger);
    loadWeaponShot(input, weapon.Shot);
    if(input.Offset - offset !== SIZE_SWEAPON)
      throw new RangeError("SWeapon byte size differs from the packed LLC definition.");
    return SIZE_SWEAPON;
  };

  const saveN3F2 = (output, value) => {
    saveF2(output, value.x);
    saveF2(output, value.y);
    saveF2(output, value.z);
    return 12;
  };

  const loadN3F2 = input => new galaxyHellState.n3f32(loadF2(input), loadF2(input), loadF2(input));

  const saveViewN3F2 = (output, values) => {
    const bytes = [];
    for(let iValue = 0; iValue < values.length; ++iValue)
      saveN3F2(bytes, values[iValue]);
    return saveView(output, values.length, Uint8Array.from(bytes));
  };

  const loadViewN3F2 = input => {
    const view = loadView(input, 12);
    const viewInput = {Data: view.Data, Offset: 0};
    const output = [];
    for(let iValue = 0; iValue < view.ElementCount; ++iValue)
      output.push(loadN3F2(viewInput));
    return output;
  };

  const saveViewF2 = (output, values) => {
    const bytes = [];
    for(let iValue = 0; iValue < values.length; ++iValue)
      saveF2(bytes, values[iValue]);
    return saveView(output, values.length, Uint8Array.from(bytes));
  };

  const loadViewF2 = input => {
    const view = loadView(input, 4);
    const viewInput = {Data: view.Data, Offset: 0};
    const output = [];
    for(let iValue = 0; iValue < view.ElementCount; ++iValue)
      output.push(loadF2(viewInput));
    return output;
  };

  const saveViewU1 = (output, values) => {
    const bytes = [];
    for(let iValue = 0; iValue < values.length; ++iValue)
      saveU1(bytes, values[iValue]);
    return saveView(output, values.length, Uint8Array.from(bytes));
  };

  const loadViewU1 = input => {
    const view = loadView(input, 2);
    const viewInput = {Data: view.Data, Offset: 0};
    const output = [];
    for(let iValue = 0; iValue < view.ElementCount; ++iValue)
      output.push(loadU1(viewInput));
    return output;
  };

  const saveViewU0 = (output, values) => saveView(output, values.length, Uint8Array.from(values, value => value & 0xFF));

  const loadViewU0 = input => Array.from(loadView(input, 1).Data);

  const saveParticles3 = (output, particles) => {
    saveViewN3F2(output, particles.Position);
    saveViewN3F2(output, particles.Direction);
    saveViewF2(output, particles.Speed);
    return 0;
  };

  const loadParticles3 = (input, particles) => {
    particles.Position = loadViewN3F2(input);
    particles.Direction = loadViewN3F2(input);
    particles.Speed = loadViewF2(input);
    return 0;
  };

  const saveShots = (output, shots) => {
    saveParticles3(output, shots.Particles);
    saveViewN3F2(output, shots.PositionDraw);
    saveViewN3F2(output, shots.PositionPrev);
    saveViewF2(output, shots.Brightness);
    saveViewF2(output, shots.Lifetime);
    for(let iParticle = 0; iParticle < shots.Particles.Position.length; ++iParticle)
      saveViewN3F2(output, shots.DistanceToTargets[iParticle]);
    return 0;
  };

  const loadShots = (input, shots) => {
    loadParticles3(input, shots.Particles);
    shots.PositionPrev = loadViewN3F2(input);
    shots.PositionDraw = loadViewN3F2(input);
    shots.Brightness = loadViewF2(input);
    shots.Lifetime = loadViewF2(input);
    shots.DistanceToTargets.length = shots.Particles.Position.length;
    for(let iParticle = 0; iParticle < shots.DistanceToTargets.length; ++iParticle)
      shots.DistanceToTargets[iParticle] = loadViewN3F2(input);
    return 0;
  };

  const saveWeaponManager = (output, manager) => {
    const weaponBytes = [];
    for(let iWeapon = 0; iWeapon < manager.Weapons.length; ++iWeapon)
      saveWeapon(weaponBytes, manager.Weapons[iWeapon]);
    saveView(output, manager.Weapons.length, Uint8Array.from(weaponBytes));
    for(let iWeapon = 0; iWeapon < manager.Weapons.length; ++iWeapon) {
      saveViewN3F2(output, manager.WeaponTargets[iWeapon] || []);
      saveShots(output, manager.Shots[iWeapon]);
    }
    return 0;
  };

  const loadWeaponManager = (input, manager) => {
    const weaponView = loadView(input, SIZE_SWEAPON);
    const weaponInput = {Data: weaponView.Data, Offset: 0};
    manager.Weapons.length = 0;
    manager.Shots.length = weaponView.ElementCount;
    manager.WeaponTargets.length = weaponView.ElementCount;
    for(let iWeapon = 0; iWeapon < weaponView.ElementCount; ++iWeapon) {
      const weapon = new galaxyHellState.SWeapon();
      loadWeapon(weaponInput, weapon);
      manager.Weapons.push(weapon);
      manager.WeaponTargets[iWeapon] = loadViewN3F2(input);
      const shots = new galaxyHellState.SShots();
      loadShots(input, shots);
      manager.Shots[iWeapon] = shots;
    }
    return 0;
  };

  const saveSpaceshipManager = (output, manager) => {
    const scoreBytes = [];
    for(let iScore = 0; iScore < manager.ShipScores.length; ++iScore)
      saveSpaceshipScore(scoreBytes, manager.ShipScores[iScore]);
    saveView(output, manager.ShipScores.length, Uint8Array.from(scoreBytes));
    const coreBytes = [];
    for(let iCore = 0; iCore < manager.ShipCores.length; ++iCore)
      saveSpaceshipCore(coreBytes, manager.ShipCores[iCore]);
    saveView(output, manager.ShipCores.length, Uint8Array.from(coreBytes));
    for(let iCore = 0; iCore < manager.ShipCores.length; ++iCore)
      saveViewU1(output, manager.ShipParts[iCore]);
    const orbiterBytes = [];
    for(let iOrbiter = 0; iOrbiter < manager.Orbiters.length; ++iOrbiter)
      saveSpaceshipOrbiter(orbiterBytes, manager.Orbiters[iOrbiter]);
    saveView(output, manager.Orbiters.length, Uint8Array.from(orbiterBytes));
    for(let iOrbiter = 0; iOrbiter < manager.Orbiters.length; ++iOrbiter)
      saveViewU0(output, manager.ShipOrbiterActionQueue[iOrbiter] || []);
    return 0;
  };

  const loadSpaceshipManager = (input, manager) => {
    const scoreView = loadView(input, SIZE_SSPACESHIP_SCORE);
    const scoreInput = {Data: scoreView.Data, Offset: 0};
    manager.ShipScores.length = 0;
    for(let iScore = 0; iScore < scoreView.ElementCount; ++iScore) {
      const score = new galaxyHellState.SSpaceshipScore();
      loadSpaceshipScore(scoreInput, score);
      manager.ShipScores.push(score);
    }
    const coreView = loadView(input, SIZE_SSPACESHIP_CORE);
    const coreInput = {Data: coreView.Data, Offset: 0};
    manager.ShipCores.length = 0;
    manager.ShipParts.length = coreView.ElementCount;
    for(let iCore = 0; iCore < coreView.ElementCount; ++iCore) {
      const core = new galaxyHellState.SSpaceshipCore();
      loadSpaceshipCore(coreInput, core);
      manager.ShipCores.push(core);
      manager.ShipParts[iCore] = loadViewU1(input);
    }
    const orbiterView = loadView(input, SIZE_SSPACESHIP_ORBITER);
    const orbiterInput = {Data: orbiterView.Data, Offset: 0};
    manager.Orbiters.length = 0;
    manager.ShipOrbiterActionQueue.length = orbiterView.ElementCount;
    for(let iOrbiter = 0; iOrbiter < orbiterView.ElementCount; ++iOrbiter) {
      const orbiter = new galaxyHellState.SSpaceshipOrbiter();
      loadSpaceshipOrbiter(orbiterInput, orbiter);
      manager.Orbiters.push(orbiter);
      manager.ShipOrbiterActionQueue[iOrbiter] = loadViewU0(input);
    }
    return 0;
  };

  const saveShipSceneGlobal = (output, global) => {
    const offset = output.length;
    for(let iValue = 0; iValue < 16; ++iValue)
      saveF2(output, global.MatrixProjection.m[iValue]);
    saveN3F2(output, global.LightVector);
    saveS2(output, global.CameraMode);
    for(let iCamera = 0; iCamera < 6; ++iCamera) {
      saveN3F2(output, global.Camera[iCamera].Position);
      saveN3F2(output, global.Camera[iCamera].Target);
    }
    if(output.length - offset !== SIZE_SSHIP_SCENE_GLOBAL)
      throw new RangeError("SShipSceneGlobal byte size differs from the packed LLC definition.");
    return SIZE_SSHIP_SCENE_GLOBAL;
  };

  const loadShipSceneGlobal = (input, global) => {
    const offset = input.Offset;
    for(let iValue = 0; iValue < 16; ++iValue)
      global.MatrixProjection.m[iValue] = loadF2(input);
    global.LightVector = loadN3F2(input);
    global.CameraMode = loadS2(input);
    global.Camera.length = 6;
    for(let iCamera = 0; iCamera < 6; ++iCamera)
      global.Camera[iCamera] = {Position: loadN3F2(input), Target: loadN3F2(input)};
    if(input.Offset - offset !== SIZE_SSHIP_SCENE_GLOBAL)
      throw new RangeError("SShipSceneGlobal byte size differs from the packed LLC definition.");
    return SIZE_SSHIP_SCENE_GLOBAL;
  };

  const savePlayState = (output, playState) => {
    const offset = output.length;
    saveU2(output, playState.PlaySetup.OffsetStage);
    saveU0(output, playState.PlaySetup.NetworkMode);
    saveU0(output, playState.PlayMode);
    saveF3(output, playState.TimeStage);
    saveF3(output, playState.TimeRealStage);
    saveU2(output, playState.GlobalState.Stage);
    saveU3(output, playState.GlobalState.UserTime.Started);
    saveU3(output, playState.GlobalState.UserTime.Loaded);
    saveF3(output, playState.GlobalState.UserTime.Played);
    saveBool(output, playState.GlobalState.Paused);
    saveF3(output, playState.GlobalState.CameraSwitchDelay);
    saveU3(output, playState.Constants.Seed);
    saveU1(output, playState.Constants.Players);
    saveU0(output, playState.Constants.MatchType);
    saveU0(output, playState.Constants.Padding1);
    saveU2(output, playState.Constants.Padding4);
    saveF2(output, playState.BackgroundSpeed.Current);
    saveF2(output, playState.BackgroundSpeed.Target);
    saveF2(output, playState.BackgroundSpeed.Step);
    saveF2(output, playState.BackgroundSpeed.AccelerationControl);
    saveF2(output, playState.SimulatedTime.Scale);
    saveF2(output, playState.SimulatedTime.Step);
    saveF3(output, playState.SimulatedTime.Seconds);
    if(output.length - offset !== SIZE_SPLAYSTATE)
      throw new RangeError("SPlayState byte size differs from the packed LLC definition.");
    return SIZE_SPLAYSTATE;
  };

  const loadPlayState = (input, playState) => {
    const offset = input.Offset;
    playState.PlaySetup.OffsetStage = loadU2(input);
    playState.PlaySetup.NetworkMode = loadU0(input);
    playState.PlayMode = loadU0(input);
    playState.TimeStage = loadF3(input);
    playState.TimeRealStage = loadF3(input);
    playState.GlobalState.Stage = loadU2(input);
    playState.GlobalState.UserTime.Started = loadU3(input);
    playState.GlobalState.UserTime.Loaded = loadU3(input);
    playState.GlobalState.UserTime.Played = loadF3(input);
    playState.GlobalState.Paused = loadBool(input);
    playState.GlobalState.CameraSwitchDelay = loadF3(input);
    playState.Constants.Seed = loadU3(input);
    playState.Constants.Players = loadU1(input);
    playState.Constants.MatchType = loadU0(input);
    playState.Constants.Padding1 = loadU0(input);
    playState.Constants.Padding4 = loadU2(input);
    playState.BackgroundSpeed.Current = loadF2(input);
    playState.BackgroundSpeed.Target = loadF2(input);
    playState.BackgroundSpeed.Step = loadF2(input);
    playState.BackgroundSpeed.AccelerationControl = loadF2(input);
    playState.SimulatedTime.Scale = loadF2(input);
    playState.SimulatedTime.Step = loadF2(input);
    playState.SimulatedTime.Seconds = loadF3(input);
    if(input.Offset - offset !== SIZE_SPLAYSTATE)
      throw new RangeError("SPlayState byte size differs from the packed LLC definition.");
    return SIZE_SPLAYSTATE;
  };

  const saveShipController = (output, controller) => saveU0(output,
    (controller.Forward ? 0x01 : 0)
    | (controller.Back ? 0x02 : 0)
    | (controller.Left ? 0x04 : 0)
    | (controller.Right ? 0x08 : 0)
    | (controller.Turbo ? 0x10 : 0)
  );

  const loadShipController = input => {
    const bits = loadU0(input);
    return {
      Forward: !!(bits & 0x01),
      Back: !!(bits & 0x02),
      Left: !!(bits & 0x04),
      Right: !!(bits & 0x08),
      Turbo: !!(bits & 0x10),
    };
  };

  const saveShipControllers = (output, controllers) => {
    const bytes = [];
    for(let iController = 0; iController < controllers.length; ++iController)
      saveShipController(bytes, controllers[iController]);
    return saveView(output, controllers.length, Uint8Array.from(bytes));
  };

  const loadShipControllers = input => {
    const view = loadView(input, 1);
    const controllerInput = {Data: view.Data, Offset: 0};
    const output = [];
    for(let iController = 0; iController < view.ElementCount; ++iController)
      output.push(loadShipController(controllerInput));
    return output;
  };

  const saveLabel = (output, label) => {
    const bytes = Uint8Array.from({length: label.length}, (_, index) => label.charCodeAt(index) & 0xFF);
    return saveView(output, bytes.length, bytes);
  };

  const loadLabel = input => {
    const view = loadView(input, 1);
    return String.fromCharCode.apply(null, view.Data);
  };

  const PACKED_U32_REFERENCE = Object.freeze([
    Object.freeze({Value: 0x00000000, Bytes: Object.freeze([0x00])}),
    Object.freeze({Value: 0x00000001, Bytes: Object.freeze([0x04])}),
    Object.freeze({Value: 0x0000003F, Bytes: Object.freeze([0xFC])}),
    Object.freeze({Value: 0x00000040, Bytes: Object.freeze([0x01, 0x40])}),
    Object.freeze({Value: 0x000000FF, Bytes: Object.freeze([0x01, 0xFF])}),
    Object.freeze({Value: 0x00000100, Bytes: Object.freeze([0x05, 0x00])}),
    Object.freeze({Value: 0x00003FFF, Bytes: Object.freeze([0xFD, 0xFF])}),
    Object.freeze({Value: 0x00004000, Bytes: Object.freeze([0x02, 0x00, 0x40])}),
    Object.freeze({Value: 0x003FFFFF, Bytes: Object.freeze([0xFE, 0xFF, 0xFF])}),
    Object.freeze({Value: 0x00400000, Bytes: Object.freeze([0x03, 0x00, 0x00, 0x40])}),
    Object.freeze({Value: 0x3FFFFFFF, Bytes: Object.freeze([0xFF, 0xFF, 0xFF, 0xFF])}),
  ]);

  return Object.freeze({
    PACKED_U32_MAX,
    SIZE_SPLAYSTATE,
    SIZE_SSPACESHIP_ORBITER,
    SIZE_SSPACESHIP_SCORE,
    SIZE_SSPACESHIP_CORE,
    SIZE_SWEAPON_TRIGGER,
    SIZE_SWEAPON_SHOT,
    SIZE_SWEAPON,
    SIZE_SSHIP_SCENE_GLOBAL,
    PACKED_U32_REFERENCE,
    uintTailWidth,
    uintTailMultiplier,
    uintTailBase,
    savePacked,
    loadPacked,
    savePOD,
    loadPOD,
    saveView,
    loadView,
    saveU0,
    saveU1,
    saveU2,
    saveU3,
    saveS2,
    saveF2,
    saveF3,
    saveBool,
    loadU0,
    loadU1,
    loadU2,
    loadU3,
    loadS2,
    loadF2,
    loadF3,
    loadBool,
    saveGaugeMaxF2,
    loadGaugeMaxF2,
    saveGaugeMaxS2,
    loadGaugeMaxS2,
    saveSpaceshipOrbiter,
    loadSpaceshipOrbiter,
    saveSpaceshipScore,
    loadSpaceshipScore,
    saveSpaceshipCore,
    loadSpaceshipCore,
    saveWeaponTrigger,
    loadWeaponTrigger,
    saveWeaponShot,
    loadWeaponShot,
    saveWeapon,
    loadWeapon,
    saveN3F2,
    loadN3F2,
    saveViewN3F2,
    loadViewN3F2,
    saveViewF2,
    loadViewF2,
    saveViewU1,
    loadViewU1,
    saveViewU0,
    loadViewU0,
    saveParticles3,
    loadParticles3,
    saveShots,
    loadShots,
    saveWeaponManager,
    loadWeaponManager,
    saveSpaceshipManager,
    loadSpaceshipManager,
    saveShipSceneGlobal,
    loadShipSceneGlobal,
    savePlayState,
    loadPlayState,
    saveShipController,
    loadShipController,
    saveShipControllers,
    loadShipControllers,
    saveLabel,
    loadLabel,
  });
})();
