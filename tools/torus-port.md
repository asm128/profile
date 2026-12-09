# Torus geometry and entity contract

The browser implementation follows the existing LLC geometry/factory split. No C++ checkout is modified.

- `SParamsTorus`: `Origin` (`n3f2`), `CellCount` (`n2u1`), `Reverse` (`bool`), `Circumference` (`f2`, turns), `Radius` (`f2`, centerline radius), `TubeRadius` (`f2`), `Orientation` (`quatf2`). Defaults: origin zero, 64 orbit sections, 12 tube sections, outward faces, one turn, radius .5, tube radius .025, identity orientation.
- `geometryBuildTorus(SGeometryBuffers&, const SParamsTorus&)` appends geometry. It calls `geometryBuildCylinderWall` once, with cell counts `(tube sections, orbit sections)` and both cylinder radii equal to `TubeRadius`. Cylinder topology, winding and indices remain owned by that builder.
- Each appended cylinder section is bent around the centerline using `n3::RotateY`. The appended normals receive the corresponding rotation. Origin and orientation use the same subtraction/rotation convention as the existing geometry builders. The final section of a full turn uses the first section's angle, so their positions and normals meet. UV X follows the orbit and UV Y follows the tube.
- `SEngine::CreateTorus` uses `CreateEntityFromGeometry`, its own `ParamsTorus` cache and half sizes `(Radius + TubeRadius, TubeRadius, Radius + TubeRadius)`. Parameter equality includes all geometry-affecting fields.

The orbital renderer uses this same geometry builder for cached glow meshes. It scales the circular tube section around the existing orbital centerline. Native orbit transforms retain their inclination and eccentricity. Glow and stronger orbit opacity rise smoothly over 30–300 body radii from the camera; close views retain the existing soft ribbon and waves.

Browser checks cover cross-section radius, normalized normals, seam positions and normals, append behavior and entity mesh reuse. They do not establish C++ byte parity; those fixtures belong to the later C++ migration.
