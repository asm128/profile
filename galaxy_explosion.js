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

  // Direct translation of Galaxy Hell's SDebris decoration state.
  class SDebris {
    constructor(unit, random) {
      this.Unit = unit;
      this.Random = random;
      this.Particles = [];
    }
    Create(position, direction, speed, brightness) {
      this.Particles.push({Position: n3.copy(n3.create(), position), Direction: n3.copy(n3.create(), direction),
        Speed: speed * this.Unit, Brightness: brightness});
      return this.Particles.length - 1;
    }
    SpawnSpherical(count, position, speed, brightness) {
      for(let index = 0; index < count; ++index)
        this.Create(position, randomUnitDirection(this.Random), speed, brightness);
    }
    SpawnDirected(count, noise, direction, position, speed, brightness) {
      for(let index = 0; index < count; ++index) {
        const finalDirection = randomUnitDirection(this.Random);
        this.Create(position, n3.scaleAndAdd(n3.scale(n3.create(), direction, 1 - noise), finalDirection, noise), speed, brightness);
      }
    }
    Update(seconds) {
      for(const particle of this.Particles)
        n3.scaleAndAdd(particle.Position, particle.Position, particle.Direction, particle.Speed * seconds);
      for(let index = 0; index < this.Particles.length; ++index) {
        const particle = this.Particles[index];
        particle.Brightness -= seconds;
        if(particle.Brightness < 0) {
          this.Particles[index] = this.Particles[this.Particles.length - 1];
          this.Particles.pop();
        } else particle.Speed -= this.Unit * seconds * Math.floor(this.Random() * 16) * (particle.Speed < 0 ? 5 : 1);
      }
    }
  }

  // Galaxy Hell starts with {0, 1, 0}, then rotates around X and Y (and Z for explosion slices).
  function randomUnitDirection(random, rotateZ = false) {
    const xRotation = random() * Math.PI * 2, yRotation = random() * Math.PI * 2;
    const cosX = Math.cos(xRotation);
    let x = -cosX * Math.sin(yRotation), y = Math.sin(xRotation), z = cosX * Math.cos(yRotation);
    if(rotateZ) {
      const zRotation = random() * Math.PI * 2, rotatedX = x * Math.cos(zRotation) - y * Math.sin(zRotation);
      y = x * Math.sin(zRotation) + y * Math.cos(zRotation);
      x = rotatedX;
    }
    return n3.fromValues(x, y, z);
  }

  function noise1DBase(value) {
    const mask = 0xFFFFFFFFFFFFFFFFn;
    let x = BigInt(value);
    x = ((x << 13n) ^ x) & mask;
    return (x * ((x * x * 16381n + 715827883n) & mask) + 10657331232548839n) & mask;
  }

  // Direct translation of Galaxy Hell's SExplosion/decoExplosionAdd state.
  class SShipExplosion {
    constructor(engine, node, collisionPoint, debrisSpeed, explosionCount, unit, random) {
      this.Random = random;
      this.Unit = unit;
      this.Node = node;
      this.Center = n3.copy(n3.create(), collisionPoint);
      this.Particles = [];
      this.Shards = [];
      this.Radius = 0;
      const {Graphics: graphics, RenderNodes: renderNodes} = engine.Scene;
      const renderNode = renderNodes.RenderNodes[node], mesh = graphics.Meshes.Elements[renderNode.Mesh];
      const [first, count] = mesh.GeometrySlices[renderNode.Slice].Slice;
      const triangleCount = Math.floor(count / 3);
      this.Basis = new m4(renderNodes.BaseTransforms[node].Model);
      this.Basis[12] = this.Basis[13] = this.Basis[14] = 0;
      for(let triangle = 0; triangle < triangleCount;) {
        const sliceTriangles = Math.min(Number(noise1DBase(explosionCount * triangleCount + triangle + 1) % 32n), triangleCount - triangle);
        const particle = {Position: n3.copy(n3.create(), collisionPoint), Direction: randomUnitDirection(random, true),
          Speed: debrisSpeed * unit};
        this.Particles.push(particle);
        this.Shards.push({Slice: [first + triangle * 3, sliceTriangles * 3], Model: m4.create()});
        triangle += sliceTriangles;
      }
      this.Update(0, 0);
    }
    Update(seconds, animationTime) {
      for(const particle of this.Particles)
        n3.scaleAndAdd(particle.Position, particle.Position, particle.Direction, particle.Speed * seconds);
      for(let index = 0; index < this.Particles.length;) {
        const particle = this.Particles[index];
        particle.Speed -= this.Unit * seconds * Math.floor(this.Random() * 16) * (particle.Speed < 0 ? 5 : 1);
        if(particle.Speed < -30 * this.Unit) {
          const last = this.Particles.length - 1;
          this.Particles[index] = this.Particles[last];
          this.Shards[index] = this.Shards[last];
          this.Particles.pop();
          this.Shards.pop();
          continue;
        }
        const rotation = quat.create(), axisRotation = quat.create();
        if(index % 5) quat.multiply(rotation, rotation, quat.setAxisAngle(axisRotation, [0, 1, 0], animationTime * 2));
        if(index % 3) quat.multiply(rotation, rotation, quat.setAxisAngle(axisRotation, [1, 0, 0], animationTime * 2));
        if(index % 2) quat.multiply(rotation, rotation, quat.setAxisAngle(axisRotation, [0, 0, 1], animationTime * 2));
        const shard = this.Shards[index], part = m4.fromRotationTranslation(m4.create(), rotation, particle.Position);
        m4.multiply(shard.Model, part, this.Basis);
        this.Radius = Math.max(this.Radius, n3.length(n3.subtract(n3.create(), particle.Position, this.Center)));
        ++index;
      }
      return this.Shards.length !== 0;
    }
  }

  function decoExplosionAdd(explosions, engine, node, collisionPoint, debrisSpeed, unit, random) {
    const explosion = new SShipExplosion(engine, node, collisionPoint, debrisSpeed, explosions.length, unit, random);
    const empty = explosions.findIndex(candidate => candidate.Shards.length === 0);
    if(empty >= 0) explosions[empty] = explosion;
    else explosions.push(explosion);
    return empty >= 0 ? empty : explosions.length - 1;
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

  function advanceDeathClock(clock, seconds, controlScale = 1) {
    clock.Steps.length = 0;
    let elapsed = 0, remaining = Math.min(seconds * controlScale, .15);
    while(remaining > 0) {
      const realSeconds = Math.min(.012, remaining);
      if(clock.Step < 0) {
        clock.Scale = Math.fround(clock.Scale + realSeconds * clock.Step);
        if(clock.Scale < .1) clock.Step = .45;
      }
      else if(clock.Scale < .999999) {
        clock.Scale = Math.fround(clock.Scale + realSeconds * clock.Step);
        if(clock.Scale > 1) clock.Scale = 1;
      }
      const simulated = realSeconds * clock.Scale;
      clock.Seconds += simulated;
      clock.Steps.push(simulated);
      elapsed += simulated;
      remaining -= realSeconds;
    }
    return elapsed;
  }

  return {SExplosion, SDebris, SScoreParticles, SShipExplosion, decoExplosionAdd, advanceDeathClock};
})();
