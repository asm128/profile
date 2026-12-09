"use strict";

// Direct JavaScript translation of the SGeometryQuads paths used by
// galaxy_hell_setup.cpp from gpk_geometry_lh.h/.cpp.
const galaxyHellGeometryLH = (() => {
  const {f32, math_pi, math_2pi, n3f32} = galaxyHellState;

  class n3f64 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    RotateY(theta) {
      const sin = Math.sin(theta), cos = Math.cos(theta);
      const px = this.x * cos - this.z * sin;
      this.z = this.x * sin + this.z * cos;
      this.x = px;
      return this;
    }
    Normalize() {
      const lengthSquared = this.x * this.x + this.y * this.y + this.z * this.z;
      if(lengthSquared) {
        const inverseLength = 1 / Math.sqrt(lengthSquared);
        this.x *= inverseLength; this.y *= inverseLength; this.z *= inverseLength;
      }
      return this;
    }
    f2_t() { return new n3f32(this.x, this.y, this.z); }
  }

  class SGeometryQuads {
    constructor() { this.Triangles = []; this.Normals = []; this.TextureCoords = []; }
  }

  const n2f32 = (x = 0, y = 0) => ({x: f32(x), y: f32(y)});
  const tri2f32 = (A, B, C) => ({A: n2f32(A.x, A.y), B: n2f32(B.x, B.y), C: n2f32(C.x, C.y)});
  const tri3f32 = (A, B, C) => ({A: n3f32.copy(A), B: n3f32.copy(B), C: n3f32.copy(C)});
  const tri3Copy = triangle => tri3f32(triangle.A, triangle.B, triangle.C);

  const triangleScale = (triangle, scale) => {
    triangle.A.x = f32(triangle.A.x * scale.x); triangle.A.y = f32(triangle.A.y * scale.y); triangle.A.z = f32(triangle.A.z * scale.z);
    triangle.B.x = f32(triangle.B.x * scale.x); triangle.B.y = f32(triangle.B.y * scale.y); triangle.B.z = f32(triangle.B.z * scale.z);
    triangle.C.x = f32(triangle.C.x * scale.x); triangle.C.y = f32(triangle.C.y * scale.y); triangle.C.z = f32(triangle.C.z * scale.z);
    return triangle;
  };
  const triangleTranslate = (triangle, translation) => {
    triangle.A.AddInPlace(translation); triangle.B.AddInPlace(translation); triangle.C.AddInPlace(translation);
    return triangle;
  };

  const geometryCube = Object.freeze([
    [[0,0,0],[0,1,0],[1,0,0]], [[0,1,0],[1,1,0],[1,0,0]],
    [[0,1,0],[0,0,0],[0,0,1]], [[0,1,1],[0,1,0],[0,0,1]],
    [[0,0,1],[0,0,0],[1,0,0]], [[1,0,1],[0,0,1],[1,0,0]],
    [[0,1,1],[0,0,1],[1,0,1]], [[1,1,1],[0,1,1],[1,0,1]],
    [[1,1,0],[1,1,1],[1,0,1]], [[1,0,0],[1,1,0],[1,0,1]],
    [[0,1,1],[1,1,1],[1,1,0]], [[0,1,0],[0,1,1],[1,1,0]],
  ]);
  const texCoordCubeYUp = Object.freeze([
    [[0,1],[0,0],[1,1]], [[0,0],[1,0],[1,1]],
    [[1,0],[1,1],[0,1]], [[0,0],[1,0],[0,1]],
    [[0,0],[1,0],[1,1]], [[0,1],[0,0],[1,1]],
    [[1,0],[1,1],[0,1]], [[0,0],[1,0],[0,1]],
    [[0,0],[1,0],[1,1]], [[0,1],[0,0],[1,1]],
    [[1,1],[0,1],[0,0]], [[1,0],[1,1],[0,0]],
  ]);

  const geometryBuildCube = (geometry, scale, translation) => {
    const triangleOffset = geometry.Triangles.length;
    geometry.Triangles.length = triangleOffset + geometryCube.length;
    geometry.Normals.length = triangleOffset + 6;
    geometry.TextureCoords.length = triangleOffset + texCoordCubeYUp.length;
    for(let iTriangle = 0; iTriangle < geometryCube.length; ++iTriangle) {
      const source = geometryCube[iTriangle];
      const newTriangle = tri3f32(
        new n3f32(source[0][0] - .5, source[0][1] - .5, source[0][2] - .5),
        new n3f32(source[1][0] - .5, source[1][1] - .5, source[1][2] - .5),
        new n3f32(source[2][0] - .5, source[2][1] - .5, source[2][2] - .5)
      );
      triangleScale(newTriangle, scale);
      if(translation)
        triangleTranslate(newTriangle, translation);
      geometry.Triangles[triangleOffset + iTriangle] = newTriangle;
      const sourceTex = texCoordCubeYUp[iTriangle];
      geometry.TextureCoords[triangleOffset + iTriangle] = tri2f32(n2f32(...sourceTex[0]), n2f32(...sourceTex[1]), n2f32(...sourceTex[2]));
      const normal = newTriangle.A.Subtract(newTriangle.B).Normalize().Cross(newTriangle.A.Subtract(newTriangle.C).Normalize()).Normalize();
      geometry.Normals[(triangleOffset + iTriangle) >> 1] = normal;
    }
    for(let iNormal = 0; iNormal < geometry.Normals.length; ++iNormal)
      if(!geometry.Normals[iNormal]) geometry.Normals[iNormal] = new n3f32();
    return 0;
  };

  const geometryBuildGrid = (geometry, gridSize, gridCenter, scale) => {
    const texCoordUnits = n2f32(1 / gridSize.x, 1 / gridSize.y);
    for(let z = 0; z < gridSize.y; ++z)
    for(let x = 0; x < gridSize.x; ++x) {
      const coords = [new n3f32(0,0,0), new n3f32(0,0,1), new n3f32(1,0,0), new n3f32(1,0,1)];
      const texcoordsOffset = n2f32(x * texCoordUnits.x, z * texCoordUnits.y);
      const texcoords = [
        n2f32(texcoordsOffset.x, texcoordsOffset.y),
        n2f32(texcoordsOffset.x, texCoordUnits.y + texcoordsOffset.y),
        n2f32(texCoordUnits.x + texcoordsOffset.x, texcoordsOffset.y),
        n2f32(texCoordUnits.x + texcoordsOffset.x, texCoordUnits.y + texcoordsOffset.y),
      ];
      const triangleATex = tri2f32(texcoords[0], texcoords[1], texcoords[2]);
      const triangleBTex = tri2f32(texcoords[1], texcoords[3], texcoords[2]);
      const offset = new n3f32(x, 0, z);
      const triangleA = tri3f32(coords[0].Add(offset), coords[1].Add(offset), coords[2].Add(offset));
      const triangleB = tri3f32(coords[1].Add(offset), coords[3].Add(offset), coords[2].Add(offset));
      triangleScale(triangleA, scale); triangleScale(triangleB, scale);
      const translation = new n3f32(-gridCenter.x, 0, -gridCenter.y);
      triangleTranslate(triangleA, translation); triangleTranslate(triangleB, translation);
      geometry.Triangles.push(triangleA, triangleB);
      geometry.TextureCoords.push(triangleATex, triangleBTex);
      geometry.Normals.push(triangleA.A.Subtract(triangleA.B).Normalize().Cross(triangleB.A.Subtract(triangleB.B).Normalize()).Normalize());
    }
    return 0;
  };

  const geometryBuildFigure0 = (geometry, stacks, slices, radius, gridCenter) => {
    for(let z = 0; z < stacks; ++z)
    for(let x = 0; x < slices; ++x) {
      const texcoords = [n2f32(0,0), n2f32(0,1), n2f32(1,0), n2f32(1,1)];
      const coords = [
        new n3f64(Math.sin(math_pi*z/stacks)*Math.cos(math_2pi*x/slices), Math.sin(math_pi*z/stacks)*Math.sin(math_2pi*x/slices), Math.cos(math_pi*x/slices)),
        new n3f64(Math.sin(math_pi*z/stacks)*Math.cos(math_2pi*(x+1)/slices), Math.sin(math_pi*z/stacks)*Math.sin(math_2pi*(x+1)/slices), Math.cos(math_pi*(x+1)/slices)),
        new n3f64(Math.sin(math_pi*(z+1)/stacks)*Math.cos(math_2pi*x/slices), Math.sin(math_pi*(z+1)/stacks)*Math.sin(math_2pi*x/slices), Math.cos(math_pi*x/slices)),
        new n3f64(Math.sin(math_pi*(z+1)/stacks)*Math.cos(math_2pi*(x+1)/slices), Math.sin(math_pi*(z+1)/stacks)*Math.sin(math_2pi*(x+1)/slices), Math.cos(math_pi*(x+1)/slices)),
      ];
      const triangleA = tri3f32(coords[0].f2_t().Scaled(radius), coords[1].f2_t().Scaled(radius), coords[2].f2_t().Scaled(radius));
      const triangleB = tri3f32(coords[1].f2_t().Scaled(radius), coords[3].f2_t().Scaled(radius), coords[2].f2_t().Scaled(radius));
      const translation = gridCenter.Scaled(-1);
      triangleTranslate(triangleA, translation); triangleTranslate(triangleB, translation);
      geometry.Triangles.push(triangleA, triangleB);
      geometry.Normals.push(triangleA.A.Subtract(triangleA.B).Normalize().Cross(triangleB.A.Subtract(triangleB.B).Normalize()).Normalize());
      geometry.TextureCoords.push(tri2f32(texcoords[0], texcoords[1], texcoords[2]), tri2f32(texcoords[1], texcoords[3], texcoords[2]));
    }
    return 0;
  };

  const geometryBuildHelix = (geometry, stacks, slices, radius, gridCenter, scale) => {
    const texCoordUnits = n2f32(1 / slices, 1 / stacks);
    for(let z = 0; z < stacks; ++z)
    for(let x = 0; x < slices; ++x) {
      const texcoords = [
        n2f32(x*texCoordUnits.x, z*texCoordUnits.y), n2f32(x*texCoordUnits.x, (z+1)*texCoordUnits.y),
        n2f32((x+1)*texCoordUnits.x, z*texCoordUnits.y), n2f32((x+1)*texCoordUnits.x, (z+1)*texCoordUnits.y),
      ];
      const coords = [
        new n3f64(Math.sin(math_pi*z/stacks)*Math.sin(math_2pi*x/slices), Math.sin(math_pi*z/stacks)*Math.cos(math_pi*x/slices), Math.cos(math_2pi*x/slices)),
        new n3f64(Math.sin(math_pi*z/stacks)*Math.sin(math_2pi*(x+1)/slices), Math.sin(math_pi*z/stacks)*Math.cos(math_pi*(x+1)/slices), Math.cos(math_2pi*(x+1)/slices)),
        new n3f64(Math.sin(math_pi*(z+1)/stacks)*Math.sin(math_2pi*x/slices), Math.sin(math_pi*(z+1)/stacks)*Math.cos(math_pi*x/slices), Math.cos(math_2pi*x/slices)),
        new n3f64(Math.sin(math_pi*(z+1)/stacks)*Math.sin(math_2pi*(x+1)/slices), Math.sin(math_pi*(z+1)/stacks)*Math.cos(math_pi*(x+1)/slices), Math.cos(math_2pi*(x+1)/slices)),
      ];
      const triangleA = tri3f32(coords[0].f2_t().Scaled(radius), coords[1].f2_t().Scaled(radius), coords[2].f2_t().Scaled(radius));
      const triangleB = tri3f32(coords[1].f2_t().Scaled(radius), coords[3].f2_t().Scaled(radius), coords[2].f2_t().Scaled(radius));
      const triangleC = tri3Copy(triangleA), triangleD = tri3Copy(triangleB);
      const radiusTranslation = new n3f32(0, 0, -radius);
      triangleTranslate(triangleA, radiusTranslation); triangleTranslate(triangleB, radiusTranslation);
      triangleTranslate(triangleC, radiusTranslation); triangleTranslate(triangleD, radiusTranslation);
      triangleScale(triangleC, new n3f32(-1,1,-1)); triangleScale(triangleD, new n3f32(-1,1,-1));
      triangleScale(triangleA, scale); triangleScale(triangleB, scale); triangleScale(triangleC, scale); triangleScale(triangleD, scale);
      const translation = gridCenter.Scaled(-1);
      triangleTranslate(triangleA, translation); triangleTranslate(triangleB, translation); triangleTranslate(triangleC, translation); triangleTranslate(triangleD, translation);
      const normal = triangleA.A.Subtract(triangleA.B).Normalize().Cross(triangleB.A.Subtract(triangleB.B).Normalize()).Normalize();
      geometry.Triangles.push(triangleA, triangleB, triangleC, triangleD);
      const inverseNormal = new n3f32(-normal.x, -normal.y, 0);
      geometry.Normals.push(normal, inverseNormal);
      const triangleATex = tri2f32(texcoords[0], texcoords[1], texcoords[2]), triangleBTex = tri2f32(texcoords[1], texcoords[3], texcoords[2]);
      geometry.TextureCoords.push(triangleATex, triangleBTex, triangleATex, triangleBTex);
    }
    return 0;
  };

  const geometryBuildSphere = (geometry, stacks, slices, radius, gridCenter) => {
    const texCoordUnits = n2f32(1 / slices, 1 / stacks);
    for(let z = 0; z < stacks; ++z)
    for(let x = 0; x < slices; ++x) {
      const texcoords = [
        n2f32(z*texCoordUnits.y, x*texCoordUnits.x), n2f32(z*texCoordUnits.y, (x+1)*texCoordUnits.x),
        n2f32((z+1)*texCoordUnits.y, x*texCoordUnits.x), n2f32((z+1)*texCoordUnits.y, (x+1)*texCoordUnits.x),
      ];
      geometry.TextureCoords.push(tri2f32(texcoords[0], texcoords[2], texcoords[1]), tri2f32(texcoords[1], texcoords[2], texcoords[3]));
      const coords = [
        new n3f64(Math.sin(math_pi*x/slices)*Math.cos(math_2pi*z/stacks), Math.cos(math_pi*x/slices), Math.sin(math_pi*x/slices)*Math.sin(math_2pi*z/stacks)),
        new n3f64(Math.sin(math_pi*(x+1)/slices)*Math.cos(math_2pi*z/stacks), Math.cos(math_pi*(x+1)/slices), Math.sin(math_pi*(x+1)/slices)*Math.sin(math_2pi*z/stacks)),
        new n3f64(Math.sin(math_pi*x/slices)*Math.cos(math_2pi*(z+1)/stacks), Math.cos(math_pi*x/slices), Math.sin(math_pi*x/slices)*Math.sin(math_2pi*(z+1)/stacks)),
        new n3f64(Math.sin(math_pi*(x+1)/slices)*Math.cos(math_2pi*(z+1)/stacks), Math.cos(math_pi*(x+1)/slices), Math.sin(math_pi*(x+1)/slices)*Math.sin(math_2pi*(z+1)/stacks)),
      ];
      const triangleA = tri3f32(coords[0].f2_t().Scaled(radius), coords[2].f2_t().Scaled(radius), coords[1].f2_t().Scaled(radius));
      const triangleB = tri3f32(coords[1].f2_t().Scaled(radius), coords[2].f2_t().Scaled(radius), coords[3].f2_t().Scaled(radius));
      const translation = gridCenter.Scaled(-1);
      triangleTranslate(triangleA, translation); triangleTranslate(triangleB, translation);
      geometry.Triangles.push(triangleA, triangleB);
      const normal = coords[0].f2_t().Add(coords[1].f2_t()).Add(coords[2].f2_t()).Add(coords[3].f2_t()).Scale(.25).Normalize();
      geometry.Normals.push(normal);
    }
    return 0;
  };

  const geometryBuildCylinder = (geometry, stacks, slices, radiusYMin, radiusYMax, gridCenter, scale) => {
    const texCoordUnits = n2f32(1 / slices, 1 / stacks);
    const radiusUnit = 1 / stacks;
    for(let y = 0; y < stacks; ++y) {
      const radius = radiusYMin * (1 - radiusUnit*y) + radiusYMax * (radiusUnit*y);
      const radiusNext = radiusYMin * (1 - radiusUnit*(y+1)) + radiusYMax * (radiusUnit*(y+1));
      for(let z = 0; z < slices; ++z) {
        const texcoords = [
          n2f32(z*texCoordUnits.x, y*texCoordUnits.y), n2f32((z+1)*texCoordUnits.x, y*texCoordUnits.y),
          n2f32(z*texCoordUnits.x, (y+1)*texCoordUnits.y), n2f32((z+1)*texCoordUnits.x, (y+1)*texCoordUnits.y),
        ];
        geometry.TextureCoords.push(tri2f32(texcoords[0], texcoords[2], texcoords[1]), tri2f32(texcoords[1], texcoords[2], texcoords[3]));
        const coords = [new n3f64(radius,y,0), new n3f64(radius,y,0), new n3f64(radiusNext,y+1,0), new n3f64(radiusNext,y+1,0)];
        coords[0].RotateY(math_2pi/slices*z); coords[1].RotateY(math_2pi/slices*(z+1));
        coords[2].RotateY(math_2pi/slices*z); coords[3].RotateY(math_2pi/slices*(z+1));
        const triangleA = tri3f32(coords[0].f2_t(), coords[2].f2_t(), coords[1].f2_t());
        const triangleB = tri3f32(coords[1].f2_t(), coords[2].f2_t(), coords[3].f2_t());
        triangleScale(triangleA, scale); triangleScale(triangleB, scale);
        const translation = gridCenter.Scaled(-1);
        triangleTranslate(triangleA, translation); triangleTranslate(triangleB, translation);
        geometry.Triangles.push(triangleA, triangleB);
        geometry.Normals.push(triangleB.A.Subtract(triangleB.B).Normalize().Cross(triangleA.A.Subtract(triangleA.B).Normalize()).Normalize());
      }
    }
    return 0;
  };

  const geometryBuildTender = (geometry, stacks, slices, radius, gridCenter, scale) => {
    const texCoordUnits = n2f32(1 / slices, 1 / stacks);
    for(let z = 0; z < stacks; ++z)
    for(let x = 0; x < slices; ++x) {
      const texcoords = [
        n2f32(z*texCoordUnits.y, x*texCoordUnits.x), n2f32(z*texCoordUnits.y, (x+1)*texCoordUnits.x),
        n2f32((z+1)*texCoordUnits.y, x*texCoordUnits.x), n2f32((z+1)*texCoordUnits.y, (x+1)*texCoordUnits.x),
      ];
      geometry.TextureCoords.push(tri2f32(texcoords[0], texcoords[2], texcoords[1]), tri2f32(texcoords[1], texcoords[2], texcoords[3]));
      const coords = [new n3f64(radius,z,0), new n3f64(radius,z,0), new n3f64(radius,z+1,0), new n3f64(radius,z+1,0)];
      coords[0].RotateY(math_2pi/slices*x).Normalize(); coords[1].RotateY(math_2pi/slices*(x+1)).Normalize();
      coords[2].RotateY(math_2pi/slices*x).Normalize(); coords[3].RotateY(math_2pi/slices*(x+1)).Normalize();
      const triangleA = tri3f32(coords[0].f2_t(), coords[2].f2_t(), coords[1].f2_t());
      const triangleB = tri3f32(coords[1].f2_t(), coords[2].f2_t(), coords[3].f2_t());
      triangleScale(triangleA, scale); triangleScale(triangleB, scale);
      const translation = gridCenter.Scaled(-1);
      triangleTranslate(triangleA, translation); triangleTranslate(triangleB, translation);
      geometry.Triangles.push(triangleA, triangleB);
      geometry.Normals.push(triangleA.A.Subtract(triangleA.B).Normalize().Cross(triangleB.A.Subtract(triangleB.B).Normalize()).Normalize());
    }
    return 0;
  };

  return {SGeometryQuads, geometryBuildCube, geometryBuildGrid, geometryBuildFigure0, geometryBuildHelix, geometryBuildSphere, geometryBuildCylinder, geometryBuildTender};
})();
