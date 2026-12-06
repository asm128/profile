"use strict";

// Galaxy Hell explosion behavior represented entirely by gpk_engine resources.
// The ssiege-style game owner creates and updates this entity/node/skin/body state.
const galaxyExplosion = (() => {
  const {m4, n3, quat} = llcMath;
  function randomDirection(random, rotateZ = false) {
    const angleX = random() * Math.PI * 2;
    const angleY = random() * Math.PI * 2;
    const x = -Math.cos(angleX) * Math.sin(angleY);
    const y = Math.sin(angleX);
    const z = Math.cos(angleX) * Math.cos(angleY);
    if(!rotateZ) return n3.fromValues(x, y, z);
    const angleZ = random() * Math.PI * 2;
    return n3.fromValues(x * Math.cos(angleZ) - y * Math.sin(angleZ), x * Math.sin(angleZ) + y * Math.cos(angleZ), z);
  }

  // Direct web counterpart of Galaxy Hell's SScoreParticles decoration state.
  class SScoreParticles {
    constructor(unit) {
      this.Unit = unit;
      this.Scores = [];
    }
    Create(position, direction, weaponDamage, score, brightness) {
      this.Scores.push({Score: score, Brightness: brightness, Position: n3.copy(n3.create(), position),
        Direction: n3.scale(n3.create(), direction, 1 + score * .0001),
        Speed: this.Unit * (10 + weaponDamage * .001)});
    }
    Update(seconds) {
      for(let index = this.Scores.length - 1; index >= 0; --index) {
        const particle = this.Scores[index];
        n3.scaleAndAdd(particle.Position, particle.Position, particle.Direction, particle.Speed * seconds);
        particle.Brightness -= seconds;
        if(particle.Brightness <= 0 || particle.Speed <= 0) this.Scores.splice(index, 1);
        else particle.Speed -= this.Unit * seconds;
      }
    }
  }

  class SExplosion {
    constructor(engine, source, random = Math.random) {
      this.Source = source;
      this.Random = random;
      this.Slices = [];
      this.Parts = [];
      this.PartDirections = [];
      this.VelocityScratch = n3.create();
      this.Debris = [];
      this.DebrisDirections = [];
      this.DebrisSpeed = [];
      this.DebrisBrightness = [];
      this.Active = false;
      this.Center = n3.create();
      this.SparkPosition = n3.create();

      const scene = engine.Scene;
      const graphics = scene.Graphics;
      const sourceNode = scene.RenderNodes.RenderNodes[engine.GetRenderNode(source)];
      const mesh = graphics.Meshes.Elements[sourceNode.Mesh];
      const indices = graphics.Buffers.Elements[mesh.GeometryBuffers[0]].Data;
      this.IndexMesh = sourceNode.Mesh;
      this.IndexImage = graphics.Skins.Elements[sourceNode.Skin].Textures[0];

      for(let offset = 0; offset < indices.length; offset += 3) {
        const part = engine.Clone(source, false, false, false);
        const nodeId = engine.GetRenderNode(part);
        scene.RenderNodes.RenderNodes[nodeId].Slice = mesh.GeometrySlices.push({Slice: [offset, 3]}) - 1;
        scene.RenderNodes.Flags[nodeId].NoDraw = true;
        this.Slices.push({Offset: offset, Count: 3});
        this.Parts.push(part);
      }

      const sparkSurface = graphics.Surfaces.Create({
        Desc: {ColorType: "RGBA", Dimensions: [1, 1]},
        Data: new Uint8Array([255, 192, 66, 255]),
      });
      const sparkSkin = graphics.Skins.Clone(sourceNode.Skin);
      graphics.Skins.Elements[sparkSkin].Textures[0] = sparkSurface;
      for(let particle = 0; particle < 20; ++particle) {
        const spark = engine.Clone(source, false, false, false);
        const nodeId = engine.GetRenderNode(spark);
        scene.RenderNodes.RenderNodes[nodeId].Skin = sparkSkin;
        scene.RenderNodes.Flags[nodeId].NoDraw = true;
        m4.fromScaling(scene.RenderNodes.BaseTransforms[nodeId].Model, [.035, .035, .035]);
        this.Debris.push(spark);
      }
    }
    LaunchBody(engine, entity, position, orientation, direction, speed, spin) {
      const integrator = engine.Integrator;
      const body = engine.GetRigidBody(entity);
      const frame = integrator.Frames[body];
      n3.set(frame.AccumulatedForce, 0, 0, 0);
      n3.set(frame.AccumulatedTorque, 0, 0, 0);
      integrator.SetPosition(body, position);
      integrator.SetOrientation(body, orientation);
      integrator.SetVelocity(body, n3.scale(n3.create(), direction, speed));
      integrator.SetRotation(body, spin);
      integrator.SetAcceleration(body, [0, 0, 0]);
      integrator.SetMass(body, 1);
      integrator.Masses[body].LinearDamping = 1;
      integrator.Masses[body].AngularDamping = 1;
      engine.Scene.RenderNodes.Flags[engine.GetRenderNode(entity)].NoDraw = false;
    }
    Start(engine) {
      engine.UpdateTransforms();
      const sourceNode = engine.GetRenderNode(this.Source);
      const sourceModel = engine.Scene.RenderNodes.Transforms[sourceNode].Model;
      const orientation = engine.Integrator.Centers[engine.GetRigidBody(this.Source)].Orientation;
      const center = n3.fromValues(sourceModel[12], sourceModel[13], sourceModel[14]);
      n3.copy(this.Center, center);
      engine.Scene.RenderNodes.Flags[sourceNode].NoDraw = true;
      this.Active = true;

      for(let slice = 0; slice < this.Slices.length; ++slice) {
        const direction = randomDirection(this.Random, true);
        const spin = n3.fromValues(0, 0, 0);
        if(slice % 2) spin[2] = 2;
        else if(slice % 3) spin[0] = 2;
        else if(slice % 5) spin[1] = 2;
        this.PartDirections[slice] = direction;
        this.LaunchBody(engine, this.Parts[slice], center, orientation, direction, 13, spin);
      }
      for(let index = 0; index < this.Debris.length; ++index) {
        const spark = this.Debris[index];
        const direction = randomDirection(this.Random);
        this.DebrisDirections[index] = direction;
        this.DebrisSpeed[index] = 13;
        this.DebrisBrightness[index] = 2.8;
        this.LaunchBody(engine, spark, center, orientation, direction, 13, [0, 0, 0]);
        engine.Integrator.Flags[engine.GetRigidBody(spark)].Active = false;
      }
    }
    Update(engine, duration) {
      if(!this.Active) return;
      const integrator = engine.Integrator;
      if(duration > 0) {
        for(let index = 0; index < this.Parts.length; ++index) {
          const body = engine.GetRigidBody(this.Parts[index]);
          const speed = n3.length(integrator.Forces[body].Velocity);
          if(speed <= 4) continue;
          const nextSpeed = Math.max(4, speed - duration * Math.floor(this.Random() * 16));
          n3.scale(this.VelocityScratch, this.PartDirections[index], nextSpeed);
          integrator.SetVelocity(body, this.VelocityScratch);
        }
      }
      for(let index = 0; index < this.Debris.length; ++index) {
        const spark = this.Debris[index];
        const flags = engine.Scene.RenderNodes.Flags[engine.GetRenderNode(spark)];
        if(flags.NoDraw) continue;
        const body = engine.GetRigidBody(spark);
        const direction = this.DebrisDirections[index];
        const speed = this.DebrisSpeed[index];
        n3.scaleAndAdd(this.SparkPosition, integrator.Centers[body].Position, direction, speed * duration);
        this.DebrisBrightness[index] -= duration;
        if(this.DebrisBrightness[index] < 0 || n3.dot(n3.subtract(this.VelocityScratch, this.SparkPosition, this.Center), direction) < 0) {
          flags.NoDraw = true;
          integrator.Flags[body].Active = false;
          continue;
        }
        integrator.SetPosition(body, this.SparkPosition);
        this.DebrisSpeed[index] = speed - duration * Math.floor(this.Random() * 16) * (speed < 0 ? 5 : 1);
        n3.scale(this.VelocityScratch, direction, this.DebrisSpeed[index]);
        integrator.SetVelocity(body, this.VelocityScratch);
        integrator.Flags[body].Active = false;
      }
    }
  }

  // Integral of Galaxy Hell's death slowdown: 1 -> .1 at -.35/s, then back at +.45/s.
  // Integrating the ramp also handles a long frame crossing either turning point.
  function advanceDeathClock(clock, seconds) {
    if(clock.Age === Infinity || seconds === 0) return seconds;
    const down = .9 / .35, up = .9 / .45;
    function elapsed(age) {
      const a = Math.min(age, down), b = Math.min(Math.max(0, age - down), up);
      return a * (1 - .175 * a) + b * (.1 + .225 * b) + Math.max(0, age - down - up);
    }
    const end = clock.Age + seconds, delta = elapsed(end) - elapsed(clock.Age);
    clock.Age = end >= down + up ? Infinity : end;
    return delta;
  }

  class ShipBreakup {
    constructor(engine, part, ship, pose, atCore, unit) {
      this.Node = part.Node;
      this.Ship = ship.Entity;
      this.Core = atCore;
      this.Origin = n3.copy(n3.create(), atCore ? ship.Position : part.Position);
      this.Sink = this.Origin;
      this.Center = n3.copy(n3.create(), this.Origin);
      this.Age = 0;
      this.Lifetime = atCore ? 2.8 : 2;
      this.Speed = (atCore ? 13 : 60) * unit;
      this.Radius = this.Void = 0;
      this.Scale = 1;
      this.Basis = new m4(pose);
      this.Basis[12] = this.Basis[13] = this.Basis[14] = 0;
      this.Spin = quat.create();
      this.Rotation = m4.create();
      const {Graphics, RenderNodes} = engine.Scene;
      const node = RenderNodes.RenderNodes[this.Node];
      const mesh = Graphics.Meshes.Elements[node.Mesh];
      const [first, count] = mesh.GeometrySlices[node.Slice].Slice;
      this.Shards = [];
      for(let offset = first; offset < first + count;) {
        const size = Math.min(first + count - offset, (1 + Math.floor(Math.random() * 31)) * 3);
        this.Shards.push({Slice: [offset, size], Model: m4.create(), Direction: randomDirection(Math.random, true),
          Axis: randomDirection(Math.random), Spin: 2 * (Math.random() < .5 ? -1 : 1)});
        offset += size;
      }
      // One point stream per burst. The first point is the void, the remainder are sparks.
      this.Points = new Float32Array((1 + (atCore ? 80 : 20)) * 4);
      this.Points[3] = -1;
      for(let i = 4; i < this.Points.length; i += 4) {
        const direction = randomDirection(Math.random);
        const scatter = .45 + .55 * Math.random();
        for(let axis = 0; axis < 3; ++axis) this.Points[i + axis] = direction[axis] * scatter;
        this.Points[i + 3] = scatter;
      }
      this.Update(0);
    }
    Update(seconds) {
      this.Age = Math.min(this.Lifetime, this.Age + seconds);
      const turn = .60 * this.Lifetime, t = Math.min(this.Age, turn);
      const inward = (this.Age - t) / (this.Lifetime - turn);
      const pull = inward * inward;
      this.Radius = this.Speed * t * (1 - .5 * t / turn) * (1 - pull);
      this.Scale = 1 - pull;
      this.Void = this.Core ? Math.sin(Math.PI * inward) : 0;
      for(let i = 0; i < 3; ++i) this.Center[i] = this.Origin[i] + (this.Sink[i] - this.Origin[i]) * pull;
      for(const shard of this.Shards) {
        quat.setAxisAngle(this.Spin, shard.Axis, shard.Spin * this.Age);
        m4.fromRotationTranslation(this.Rotation, this.Spin, this.Center);
        m4.multiply(shard.Model, this.Rotation, this.Basis);
        for(let i = 0; i < 12; ++i) shard.Model[i] *= this.Scale;
        for(let i = 0; i < 3; ++i) shard.Model[12 + i] += shard.Direction[i] * this.Radius;
      }
      return this.Age < this.Lifetime;
    }
  }

  return {SExplosion, SScoreParticles, ShipBreakup, advanceDeathClock};
})();
