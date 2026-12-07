"use strict";

const galaxyShip = (() => {
  const {n3, quat, m4} = llcMath;
  const turn = 2 * Math.PI;

  const modules = [
    ["Gun", 3, 0, 2], ["Shotgun", 5, 5, 2], ["Wafer", 2, 0, 16],
    ["Wafer Shotgun", 4, 5, 16], ["Cannon", 1, 1, 262144], ["Engine", 0, 0, 0],
  ];

  // X spans the plume, Y rounds the caps, Z selects the tail or head.
  const plumeCorners = [
    [-1, -1, 0], [1, -1, 0], [-1, 0, 0], [1, 0, 0],
    [-1, 0, 1], [1, 0, 1], [-1, 1, 1], [1, 1, 1],
  ];

  function buildModuleGeometry(type) {
    const mesh = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    const edge = n3.create(), side = n3.create(), normal = n3.create();

    function surface(stacks, slices, vertex, uv, winding, radialNormals = false, seenFaces = null) {
      for(let row = 0; row < stacks; ++row)
        for(let column = 0; column < slices; ++column) {
          const corners = [[column, row], [column + 1, row], [column, row + 1], [column + 1, row + 1]];
          const quad = corners.map(([x, y]) => vertex(x, y));
          const quadNormal = n3.cross(n3.create(), n3.subtract(edge, quad[3], quad[0]),
            n3.subtract(side, quad[winding[2]], quad[winding[1]]));
          n3.normalize(quadNormal, quadNormal);
          for(let first = 0; first < winding.length; first += 3) {
            const a = winding[first], b = winding[first + 1], c = winding[first + 2];
            n3.subtract(edge, quad[b], quad[a]);
            n3.subtract(side, quad[c], quad[a]);
            n3.cross(normal, edge, side);
            if(n3.squaredLength(normal) < 1e-20) continue;
            if(seenFaces) {
              const key = [a, b, c].map(i => quad[i].map(value => Math.round(value * 1e7)).join(",")).sort().join(";");
              if(seenFaces.has(key)) continue;
              seenFaces.add(key);
            }
            n3.normalize(normal, normal);
            for(const i of [a, b, c]) {
              mesh.PositionIndices.push(mesh.Positions.length / 3);
              mesh.Positions.push(...quad[i]);
              if(radialNormals) n3.normalize(normal, quad[i]);
              mesh.Normals.push(...(radialNormals || n3.squaredLength(quadNormal) === 0 ? normal : quadNormal));
              mesh.TextureCoords.push(...uv(...corners[i], i));
            }
          }
        }
    }

    const vertical = [0, 1, 2, 1, 3, 2], horizontal = [0, 2, 1, 1, 2, 3];
    function buildEngineHelix(mirror, seenFaces) {
      surface(4, 8, (x, y) => {
        const profile = Math.sin(Math.PI * y / 8);
        return [.15 * mirror * profile * Math.sin(turn * x / 8),
          .15 * profile * Math.cos(Math.PI * x / 8) - 1.1,
          .15 * mirror * (Math.cos(turn * x / 8) - 1)];
      }, (x, y) => [x / 8, y / 8], vertical, false, seenFaces);
    }

    function buildCylinder(stacks, radiusMin, radiusMax, centerY, offsetZ = 0) {
      surface(stacks, 8, (x, y) => {
        const radius = radiusMin + (radiusMax - radiusMin) * y / stacks;
        return [radius * Math.cos(turn * x / 8), y - centerY, radius * Math.sin(turn * x / 8) - offsetZ];
      }, (x, y) => [x / 8, y / stacks], horizontal);
    }

    function buildEngine() {
      const helixFaces = new Set();
      for(const mirror of [1, -1]) buildEngineHelix(mirror, helixFaces);
      buildCylinder(1, .35, .25, 1);
    }

    function buildSphere(radius, latitudes = 5, longitudes = 8) {
      surface(longitudes, latitudes, (x, y) => {
        const latitude = Math.PI * x / latitudes, longitude = turn * y / longitudes;
        return [radius * Math.sin(latitude) * Math.cos(longitude), radius * Math.cos(latitude),
          radius * Math.sin(latitude) * Math.sin(longitude)];
      }, (x, y) => [y / longitudes, x / latitudes], horizontal, true);
    }

    function buildFigure() {
      surface(1, 8, (x, y) => {
        const profile = Math.sin(Math.PI * y / 2);
        return [profile * Math.cos(turn * x / 8), profile * Math.sin(turn * x / 8), Math.cos(Math.PI * x / 8)];
      }, (x, y, i) => [i >> 1, i & 1], vertical);
    }

    function buildBox(size, x = 0, z = 0) {
      const half = size.map(value => value * .5);
      const box = gpkEngine.geometryBuildBox({HalfSizes: half,
        Origin: [half[0] - x, half[1], half[2] - z], Orientation: [0, 0, 0, 1]});
      const offset = mesh.Positions.length / 3;
      mesh.Positions.push(...box.Positions);
      mesh.Normals.push(...box.Normals);
      mesh.TextureCoords.push(...box.TextureCoords);
      mesh.PositionIndices.push(...box.PositionIndices.map(index => index + offset));
    }

    function buildWaferPanels() {
      surface(1, 1, (x, y) => [1.5 * y - .75, 0, 1.5 * x - .75],
        (x, y) => [y, x], vertical);
    }

  function buildGun() {
      buildSphere(.7);
      buildFigure();
      buildCylinder(2, .125, .1, 0);
    }

    function buildShotgun() {
      buildSphere(.35);
      buildFigure();
      for(const offset of [.25, -.25])
        buildCylinder(2, .25, .125, 0, offset);
    }

    function buildWafer() {
      buildBox([1.2, .5, 1.2]);
      buildWaferPanels();
    }

    function buildWaferShotgun() {
      for(const x of [-.25, .25])
        for(const z of [-.25, .25]) buildBox([.3, 1.5, .3], x, z);
      buildWaferPanels();
    }

    function buildCannon() {
      buildSphere(.8);
      surface(8, 8, (x, y) => {
        const length = Math.hypot(.75, y);
        return [.25 * .75 * Math.cos(turn * x / 8) / length, .5 + .8 * y / length,
          .25 * .75 * Math.sin(turn * x / 8) / length];
      }, (x, y) => [y / 8, x / 8], horizontal);
    }

    if(type === "Rocket" || type === "Missile") {
      for(const [side, cap, along] of plumeCorners) {
        mesh.Positions.push(0, 2 * along, 0);
        mesh.Normals.push(0, 0, 1);
        mesh.TextureCoords.push(side, cap);
      }
      for(let i = 0; i < 6; i += 2)
        mesh.PositionIndices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
      return mesh;
    }
    if(type === "Cannonball") {
      buildSphere(.075, 16, 32);
      return mesh;
    }

    buildEngine();
    const builders = {Gun: buildGun, Shotgun: buildShotgun, Wafer: buildWafer,
      "Wafer Shotgun": buildWaferShotgun, Cannon: buildCannon};
    builders[type]?.();
    return mesh;
  }

  let bandColors, bandSeed;
  function buildBandTexture(image) {
    // MSVC's default rand sequence and LLC's noiseNormal1D feed modelsSetupOld's bands.
    let seed = 1;
    const random = () => {
      seed = (Math.imul(seed, 214013) + 2531011) >>> 0;
      return (seed >>> 16) & 32767;
    };
    const noiseNormal = value => {
      const x = BigInt(value) ^ (BigInt(value) << 13n);
      const bits = (x * (x * x * 16381n + 715827883n) + 10657331232548839n) & 0x7fffffffffffffffn;
      return 1 - Number(bits) / 2 ** 63;
    };
    if(!bandColors) {
      bandColors = Array.from({length: 4096}, () => [noiseNormal(random()), noiseNormal(random()), noiseNormal(random())]);
      bandSeed = seed;
    } else seed = bandSeed;
    for(let i = 0; i < image * 5; ++i) random();
    const width = 32, height = 5, data = new Uint8Array(width * height * 4);
    for(let y = 0; y < height; ++y) {
      const color = bandColors[(image + random() % 4) % (bandColors.length - 4)];
      for(let x = 0; x < width; ++x) {
        const shade = y % 2 ? Math.max(.25, Math.sin(Math.PI * x / width)) : 1;
        data.set([...color.map(channel => channel * shade * 255), 255], (y * width + x) * 4);
      }
    }
    return {Desc: {ColorType: "RGBA", Dimensions: [width, height]}, Data: data};
  }

  function buildTangents(geometry) {
    const {Positions: p, Normals: n, TextureCoords: uv, PositionIndices: indices} = geometry;
    const values = new Float32Array(p.length);
    for(let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const ub = uv[b * 2] - uv[a * 2], vb = uv[b * 2 + 1] - uv[a * 2 + 1];
      const uc = uv[c * 2] - uv[a * 2], vc = uv[c * 2 + 1] - uv[a * 2 + 1];
      const determinant = ub * vc - uc * vb;
      if(!determinant) continue;
      for(const vertex of [a, b, c])
        for(let axis = 0; axis < 3; ++axis)
          values[vertex * 3 + axis] += ((p[b * 3 + axis] - p[a * 3 + axis]) * vc
            - (p[c * 3 + axis] - p[a * 3 + axis]) * vb) / determinant;
    }
    for(let i = 0; i < p.length; i += 3) {
      const normal = n.slice(i, i + 3);
      const tangent = values.subarray(i, i + 3);
      n3.scaleAndAdd(tangent, tangent, normal, -n3.dot(tangent, normal));
      if(n3.squaredLength(tangent) < 1e-8)
        n3.cross(tangent, Math.abs(normal[1]) < .9 ? [0, 1, 0] : [1, 0, 0], normal);
      n3.normalize(tangent, tangent);
    }
    return values;
  }

  function buildPlasmaJet(phase) {
    const geometry = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    for(let i = 0; i < 36; ++i) {
      const angle = i * 2.399963;
      const radius = .035 + .028 * (i % 4);
      geometry.Positions.push(radius * Math.cos(angle), -1.1, radius * Math.sin(angle));
      geometry.Normals.push(0, 1, 0);
      geometry.TextureCoords.push((i / 36 + phase / modules.length) % 1, (i % 5) / 5);
      geometry.PositionIndices.push(i);
    }
    return geometry;
  }

  function attachExhaust(engine, module, scale, phase) {
    const entity = engine.CreateEntity("Engine sparks");
    engine.SetParent(entity, module);
    const scene = engine.Scene;
    const id = scene.CreateRenderNode(buildPlasmaJet(phase), "Engine sparks", true, false);
    engine.Entities.Entities[entity].RenderNode = id;
    const node = scene.RenderNodes.RenderNodes[id];
    scene.Graphics.Meshes.Elements[node.Mesh].Desc.Type = "Point";
    m4.fromScaling(scene.RenderNodes.BaseTransforms[id].Model, [scale, scale, scale]);
  }

  function create(engine) {
    const core = engine.CreateEntity("Galaxy Hell ship");
    const scene = engine.Scene;
    const scale = hullScale;
    for(let i = 0; i < modules.length; ++i) {
      const [name, part, weapon, load] = modules[i];
      const orbit = engine.CreateEntity("Ship orbiter " + (i + 1));
      const module = engine.CreateEntity(name + " module");
      engine.SetParent(orbit, core);
      engine.SetParent(module, orbit);
      engine.SetOrientation(orbit, quat.setAxisAngle(quat.create(), [0, 1, 0], turn * i / modules.length));
      engine.SetRotation(orbit, [0, -turn / 6, 0]);
      engine.SetPosition(module, [2.5 * scale, 0, 0]);
      engine.SetRotation(module, [0, -turn * 2, 0]);
      const geometry = buildModuleGeometry(name);
      const renderNode = scene.CreateRenderNode(geometry, "Galaxy Hell " + name, true, false);
      const node = scene.RenderNodes.RenderNodes[renderNode];
      const mesh = scene.Graphics.Meshes.Elements[node.Mesh];
      mesh.TangentBuffer = scene.Graphics.Buffers.Create({Desc: {Usage: "Tangent"}, Data: buildTangents(geometry)});
      const skin = scene.Graphics.Skins.Elements[node.Skin];
      const image = (part * 23 * 9 + weapon * 23 + load) % 256;
      skin.Textures[0] = scene.Graphics.Surfaces.Create(buildBandTexture(image), name + " bands");
      attachExhaust(engine, module, scale, i);
      engine.Entities.Entities[module].RenderNode = renderNode;
      m4.fromScaling(scene.RenderNodes.BaseTransforms[renderNode].Model, [scale, scale, scale]);
    }
    return core;
  }

  function buildShotTrail() {
    const beam = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    for(const axis of [0, 2]) {
      const start = beam.Positions.length / 3;
      for(const end of [0, 1])
        for(const side of [-1, 1]) {
          const point = [0, end, 0];
          point[axis] = side;
          beam.Positions.push(...point);
          beam.Normals.push(0, 1, 0);
          beam.TextureCoords.push((side + 1) * .5, end);
        }
      beam.PositionIndices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
    return beam;
  }

  function createChaseShot(engine, name, geometry, color) {
    const entity = engine.CreateEntity(name);
    const scene = engine.Scene;
    const node = scene.CreateRenderNode(geometry, name, true, false);
    engine.Entities.Entities[entity].RenderNode = node;
    const renderNode = scene.RenderNodes.RenderNodes[node];
    scene.Graphics.Skins.Elements[renderNode.Skin].Material.Color.Diffuse = color;
    scene.RenderNodes.Flags[node].NoDraw = true;
    if(name.endsWith(" cannonball")) scene.Graphics.Meshes.Elements[renderNode.Mesh].Desc.Type = "Cannonball";
    if(name === "Rocket" || name === "Missile") scene.Graphics.Meshes.Elements[renderNode.Mesh].Desc.Type = "GuidedShot";
    if(name === "Laser" || name === "Bullet" || name.endsWith(" trail")) scene.Graphics.Meshes.Elements[renderNode.Mesh].Desc.Type = "ShotTrail";
    return {Entity: entity, Node: node};
  }

  const formations = [
    [[0, 3, 0], [-1, 1.5, 0], [1, 1.5, 0], [-2, 0, 0], [2, 0, 0], [0, -.25, 0]],
    [[0, 2.7, 0], [1, 1.6, 0], [.9, .5, 0], [-.6, -.6, 0], [-.9, -1.7, 0], [.2, -2.8, 0]],
    [[-2.5, 0, 0], [-1.5, 0, 0], [-.5, 0, 0], [.5, 0, 0], [1.5, 0, 0], [2.5, 0, 0]],
    [[-1.3, 1.5, 0], [1.3, 1.5, 0], [-1.3, 0, 0], [1.3, 0, 0], [-1.3, -1.5, 0], [1.3, -1.5, 0]],
  ];
  const moduleScale = .038;
  const shipScale = moduleScale * .125;
  const modelSizeFactor = .5;
  const hullScale = shipScale * .5 * modelSizeFactor;
  // gpk_weapon.h and the procedural stageSetup table in galaxy_hell_setup.cpp.
  const load = {None: 0, Arrow: 0x1, Bullet: 0x2, Grenade: 0x4, Rocket: 0x8, Ray: 0x10,
    Dart: 0x20, Flame: 0x40, Fluid: 0x80, Shot: 0x100, Knife: 0x200, Rock: 0x400,
    Shrapnel: 0x800, Boomerang: 0x1000, Lightning: 0x2000, Hook: 0x4000, Wave: 0x8000,
    Missile: 0x10000, Blast: 0x20000, Cannonball: 0x40000, Flare: 0x80000, Singularity: 0x100000,
    Temporized: 0x10000000, Detonable: 0x20000000};
  const partType = {Cargo: 0, Cannon: 1, Wafer: 2, Gun: 3, ShotgunWafer: 4, Shotgun: 5,
    Coil: 6, Shield: 7, Silo: 8, Tractor: 9};
  const weaponType = {Gun: 0, Cannon: 1, Rocket: 2, Missile: 3, Torpedo: 4, Shotgun: 5,
    Battery: 6, Mothership: 7, Shield: 8};
  const weaponNames = Object.keys(weaponType);
  const damageType = {Pierce: 0, Impact: 1, Wave: 2, Burn: 4};
  const loadCount = Object.keys(load).length, weaponTypeCount = Object.keys(weaponType).length;
  const partTypeCount = Object.keys(partType).length;
  function orbiter(Type, MaxHealth, Weapon, MaxDelay, Stability, Munition, Speed, Damage,
    ParticleCount, Cooldown, OverheatPerShot, ShotLifetime, DamageType) {
    return {Type, MaxHealth, Weapon, MaxDelay, Stability, Munition, Speed, Damage,
      ParticleCount, Cooldown, OverheatPerShot, ShotLifetime, DamageType};
  }
  const weaponDefinitions = [
    orbiter(partType.Gun, 128, weaponType.Gun, .08, 0.975, load.Bullet, 256, 20, 1, 0, 0, 1.5, damageType.Pierce),
    orbiter(partType.Shotgun, 128, weaponType.Shotgun, .16, 0.925, load.Bullet, 160, 10, 6, 0, 0, 1.5, damageType.Impact),
    orbiter(partType.Wafer, 128, weaponType.Gun, .24, 0.99, load.Ray, 480, 30, 1, 1, 0.5, 1, damageType.Pierce | damageType.Burn),
    orbiter(partType.ShotgunWafer, 128, weaponType.Shotgun, .32, 0.98, load.Ray, 640, 15, 6, 1, 0.5, 0.6, damageType.Pierce | damageType.Burn),
    orbiter(partType.Cannon, 160, weaponType.Cannon, 2, 1.00, load.Cannonball, 48, 156, 1, 0, 0, 10, damageType.Impact),
    orbiter(partType.Cannon, 128, weaponType.Cannon, 2, 0.90, load.Rocket, 72, 80, 1, 0, 0, 5, damageType.Impact | damageType.Burn | damageType.Wave),
    orbiter(partType.Cannon, 128, weaponType.Cannon, 2.5, 0.80, load.Missile, 72, 112, 1, 0, 0, 5, damageType.Burn | damageType.Wave),
    orbiter(partType.Shotgun, 160, weaponType.Shotgun, 3, 0.95, load.Cannonball, 72, 112, 7, 0, 0, 5, damageType.Impact),
    orbiter(partType.Shotgun, 128, weaponType.Shotgun, 3, 0.75, load.Rocket, 88, 80, 6, 0, 0, 5, damageType.Pierce | damageType.Burn | damageType.Wave),
    orbiter(partType.Shotgun, 128, weaponType.Shotgun, 3.5, 0.50, load.Missile, 88, 128, 5, 0, 0, 7.5, damageType.Burn | damageType.Wave),
    orbiter(partType.Gun, 128, weaponType.Gun, .12, 0.98, load.Cannonball, 160, 128, 1, 1, 0.25, 5, damageType.Impact),
    orbiter(partType.Gun, 128, weaponType.Gun, .12, 0.75, load.Rocket, 176, 80, 1, 1, 0.25, 5, damageType.Pierce | damageType.Burn | damageType.Wave),
    orbiter(partType.Gun, 128, weaponType.Gun, .12, 0.50, load.Missile, 160, 112, 1, 1, 0.25, 5, damageType.Burn | damageType.Wave),
  ];
  const projectileEffects = {
    [load.Bullet]: {Name: "Bullet", Width: .0027, Length: 0, Steering: 0},
    [load.Ray]: {Name: "Laser", Width: .004, Length: 0, Steering: 0},
    [load.Cannonball]: {Name: "cannonball", Width: .035, Length: .035, Steering: 0},
    [load.Rocket]: {Name: "Rocket", Width: .035, Length: .025, Steering: 2.4},
    [load.Missile]: {Name: "Missile", Width: .03, Length: .031, Steering: 1},
  };

  function setFormation(engine, ship, layout) {
    if(!layout) return;
    const orbiters = engine.Entities.GetChildren(ship);
    for(let index = 0; index < orbiters.length; ++index) {
      const orbit = orbiters[index], module = engine.Entities.GetChildren(orbit)[0];
      engine.SetRotation(orbit, [0, 0, 0]);
      engine.SetOrientation(orbit, [0, 0, 0, 1]);
      engine.SetPosition(module, layout[index].map(coordinate => coordinate * hullScale * 1.5));
    }
  }

  function scaleModule(engine, module, size) {
    const nodes = engine.Scene.RenderNodes;
    for(const entity of [module, ...engine.Entities.GetChildren(module)]) {
      const node = engine.GetRenderNode(entity);
      m4.fromScaling(nodes.BaseTransforms[node].Model, [size, size, size]);
    }
  }

  function setSatelliteFormation(engine, ship) {
    const orbiters = engine.Entities.GetChildren(ship);
    const parts = orbiters.map(orbit => engine.Entities.GetChildren(orbit)[0]);
    parts.push(engine.Clone(parts[5], false, false, false));
    const sideSize = hullScale * 1.15;
    setFormation(engine, ship, [[0, 0, 0], [-3.5, 0, 0], [3.5, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]);
    scaleModule(engine, parts[0], hullScale * 2.35);
    for(let side = 0; side < 2; ++side) {
      const parent = parts[side + 1];
      engine.SetRotation(parent, [0, 0, 0]);
      scaleModule(engine, parent, sideSize);
      for(let index = 0; index < 2; ++index) {
        const satellite = parts[3 + side * 2 + index];
        const pivot = engine.CreateEntity("Side module satellite orbit");
        engine.SetParent(pivot, parent);
        engine.SetParent(satellite, pivot);
        engine.SetOrientation(pivot, quat.setAxisAngle(quat.create(), [0, 1, 0], index * Math.PI));
        engine.SetRotation(pivot, [0, side === 0 ? 1.25 : -1.25, 0]);
        engine.SetPosition(satellite, [sideSize * 1.6, 0, 0]);
        scaleModule(engine, satellite, sideSize * .3);
      }
    }
  }

  function createTraffic(engine, template) {
    return Array.from({length: 24}, (_, index) => {
      const entity = engine.Clone(template, false, false, false);
      const layout = index % (formations.length + 2);
      if(layout === formations.length + 1) setSatelliteFormation(engine, entity);
      else setFormation(engine, entity, formations[layout]);
      return {Entity: entity, Hex: layout === formations.length, Radius: 2.1 + index * .29, Phase: index * 2.399963,
        Speed: (index % 4 === 0 ? -1 : 1) * (.075 + .0045 * index),
        Tilt: (index % 5 - 2) * .13, Aspect: .72 + .065 * (index % 5)};
    });
  }

  function trafficPosition(ship, seconds) {
    const angle = ship.Phase + ship.Speed * seconds;
    const x = ship.Radius * Math.cos(angle), z = ship.Radius * ship.Aspect * Math.sin(angle);
    return n3.fromValues(x, z * Math.sin(ship.Tilt) + .18 * Math.sin(angle * 3), z * Math.cos(ship.Tilt));
  }

  function updateTraffic(engine, traffic, seconds) {
    const rotation = quat.create();
    for(const ship of traffic) {
      const position = trafficPosition(ship, seconds), ahead = trafficPosition(ship, seconds + .015);
      engine.SetPosition(ship.Entity, position);
      n3.normalize(ahead, n3.subtract(ahead, ahead, position));
      pointAlong(engine, ship.Entity, ahead, rotation);
    }
  }

  function createFleet(engine, stage = 27) {
    const template = create(engine);
    const players = new Map(), nativeNodes = new Set();
    const energyCores = new Set(), portalDiscs = new Set();
    function createPlayer() {
      const flight = engine.CreateEntity("Fleeing SSiege player");
      const ship = ssiegeShip.create(engine, undefined, true);
      engine.SetParent(ship.Core, flight);
      function collect(entity, list) {
        const node = engine.GetRenderNode(entity);
        list.push(node);
        nativeNodes.add(node);
        // The background engine ticks in minutes. SSiege's rotations are per second.
        engine.Integrator.Flags[engine.GetRigidBody(entity)].TimeScale = 60;
        for(const child of engine.Entities.GetChildren(entity)) collect(child, list);
        return list;
      }
      const body = [engine.GetRenderNode(ship.Core)];
      energyCores.add(body[0]);
      portalDiscs.add(engine.GetRenderNode(ship.RingDisc));
      nativeNodes.add(body[0]);
      engine.Integrator.Flags[engine.GetRigidBody(ship.Core)].TimeScale = 60;
      collect(ship.Ring, body);
      players.set(flight, {...ship, BodyNodes: body, PartNodes: ship.Cranes.map(crane => collect(crane, []))});
      return flight;
    }
    const graphics = engine.Scene.Graphics, nodes = engine.Scene.RenderNodes.RenderNodes;
    const partModels = new Map(engine.Entities.GetChildren(template).map((orbit, i) => {
      const entity = engine.Entities.GetChildren(orbit)[0];
      return [modules[i][1], {Entity: entity, ...nodes[engine.GetRenderNode(entity)]}];
    }));
    const skins = new Map();
    const ships = [createPlayer(), template];
    // stageSetup increments Stage before displaying it: Stage 27 is Galaxy Hell level 28.
    // Its fallback setup creates Stage + 1 enemies, so this chase has the same 28 enemies.
    while(ships.length <= stage + 1) ships.push(engine.Clone(template, false, false, false));
    const traffic = createTraffic(engine, template);
    const originalTraffic = traffic.slice();
    for(const ship of originalTraffic) {
      traffic.push({...ship, Entity: engine.Clone(ship.Entity, false, false, false),
        Radius: 2.1 + Math.random() * 6.7,
        Speed: Math.sign(ship.Speed) * (Math.abs(ship.Speed) + .003),
        Phase: ship.Phase + Math.PI / 2 + Math.random() * Math.PI});
    }
    for(let index = 1; index < ships.length; ++index)
      setFormation(engine, ships[index], formations[(index - 1) % (formations.length + 1)]);
    const cannonballGeometry = buildModuleGeometry("Cannonball");
    const prototypes = {
      "Player cannonball": createChaseShot(engine, "Player cannonball", cannonballGeometry, [0, 1, 1, 1]),
      "Enemy cannonball": createChaseShot(engine, "Enemy cannonball", cannonballGeometry, [1, .25, .75, 1]),
      "Player cannonball trail": createChaseShot(engine, "Player cannonball trail", buildShotTrail(), [0, 1, 1, .6]),
      "Enemy cannonball trail": createChaseShot(engine, "Enemy cannonball trail", buildShotTrail(), [1, .25, .75, .6]),
      Laser: createChaseShot(engine, "Laser", buildShotTrail(), [1, .1, 0, 1]),
      Bullet: createChaseShot(engine, "Bullet", buildShotTrail(), [.25, .25, .25, 1]),
      Rocket: createChaseShot(engine, "Rocket", buildModuleGeometry("Rocket"), [1, .76, .18, 1]),
      Missile: createChaseShot(engine, "Missile", buildModuleGeometry("Missile"), [0, 1, 1, 1]),
      "Rocket trail": createChaseShot(engine, "Rocket trail", buildShotTrail(), [1, .76, .18, .6]),
      "Missile trail": createChaseShot(engine, "Missile trail", buildShotTrail(), [0, 1, 1, .6]),
    };
    const cloneShot = name => {
      const entity = engine.Clone(prototypes[name].Entity, false, false, false);
      return {Entity: entity, Node: engine.GetRenderNode(entity)};
    };
    const createParticleShot = name => ({
      ...cloneShot(name), Trail: prototypes[name + " trail"] ? cloneShot(name + " trail") : null,
      Position: n3.create(), Previous: n3.create(), Direction: n3.create(),
      Lifetime: 0, Speed: 0,
      FlashPosition: n3.create(), Flash: 0,
    });
    // stageSetup uses one player at index zero and the generated level's default offset of zero.
    function initializeShip(entity, shipIndex) {
      const player = shipIndex === 0, native = players.get(entity);
      const mounts = native ? native.Cranes : engine.Entities.GetChildren(entity);
      const parts = mounts.map((mount, i) => {
        const orbit = native ? native.Core : mount;
        let index = 4;
        if(player) index = Math.min(Math.floor(stage / 4) + i, stage, weaponDefinitions.length - 1);
        else if(shipIndex >= 4 && (shipIndex - 2) % 3 === 0 && i === 0)
          index = Math.trunc((shipIndex - 5) / 3) % (weaponDefinitions.length >> 1);
        const def = weaponDefinitions[index], effect = projectileEffects[def.Munition];
        const module = native ? mount : engine.Entities.GetChildren(orbit)[0];
        const node = nodes[engine.GetRenderNode(module)];
        const model = partModels.get(def.Type);
        const image = (((shipIndex * partTypeCount + def.Type) * weaponTypeCount + def.Weapon) * loadCount + def.Munition) % 256;
        if(!skins.has(image)) {
          const skin = graphics.Skins.Clone(model.Skin);
          graphics.Skins.Elements[skin].Textures[0] = graphics.Surfaces.Create(buildBandTexture(image), "Ship bands " + image);
          skins.set(image, skin);
        }
        let weapon = null, weaponNodes = [];
        if(native) {
          weapon = engine.Clone(model.Entity, false, false, false);
          engine.SetPosition(weapon, [0, 0, 0]);
          engine.SetParent(weapon, native.Grips[i][0]);
          scaleModule(engine, weapon, Math.min(ssiegeShip.gripMin, ssiegeShip.gripHeight / 2));
          weaponNodes = [weapon, ...engine.Entities.GetChildren(weapon)].map(entity => {
            engine.Integrator.Flags[engine.GetRigidBody(entity)].TimeScale = 60;
            const weaponNode = engine.GetRenderNode(entity);
            nativeNodes.add(weaponNode);
            return weaponNode;
          });
          nodes[engine.GetRenderNode(weapon)].Skin = skins.get(image);
        } else {
          node.Mesh = model.Mesh;
          node.Skin = skins.get(image);
        }
        const interval = def.MaxDelay * (player ? 1 : 1 + 2 * i);
        const name = def.Munition === load.Cannonball ? (player ? "Player" : "Enemy") + " cannonball" : effect.Name;
        const count = Math.ceil(def.ShotLifetime / interval) * def.ParticleCount;
        const position = n3.create(), grips = native?.Grips[i];
        return {Entity: module, WeaponEntity: weapon, Orbit: orbit, Position: position, Definition: def, Effect: effect, WeaponName: weaponNames[def.Weapon],
          Grips: grips, Arms: native?.Arms[i], Fold: 0, LaunchDirection: native ? n3.create() : null,
          HitCenters: grips ? [position, ...grips.map(() => n3.create())] : [position],
          Node: engine.GetRenderNode(module), Nodes: native ? [...native.PartNodes[i], ...weaponNodes]
            : [engine.GetRenderNode(module), engine.GetRenderNode(engine.Entities.GetChildren(module)[0])],
          Health: {Value: def.MaxHealth, Limit: def.MaxHealth}, Interval: interval, Delay: interval * i / mounts.length,
          Heat: 0, CoolingDown: false, Aiming: false, Thrusting: false, Sequence: 0,
          Shots: Array.from({length: count}, () => createParticleShot(name))};
      });
      const heading = n3.create();
      return {Entity: entity, BodyNodes: native?.BodyNodes ?? [], Team: player ? 0 : 1, Position: n3.create(), Heading: heading, Direction: heading,
        VolleyRoll: 0, VolleySlot: 0, ModuleRoll: 0, Parts: parts,
        Health: parts.reduce((sum, part) => sum + part.Health.Value, 0)};
    }
    const deathClock = {Age: Infinity};
    function makeChase(group, phase, starts) {
      const combatants = group.map(initializeShip);
      return {Ships: group, Combatants: combatants, Players: combatants.slice(0, 1), Enemies: combatants.slice(1),
        DeathClock: deathClock, Explosions: [], ScoreParticles: new galaxyExplosion.SScoreParticles(shipScale),
        Finished: false, StartSeconds: 0, Phase: phase, Starts: starts,
        InitialStarts: starts?.map(position => position.slice())};
    }
    const phase = Math.PI / 2 + Math.random() * Math.PI;
    const firstChase = makeChase(ships, 0, null);
    const group = ships.map((ship, i) => i === 0 ? createPlayer() : engine.Clone(ship, false, false, false));
    const starts = group.slice(1).map(() => {
      const angle = Math.random() * 2 * Math.PI, radius = 2 + Math.random() * 6;
      return n3.fromValues(radius * Math.cos(angle), (Math.random() - .5) * 2, radius * Math.sin(angle));
    });
    const chases = [firstChase, makeChase(group, phase, starts)];
    for(const ship of traffic.slice()) {
      traffic.push({...ship, Entity: engine.Clone(ship.Entity, false, false, false), Phase: ship.Phase + Math.PI});
    }
    const hexShips = [...chases.flatMap(chase => chase.Ships.filter((_, index) => index > 0 && index % (formations.length + 1) === 0)),
      ...traffic.filter(ship => ship.Hex).map(ship => ship.Entity)];
    return {NativeNodes: nativeNodes, EnergyCores: energyCores, PortalDiscs: portalDiscs,
      Chases: chases, DeathClock: deathClock, Ships: chases.flatMap(chase => chase.Ships), Traffic: traffic, HexShips: hexShips,
      Shots: chases.flatMap(chase => chase.Combatants.flatMap(ship => ship.Parts.flatMap(part => part.Shots)))};
  }

  function chasePosition(index, seconds) {
    const drift = index * .008;
    const angle = seconds * .21 - index * .22 + .22 * Math.sin(seconds * (.24 + drift) - index * .94);
    const radius = 4.7 + .7 * Math.sin(angle * 2) + index * .13
      + .16 * Math.sin(seconds * (.72 + index * .11) + index);
    const height = .75 * Math.sin(angle) + .23 * Math.sin(seconds * (.51 + index * .08) + index * 1.4);
    return n3.fromValues(radius * Math.cos(angle), height, radius * Math.sin(angle));
  }

  const shipsPerWing = 8;

  function fleetPosition(index, seconds, shipCount) {
    if(index === 0) return chasePosition(0, seconds);
    const lead = chasePosition(0, seconds);
    const ahead = n3.subtract(n3.create(), chasePosition(0, seconds + .015), lead);
    ahead[1] = 0;
    n3.normalize(ahead, ahead);
    const right = [ahead[2], 0, -ahead[0]];
    const formationTime = seconds;
    const side = index % 2
      ? -Math.cos(index + formationTime) * (shipCount - 1 - index) * 4
      : Math.sin(index + formationTime) * index * 4;
    let forwardWave = .1;
    if(index % 2 === 0) forwardWave = .65;
    else if(index % 3 === 0 || index % 7 === 0) forwardWave = .8;
    // Original player X is -30. Map the exact level-28 enemy X/Z formation into
    // the chase's trailing/side axes while the player continues along the 3D path.
    const trailing = -(index * 5 - (shipCount - 1) + 40
      + Math.sin(formationTime * forwardWave * turn) * (index % 2 ? -1 : 1)) * shipScale;
    n3.scaleAndAdd(lead, lead, ahead, trailing);
    n3.scaleAndAdd(lead, lead, right, side * shipScale);
    return lead;
  }

  function pointAlong(engine, entity, direction, rotation) {
    if(direction[1] < -.9999) quat.set(rotation, 1, 0, 0, 0);
    else quat.normalize(rotation, quat.set(rotation, direction[2], 0, -direction[0], 1 + direction[1]));
    engine.SetOrientation(entity, rotation);
  }

  function spawnShot(shot, from, to, speed, lifetime, flashOffset) {
    n3.copy(shot.Position, from);
    n3.copy(shot.Previous, from);
    n3.normalize(shot.Direction, n3.subtract(shot.Direction, to, from));
    n3.scaleAndAdd(shot.FlashPosition, from, shot.Direction, flashOffset);
    shot.Flash = 1;
    shot.Speed = speed;
    shot.Lifetime = lifetime;
  }

  function noise1DBase32(value) {
    const x = (value << 13) ^ value;
    return (Math.imul(x, Math.imul(Math.imul(x, x), 16381) + 715827883) + 1500450271) >>> 0;
  }

  const seekerRange = 1000 * shipScale;
  const seekerRangeSquared = seekerRange ** 2;
  const seekerDelay = 2.5; // seconds of free flight from launch
  const inRangeTargets = [];
  const shipTargetStarts = [];

  function steerShot(shot, candidates, steering, step) {
    inRangeTargets.length = 0;
    shipTargetStarts.length = 0;
    const delta = n3.create();
    let canSteer = steering !== 2;
    for(const ship of candidates) {
      if(ship.Health <= 0) continue;
      n3.subtract(delta, ship.Position, shot.Position);
      if(n3.squaredLength(delta) > (seekerRange + 8 * hullScale) ** 2) continue;
      const start = inRangeTargets.length;
      for(const part of ship.Parts) {
        if(part.Health.Value <= 0) continue;
        const candidate = part.Position;
        n3.subtract(delta, candidate, shot.Position);
        if(n3.squaredLength(delta) > seekerRangeSquared) continue;
        inRangeTargets.push(candidate);
        if(!canSteer && n3.dot(shot.Direction, delta) > 0) canSteer = true;
      }
      if(inRangeTargets.length > start) shipTargetStarts.push(start);
    }
    if(!canSteer || !shipTargetStarts.length) return;
    // A volley visits each eligible ship once before doubling up on one.
    const count = shipTargetStarts.length;
    const ship = (Math.floor(shot.VolleyRoll * count) + shot.VolleySlot) % count;
    const start = shipTargetStarts[ship], end = shipTargetStarts[ship + 1] ?? inRangeTargets.length;
    const target = inRangeTargets[start + Math.floor(shot.ModuleRoll * (end - start))];
    n3.subtract(delta, target, shot.Position);
    n3.scale(delta, delta, 1 / shipScale);
    const blend = Math.min(1, step * steering);
    n3.scale(shot.Direction, shot.Direction, 1 - blend);
    n3.normalize(shot.Direction, n3.scaleAndAdd(shot.Direction, shot.Direction, delta, blend));
  }

  function hitModule(engine, chase, targets, damage, from, to) {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    const lengthSquared = dx * dx + dy * dy + dz * dz;
    if(lengthSquared === 0) return false;
    const radius = 1.2 * hullScale;
    let first = Infinity, hit, hitCenter, owner;
    for(const ship of targets) {
      if(ship.Health <= 0) continue;
      const bound = ship.HitRadius ?? (8 * hullScale + radius);
      const [cx, cy, cz] = ship.Position;
      if(cx < Math.min(from[0], to[0]) - bound || cx > Math.max(from[0], to[0]) + bound
        || cy < Math.min(from[1], to[1]) - bound || cy > Math.max(from[1], to[1]) + bound
        || cz < Math.min(from[2], to[2]) - bound || cz > Math.max(from[2], to[2]) + bound) continue;
      for(const part of ship.Parts) {
        if(part.Health.Value <= 0) continue;
        for(const center of part.HitCenters) {
          const r = center === part.Position ? radius : ssiegeShip.gripMax;
          const x = center[0] - from[0], y = center[1] - from[1], z = center[2] - from[2];
          const along = x * dx + y * dy + z * dz;
          const c = x * x + y * y + z * z - r * r;
          const discriminant = along * along - lengthSquared * c;
          if(discriminant < 0 || (c > 0 && along < 0)) continue;
          const t = Math.max(0, (along - Math.sqrt(discriminant)) / lengthSquared);
          if(t <= 1 && t < first) { first = t; hit = part; hitCenter = center; owner = ship; }
        }
      }
    }
    if(!hit) return false;
    const collision = n3.fromValues(from[0] + first * dx, from[1] + first * dy, from[2] + first * dz);
    const bounce = n3.normalize(n3.create(), n3.subtract(n3.create(), collision, hitCenter));
    chase.ScoreParticles.Create(collision, bounce, damage, damage, 1);
    const applied = Math.min(damage, hit.Health.Value);
    hit.Health.Value -= applied;
    owner.Health -= applied;
    if(hit.Health.Value === 0) {
      chase.ScoreParticles.Create(collision, bounce, damage, damage * 10, 2);
      const {Flags: flags, BaseTransforms} = engine.Scene.RenderNodes;
      for(const node of hit.Nodes) flags[node].NoDraw = true;
      // Capture this tick's hierarchical pose before the next render-transform update.
      const transform = entity => engine.Integrator.GetTransform(engine.GetRigidBody(entity));
      const pose = m4.multiply(m4.create(), transform(owner.Entity), transform(hit.Orbit));
      m4.multiply(pose, pose, transform(hit.Entity));
      m4.multiply(pose, pose, BaseTransforms[hit.Node].Model);
      chase.Explosions.push(new galaxyExplosion.ShipBreakup(engine, hit, owner, pose, false, hullScale));
      if(owner.Health === 0) {
        chase.ScoreParticles.Create(collision, bounce, damage, damage * 50, 3);
        for(const node of owner.BodyNodes) flags[node].NoDraw = true;
        const core = new galaxyExplosion.ShipBreakup(engine, hit, owner, pose, true, hullScale);
        for(const burst of chase.Explosions)
          if(burst.Ship === owner.Entity) burst.Sink = core.Origin;
        chase.Explosions.push(core);
        chase.DeathClock.Age = 0;
        chase.Finished = !chase.Players[0].Health || !chase.Enemies.some(ship => ship.Health > 0);
      }
    }
    return true;
  }

  function drawShot(engine, shot, part) {
    const {Width: width, Length: length, Steering: steering} = part.Effect;
    const nodes = engine.Scene.RenderNodes;
    nodes.Flags[shot.Node].NoDraw = shot.Lifetime <= 0;
    if(shot.Trail) nodes.Flags[shot.Trail.Node].NoDraw = true;
    if(shot.Lifetime <= 0) return;
    if(length !== 0) {
      engine.SetPosition(shot.Entity, shot.Position);
      if(steering)
        pointAlong(engine, shot.Entity, n3.normalize(n3.create(), shot.Direction), quat.create());
      const size = (steering ? shipScale : width) * modelSizeFactor;
      m4.fromScaling(nodes.BaseTransforms[shot.Node].Model, [size, size, size]);
    }
    const trail = shot.Trail || shot;
    const displacement = n3.subtract(n3.create(), shot.Position, shot.Previous);
    const distance = n3.length(displacement);
    nodes.Flags[trail.Node].NoDraw = distance <= 1e-6;
    if(distance <= 1e-6) return;
    // The visible streak ends at the projectile's current position.
    engine.SetPosition(trail.Entity, n3.scaleAndAdd(n3.create(), shot.Position, displacement, -modelSizeFactor));
    pointAlong(engine, trail.Entity, n3.scale(displacement, displacement, 1 / distance), quat.create());
    const trailWidth = width * (shot.Trail ? .125 : 1) * modelSizeFactor;
    m4.fromScaling(nodes.BaseTransforms[trail.Node].Model, [trailWidth, distance * modelSizeFactor, trailWidth]);
  }

  function updateHexFormation(engine, ship, seconds, phase) {
    const radius = 2.5 * hullScale * (1 + .34 * Math.sin(seconds * 1.2 + phase));
    for(const orbit of engine.Entities.GetChildren(ship))
      engine.SetPosition(engine.Entities.GetChildren(orbit)[0], [radius, 0, 0]);
  }

  function resetChase(engine, chase, seconds) {
    chase.Finished = false;
    chase.StartSeconds = seconds;
    chase.Starts = chase.InitialStarts?.map(position => position.slice());
    const flags = engine.Scene.RenderNodes.Flags;
    for(const ship of chase.Combatants) {
      ship.Health = 0;
      for(const node of ship.BodyNodes) flags[node].NoDraw = false;
      ship.Parts.forEach((part, i) => {
        part.Health.Value = part.Health.Limit;
        ship.Health += part.Health.Value;
        for(const node of part.Nodes) flags[node].NoDraw = false;
        part.Delay = part.Interval * i / ship.Parts.length;
        part.Heat = part.Sequence = 0;
        part.Fold = 0;
        part.CoolingDown = part.Aiming = part.Thrusting = false;
        for(const shot of part.Shots) {
          shot.Lifetime = shot.Flash = 0;
          flags[shot.Node].NoDraw = true;
          if(shot.Trail) flags[shot.Trail.Node].NoDraw = true;
        }
      });
    }
  }

  function updateFleet(engine, fleet, seconds, duration, realSeconds = duration) {
    const flightSeconds = seconds * .42;
    fleet.HexShips.forEach((ship, index) => updateHexFormation(engine, ship, flightSeconds, index * 1.7));
    updateTraffic(engine, fleet.Traffic, flightSeconds);
    for(const chase of fleet.Chases) {
      chase.ScoreParticles.Update(duration);
      for(let i = chase.Explosions.length - 1; i >= 0; --i)
        if(!chase.Explosions[i].Update(duration)) chase.Explosions.splice(i, 1);
      if(!chase.Explosions.length && (!chase.Players[0].Health || !chase.Enemies.some(ship => ship.Health > 0)))
        resetChase(engine, chase, seconds);
      updateChase(engine, chase, (seconds - chase.StartSeconds) * .42, duration, realSeconds);
    }
  }

  function fireModule(engine, part, ship, targets, pull = true) {
    const def = part.Definition, seed = noise1DBase32(ship.Entity + part.Entity) + part.Sequence;
    const aim = n3.create(), bore = part.Grips ? n3.create() : null;
    const aimThreshold = Math.min(.999, Math.max(Math.sqrt(3) * .5, def.Stability));
    let targetPosition;
    if(part.Grips || def.Weapon === weaponType.Cannon) {
      const eligible = [];
      const delta = n3.create(), rangeSquared = (def.Speed * shipScale * def.ShotLifetime) ** 2;
      for(const target of targets) {
        if(target.Health <= 0) continue;
        for(const enemyPart of target.Parts) {
          if(enemyPart.Health.Value <= 0) continue;
          const from = part.Grips ? part.HitCenters[1] : part.Position;
          const distance = n3.squaredLength(n3.subtract(delta, enemyPart.Position, from));
          if(distance > shipScale ** 2 && distance <= rangeSquared
            && (!part.Grips || ssiegeShip.gripReach(engine, part.Grips[0], delta) >= aimThreshold))
            eligible.push(enemyPart.Position);
        }
      }
      if(eligible.length)
        targetPosition = eligible[Math.floor(noise1DBase32(seed) / 2 ** 32 * eligible.length)];
      if(part.Grips && targetPosition) {
        n3.normalize(part.LaunchDirection, n3.subtract(aim, targetPosition, part.HitCenters[1]));
        part.Aiming = true;
        part.Thrusting = false;
      } else part.Aiming = false;
      if(part.Grips) ssiegeShip.gripDirection(engine, part.Grips[0], bore);
    }
    if(!pull) return;
    const emitted = part.Sequence * def.ParticleCount, first = emitted % part.Shots.length;
    const volleyRoll = noise1DBase32(seed) / 2 ** 32;
    for(let i = 0; i < def.ParticleCount; ++i) {
      const shot = part.Shots[first + i];
      const from = part.Grips ? part.HitCenters[1 + (emitted + i) % part.Grips.length] : part.Position;
      const to = part.Grips ? n3.add(aim, from, bore) : targetPosition ?? n3.add(aim, from, ship.Heading);
      spawnShot(shot, from, to, def.Speed * shipScale, def.ShotLifetime, part.Grips ? 0 : 7 * hullScale);
      shot.VolleyRoll = volleyRoll;
      shot.VolleySlot = i;
      shot.ModuleRoll = noise1DBase32(seed + i + 1) / 2 ** 32;
      if(!part.Grips || def.ParticleCount > 1) {
        const x = Math.random() * turn, y = Math.random() * turn;
        const random = [Math.sin(x) * Math.sin(y), Math.cos(x), Math.sin(x) * Math.cos(y)];
        const stability = part.Grips ? Math.max(aimThreshold, def.Stability) : def.Stability;
        n3.scale(shot.Direction, shot.Direction, stability);
        n3.scaleAndAdd(shot.Direction, shot.Direction, random, 1 - stability);
      }
    }
    part.Aiming = false;
    ++part.Sequence;
    part.Delay = 0;
    part.Heat += def.OverheatPerShot;
    part.CoolingDown = part.Heat >= def.Cooldown;
  }

  function updateChase(engine, chase, flightSeconds, duration, realSeconds = duration) {
    function positionAt(index, time) {
      const leadTime = time * (chase.Starts ? 1.22 : 1);
      const position = fleetPosition(index, leadTime, chase.Ships.length);
      const x = position[0], z = position[2];
      position[0] = x * Math.cos(chase.Phase) - z * Math.sin(chase.Phase);
      position[2] = x * Math.sin(chase.Phase) + z * Math.cos(chase.Phase);
      return position;
    }
    const positions = chase.Ships.map((_, index) => positionAt(index, flightSeconds));
    const escapeHeading = n3.normalize(n3.create(), n3.subtract(n3.create(), positionAt(0, flightSeconds + .015), positions[0]));
    const rotation = quat.create(), roll = quat.create();
    for(let index = 0; index < chase.Ships.length; ++index) {
      const entity = chase.Ships[index];
      const ship = chase.Combatants[index];
      const position = positions[index];
      const spawn = chase.Starts?.[index - 1];
      const direction = index === 0 ? n3.copy(n3.create(), escapeHeading)
        : n3.subtract(n3.create(), positionAt(index, flightSeconds + .015), position);
      if(spawn) {
        n3.subtract(direction, position, spawn);
        const remaining = n3.length(direction);
        const wingSlot = (index - 1) % shipsPerWing + 1;
        const step = duration * (.78 + wingSlot * .13);
        if(remaining <= step) chase.Starts[index - 1] = null;
        else {
          const bend = (index % 2 ? 1 : -1) * (.56 + wingSlot * .055) * remaining / (remaining + .7);
          const x = direction[0], z = direction[2];
          direction[0] = x * Math.cos(bend) - z * Math.sin(bend);
          direction[2] = x * Math.sin(bend) + z * Math.cos(bend);
          n3.scaleAndAdd(spawn, spawn, direction, step / remaining);
          n3.copy(position, spawn);
        }
      }
      if(index > 0 && chase.Players[0].Health > 0) {
        n3.copy(ship.Position, position);
        if(n3.squaredLength(ship.Heading) <= 1e-6) n3.normalize(ship.Heading, direction);
        steerShot(ship, chase.Players, projectileEffects[load.Rocket].Steering, duration);
        n3.copy(direction, ship.Heading);
      }
      engine.SetPosition(entity, position);
      if(n3.length(direction) > 1e-6) {
        pointAlong(engine, entity, n3.normalize(direction, direction), rotation);
        if(index === 0) {
          quat.setAxisAngle(roll, [0, 1, 0], flightSeconds * ssiegeShip.ringSpin);
          engine.SetOrientation(entity, quat.multiply(rotation, rotation, roll));
        }
      }
    }

    const integrator = engine.Integrator;
    for(const ship of chase.Combatants) {
      const model = integrator.GetTransform(engine.GetRigidBody(ship.Entity));
      n3.set(ship.Position, model[12], model[13], model[14]);
      n3.set(ship.Heading, model[4], model[5], model[6]);
      for(const part of ship.Parts) {
        const orbit = integrator.GetTransform(engine.GetRigidBody(part.Orbit));
        const local = integrator.GetTransform(engine.GetRigidBody(part.Entity));
        n3.transformMat4(part.Position, local.subarray(12, 15), orbit);
        n3.transformMat4(part.Position, part.Position, model);
      }
    }
    const offset = n3.create();
    for(const player of chase.Players) {
      player.HitRadius = 8 * hullScale + 1.2 * hullScale;
      player.Parts.forEach((part, index) => {
        if(part.Health.Value <= 0) return;
        n3.subtract(offset, part.Position, player.Position);
        const folded = !part.Aiming && !part.Thrusting && (part.CoolingDown || part.Delay < part.Interval
          || n3.dot(offset, player.Heading) > 0);
        const step = Math.min(1, duration * 3);
        part.Fold += Math.max(-step, Math.min(step, Number(folded) - part.Fold));
        ssiegeShip.poseArms(engine, part, index, part.Fold);
        part.Grips.forEach((grip, index) => {
          const center = ssiegeShip.gripCenter(engine, grip, part.HitCenters[index + 1]);
          player.HitRadius = Math.max(player.HitRadius, n3.length(n3.subtract(offset, center, player.Position)) + ssiegeShip.gripMax);
        });
      });
    }
    for(const ship of chase.Combatants)
      for(const part of ship.Parts)
        for(const shot of part.Shots)
          if(shot.Lifetime > 0) n3.copy(shot.Previous, shot.Position);

    // Galaxy Hell caps real-frame catch-up at 150 ms and applies time scale to each 12 ms update.
    const rate = realSeconds > 0 ? duration / realSeconds : 0, start = n3.create();
    for(let remaining = Math.min(.15, realSeconds); remaining > 0;) {
      const tick = Math.min(.012, remaining), step = tick * rate;
      remaining -= tick;
      for(const ship of chase.Combatants) {
        const targets = ship.Team === 0 ? chase.Enemies : chase.Players;
        for(const part of ship.Parts) {
          for(const shot of part.Shots) {
            if(shot.Lifetime <= 0) continue;
            const travel = Math.min(step, shot.Lifetime);
            n3.copy(start, shot.Position);
            n3.scaleAndAdd(shot.Position, start, shot.Direction, shot.Speed * travel);
            shot.Lifetime -= travel;
            if(hitModule(engine, chase, targets, part.Definition.Damage, start, shot.Position)) shot.Lifetime = 0;
            else if(part.Effect.Steering && shot.Lifetime > 0) {
              const age = part.Definition.ShotLifetime - shot.Lifetime;
              if(age > seekerDelay) steerShot(shot, targets, part.Effect.Steering, Math.min(travel, age - seekerDelay));
            }
          }
          if(part.Health.Value <= 0 || chase.Finished) continue;
          part.Delay += step;
          if(part.Heat <= 0 && part.CoolingDown) {
            part.Heat = 0;
            part.CoolingDown = false;
          } else part.Heat -= step;
          const busy = part.CoolingDown ? Math.max(part.Interval - part.Delay, part.Heat)
            : part.Delay < part.Interval ? part.Interval - part.Delay : 0;
          const preparing = part.Grips && !part.CoolingDown
            && part.Delay >= part.Interval - Math.min(1, part.Interval);
          if(preparing || !busy) fireModule(engine, part, ship, targets, !busy);
          else if(part.Grips) part.Aiming = false;
        }
      }
    }
    for(const ship of chase.Combatants)
      for(const part of ship.Parts)
        for(const shot of part.Shots) drawShot(engine, shot, part);
  }

  function alignPlayerGrips(engine, fleet, duration = 1 / 60) {
    const bore = n3.create(), radial = n3.create();
    for(const chase of fleet.Chases) for(const player of chase.Players) {
      for(const part of player.Parts) {
        if(!part.Health.Value) continue;
        const direction = part.Aiming ? part.LaunchDirection : player.Heading;
        n3.subtract(radial, part.HitCenters[1], player.Position);
        if(part.Fold < .5) ssiegeShip.alignGrips(engine, part.Grips, direction, Math.min(1, duration * 3));
        ssiegeShip.gripDirection(engine, part.Grips[0], bore);
        const thrustThreshold = part.Thrusting ? .75 : Math.sqrt(3) * .5;
        part.Thrusting = part.Fold < .5 && !part.Aiming && n3.dot(bore, player.Heading) >= thrustThreshold
          && n3.dot(bore, radial) < 0;
      }
    }
  }

  return {createFleet, updateFleet, alignPlayerGrips, moduleScale, shipScale, hullScale, modelSizeFactor, plumeCorners};
})();
