"use strict";

// Direct JavaScript translation of the current owning LLC state used by Galaxy Hell:
// llc_math.h, llc_n3.h, llc_noise.h, llc_particle.h/.cpp,
// llc_weapon.h, llc_spaceship.h and llc_game_stage.h.
const galaxyHellState = (() => {
  const math_pi = 3.1415926535897932384626433832795;
  const math_pi_2 = 1.5707963267948966192313216916398;
  const math_2pi = 6.2831853071795864769252867665590;
  const RAND_MAX = 0x7FFF;
  const f32 = Math.fround;
  const timeCurrent = () => BigInt(Math.trunc(Date.now() / 1000));

  class n3f32 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = f32(x);
      this.y = f32(y);
      this.z = f32(z);
    }
    static from(value) { return new n3f32(value, value, value); }
    static copy(other) { return new n3f32(other.x, other.y, other.z); }
    Set(other) {
      this.x = f32(other.x);
      this.y = f32(other.y);
      this.z = f32(other.z);
      return this;
    }
    Add(other) { return new n3f32(f32(this.x + other.x), f32(this.y + other.y), f32(this.z + other.z)); }
    Subtract(other) { return new n3f32(f32(this.x - other.x), f32(this.y - other.y), f32(this.z - other.z)); }
    Scaled(scalar) { return new n3f32(f32(this.x * scalar), f32(this.y * scalar), f32(this.z * scalar)); }
    AddInPlace(other) {
      this.x = f32(this.x + other.x);
      this.y = f32(this.y + other.y);
      this.z = f32(this.z + other.z);
      return this;
    }
    SubtractInPlace(other) {
      this.x = f32(this.x - other.x);
      this.y = f32(this.y - other.y);
      this.z = f32(this.z - other.z);
      return this;
    }
    Scale(scalar) {
      this.x = f32(this.x * scalar);
      this.y = f32(this.y * scalar);
      this.z = f32(this.z * scalar);
      return this;
    }
    LengthSquared() {
      return f32(f32(f32(this.x * this.x) + f32(this.y * this.y)) + f32(this.z * this.z));
    }
    Length() {
      const sqLen = this.LengthSquared();
      return sqLen ? Math.sqrt(sqLen) : 0;
    }
    Normalize() {
      const sqLen = this.LengthSquared();
      return sqLen ? this.Scale(1 / Math.sqrt(sqLen)) : this;
    }
    Normalized() { return n3f32.copy(this).Normalize(); }
    Dot(other) { return f32(f32(f32(this.x * other.x) + f32(this.y * other.y)) + f32(this.z * other.z)); }
    Cross(other) {
      return new n3f32(
        f32(f32(this.y * other.z) - f32(this.z * other.y)),
        f32(f32(this.z * other.x) - f32(this.x * other.z)),
        f32(f32(this.x * other.y) - f32(this.y * other.x))
      );
    }
    AddScaled(other, scale) {
      this.x = f32(this.x + f32(other.x * scale));
      this.y = f32(this.y + f32(other.y * scale));
      this.z = f32(this.z + f32(other.z * scale));
      return this;
    }
    RotateX(theta) {
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);
      const pz = this.y * cos - this.z * sin;
      this.y = f32(this.y * sin + this.z * cos);
      this.z = f32(pz);
      return this;
    }
    RotateY(theta) {
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);
      const px = this.x * cos - this.z * sin;
      this.z = f32(this.x * sin + this.z * cos);
      this.x = f32(px);
      return this;
    }
    RotateZ(theta) {
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);
      const px = this.x * cos - this.y * sin;
      this.y = f32(this.x * sin + this.y * cos);
      this.x = f32(px);
      return this;
    }
  }

  const interpolateLinearN3 = (a, b, factor) => a.Scaled(1 - factor).Add(b.Scaled(factor));

  const removeUnordered = (values, index) => {
    const last = values.length - 1;
    if(index !== last)
      values[index] = values[last];
    values.pop();
    return values.length;
  };

  class MSVCRand {
    constructor(seed = 1) { this.Seed = seed >>> 0; }
    Rand() {
      this.Seed = (Math.imul(this.Seed, 214013) + 2531011) >>> 0;
      return (this.Seed >>> 16) & RAND_MAX;
    }
  }

  const random = new MSVCRand(1);

  const noise1DBase32 = (value, noiseSeed = 16381) => {
    const x = ((value << 13) ^ value) >>> 0;
    return (Math.imul(x, (Math.imul(Math.imul(x, x), noiseSeed) + 715827883) >>> 0) + 1500450271) >>> 0;
  };

  const noise1DBase = (value, noiseSeed = 16381n) => {
    const mask = 0xFFFFFFFFFFFFFFFFn;
    const x = (((BigInt(value) & mask) << 13n) ^ (BigInt(value) & mask)) & mask;
    return (x * ((x * x * noiseSeed + 715827883n) & mask) + 10657331232548839n) & mask;
  };

  const noise1D = (value, noiseSeed = 16381n) => 1 - Number(noise1DBase(value, noiseSeed) & 0x7FFFFFFFFFFFFFFFn) / 4611686018427387904;
  const noiseNormal1D = (value, noiseSeed = 16381n) => noise1D(value, noiseSeed) * .5 + .5;

  class SParticles3 {
    constructor() {
      this.OldPosition = [];
      this.Position = [];
      this.Direction = [];
      this.Speed = [];
    }
    IntegrateSpeed(secondsLastFrame) {
      for(let iShot = 0; iShot < this.Position.length; ++iShot) {
        const direction = this.Direction[iShot];
        const position = this.Position[iShot];
        const speed = this.Speed[iShot];
        position.AddInPlace(direction.Scaled(speed).Scaled(secondsLastFrame));
      }
      return 0;
    }
    Remove(iParticle) {
      removeUnordered(this.Position, iParticle);
      removeUnordered(this.Direction, iParticle);
      return removeUnordered(this.Speed, iParticle);
    }
    Create(position, direction, speed) {
      this.Position.push(n3f32.copy(position));
      this.Direction.push(n3f32.copy(direction));
      return this.Speed.push(f32(speed)) - 1;
    }
  }

  class SShots {
    constructor() {
      this.DistanceToTargets = [];
      this.Lifetime = [];
      this.Brightness = [];
      this.PositionDraw = [];
      this.PositionPrev = [];
      this.Particles = new SParticles3();
    }
    Remove(iShot) {
      this.Particles.Remove(iShot);
      removeUnordered(this.DistanceToTargets, iShot);
      removeUnordered(this.Lifetime, iShot);
      removeUnordered(this.Brightness, iShot);
      removeUnordered(this.PositionPrev, iShot);
      return removeUnordered(this.PositionDraw, iShot);
    }
    SpawnForced(position, direction, speed, brightness, lifetime) {
      this.PositionDraw.push(n3f32.copy(position));
      this.PositionPrev.push(n3f32.copy(position));
      this.Brightness.push(f32(brightness));
      this.Lifetime.push(f32(lifetime));
      this.DistanceToTargets.push([n3f32.copy(direction)]);
      return this.Particles.Create(position, direction, speed);
    }
    SpawnForcedDirected(stabilityFactor, position, direction, speed, brightness, lifetime, random) {
      const randUnit = math_2pi / RAND_MAX;
      const finalDirection = new n3f32(0, 1, 0);
      finalDirection.RotateX(random.Rand() * randUnit);
      finalDirection.RotateY(random.Rand() * randUnit);
      finalDirection.Normalize();
      return this.SpawnForced(position, interpolateLinearN3(finalDirection, direction, stabilityFactor), speed, brightness, lifetime);
    }
    Update(secondsLastFrame) {
      for(let iShot = 0; iShot < this.Particles.Position.length; ++iShot)
        this.PositionPrev[iShot].Set(this.Particles.Position[iShot]);
      this.Particles.IntegrateSpeed(secondsLastFrame);
      for(let iShot = 0; iShot < this.Particles.Position.length; ++iShot) {
        this.Lifetime[iShot] = f32(this.Lifetime[iShot] - secondsLastFrame);
        if(0 >= this.Lifetime[iShot]) {
          this.Remove(iShot);
          --iShot;
        }
      }
      return 0;
    }
  }

  class SWeaponTrigger {
    constructor() {
      this.Delay = {Value: f32(0), Limit: f32(0)};
      this.Overheat = {Value: f32(0), Limit: f32(0)};
      this.OverheatPerShot = f32(0);
      this.CoolingDown = false;
    }
    Busy() {
      return this.CoolingDown
        ? Math.max(this.Delay.Limit - this.Delay.Value, this.Overheat.Value)
        : this.Delay.Value < this.Delay.Limit
          ? this.Delay.Limit - this.Delay.Value
          : 0;
    }
    Pull() {
      const busy = this.Busy();
      if(busy)
        return busy;
      this.Delay.Value = f32(0);
      this.Overheat.Value = f32(this.Overheat.Value + this.OverheatPerShot);
      if(this.Overheat.Value >= this.Overheat.Limit)
        this.CoolingDown = true;
      return 0;
    }
    Update(seconds) {
      this.Delay.Value = f32(this.Delay.Value + f32(seconds));
      if(0 >= this.Overheat.Value && this.CoolingDown) {
        this.Overheat.Value = f32(0);
        this.CoolingDown = false;
      }
      else
        this.Overheat.Value = f32(this.Overheat.Value - f32(seconds));
      return this.Busy();
    }
  }

  const WEAPON_LOAD = Object.freeze({None: 0, Arrow: 0x1, Bullet: 0x2, Grenade: 0x4, Rocket: 0x8, Ray: 0x10, Dart: 0x20, Flame: 0x40, Fluid: 0x80, Shot: 0x100, Knife: 0x200, Rock: 0x400, Shrapnel: 0x800, Boomerang: 0x1000, Lightning: 0x2000, Hook: 0x4000, Wave: 0x8000, Missile: 0x10000, Blast: 0x20000, Cannonball: 0x40000, Flare: 0x80000, Singularity: 0x100000, Temporized: 0x10000000, Detonable: 0x20000000});
  const DAMAGE_TYPE = Object.freeze({Pierce: 0, Impact: 0x1, Wave: 0x2, Burn: 0x4, Shock: 0x8, Magnetic: 0x10, Radiation: 0x20, Poison: 0x40, Plasma: 0x80, Light: 0x100, Sound: 0x200, EMP: 0x400, Gravity: 0x800});
  const WEAPON_TYPE = Object.freeze({Gun: 0, Cannon: 1, Rocket: 2, Missile: 3, Torpedo: 4, Shotgun: 5, Battery: 6, Mothership: 7, Shield: 8});
  const SHIP_PART_TYPE = Object.freeze({Cargo: 0, Cannon: 1, Wafer: 2, Gun: 3, ShotgunWafer: 4, Shotgun: 5, Coil: 6, Shield: 7, Silo: 8, Tractor: 9});
  const SHIP_ACTION = Object.freeze({Spawn: 0, MoveLeft: 1, MoveRight: 2, MoveUp: 3, MoveDown: 4, RotateXUp: 5, RotateXDown: 6, RotateZFront: 7, RotateZBack: 8, RotateYLeft: 9, RotateYRight: 10, Turbo: 11, Bomb: 12, Lock: 13, Unlock: 14, Dash: 15, Vanish: 16, Explode: 17, Hit: 18});

  class SWeaponShot {
    constructor() {
      this.Type = WEAPON_LOAD.None;
      this.DamageType = DAMAGE_TYPE.Pierce;
      this.ParticleCount = 1;
      this.Damage = 1;
      this.Stability = f32(1);
      this.Lifetime = f32(.5);
      this.Speed = f32(0);
    }
  }

  class SWeapon {
    constructor() {
      this.Type = WEAPON_TYPE.Gun;
      this.Trigger = new SWeaponTrigger();
      this.Shot = new SWeaponShot();
    }
    Shoot(shots, position, direction, brightness, random) {
      if(this.Trigger.Pull())
        return 0;
      if(0 === this.Shot.ParticleCount)
        return shots.SpawnForcedDirected(this.Shot.Stability, position, direction, this.Shot.Speed, brightness, this.Shot.Lifetime, random);
      const indexFirst = shots.SpawnForcedDirected(this.Shot.Stability, position, direction, this.Shot.Speed, brightness, this.Shot.Lifetime, random);
      const stop = (this.Shot.ParticleCount - 1) >>> 0;
      for(let iDebris = 0; iDebris < stop; ++iDebris)
        shots.SpawnForcedDirected(this.Shot.Stability, position, direction, this.Shot.Speed, brightness, this.Shot.Lifetime, random);
      return indexFirst;
    }
  }

  class SWeaponManager {
    constructor() {
      this.Weapons = [];
      this.Shots = [];
      this.WeaponTargets = [];
    }
    Clear() {
      this.Weapons.length = 0;
      this.Shots.length = 0;
      this.WeaponTargets.length = 0;
      return 0;
    }
  }

  class SSpaceshipOrbiter {
    constructor() {
      this.Type = SHIP_PART_TYPE.Cargo;
      this.Health = {Value: 0, Limit: 0};
      this.Weapon = 0xFFFFFFFF;
      this.ActiveAction = 0xFFFFFFFF;
    }
  }

  class SSpaceshipScore {
    constructor() {
      this.Score = 0n;
      this.Hits = 0n;
      this.Shots = 0n;
      this.Bullets = 0n;
      this.DamageDone = 0n;
      this.DamageReceived = 0n;
      this.HitsSurvived = 0n;
      this.OrbitersLost = 0;
      this.KilledShips = 0;
      this.KilledOrbiters = 0;
    }
  }

  class SSpaceshipCore {
    constructor() {
      this.Team = 0;
      this.Nitro = {Value: f32(0), Limit: f32(0)};
      this.Health = 0;
      this.AvailableNitros = 0;
      this.TimePlayed = 0;
    }
  }

  class SSpaceshipManager {
    constructor() {
      this.ShipScores = [];
      this.ShipCores = [];
      this.ShipParts = [];
      this.Orbiters = [];
      this.ShipOrbiterActionQueue = [];
    }
    Clear() {
      this.ShipScores.length = 0;
      this.ShipCores.length = 0;
      this.ShipParts.length = 0;
      this.Orbiters.length = 0;
      this.ShipOrbiterActionQueue.length = 0;
      return 0;
    }
    GetShipHealth(iShipCore) {
      let totalHealth = 0;
      const shipCoreParts = this.ShipParts[iShipCore];
      for(let iShipCorePart = 0, countParts = shipCoreParts.length; iShipCorePart < countParts; ++iShipCorePart)
        totalHealth += this.Orbiters[shipCoreParts[iShipCorePart]].Health.Value;
      return totalHealth;
    }
    GetTeamHealth(teamId) {
      let totalHealth = 0;
      for(let iShipCore = 0, countShips = this.ShipCores.length; iShipCore < countShips; ++iShipCore) {
        if(this.ShipCores[iShipCore].Team !== teamId)
          continue;
        const shipCoreParts = this.ShipParts[iShipCore];
        for(let iShipCorePart = 0, countParts = shipCoreParts.length; iShipCorePart < countParts; ++iShipCorePart)
          totalHealth += this.Orbiters[shipCoreParts[iShipCorePart]].Health.Value;
      }
      return totalHealth;
    }
  }

  class SRelativeSpeed {
    constructor() {
      this.Current = f32(-50);
      this.Target = f32(20);
      this.Step = f32(20);
      this.AccelerationControl = f32(0);
    }
    ClampEpsilon(epsilon = .0001) {
      const diff = f32(this.Target - this.Current);
      if(diff < epsilon)
        this.Current = this.Target;
      return diff;
    }
    Update(seconds) {
      if(this.AccelerationControl) {
        this.Current = f32(this.Current + f32(seconds * this.Step * this.AccelerationControl));
        return this.Current;
      }
      const slowdown = this.Current > this.Target;
      if(slowdown || this.Current < this.Target) {
        this.Current = f32(this.Current + f32(seconds * this.Step) * (slowdown ? -1 : 1));
        this.ClampEpsilon();
      }
      return this.Current;
    }
  }

  class SRelativeTime {
    constructor() {
      this.Scale = f32(1);
      this.Step = f32(-.35);
      this.Seconds = 0;
    }
    Update(realSeconds, fasting) {
      if(this.Step < 0) {
        this.Scale = f32(this.Scale + f32(realSeconds * this.Step));
        if(this.Scale < .1)
          this.Step = f32(fasting);
      }
      else if(this.Scale < .999999) {
        this.Scale = f32(this.Scale + f32(realSeconds * this.Step));
        if(this.Scale > 1)
          this.Scale = f32(1);
      }
      this.Seconds += realSeconds * this.Scale;
      return realSeconds * this.Scale;
    }
  }

  return {
    math_pi, math_pi_2, math_2pi, RAND_MAX, f32, timeCurrent,
    n3f32, interpolateLinearN3, removeUnordered, MSVCRand, random,
    noise1DBase32, noise1DBase, noise1D, noiseNormal1D,
    SParticles3, SShots, SWeaponTrigger, SWeaponShot, SWeapon, SWeaponManager,
    SSpaceshipOrbiter, SSpaceshipScore, SSpaceshipCore, SSpaceshipManager,
    SRelativeSpeed, SRelativeTime,
    WEAPON_LOAD, DAMAGE_TYPE, WEAPON_TYPE, SHIP_PART_TYPE, SHIP_ACTION,
  };
})();
