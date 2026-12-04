"use strict";

// Indexed primitive builders from llc_geometry.cpp. Offsets let the tube and
// cylinder append their caps and walls into the same four geometry buffers.
const llcGeometry = (() => {
  const turn = 2 * Math.PI;
  const defaults = {Origin: [0, 0, 0], Orientation: [0, 0, 0, 1], Circumference: 1};
  function buffers() { return {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []}; }
  function vertex(g, p, position, normal, u, v, rotateNormal = true) {
    const rotated = [0, 0, 0];
    llcMath.n3.subtract(rotated, position, p.Origin);
    g.Positions.push(...llcMath.n3.transformQuat(rotated, rotated, p.Orientation));
    g.Normals.push(...(rotateNormal ? llcMath.n3.transformQuat(rotated, normal, p.Orientation) : normal));
    g.TextureCoords.push(u, v);
  }
  function grid(g, columns, rows, reverse, emit) {
    const start = g.Positions.length / 3, pitch = columns + 1;
    for(let y = 0; y <= rows; ++y)
      for(let x = 0; x <= columns; ++x) emit(x / columns, y / rows);
    for(let y = 0; y < rows; ++y)
      for(let x = 0; x < columns; ++x) {
        const base = start + y * pitch + x;
        const a = base + Number(reverse), b = base + Number(!reverse);
        const c = a + pitch, d = b + pitch;
        if((x >= (columns >> 1)) === (y < (rows >> 1)))
          g.PositionIndices.push(a, c, b, b, c, d);
        else g.PositionIndices.push(a, c, d, a, d, b);
      }
  }
  function sphere(p) {
    const g = buffers(), sign = p.Reverse ? -1 : 1;
    grid(g, ...p.CellCount, false, (u, v) => {
      const angle = u * turn * sign * p.Circumference, latitude = v * Math.PI;
      const radial = [Math.sin(latitude) * Math.cos(angle), -Math.cos(latitude), Math.sin(latitude) * Math.sin(angle)];
      vertex(g, p, radial.map(n => n * p.Radius), radial.map(n => n * sign), u, 1 - v);
    });
    return g;
  }
  function circleSide(g, p, radius, slices, reverse) {
    const start = g.Positions.length / 3;
    vertex(g, p, [0, 0, 0], [0, 1, 0], .5, .5);
    for(let i = 0; i <= slices; ++i) {
      const angle = turn * p.Circumference * i / slices * (reverse ? -1 : 1);
      const c = Math.cos(angle), s = Math.sin(angle);
      vertex(g, p, [radius * c, 0, radius * s], [0, 1, 0], .5 + .5 * c, .5 + .5 * s);
      g.PositionIndices.push(start, start + i + 1, start + i);
    }
  }
  function disc(p) {
    const g = buffers();
    circleSide(g, p, p.Radius, p.Slices, false);
    circleSide(g, p, p.Radius, p.Slices, true);
    return g;
  }
  function wall(g, p, bottom, top, reverse) {
    const sign = reverse ? -1 : 1, delta = top - bottom;
    const length = Math.hypot(p.Height, delta), normal = length ? sign / length : 0;
    grid(g, ...p.CellCount, false, (u, v) => {
      const angle = turn * u * p.Circumference * sign, radius = bottom + delta * v;
      const c = Math.cos(angle), s = Math.sin(angle);
      vertex(g, p, [radius * c, v * p.Height, radius * s],
        [normal * p.Height * c, -normal * delta, normal * p.Height * s], u, 1 - v);
    });
  }
  function topCap(p) { return {...p, Origin: [p.Origin[0], p.Origin[1] - p.Height, p.Origin[2]]}; }
  function cylinder(p) {
    const g = buffers(), cap = {...p, Circumference: 1};
    // LLC uses SParamsCircle's own default slice count for both caps.
    circleSide(g, cap, p.Radius[0], 16, !p.Reverse);
    wall(g, p, ...p.Radius, p.Reverse);
    circleSide(g, topCap(cap), p.Radius[1], 16, p.Reverse);
    return g;
  }
  function ringSide(g, p, radii, reverse) {
    grid(g, p.CellCount[0], 1, reverse, (u, v) => {
      const angle = turn * u * p.Circumference, radius = radii[v ? 0 : 1];
      // The native side inherits its unrotated grid normals.
      vertex(g, p, [-Math.sin(angle) * radius, 0, Math.cos(angle) * radius], [0, reverse ? -1 : 1, 0], u, 1 - v, false);
    });
  }
  function tube(p) {
    const g = buffers();
    ringSide(g, p, p.RadiusYMin, !p.Reverse);
    wall(g, p, p.RadiusYMin[1], p.RadiusYMax[1], p.Reverse);
    wall(g, p, p.RadiusYMin[0], p.RadiusYMax[0], !p.Reverse);
    ringSide(g, topCap(p), p.RadiusYMax, p.Reverse);
    return g;
  }
  return {defaults, sphere, disc, cylinder, tube};
})();
