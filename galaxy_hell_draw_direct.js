"use strict";

// Direct JavaScript translation of the Galaxy Hell CPU draw paths in
// galaxy_hell_draw.cpp.
const galaxyHellDrawDirect = (() => {
  const {f32, math_pi_2, n3f32, random, WEAPON_LOAD} = galaxyHellState;
  const {quatf32, m4f32} = galaxyHellPhysics;
  const {EID_INVALID} = llcEngineDirect;
  const {SColorBGRA, SColorFloat, gridBGRA, gridU32, interpolateColor, pixelBlend, setPixel, drawLine, drawTriangle, drawPixels, drawQuadTriangle, transformTriangle} = galaxyHellRasterLH;

  const MAX_LIGHT_RANGE = 10;
  const s1 = value => (Math.trunc(value) << 16) >> 16;
  const DEBRIS_COLORS = Object.freeze([
    new SColorBGRA(0x80, 0xAF, 0xFF),
    new SColorBGRA(0x40, 0x80, 0xFF),
    new SColorBGRA(0x20, 0x80, 0xFF),
    new SColorBGRA(0x00, 0x00, 0xFF),
  ]);

  class SGalaxyHellDrawCache {
    constructor() {
      this.PixelCoords = [];
      this.PixelVertexWeights = [];
      this.ShotPixelCoords = [];
      this.LightPointsWorld = [];
      this.LightColorsWorld = [];
      this.LightPointsModel = [];
      this.LightColorsModel = [];
      this.RenderTargetMetrics = {x: 1280, y: 720};
      this.RenderTarget = null;
      this.DrawShips = null;
      this.ShipNodes = [];
      this.UseGPU = true;
    }
    Clear() {
      this.PixelCoords.length = 0;
      this.PixelVertexWeights.length = 0;
      this.ShotPixelCoords.length = 0;
      this.LightPointsWorld.length = 0;
      this.LightColorsWorld.length = 0;
      this.LightPointsModel.length = 0;
      this.LightColorsModel.length = 0;
      return 0;
    }
  }

  const colorFromU32 = value => new SColorBGRA(value & 0xFF, (value >>> 8) & 0xFF, (value >>> 16) & 0xFF, (value >>> 24) & 0xFF);

  const assignBGRA = (output, color) => {
    output.b = color.b;
    output.g = color.g;
    output.r = color.r;
    output.a = color.a;
    return output;
  };

  const psGalaxyHellFragment = (constants, input, output) => {
    if(0 === input.Surfaces.length || 0 === input.Surfaces[0].Texels.length)
      return 0;
    const image = input.Surfaces[0];
    const unit = {x: image.Metrics.x - .000001, y: image.Metrics.y - .000001};
    const y = (Math.trunc(input.WeightedUV.y * unit.y) >>> 0) % image.Metrics.y;
    const x = (Math.trunc(input.WeightedUV.x * unit.x) >>> 0) % image.Metrics.x;
    const texel = SColorFloat.FromBGRA(image.Get(x, y));
    const ambient = input.Lights.length ? texel.Divided(10 * input.Lights.length) : new SColorFloat();
    const accumulated = new SColorFloat();
    for(const light of input.Lights) {
      const offset = light.Position.Subtract(input.WeightedPosition);
      const distance = offset.LengthSquared();
      const rangeSquared = light.Range * light.Range;
      if(distance > rangeSquared)
        continue;
      accumulated.AddInPlace(ambient);
      if(offset.Dot(input.WeightedNormal) <= 0)
        continue;
      const diffuse = light.Color.Diffuse;
      accumulated.AddInPlace(texel.Multiplied(new SColorFloat(diffuse.r, diffuse.g, diffuse.b, diffuse.a)).Multiplied(Math.max(0, 1 - distance / rangeSquared)));
    }
    const directional = input.WeightedNormal.Dot(constants.LightDirection);
    assignBGRA(output, texel.Multiplied(.2).Added(texel.Multiplied(directional).Clamp()).Added(accumulated.Clamp()).Clamp().BGRA());
    return 0;
  };

  const psGalaxyHell = (constants, input, output) => {
    const shaded = new SColorBGRA();
    psGalaxyHellFragment(constants, input, shaded);
    const emission = input.Material.Emission;
    assignBGRA(output, SColorFloat.FromBGRA(shaded).Added(new SColorFloat(emission.x, emission.y, emission.z, 0)).Clamp().BGRA());
    return 0;
  };

  const getShipRenderNodes = (game, ship, nodes) => {
    nodes.length = 0;
    const state = game.ShipState;
    for(const part of state.SpaceshipManager.ShipParts[ship]) {
      if(state.SpaceshipManager.Orbiters[part].Health.Value <= 0)
        continue;
      for(const entity of state.Engine.Entities.GetChildren(state.ShipPartEntity[part])) {
        if(state.Engine.Entities.Entities[entity].Parent === EID_INVALID)
          continue;
        const node = state.Engine.GetRenderNode(entity);
        if(!state.Engine.Scene.RenderNodes.Flags[node].NoDraw)
          nodes.push(node);
      }
    }
    return 0;
  };

  const drawStars = (stars, targetPixels) => {
    const colors = [
      new SColorBGRA(0xFF, 0xFF, 0xFF),
      new SColorBGRA(0xC0, 0xC0, 0xFF),
      new SColorBGRA(0xFF, 0xC0, 0xC0),
      new SColorBGRA(0xC0, 0xD0, 0xC0),
    ];
    for(let iStar = 0; iStar < stars.Brightness.length; ++iStar) {
      const starPos = stars.Position[iStar];
      const starFinalColor = colors[iStar % colors.length].MultipliedFloat(stars.Brightness[iStar]);
      setPixel(targetPixels, {x: (Math.trunc(starPos.x) << 16) >> 16, y: (Math.trunc(starPos.y) << 16) >> 16}, starFinalColor);
      const brightRadius = 1 + iStar % 3 + random.Rand() % 2;
      const brightRadiusSquared = brightRadius * brightRadius;
      const brightUnit = 1 / brightRadiusSquared;
      for(let y = -brightRadius; y < brightRadius; ++y)
      for(let x = -brightRadius; x < brightRadius; ++x) {
        const brightDistance = f32(f32(x * x) + f32(y * y));
        if(brightDistance <= brightRadiusSquared) {
          const pixelPos = {x: (Math.trunc(f32(starPos.x + f32(x))) << 16) >> 16, y: (Math.trunc(f32(starPos.y + f32(y))) << 16) >> 16};
          if(pixelPos.y >= 0 && pixelPos.y < targetPixels.Metrics.y && pixelPos.x >= 0 && pixelPos.x < targetPixels.Metrics.x) {
            const finalBrightness = 1 - brightDistance * brightUnit * (1 + random.Rand() % 3);
            setPixel(targetPixels, pixelPos, targetPixels.Get(pixelPos.x, pixelPos.y).Added(starFinalColor.MultipliedDouble(finalBrightness)));
          }
        }
      }
    }
    return 0;
  };

  const drawDebris = (targetPixels, debris, matrixVPV, depthBuffer, debrisColors) => {
    const prebrightness = f32(f32(2.5) * f32(1 / debris.Brightness.length));
    for(let iParticle = 0; iParticle < debris.Brightness.length; ++iParticle) {
      const colorShot = SColorFloat.FromBGRA(debrisColors[iParticle % debrisColors.length]);
      const starPos = matrixVPV.Transform(debris.Particles.Position[iParticle]);
      if(starPos.z > 1 || starPos.z < 0)
        continue;
      const pixelCoord = {x: Math.trunc(starPos.x) | 0, y: Math.trunc(starPos.y) | 0};
      if(pixelCoord.y < 0 || pixelCoord.y >= targetPixels.Metrics.y || pixelCoord.x < 0 || pixelCoord.x >= targetPixels.Metrics.x)
        continue;
      const depth = Math.trunc(starPos.z * 0xFFFFFFFF) >>> 0;
      if(depth > depthBuffer.Get(pixelCoord.x, pixelCoord.y))
        continue;
      const brightness = debris.Brightness[iParticle];
      const starFinalColor = colorShot.Multiplied(brightness);
      starFinalColor.g = f32(Math.max(0, f32(starFinalColor.g - f32(1 - Math.min(1, f32(f32(brightness * prebrightness) * f32(iParticle * 2)))))));
      starFinalColor.b = f32(Math.max(0, f32(starFinalColor.b - f32(1 - Math.min(1, f32(f32(brightness * prebrightness) * f32(iParticle)))))));
      const brightRadius = 1.5;
      const brightRadiusSquared = brightRadius * brightRadius;
      const brightUnit = 1 / brightRadiusSquared;
      for(let y = Math.trunc(-brightRadius) - 1, yStop = Math.trunc(brightRadius) + 1; y < yStop; ++y)
      for(let x = Math.trunc(-brightRadius) - 1; x < yStop; ++x) {
        const brightDistance = f32(f32(x * x) + f32(y * y));
        if(brightDistance <= brightRadiusSquared) {
          const blendPos = {x: pixelCoord.x + Math.trunc(x), y: pixelCoord.y + Math.trunc(y)};
          if(blendPos.y < 0 || blendPos.y >= targetPixels.Metrics.y || blendPos.x < 0 || blendPos.x >= targetPixels.Metrics.x)
            continue;
          if(depth > depthBuffer.Get(blendPos.x, blendPos.y))
            continue;
          depthBuffer.Set(blendPos.x, blendPos.y, depth);
          const finalBrightness = 1 - brightDistance * brightUnit;
          targetPixels.Set(blendPos.x, blendPos.y, starFinalColor.Multiplied(finalBrightness).Added(SColorFloat.FromBGRA(targetPixels.Get(blendPos.x, blendPos.y))).Clamp());
        }
      }
    }
    return 0;
  };

  const drawCannonball = (shipState, position, prevPosition, shotDirection, bulletColor, animationTime, matrixVP, targetPixels, depthBuffer, drawCache) => {
    let pixelsDrawn = 0;
    const absanim = Math.abs(f32(Math.sin(f32(f32(animationTime) * 2))));
    let matrixTransform = new m4f32();
    matrixTransform.Identity();
    matrixTransform.SetTranslation(position, false);
    const image = {Metrics: {x: 1, y: 1286}, Texels: Array.from({length: 1286}, () => bulletColor.BGRA())};
    {
      const matrixTransformVP = matrixTransform.Multiplied(matrixVP);
      getLightArraysForModel(matrixTransform.GetTranslation(), drawCache.LightPointsWorld, drawCache.LightColorsWorld, drawCache.LightPointsModel, drawCache.LightColorsModel);
      const mesh = shipState.GetGeometry(shipState.GetModelMesh(galaxyHellSetup.SHIP_GEOMETRY.Sphere));
      for(let iTriangle = 0; iTriangle < mesh.Triangles.length; ++iTriangle) {
        drawCache.PixelCoords.length = 0;
        drawCache.PixelVertexWeights.length = 0;
        pixelsDrawn += drawQuadTriangle(targetPixels, mesh, iTriangle, matrixTransform, matrixTransformVP, shipState.Scene.Global.LightVector, drawCache.PixelCoords, drawCache.PixelVertexWeights, image, drawCache.LightPointsModel, drawCache.LightColorsModel, depthBuffer,
          (pixels, pixelCoord, color) => {
            pixels.Set(pixelCoord.x, pixelCoord.y, interpolateColor(SColorFloat.FromBGRA(color), bulletColor, absanim).Clamp());
            return 0;
          }
        );
      }
    }
    {
      for(let y = 0; y < image.Metrics.y; ++y)
        image.Texels[y].a = (y * 2) & 0xFF;
      const direction = n3f32.copy(shotDirection);
      const blurLength = direction.Length();
      const matrixScale = new m4f32();
      matrixScale.Scale(1, blurLength, 1, true);
      direction.Normalize();
      const lengthSquaredXZ = f32(f32(shotDirection.x * shotDirection.x) + f32(shotDirection.z * shotDirection.z));
      const lengthXZ = lengthSquaredXZ ? Math.sqrt(lengthSquaredXZ) : 0;
      const normalizedX = lengthXZ ? f32(shotDirection.x / lengthXZ) : f32(shotDirection.x);
      const normalizedZ = lengthXZ ? f32(shotDirection.z / lengthXZ) : f32(shotDirection.z);
      const normalizedLengthSquared = f32(f32(normalizedX * normalizedX) + f32(normalizedZ * normalizedZ));
      const lengthsProduct = normalizedLengthSquared ? Math.sqrt(normalizedLengthSquared) : 0;
      let angleY = lengthsProduct ? Math.acos(normalizedX / lengthsProduct) : 0;
      if(shotDirection.z >= 0)
        angleY *= -1;
      const qrz = new quatf32();
      const qry = new quatf32();
      qrz.CreateFromAxisAngle(new n3f32(0, 0, 1), math_pi_2).Normalize();
      qry.CreateFromAxisAngle(new n3f32(0, 1, 0), angleY).Normalize();
      const matrixRotationZ = new m4f32();
      const matrixRotationY = new m4f32();
      matrixRotationZ.SetOrientation(qrz);
      matrixRotationY.SetOrientation(qry);
      matrixTransform = matrixScale.Multiplied(matrixRotationZ).Multiplied(matrixRotationY);
      matrixTransform.SetTranslation(position, false);
      const matrixTransformVP = matrixTransform.Multiplied(matrixVP);
      drawCache.LightPointsModel.length = 0;
      drawCache.LightColorsModel.length = 0;
      const mesh = shipState.GetGeometry(shipState.GetModelMesh(galaxyHellSetup.SHIP_GEOMETRY.Cylinder));
      for(let iTriangle = 0; iTriangle < mesh.Triangles.length; ++iTriangle) {
        drawCache.PixelCoords.length = 0;
        drawCache.PixelVertexWeights.length = 0;
        pixelsDrawn += drawQuadTriangle(targetPixels, mesh, iTriangle, matrixTransform, matrixTransformVP, shipState.Scene.Global.LightVector, drawCache.PixelCoords, drawCache.PixelVertexWeights, image, drawCache.LightPointsModel, drawCache.LightColorsModel, depthBuffer,
          (pixels, pixelCoord, color) => {
            const factor = color.a / 255;
            const source = color.MultipliedDouble(1 - factor);
            const target = pixels.Get(pixelCoord.x, pixelCoord.y).MultipliedDouble(factor);
            pixels.Set(pixelCoord.x, pixelCoord.y, source.Added(target));
            return 0;
          }
        );
      }
    }
    void prevPosition;
    return pixelsDrawn;
  };

  const drawShots = (targetPixels, shipState, shots, matrixVPV, animationTime, shipCore, weapon, depthBuffer, pixelCoordsCache, drawCache) => {
    let colorShot = new SColorFloat(1, 1, 1);
    const brightRadius = 1;
    let intensity = 1;
    let line = true;
    if(WEAPON_LOAD.Cannonball === weapon.Shot.Type) {
      colorShot = shipCore.Team ? new SColorFloat(1, .25, .75) : new SColorFloat(.2, 1, .65);
      line = false;
    }
    else if(WEAPON_LOAD.Ray === weapon.Shot.Type) {
      colorShot = new SColorFloat(1, .1, 0);
      intensity = 2;
    }
    else if(WEAPON_LOAD.Bullet === weapon.Shot.Type) {
      colorShot = new SColorFloat(.25, .25, .25);
      intensity = .25;
    }
    else if(WEAPON_LOAD.Shot === weapon.Shot.Type) {
      colorShot = new SColorFloat(.5, .5, .5);
      intensity = .25;
    }
    else if(WEAPON_LOAD.Rocket === weapon.Shot.Type) {
      colorShot = shipCore.Team ? new SColorFloat(1, .125, .25) : new SColorFloat(1, .780, .25);
      line = false;
    }
    else if(WEAPON_LOAD.Missile === weapon.Shot.Type) {
      colorShot = shipCore.Team ? new SColorFloat(1, .025, .05) : new SColorFloat(0, 1, 1);
      line = false;
    }
    const targetMetrics = targetPixels.Metrics;
    for(let iShot = 0; iShot < shots.Brightness.length; ++iShot) {
      const brightness = shots.Brightness[iShot];
      pixelCoordsCache.length = 0;
      const starPosPrev = shots.PositionDraw[iShot];
      const starPos = shots.Particles.Position[iShot];
      const raySegment = {A: matrixVPV.Transform(starPos), B: matrixVPV.Transform(starPosPrev)};
      if(raySegment.A.z < 0 || raySegment.A.z > 1 || raySegment.B.z < 0 || raySegment.B.z > 1)
        continue;
      drawLine(targetMetrics, raySegment, pixelCoordsCache, depthBuffer);
      if(!line)
        drawCannonball(shipState, starPos, starPosPrev, shots.Particles.Direction[iShot], colorShot, animationTime, matrixVPV, targetPixels, depthBuffer, drawCache);
      const pixelCoordUnit = 1 / pixelCoordsCache.length;
      const countPixelCoords = pixelCoordsCache.length;
      for(let iPixelCoord = 0; iPixelCoord < countPixelCoords; ++iPixelCoord) {
        const pixelCoord = pixelCoordsCache[iPixelCoord];
        if(pixelCoord.z < 0 || pixelCoord.z > 1 || pixelCoord.y < 0 || pixelCoord.y >= targetMetrics.y || pixelCoord.x < 0 || pixelCoord.x >= targetMetrics.x)
          continue;
        targetPixels.Set(Math.trunc(pixelCoord.x) >>> 0, Math.trunc(pixelCoord.y) >>> 0, colorShot);
        const depth = Math.trunc(pixelCoord.z * 0xFFFFFFFF) >>> 0;
        const brightRadiusSquared = brightRadius * brightRadius;
        const brightUnit = 1 / brightRadiusSquared * brightness;
        for(let y = -brightRadius; y < brightRadius; ++y)
        for(let x = -brightRadius; x < brightRadius; ++x) {
          const brightDistance = f32(f32(x * x) + f32(y * y));
          if(brightDistance <= brightRadiusSquared) {
            const blendPos = {x: Math.trunc(pixelCoord.x) + x, y: Math.trunc(pixelCoord.y) + y};
            if(blendPos.y < 0 || blendPos.y >= targetMetrics.y || blendPos.x < 0 || blendPos.x >= targetMetrics.x)
              continue;
            if(depth > depthBuffer.Get(blendPos.x, blendPos.y))
              continue;
            depthBuffer.Set(blendPos.x, blendPos.y, depth);
            const finalBrightness = line
              ? brightDistance * brightUnit * pixelCoordUnit * (countPixelCoords - 1 - iPixelCoord)
              : 1 - brightDistance * brightUnit;
            const pixelColor = interpolateColor(SColorFloat.FromBGRA(targetPixels.Get(blendPos.x, blendPos.y)), colorShot, finalBrightness * intensity);
            targetPixels.Set(blendPos.x, blendPos.y, pixelColor.Clamp());
          }
        }
      }
    }
    return 0;
  };

  const getLightArraysFromDebris = (decoState, lightPoints, lightColors, debrisColors) => {
    for(let iParticle = 0; iParticle < decoState.Debris.Particles.Position.length; ++iParticle) {
      lightPoints.push(n3f32.copy(decoState.Debris.Particles.Position[iParticle]));
      const colorShot = SColorFloat.FromBGRA(debrisColors[iParticle % debrisColors.length]);
      lightColors.push(colorShot.Multiplied(decoState.Debris.Brightness[iParticle]).BGRA());
    }
    return 0;
  };

  const getLightArraysFromShips = (shipState, lightPoints, lightColors) => {
    const colorLightPlayer = new SColorBGRA(0xFF, 0x88, 0xFF);
    const colorLightEnemy = new SColorBGRA(0xFF, 0x88, 0x88);
    for(let iShip = 0; iShip < shipState.SpaceshipManager.ShipCores.length; ++iShip) {
      lightPoints.push(n3f32.copy(shipState.GetShipPosition(iShip)));
      const ship = shipState.SpaceshipManager.ShipCores[iShip];
      lightColors.push(SColorBGRA.copy(0 === ship.Team ? colorLightPlayer : colorLightEnemy));
      for(let iPart = 0; iPart < shipState.SpaceshipManager.ShipParts[iShip].length; ++iPart) {
        const shipPart = shipState.SpaceshipManager.Orbiters[shipState.SpaceshipManager.ShipParts[iShip][iPart]];
        const shotType = shipState.WeaponManager.Weapons[shipPart.Weapon].Shot.Type;
        const colorShot =
          WEAPON_LOAD.Ray === shotType ? new SColorFloat(1, .1, 0) :
          WEAPON_LOAD.Cannonball === shotType ? (ship.Team ? new SColorFloat(1, .125, .25) : new SColorFloat(.2, 1, .65)) :
          WEAPON_LOAD.Bullet === shotType ? new SColorFloat(.5, .5, .5) :
          SColorFloat.FromBGRA(new SColorBGRA(0xFF, 0xFF, 0xFF));
        const shots = shipState.WeaponManager.Shots[shipPart.Weapon];
        for(let iShot = 0; iShot < shots.Particles.Position.length; ++iShot) {
          lightPoints.push(n3f32.copy(shots.Particles.Position[iShot]));
          lightColors.push(colorShot.BGRA());
        }
      }
    }
    return 0;
  };

  const getLightArrays = (shipState, decoState, lightPoints, lightColors, debrisColors) => {
    getLightArraysFromShips(shipState, lightPoints, lightColors);
    getLightArraysFromDebris(decoState, lightPoints, lightColors, debrisColors);
    return 0;
  };

  const getLightArraysForModel = (modelPosition, lightPointsWorld, lightColorsWorld, lightPointsModel, lightColorsModel) => {
    lightPointsModel.length = 0;
    lightColorsModel.length = 0;
    for(let iLightPoint = 0; iLightPoint < lightPointsWorld.length; ++iLightPoint) {
      const lightPoint = lightPointsWorld[iLightPoint];
      if(lightPoint.Subtract(modelPosition).LengthSquared() < MAX_LIGHT_RANGE * MAX_LIGHT_RANGE) {
        lightPointsModel.push(lightPoint);
        lightColorsModel.push(lightColorsWorld[iLightPoint]);
      }
    }
    return 0;
  };

  const drawOrbiter = (shipState, iPartEntity, shipColor, animationTime, matrixVP, targetPixels, depthBuffer, drawCache) => {
    let pixelsDrawn = 0;
    const entityChildren = shipState.Engine.GetChildren(iPartEntity);
    const absanim = Math.abs(f32(Math.sin(f32(f32(animationTime) * 3))));
    const shadedColor = absanim < .5 ? new SColorFloat() : shipColor.Multiplied(absanim * .5);
    for(let iEntity = 0; iEntity < entityChildren.length; ++iEntity) {
      const iEntityChild = entityChildren[iEntity];
      const entityChild = shipState.GetNode(iEntityChild);
      if(EID_INVALID === shipState.Engine.Entities.Entities[iEntityChild].Parent)
        continue;
      if(shipState.Engine.Scene.RenderNodes.Flags[shipState.Engine.GetRenderNode(iEntityChild)].NoDraw)
        continue;
      const matrixTransform = shipState.GetTransform(iEntityChild);
      const matrixTransformVP = matrixTransform.Multiplied(matrixVP);
      getLightArraysForModel(matrixTransform.GetTranslation(), drawCache.LightPointsWorld, drawCache.LightColorsWorld, drawCache.LightPointsModel, drawCache.LightColorsModel);
      const mesh = shipState.GetGeometry(entityChild.Mesh);
      const skin = shipState.Engine.Scene.Graphics.Skins.Elements[entityChild.Skin];
      const image = shipState.GetImage(skin.Textures[0]);
      for(let iTriangle = 0; iTriangle < mesh.Triangles.length; ++iTriangle) {
        drawCache.PixelCoords.length = 0;
        drawCache.PixelVertexWeights.length = 0;
        pixelsDrawn += drawQuadTriangle(targetPixels, mesh, iTriangle, matrixTransform, matrixTransformVP, shipState.Scene.Global.LightVector, drawCache.PixelCoords, drawCache.PixelVertexWeights, image, drawCache.LightPointsModel, drawCache.LightColorsModel, depthBuffer,
          (pixels, pixelCoord, color) => {
            pixels.Set(pixelCoord.x, pixelCoord.y, SColorFloat.FromBGRA(color).Added(shadedColor).Clamp());
            return 1;
          }
        );
      }
    }
    return pixelsDrawn;
  };

  const drawExplosion = (solarSystem, explosion, matrixView, targetPixels, depthBuffer, drawCache) => {
    const skin = solarSystem.ShipState.Engine.Scene.Graphics.Skins.Elements[explosion.IndexImage];
    const image = solarSystem.ShipState.GetImage(skin.Textures[0]);
    const mesh = solarSystem.ShipState.GetGeometry(explosion.IndexMesh);
    for(let iExplosionPart = 0; iExplosionPart < explosion.Particles.Position.length; ++iExplosionPart) {
      const sliceMesh = explosion.Slices[iExplosionPart];
      const matrixPart = new m4f32();
      matrixPart.Identity();
      if(iExplosionPart % 5) matrixPart.RotationY(solarSystem.DecoState.AnimationTime * 2);
      if(iExplosionPart % 3) matrixPart.RotationX(solarSystem.DecoState.AnimationTime * 2);
      if(iExplosionPart % 2) matrixPart.RotationZ(solarSystem.DecoState.AnimationTime * 2);
      matrixPart.SetTranslation(explosion.Particles.Position[iExplosionPart], false);
      const matrixTransformView = matrixPart.Multiplied(matrixView);
      getLightArraysForModel(matrixPart.GetTranslation(), drawCache.LightPointsWorld, drawCache.LightColorsWorld, drawCache.LightPointsModel, drawCache.LightColorsModel);
      for(let iTriangle = 0, countTriangles = sliceMesh.Count; iTriangle < countTriangles; ++iTriangle) {
        drawCache.PixelCoords.length = 0;
        drawCache.PixelVertexWeights.length = 0;
        const iActualTriangle = sliceMesh.Offset + iTriangle;
        let triangleWorld = mesh.Triangles[iActualTriangle];
        let normal = mesh.Normals[iActualTriangle * 3];
        let triangleTexCoords = mesh.TextureCoords[iActualTriangle];
        let triangleScreen = transformTriangle(triangleWorld, matrixTransformView);
        if(triangleScreen.A.z < 0 || triangleScreen.A.z >= 1 || triangleScreen.B.z < 0 || triangleScreen.B.z >= 1 || triangleScreen.C.z < 0 || triangleScreen.C.z >= 1)
          continue;
        if(triangleScreen.A.z <= 0 || triangleScreen.B.z <= 0 || triangleScreen.C.z <= 0)
          continue;

        triangleWorld = transformTriangle(triangleWorld, matrixPart);
        normal = matrixPart.TransformDirection(normal).Normalize();
        drawTriangle(targetPixels.Metrics, triangleScreen, drawCache.PixelCoords, drawCache.PixelVertexWeights, depthBuffer);
        drawPixels(targetPixels, triangleWorld, normal, triangleTexCoords, solarSystem.ShipState.Scene.Global.LightVector, drawCache.PixelCoords, drawCache.PixelVertexWeights, image, drawCache.LightPointsModel, drawCache.LightColorsModel);
        drawCache.PixelCoords.length = 0;
        drawCache.PixelVertexWeights.length = 0;
        triangleScreen = {A: triangleScreen.A, B: triangleScreen.C, C: triangleScreen.B};
        triangleWorld = {A: triangleWorld.A, B: triangleWorld.C, C: triangleWorld.B};
        triangleTexCoords = {A: triangleTexCoords.A, B: triangleTexCoords.C, C: triangleTexCoords.B};
        normal = normal.Scaled(-1);
        drawTriangle(targetPixels.Metrics, triangleScreen, drawCache.PixelCoords, drawCache.PixelVertexWeights, depthBuffer);
        drawPixels(targetPixels, triangleWorld, normal, triangleTexCoords, solarSystem.ShipState.Scene.Global.LightVector, drawCache.PixelCoords, drawCache.PixelVertexWeights, image, drawCache.LightPointsModel, drawCache.LightColorsModel);
      }
    }
    return 0;
  };

  const drawScoreParticles = (targetPixels, debris, matrixVPV, depthBuffer, font) => {
    for(let iParticle = 0; iParticle < debris.Scores.length; ++iParticle) {
      const starPos = matrixVPV.Transform(debris.Particles.Position[iParticle]);
      if(starPos.z > 1 || starPos.z < 0)
        continue;
      const pixelCoord = {x: s1(starPos.x), y: s1(starPos.y)};
      if(pixelCoord.y < 0 || pixelCoord.y >= targetPixels.Metrics.y || pixelCoord.x < 0 || pixelCoord.x >= targetPixels.Metrics.x)
        continue;
      const depth = Math.trunc(starPos.z * 0xFFFFFFFF) >>> 0;
      if(depth > depthBuffer.Get(pixelCoord.x, pixelCoord.y))
        continue;

      const particle = debris.Scores[iParticle];
      const starFinalColor = new SColorFloat(0, 1, 0);
      starFinalColor.r = f32(starFinalColor.r + f32(1 - Math.min(1, particle.Brightness)));
      starFinalColor.g = f32(starFinalColor.g - f32(1 - Math.min(1, particle.Brightness)));
      starFinalColor.b = f32(starFinalColor.b - f32(1 - Math.min(1, particle.Brightness)));
      starFinalColor.Clamp();
      starFinalColor.a = starFinalColor.g;
      const finalText = `${particle.Score}`;
      const rectText = {
        Offset: {x: s1(pixelCoord.x - ((font.CharSize.x * finalText.length) >> 1)), y: s1(pixelCoord.y - (font.CharSize.y >> 1))},
        Size: {x: s1(font.CharSize.x * finalText.length), y: s1(font.CharSize.y)},
      };
      const dstCoords = gpk.textLineRaster(targetPixels.Metrics, font, rectText, finalText);
      for(let iCoord = 0; iCoord < dstCoords.length; ++iCoord)
        pixelBlend(targetPixels, dstCoords[iCoord], starFinalColor);
    }
    return 0;
  };

  const getShipLabelCoords = (solarSystem, iShip, matrixVP, targetMetrics, font) => {
    const shipCore = solarSystem.ShipState.SpaceshipManager.ShipCores[iShip];
    if(iShip >= solarSystem.PlayState.Constants.Players || shipCore.Team)
      return [];
    const matrixTransform = solarSystem.ShipState.GetTransform(solarSystem.ShipState.ShipCoreEntity[iShip]);
    const starWorld = matrixTransform.GetTranslation().Add(new n3f32(0, 8, 0));
    const starPos = matrixVP.Transform(starWorld);
    starPos.x = f32(Math.max(20, Math.min(targetMetrics.x - 20, starPos.x)));
    starPos.y = f32(Math.max(20, Math.min(targetMetrics.y - 20, starPos.y)));
    const pixelCoord = {x: Math.trunc(starPos.x) | 0, y: Math.trunc(starPos.y) | 0};
    const finalText = solarSystem.Pilots[iShip].Name;
    const rectText = {
      Offset: {x: s1(pixelCoord.x - ((font.CharSize.x * finalText.length) >> 1)), y: s1(pixelCoord.y - (font.CharSize.y >> 1))},
      Size: {x: s1(font.CharSize.x * finalText.length), y: s1(font.CharSize.y)},
    };
    return gpk.textLineRaster(targetMetrics, font, rectText, finalText);
  };

  const drawShipLabel = (solarSystem, iShip, matrixVP, targetPixels, font) => {
    const dstCoords = getShipLabelCoords(solarSystem, iShip, matrixVP, targetPixels.Metrics, font);
    if(0 === dstCoords.length)
      return 0;
    const shipCore = solarSystem.ShipState.SpaceshipManager.ShipCores[iShip];
    const playerColor = colorFromU32(solarSystem.Pilots[iShip].Color);
    for(let iCoord = 0; iCoord < dstCoords.length; ++iCoord) {
      const dstCoord = dstCoords[iCoord];
      if(dstCoord.x >= 0 && dstCoord.x < targetPixels.Metrics.x && dstCoord.y >= 0 && dstCoord.y < targetPixels.Metrics.y) {
        const finalColor = shipCore.Health > 0
          ? playerColor
          : interpolateColor(SColorFloat.FromBGRA(playerColor), SColorFloat.FromBGRA(targetPixels.Get(dstCoord.x, dstCoord.y)), f32(.8)).BGRA();
        setPixel(targetPixels, dstCoord, finalColor);
      }
    }
    return 0;
  };

  const drawShip = (solarSystem, iShip, matrixVP, targetPixels, depthBuffer, drawCache, font) => {
    let pixelsDrawn = 0;
    const playerColor = SColorFloat.FromBGRA(iShip < solarSystem.PlayState.Constants.Players
      ? colorFromU32(solarSystem.Pilots[iShip].Color)
      : new SColorBGRA(0, 0, 0xFF));
    const shipParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShip];
    for(let iPart = 0; iPart < shipParts.length; ++iPart) {
      const shipPart = solarSystem.ShipState.SpaceshipManager.Orbiters[shipParts[iPart]];
      if(shipPart.Health.Value <= 0)
        continue;
      pixelsDrawn += drawOrbiter(solarSystem.ShipState, solarSystem.ShipState.ShipPartEntity[shipParts[iPart]], playerColor, solarSystem.DecoState.AnimationTime, matrixVP, targetPixels, depthBuffer, drawCache);
    }
    drawShipLabel(solarSystem, iShip, matrixVP, targetPixels, font);
    return pixelsDrawn;
  };

  const solarSystemDraw = (solarSystem, drawCache) => {
    const metrics = drawCache.RenderTargetMetrics;
    if(!drawCache.RenderTarget || drawCache.RenderTarget.Color.Metrics.x !== metrics.x || drawCache.RenderTarget.Color.Metrics.y !== metrics.y)
      drawCache.RenderTarget = {Color: new gridBGRA(metrics.x, metrics.y), DepthStencil: new gridU32(metrics.x, metrics.y)};
    const targetPixels = drawCache.RenderTarget.Color;
    const depthBuffer = drawCache.RenderTarget.DepthStencil;
    if(0 === targetPixels.Texels.length)
      return 1;
    targetPixels.Clear();
    depthBuffer.Clear();
    drawStars(solarSystem.DecoState.Stars, targetPixels);

    const matrixView = new m4f32();
    const camera = solarSystem.ShipState.Scene.Global.Camera[solarSystem.ShipState.Scene.Global.CameraMode];
    matrixView.LookAt(camera.Position, camera.Target, new n3f32(0, 1, 0));
    matrixView.MultiplyInPlace(solarSystem.ShipState.Scene.Global.MatrixProjection);
    drawCache.LightPointsWorld.length = 0;
    drawCache.LightColorsWorld.length = 0;
    getLightArrays(solarSystem.ShipState, solarSystem.DecoState, drawCache.LightPointsWorld, drawCache.LightColorsWorld, DEBRIS_COLORS);
    if(drawCache.UseGPU && drawCache.DrawShips)
      drawCache.DrawShips(solarSystem, drawCache, matrixView);
    else {
      for(let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
        const ship = solarSystem.ShipState.SpaceshipManager.ShipCores[iShip];
        if(ship.Health <= 0 && ship.Team)
          continue;
        drawShip(solarSystem, iShip, matrixView, targetPixels, depthBuffer, drawCache, solarSystem.DecoState.FontManager.Fonts[10]);
      }
    }
    if(!(drawCache.UseGPU && drawCache.DrawShips)) {
      for(let iExplosion = 0; iExplosion < solarSystem.DecoState.Explosions.length; ++iExplosion) {
        const explosion = solarSystem.DecoState.Explosions[iExplosion];
        if(0 === explosion.Slices.length)
          continue;
        drawExplosion(solarSystem, explosion, matrixView, targetPixels, depthBuffer, drawCache);
      }
    }
    for(let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
      const shipCore = solarSystem.ShipState.SpaceshipManager.ShipCores[iShip];
      const shipParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShip];
      for(let iPart = 0; iPart < shipParts.length; ++iPart) {
        const orbiter = solarSystem.ShipState.SpaceshipManager.Orbiters[shipParts[iPart]];
        const weapon = solarSystem.ShipState.WeaponManager.Weapons[orbiter.Weapon];
        drawShots(targetPixels, solarSystem.ShipState, solarSystem.ShipState.WeaponManager.Shots[orbiter.Weapon], matrixView, solarSystem.DecoState.AnimationTime, shipCore, weapon, depthBuffer, drawCache.ShotPixelCoords, drawCache);
      }
    }
    drawDebris(targetPixels, solarSystem.DecoState.Debris, matrixView, depthBuffer, DEBRIS_COLORS);
    drawScoreParticles(targetPixels, solarSystem.DecoState.ScoreParticles, matrixView, depthBuffer, solarSystem.DecoState.FontManager.Fonts[8]);
    return 0;
  };

  return {MAX_LIGHT_RANGE, DEBRIS_COLORS, SGalaxyHellDrawCache, colorFromU32, psGalaxyHellFragment, psGalaxyHell, getShipRenderNodes, drawStars, drawDebris, drawScoreParticles, drawCannonball, drawShots, getLightArraysFromDebris, getLightArraysFromShips, getLightArrays, getLightArraysForModel, drawOrbiter, drawExplosion, getShipLabelCoords, drawShipLabel, drawShip, solarSystemDraw};
})();
