"use strict";

// Direct JavaScript translation of the Galaxy Hell paths in gpk_color.h and
// gpk_raster_lh.cpp. Pixel storage remains BGRA and depth remains uint32_t.
const galaxyHellRasterLH = (() => {
  const {f32, n3f32} = galaxyHellState;

  const clamped = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
  const u0 = value => Math.trunc(value) & 0xFF;
  const s1 = value => (Math.trunc(value) << 16) >> 16;
  const u2 = value => Math.trunc(value) >>> 0;

  class SColorBGRA {
    constructor(b, g, r, a) {
      if(0 === arguments.length) b = g = r = a = 0;
      else if(3 === arguments.length) a = 0xFF;
      this.b = u0(b); this.g = u0(g); this.r = u0(r); this.a = u0(a);
    }
    static copy(color) { return new SColorBGRA(color.b, color.g, color.r, color.a); }
    MultipliedFloat(scalar) {
      return new SColorBGRA(
        u0(clamped(f32(this.b * scalar), 0, 255)),
        u0(clamped(f32(this.g * scalar), 0, 255)),
        u0(clamped(f32(this.r * scalar), 0, 255)),
        this.a
      );
    }
    MultipliedDouble(scalar) {
      return new SColorBGRA(
        u0(clamped(this.b * scalar, 0, 255)),
        u0(clamped(this.g * scalar, 0, 255)),
        u0(clamped(this.r * scalar, 0, 255)),
        this.a
      );
    }
    Added(color) { return new SColorBGRA(Math.min(this.b + color.b, 255), Math.min(this.g + color.g, 255), Math.min(this.r + color.r, 255), this.a); }
  }

  class SColorFloat {
    constructor(r, g, b, a) {
      if(0 === arguments.length) r = g = b = a = 0;
      else if(3 === arguments.length) a = 1;
      this.r = f32(r); this.g = f32(g); this.b = f32(b); this.a = f32(a);
    }
    static FromBGRA(color) {
      return new SColorFloat(f32(color.r * f32(1 / 255)), f32(color.g * f32(1 / 255)), f32(color.b * f32(1 / 255)), f32(color.a * f32(1 / 255)));
    }
    Multiplied(value) {
      if(value instanceof SColorFloat)
        return new SColorFloat(f32(this.r * value.r), f32(this.g * value.g), f32(this.b * value.b), this.a);
      if(value instanceof SColorBGRA)
        return new SColorFloat(f32(this.r * f32(value.r * f32(1 / 255))), f32(this.g * f32(value.g * f32(1 / 255))), f32(this.b * f32(value.b * f32(1 / 255))), this.a);
      return new SColorFloat(f32(this.r * value), f32(this.g * value), f32(this.b * value), this.a);
    }
    Divided(value) { return new SColorFloat(f32(this.r / value), f32(this.g / value), f32(this.b / value), this.a); }
    Added(color) { return new SColorFloat(f32(this.r + color.r), f32(this.g + color.g), f32(this.b + color.b), this.a); }
    AddInPlace(color) {
      this.r = f32(this.r + color.r); this.g = f32(this.g + color.g); this.b = f32(this.b + color.b);
      return this;
    }
    Clamp() {
      this.r = f32(clamped(this.r, 0, 1)); this.g = f32(clamped(this.g, 0, 1)); this.b = f32(clamped(this.b, 0, 1));
      return this;
    }
    BGRA() { return new SColorBGRA(u0(f32(this.b * 255)), u0(f32(this.g * 255)), u0(f32(this.r * 255)), u0(f32(this.a * 255))); }
  }

  class gridBGRA {
    constructor(width, height) {
      this.Metrics = {x: width >>> 0, y: height >>> 0};
      this.Texels = new Uint8Array((width * height * 4) >>> 0);
    }
    Clear() { this.Texels.fill(0); }
    Get(x, y) {
      const offset = ((y * this.Metrics.x + x) * 4) >>> 0;
      return new SColorBGRA(this.Texels[offset], this.Texels[offset + 1], this.Texels[offset + 2], this.Texels[offset + 3]);
    }
    Set(x, y, color) {
      const value = color instanceof SColorFloat ? color.BGRA() : color;
      const offset = ((y * this.Metrics.x + x) * 4) >>> 0;
      this.Texels[offset] = value.b; this.Texels[offset + 1] = value.g; this.Texels[offset + 2] = value.r; this.Texels[offset + 3] = value.a;
    }
  }

  class gridU32 {
    constructor(width, height) {
      this.Metrics = {x: width >>> 0, y: height >>> 0};
      this.Texels = new Uint32Array((width * height) >>> 0);
    }
    Clear() { this.Texels.fill(0xFFFFFFFF); }
    Get(x, y) { return this.Texels[(y * this.Metrics.x + x) >>> 0]; }
    Set(x, y, value) { this.Texels[(y * this.Metrics.x + x) >>> 0] = value >>> 0; }
  }

  const interpolateColor = (a, b, factor) => a.Multiplied(1 - factor).Added(b.Multiplied(factor));

  const pixelBlend = (pixels, position, color) => {
    if(position.x >= 0 && position.x < pixels.Metrics.x && position.y >= 0 && position.y < pixels.Metrics.y) {
      const sourcePixel = SColorFloat.FromBGRA(pixels.Get(position.x, position.y));
      const sourceBGRA = color instanceof SColorFloat ? color.BGRA() : color;
      const sourceColor = SColorFloat.FromBGRA(sourceBGRA);
      pixels.Set(position.x, position.y, interpolateColor(sourcePixel, sourceColor, f32(sourceBGRA.a / 255)));
      return 1;
    }
    return 0;
  };

  const setPixel = (pixels, position, color) => {
    if(position.x >= 0 && position.x < pixels.Metrics.x && position.y >= 0 && position.y < pixels.Metrics.y) {
      const source = color instanceof SColorFloat ? color.BGRA() : color;
      const target = pixels.Get(position.x, position.y);
      pixels.Set(position.x, position.y, new SColorBGRA(source.b, source.g, source.r, clamped(target.a + source.a, 0, 255)));
      return 1;
    }
    return 0;
  };

  const drawLine = (offscreenMetrics, lineFloat, pixelCoords, depthBuffer) => {
    const line = {
      A: {x: Math.trunc(lineFloat.A.x) | 0, y: Math.trunc(lineFloat.A.y) | 0},
      B: {x: Math.trunc(lineFloat.B.x) | 0, y: Math.trunc(lineFloat.B.y) | 0},
    };
    const xDiff = Math.trunc(Math.abs(line.B.x - line.A.x)) | 0;
    const yDiff = -Math.trunc(Math.abs(line.B.y - line.A.y)) | 0;
    const sx = line.A.x < line.B.x ? 1 : -1;
    const sy = line.A.y < line.B.y ? 1 : -1;
    let error = xDiff + yDiff;
    const yAxis = Math.abs(yDiff) > xDiff;
    if(line.A.x >= 0 && line.A.x < offscreenMetrics.x && line.A.y >= 0 && line.A.y < offscreenMetrics.y && lineFloat.A.z >= 0 && lineFloat.A.z <= 1) {
      const intZ = u2(0x0FFFFFFF * lineFloat.A.z);
      if(depthBuffer.Get(line.A.x, line.A.y) > intZ) {
        depthBuffer.Set(line.A.x, line.A.y, intZ);
        pixelCoords.push(n3f32.copy(lineFloat.A));
      }
    }
    const factorUnit = 1 / (yAxis ? Math.abs(yDiff) : xDiff);
    while(true) {
      if(line.A.x === line.B.x && line.A.y === line.B.y)
        break;
      const e2 = 2 * error;
      if(e2 >= yDiff) {
        error += yDiff;
        line.A.x += sx;
        if(line.A.x >= 0 && line.A.x < offscreenMetrics.x && line.A.y >= 0 && line.A.y < offscreenMetrics.y) {
          const factor = 1 / (yAxis ? factorUnit * line.A.y : factorUnit * line.A.x);
          const finalZ = f32(lineFloat.A.z * (1 - factor) + lineFloat.B.z * factor);
          if(finalZ > 0 && finalZ < 1) {
            const intZ = u2(0x0FFFFFFF * finalZ);
            if(depthBuffer.Get(line.A.x, line.A.y) > intZ) {
              depthBuffer.Set(line.A.x, line.A.y, intZ);
              pixelCoords.push(new n3f32(line.A.x, line.A.y, finalZ));
            }
          }
        }
      }
      if(e2 <= xDiff) {
        error += xDiff;
        line.A.y += sy;
        if(line.A.x >= 0 && line.A.x < offscreenMetrics.x && line.A.y >= 0 && line.A.y < offscreenMetrics.y) {
          const factor = 1 / (yAxis ? factorUnit * line.A.y : factorUnit * line.A.x);
          const finalZ = f32(lineFloat.A.z * (1 - factor) + lineFloat.B.z * factor);
          if(finalZ > 0 && finalZ < 1) {
            const intZ = u2(0x0FFFFFFF * finalZ);
            if(depthBuffer.Get(line.A.x, line.A.y) > intZ) {
              depthBuffer.Set(line.A.x, line.A.y, intZ);
              pixelCoords.push(new n3f32(line.A.x, line.A.y, finalZ));
            }
          }
        }
      }
    }
    return 0;
  };

  const orient2d = (start, edge, point) => edge.x * (point.y - start.y) - edge.y * (point.x - start.x);

  const drawTriangle = (targetSize, triangle, pixelCoords, proportions, depthBuffer) => {
    let minX = s1(Math.min(triangle.A.x, triangle.B.x, triangle.C.x));
    let minY = s1(Math.min(triangle.A.y, triangle.B.y, triangle.C.y));
    let maxX = s1(Math.max(triangle.A.x, triangle.B.x, triangle.C.x));
    let maxY = s1(Math.max(triangle.A.y, triangle.B.y, triangle.C.y));
    minX = Math.max(minX, 0); minY = Math.max(minY, 0);
    maxX = Math.min(maxX, s1((targetSize.x | 0) - 1)); maxY = Math.min(maxY, s1((targetSize.y | 0) - 1));
    const edgeBC = {x: f32(triangle.C.x - triangle.B.x), y: f32(triangle.C.y - triangle.B.y)};
    const edgeCA = {x: f32(triangle.A.x - triangle.C.x), y: f32(triangle.A.y - triangle.C.y)};
    const edgeAB = {x: f32(triangle.B.x - triangle.A.x), y: f32(triangle.B.y - triangle.A.y)};
    for(let y = minY; y <= maxY; ++y)
    for(let x = minX; x <= maxX; ++x) {
      const point = {x, y};
      const w0 = orient2d(triangle.B, edgeBC, point);
      const w1 = orient2d(triangle.C, edgeCA, point);
      const w2 = orient2d(triangle.A, edgeAB, point);
      if(w0 < 0 || w1 < 0 || w2 < 0)
        continue;
      const proportionABC = w0 + w1 + w2;
      if(0 === proportionABC)
        continue;
      const proportionA = w0 / proportionABC;
      const proportionB = w1 / proportionABC;
      const proportionC = 1 - (proportionA + proportionB);
      let finalZ = triangle.A.z * proportionA;
      finalZ += triangle.B.z * proportionB;
      finalZ += triangle.C.z * proportionC;
      if(finalZ >= 1 || finalZ <= 0)
        continue;
      const intZ = u2(0x0FFFFFFF * finalZ);
      if(depthBuffer.Get(x, y) <= intZ)
        continue;
      depthBuffer.Set(x, y, intZ);
      pixelCoords.push({x: s1(x), y: s1(y)});
      proportions.push({A: f32(proportionA), B: f32(proportionB), C: f32(proportionC)});
    }
    return 0;
  };

  const triangleWeight2 = (weights, values) => ({
    x: f32(f32(f32(values.A.x * weights.A) + f32(values.B.x * weights.B)) + f32(values.C.x * weights.C)),
    y: f32(f32(f32(values.A.y * weights.A) + f32(values.B.y * weights.B)) + f32(values.C.y * weights.C)),
  });
  const triangleWeight3 = (weights, values) => values.A.Scaled(weights.A).Add(values.B.Scaled(weights.B)).Add(values.C.Scaled(weights.C));
  const transformTriangle = (triangle, matrix) => ({A: matrix.Transform(triangle.A), B: matrix.Transform(triangle.B), C: matrix.Transform(triangle.C)});

  const drawPixels = (targetPixels, triangleWorld, normal, triangleTexCoords, lightVector, pixelCoords, pixelVertexWeights, textureImage, lightPoints, lightColors, funcSetPixel = setPixel) => {
    const imageUnit = {x: f32(textureImage.Metrics.x - f32(.000001)), y: f32(textureImage.Metrics.y - f32(.000001))};
    const lightFactorDirectional = normal.Dot(lightVector);
    let countPixels = 0;
    for(let iPixelCoord = 0; iPixelCoord < pixelCoords.length; ++iPixelCoord) {
      const pixelCoord = pixelCoords[iPixelCoord];
      const vertexWeights = pixelVertexWeights[iPixelCoord];
      const texCoord = triangleWeight2(vertexWeights, triangleTexCoords);
      const position = triangleWeight3(vertexWeights, triangleWorld);
      let texelColor;
      if(textureImage.Texels.length) {
        const y = u2(texCoord.y * imageUnit.y) % textureImage.Metrics.y;
        const x = u2(texCoord.x * imageUnit.x) % textureImage.Metrics.x;
        texelColor = SColorFloat.FromBGRA(textureImage.Texels[y * textureImage.Metrics.x + x]);
      }
      else
        texelColor = SColorFloat.FromBGRA(new SColorBGRA(0x7F, 0x7F, 0x7F));
      const countLights = lightPoints.length;
      const ambientPerLight = countLights ? texelColor.Divided(10 * countLights) : new SColorFloat();
      const fragmentColor = new SColorFloat();
      const rangeLightSquared = 100;
      const rangeUnit = 1 / rangeLightSquared;
      for(let iLight = 0; iLight < countLights; ++iLight) {
        const lightToPoint = lightPoints[iLight].Subtract(position);
        const distanceToLight = lightToPoint.LengthSquared();
        if(distanceToLight > rangeLightSquared)
          continue;
        fragmentColor.AddInPlace(ambientPerLight);
        const lightFactor = lightToPoint.Dot(normal);
        if(lightFactor <= 0)
          continue;
        const invAttenuation = Math.max(0, 1 - distanceToLight * rangeUnit);
        fragmentColor.AddInPlace(texelColor.Multiplied(lightColors[iLight]).Multiplied(invAttenuation));
      }
      const finalColor = texelColor.Multiplied(.2).Added(texelColor.Multiplied(lightFactorDirectional).Clamp()).Added(fragmentColor.Clamp()).Clamp();
      countPixels += funcSetPixel(targetPixels, pixelCoord, finalColor.BGRA());
    }
    return countPixels;
  };

  const drawQuadTriangle = (targetPixels, geometry, iTriangle, matrixTransform, matrixTransformVP, lightVector, pixelCoords, pixelVertexWeights, textureImage, lightPoints, lightColors, depthBuffer, funcSetPixel = setPixel) => {
    const triangle = geometry.Triangles[iTriangle];
    const triangleTexCoords = geometry.TextureCoords[iTriangle];
    const normal = geometry.Normals[iTriangle * 3];
    const triangleScreen = transformTriangle(triangle, matrixTransformVP);
    if(triangleScreen.A.z <= 0 || triangleScreen.A.z >= 1 || triangleScreen.B.z <= 0 || triangleScreen.B.z >= 1 || triangleScreen.C.z <= 0 || triangleScreen.C.z >= 1)
      return 0;
    drawTriangle(targetPixels.Metrics, triangleScreen, pixelCoords, pixelVertexWeights, depthBuffer);
    const xnormal = matrixTransform.TransformDirection(normal).Normalize();
    const triangleWorld = transformTriangle(triangle, matrixTransform);
    return drawPixels(targetPixels, triangleWorld, xnormal, triangleTexCoords, lightVector, pixelCoords, pixelVertexWeights, textureImage, lightPoints, lightColors, funcSetPixel);
  };

  return {SColorBGRA, SColorFloat, gridBGRA, gridU32, interpolateColor, pixelBlend, setPixel, drawLine, drawTriangle, drawPixels, drawQuadTriangle, transformTriangle};
})();
