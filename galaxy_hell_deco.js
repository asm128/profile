"use strict";

// Direct JavaScript translation of gpk_galaxy_hell_deco.h and galaxy_hell_deco.cpp.
const galaxyHellDeco = (() => {
  const {
    RAND_MAX, f32, math_2pi, n3f32, interpolateLinearN3, removeUnordered,
    noise1DBase, random, SParticles3,
  } = galaxyHellState;

  const MAX_SLICE_TRIANGLES = 32;

  class SStars {
    constructor() {
      this.Position = [];
      this.Speed = [];
      this.Brightness = [];
    }
    Reset(targetSize, starCount = 128) {
      if(0 === targetSize.y || 0 === targetSize.x)
        return 0;
      this.Speed.length = starCount;
      this.Brightness.length = starCount;
      this.Position.length = starCount;
      for(let iStar = 0; iStar < this.Brightness.length; ++iStar) {
        this.Speed[iStar] = f32(16 + random.Rand() % 64);
        this.Brightness[iStar] = f32(random.Rand() / RAND_MAX);
        const y = f32(random.Rand() % targetSize.y);
        const x = f32(random.Rand() % targetSize.x);
        this.Position[iStar] = {x, y};
      }
      return 0;
    }
    Update(targetSize, secondsLastFrame) {
      const randUnit = 1 / RAND_MAX;
      for(let iStar = 0; iStar < this.Brightness.length; ++iStar) {
        const starPos = this.Position[iStar];
        let starSpeed = this.Speed[iStar];
        starPos.y = f32(starPos.y + f32(starSpeed * secondsLastFrame));
        this.Brightness[iStar] = f32(randUnit * random.Rand());
        if(starPos.y >= targetSize.y) {
          starSpeed = f32(f32(16 + random.Rand() % 64) * .1);
          starPos.y = f32(0);
        }
        if(starPos.x >= targetSize.x) {
          starSpeed = f32(f32(16 + random.Rand() % 64) * .1);
          starPos.y = f32(0);
        }
        this.Speed[iStar] = starSpeed;
      }
      return 0;
    }
  }

  class SDebris {
    constructor() {
      this.Brightness = [];
      this.Particles = new SParticles3();
    }
    Remove(iParticle) {
      removeUnordered(this.Brightness, iParticle);
      return this.Particles.Remove(iParticle);
    }
    Create(position, direction, speed, brightness) {
      this.Particles.Create(position, direction, speed);
      return this.Brightness.push(f32(brightness)) - 1;
    }
    SpawnSpherical(countDebris, position, speedDebris, brightness) {
      const randUnit = math_2pi / RAND_MAX;
      for(let iDebris = 0; iDebris < countDebris; ++iDebris) {
        const direction = new n3f32(0, 1, 0);
        direction.RotateX(random.Rand() * randUnit);
        direction.RotateY(random.Rand() * randUnit);
        direction.Normalize();
        this.Create(position, direction, speedDebris, brightness);
      }
      return 0;
    }
    SpawnDirected(countDebris, noiseFactor, direction, position, speedDebris, brightness) {
      const randUnit = math_2pi / RAND_MAX;
      for(let iDebris = 0; iDebris < countDebris; ++iDebris) {
        const finalDirection = new n3f32(0, 1, 0);
        finalDirection.RotateX(random.Rand() * randUnit);
        finalDirection.RotateY(random.Rand() * randUnit);
        finalDirection.Normalize();
        this.Create(position, interpolateLinearN3(direction, finalDirection, noiseFactor), speedDebris, brightness);
      }
      return 0;
    }
    Update(secondsLastFrame) {
      this.Particles.IntegrateSpeed(secondsLastFrame);
      for(let iShot = 0; iShot < this.Particles.Position.length; ++iShot) {
        let speed = this.Particles.Speed[iShot];
        let brightness = this.Brightness[iShot];
        brightness = f32(brightness - secondsLastFrame);
        this.Brightness[iShot] = brightness;
        if(0 > brightness)
          this.Remove(iShot);
        else {
          speed = f32(speed - f32(secondsLastFrame * ((0 > speed) ? (random.Rand() % 16) * 5 : (random.Rand() % 16))));
          this.Particles.Speed[iShot] = speed;
        }
      }
      return 0;
    }
  }

  class SScoreParticle {
    constructor(score = 0, brightness = 0, indexColor = 0) {
      this.Score = score | 0;
      this.Brightness = f32(brightness);
      this.IndexColor = indexColor & 0xFF;
    }
  }

  class SScoreParticles {
    constructor() {
      this.Scores = [];
      this.Particles = new SParticles3();
      this.Palette = new Array(256);
      this.Palette[0] = {Min: 0xFF00FF00, Mid: 0xFFFFEE11, Max: 0xFFFF0000};
      for(let iColor = 1; iColor < this.Palette.length; ++iColor)
        this.Palette[iColor] = {Min: 0, Mid: 0, Max: 0};
    }
    Remove(iParticle) {
      removeUnordered(this.Scores, iParticle);
      return this.Particles.Remove(iParticle);
    }
    Create(position, direction, speed, score) {
      const scoredDirection = direction.Add(direction.Scaled(score.Score * .0001));
      this.Particles.Create(position, scoredDirection, speed);
      return this.Scores.push(new SScoreParticle(score.Score, score.Brightness, score.IndexColor)) - 1;
    }
    Update(secondsLastFrame) {
      this.Particles.IntegrateSpeed(secondsLastFrame);
      for(let iShot = 0; iShot < this.Particles.Position.length; ++iShot) {
        const particle = this.Scores[iShot];
        particle.Brightness = f32(particle.Brightness - secondsLastFrame);
        if(0 >= particle.Brightness)
          this.Remove(iShot);
        else {
          let speed = this.Particles.Speed[iShot];
          if(speed > 0) {
            speed = f32(speed - secondsLastFrame);
            this.Particles.Speed[iShot] = speed;
          }
          else
            this.Remove(iShot);
        }
      }
      return 0;
    }
  }

  class SExplosion {
    constructor() {
      this.IndexMesh = 0;
      this.IndexImage = 0;
      this.Slices = [];
      this.Particles = new SParticles3();
    }
    Remove(iSlice) {
      this.Particles.Remove(iSlice);
      return removeUnordered(this.Slices, iSlice);
    }
    Update(secondsLastFrame) {
      this.Particles.IntegrateSpeed(secondsLastFrame);
      for(let iSlice = 0; iSlice < this.Particles.Speed.length; ++iSlice) {
        let speed = this.Particles.Speed[iSlice];
        speed = f32(speed - f32(secondsLastFrame * ((0 > speed) ? (random.Rand() % 16) * 5 : (random.Rand() % 16))));
        this.Particles.Speed[iSlice] = speed;
        if(speed < -30) {
          this.Remove(iSlice);
          --iSlice;
        }
      }
      return 0;
    }
  }

  class SDecoState {
    constructor() {
      this.Stars = new SStars();
      this.Debris = new SDebris();
      this.ScoreParticles = new SScoreParticles();
      this.Explosions = [];
      this.AnimationTime = 0;
      this.FontManager = {Fonts: []};
    }
  }

  const decoExplosionAdd = (explosions, indexMesh, indexImage, triangleCount, collisionPoint, debrisSpeed) => {
    const newExplosion = new SExplosion();
    newExplosion.IndexMesh = indexMesh | 0;
    newExplosion.IndexImage = indexImage | 0;
    for(let iTriangle = 0; iTriangle < triangleCount;) {
      const noiseInput = BigInt((Math.imul(explosions.length >>> 0, triangleCount >>> 0) + (iTriangle >>> 0) + 1) >>> 0);
      const sliceTriangleCount = Math.min(Number(noise1DBase(noiseInput) % BigInt(MAX_SLICE_TRIANGLES)), triangleCount - iTriangle);
      newExplosion.Slices.push({Offset: iTriangle & 0xFFFF, Count: sliceTriangleCount & 0xFFFF});
      iTriangle += sliceTriangleCount;
      const direction = new n3f32(0, 1, 0);
      direction.RotateX(random.Rand() * (math_2pi / RAND_MAX));
      direction.RotateY(random.Rand() * (math_2pi / RAND_MAX));
      direction.RotateZ(random.Rand() * (math_2pi / RAND_MAX));
      direction.Normalize();
      newExplosion.Particles.Create(collisionPoint, direction, f32(debrisSpeed));
    }
    for(let iExplosion = 0; iExplosion < explosions.length; ++iExplosion) {
      const explosion = explosions[iExplosion];
      if(0 === explosion.Slices.length) {
        explosions[iExplosion] = newExplosion;
        return iExplosion;
      }
    }
    return explosions.push(newExplosion) - 1;
  };

  const decoUpdate = (decoState, secondsLastFrame, relativeSpeed, screenMetrics) => {
    decoState.Stars.Update(screenMetrics, f32(secondsLastFrame));
    decoState.ScoreParticles.Update(f32(secondsLastFrame));
    decoState.Debris.Update(f32(secondsLastFrame));
    const randDebris = random.Rand();
    decoState.Debris.Create(
      new n3f32(200, (randDebris % 2 ? -1 : 1) * (randDebris % 400), (randDebris % 3 ? -1 : 1) * (randDebris % 400)),
      new n3f32(-1, 0, 0), 400, 2
    );
    for(let iParticle = 0; iParticle < decoState.Debris.Particles.Position.length; ++iParticle)
      decoState.Debris.Particles.Position[iParticle].x = f32(decoState.Debris.Particles.Position[iParticle].x - f32(relativeSpeed * secondsLastFrame));
    for(let iExplosion = 0; iExplosion < decoState.Explosions.length; ++iExplosion) {
      const explosion = decoState.Explosions[iExplosion];
      explosion.Update(f32(secondsLastFrame));
      for(let iParticle = 0; iParticle < explosion.Particles.Position.length; ++iParticle)
        explosion.Particles.Position[iParticle].x = f32(explosion.Particles.Position[iParticle].x - f32(relativeSpeed * secondsLastFrame));
    }
    return 0;
  };

  return {MAX_SLICE_TRIANGLES, SStars, SDebris, SScoreParticle, SScoreParticles, SExplosion, SDecoState, decoExplosionAdd, decoUpdate};
})();
