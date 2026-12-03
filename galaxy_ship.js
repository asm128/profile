"use strict";

const galaxyShip = (() => {
  const {n3, quat, m4} = llcMath;
  const turn = 2 * Math.PI;

  const modules = [
    ["Gun", 3, 0, 2], ["Shotgun", 5, 5, 2], ["Wafer", 2, 0, 16],
    ["Wafer Shotgun", 4, 5, 16], ["Cannon", 1, 1, 262144], ["Engine", 0, 0, 0],
  ];

  function buildModuleGeometry(type) {
    const mesh = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    const edge = n3.create(), side = n3.create(), normal = n3.create();

    function surface(stacks, slices, vertex, uv, winding, sphereNormals = false) {
      for(let row = 0; row < stacks; ++row)
        for(let column = 0; column < slices; ++column) {
          const corners = [[column, row], [column + 1, row], [column, row + 1], [column + 1, row + 1]];
          const quad = corners.map(([x, y]) => vertex(x, y));
          if(sphereNormals)
            n3.normalize(normal, quad.reduce((sum, point) => n3.add(sum, sum, point), n3.create()));
          else {
            const [a, b, , d, e] = winding;
            n3.subtract(edge, quad[a], quad[b]);
            n3.subtract(side, quad[d], quad[e]);
            if(b === 2) n3.cross(normal, side, edge);
            else n3.cross(normal, edge, side);
            n3.normalize(normal, normal);
          }
          if(!n3.squaredLength(normal)) n3.set(normal, 0, 1, 0);
          for(const i of winding) {
            mesh.PositionIndices.push(mesh.Positions.length / 3);
            mesh.Positions.push(...quad[i]);
            mesh.Normals.push(...normal);
            mesh.TextureCoords.push(...uv(...corners[i], i));
          }
        }
    }

    const vertical = [0, 1, 2, 1, 3, 2], horizontal = [0, 2, 1, 1, 2, 3];
    function buildEngineHelix(mirror) {
      surface(8, 8, (x, y) => {
        const profile = Math.sin(Math.PI * y / 8);
        return [.15 * mirror * profile * Math.sin(turn * x / 8),
          .15 * profile * Math.cos(Math.PI * x / 8) - 1.1,
          .15 * mirror * (Math.cos(turn * x / 8) - 1)];
      }, (x, y) => [x / 8, y / 8], vertical);
    }

    function buildCylinder(stacks, radiusMin, radiusMax, centerY, mirror, offsetZ = 0) {
      surface(stacks, 8, (x, y) => {
        const radius = radiusMin + (radiusMax - radiusMin) * y / stacks;
        return [mirror * radius * Math.cos(turn * x / 8), y - centerY, radius * Math.sin(turn * x / 8) - offsetZ];
      }, (x, y) => [x / 8, y / stacks], horizontal);
    }

    function buildEngine() {
      for(const mirror of [1, -1]) {
        buildEngineHelix(mirror);
        buildCylinder(1, .35, .25, 1, mirror);
      }
    }

    function buildSphere(radius) {
      surface(8, 5, (x, y) => {
        const latitude = Math.PI * x / 5, longitude = turn * y / 8;
        return [radius * Math.sin(latitude) * Math.cos(longitude), radius * Math.cos(latitude),
          radius * Math.sin(latitude) * Math.sin(longitude)];
      }, (x, y) => [y / 8, x / 5], horizontal, true);
    }

    function buildFigure() {
      surface(2, 8, (x, y) => {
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
      for(const sign of [1, -1])
        surface(1, 1, (x, y) => [sign * (1.5 * y - .75), 0, 1.5 * x - .75],
          (x, y) => [y, x], vertical);
    }

    function buildGun() {
      buildSphere(.7);
      buildFigure();
      for(const mirror of [1, -1]) buildCylinder(2, .125, .1, 0, mirror);
    }

    function buildShotgun() {
      buildSphere(.35);
      buildFigure();
      for(const offset of [.25, -.25])
        for(const mirror of [1, -1]) buildCylinder(2, .25, .125, 0, mirror, offset);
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
      for(const mirror of [1, -1])
        surface(8, 8, (x, y) => {
          const length = Math.hypot(.75, y);
          return [mirror * .25 * .75 * Math.cos(turn * x / 8) / length, .5 + .8 * y / length,
            .25 * .75 * Math.sin(turn * x / 8) / length];
        }, (x, y) => [y / 8, x / 8], horizontal);
    }

    if(type === "Rocket" || type === "Missile" || type === "Bullet") {
      buildCylinder(2, .125, .125, 0, 1);
      buildCylinder(2, .125, type === "Bullet" ? .001 : .125, 0, -1);
      return mesh;
    }

    buildEngine();
    const builders = {Gun: buildGun, Shotgun: buildShotgun, Wafer: buildWafer,
      "Wafer Shotgun": buildWaferShotgun, Cannon: buildCannon};
    builders[type]?.();
    return mesh;
  }

  function buildBandTexture(part, weapon, load) {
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
    const colors = Array.from({length: 4096}, () => [noiseNormal(random()), noiseNormal(random()), noiseNormal(random())]);
    const image = (part * 23 * 9 + weapon * 23 + load) % 256;
    for(let i = 0; i < image * 5; ++i) random();
    const width = 32, height = 5, data = new Uint8Array(width * height * 4);
    for(let y = 0; y < height; ++y) {
      const color = colors[(image + random() % 4) % (colors.length - 4)];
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
    const id = scene.CreateRenderNode(buildPlasmaJet(phase), "Engine sparks", true);
    engine.Entities.Entities[entity].RenderNode = id;
    const node = scene.RenderNodes.RenderNodes[id];
    scene.Graphics.Meshes.Elements[node.Mesh].Desc.Type = "Point";
    m4.fromScaling(scene.RenderNodes.BaseTransforms[id].Model, [scale, scale, scale]);
  }

  function create(engine) {
    const core = engine.CreateEntity("Galaxy Hell ship");
    const scene = engine.Scene;
    const scale = moduleScale;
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
      const renderNode = scene.CreateRenderNode(geometry, "Galaxy Hell " + name, true);
      const node = scene.RenderNodes.RenderNodes[renderNode];
      const mesh = scene.Graphics.Meshes.Elements[node.Mesh];
      mesh.TangentBuffer = scene.Graphics.Buffers.Create({Desc: {Usage: "Tangent"}, Data: buildTangents(geometry)});
      const skin = scene.Graphics.Skins.Elements[node.Skin];
      skin.Textures[0] = scene.Graphics.Surfaces.Create(buildBandTexture(part, weapon, load), name + " bands");
      skin.PilotColor = [0, 1, 0];
      attachExhaust(engine, module, scale, i);
      engine.Entities.Entities[module].RenderNode = renderNode;
      m4.fromScaling(scene.RenderNodes.BaseTransforms[renderNode].Model, [scale, scale, scale]);
    }
    return core;
  }

  function buildLaserBeam() {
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
    const node = scene.CreateRenderNode(geometry, name, true);
    engine.Entities.Entities[entity].RenderNode = node;
    const renderNode = scene.RenderNodes.RenderNodes[node];
    scene.Graphics.Skins.Elements[renderNode.Skin].Material.Color.Diffuse = color;
    scene.RenderNodes.Flags[node].NoDraw = true;
    if(name === "Laser") scene.Graphics.Meshes.Elements[renderNode.Mesh].Desc.Type = "Beam";
    return {Entity: entity, Node: node};
  }

  const formations = [
    [[0, 3, 0], [-1, 1.5, 0], [1, 1.5, 0], [-2, 0, 0], [2, 0, 0], [0, -.25, 0]],
    [[0, 2.7, 0], [1, 1.6, 0], [.9, .5, 0], [-.6, -.6, 0], [-.9, -1.7, 0], [.2, -2.8, 0]],
    [[-2.5, 0, 0], [-1.5, 0, 0], [-.5, 0, 0], [.5, 0, 0], [1.5, 0, 0], [2.5, 0, 0]],
    [[-1.3, 1.5, 0], [1.3, 1.5, 0], [-1.3, 0, 0], [1.3, 0, 0], [-1.3, -1.5, 0], [1.3, -1.5, 0]],
  ];
  const moduleScale = .038;

  function setFormation(engine, ship, layout) {
    if(!layout) return;
    const orbiters = engine.Entities.GetChildren(ship);
    for(let index = 0; index < orbiters.length; ++index) {
      const orbit = orbiters[index], module = engine.Entities.GetChildren(orbit)[0];
      engine.SetRotation(orbit, [0, 0, 0]);
      engine.SetOrientation(orbit, [0, 0, 0, 1]);
      engine.SetPosition(module, layout[index].map(coordinate => coordinate * moduleScale * 1.5));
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
    const sideSize = moduleScale * 1.15;
    setFormation(engine, ship, [[0, 0, 0], [-3.5, 0, 0], [3.5, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]);
    scaleModule(engine, parts[0], moduleScale * 2.35);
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
    return Array.from({length: 12}, (_, index) => {
      const entity = engine.Clone(template, false, false, false);
      const layout = index % (formations.length + 2);
      if(layout === formations.length + 1) setSatelliteFormation(engine, entity);
      else setFormation(engine, entity, formations[layout]);
      return {Entity: entity, Hex: layout === formations.length, Radius: 2.1 + index * .59, Phase: index * 2.399963,
        Speed: (index % 4 === 0 ? -1 : 1) * (.075 + .009 * index),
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

  function createFleet(engine) {
    const escape = create(engine);
    const ships = Array.from({length: 6}, (_, index) => index === 0 ? escape : engine.Clone(escape, false, false, false));
    const traffic = createTraffic(engine, escape);
    for(let index = 1; index < ships.length; ++index)
      setFormation(engine, ships[index], formations[(index - 1) % (formations.length + 1)]);
    const prototypes = {
      Laser: createChaseShot(engine, "Laser", buildLaserBeam(), [.10, .78, 1, 1]),
      Bullet: createChaseShot(engine, "Bullet", buildModuleGeometry("Bullet"), [1, .74, .22, 1]),
      Rocket: createChaseShot(engine, "Rocket", buildModuleGeometry("Rocket"), [1, .34, .09, 1]),
      Missile: createChaseShot(engine, "Missile", buildModuleGeometry("Missile"), [.94, .24, .65, 1]),
    };
    const cloneShot = name => {
      const entity = engine.Clone(prototypes[name].Entity, false, false, false);
      return {Entity: entity, Node: engine.GetRenderNode(entity)};
    };
    const pursuerShots = ships.slice(1).map((_, index) => ({
      Laser: cloneShot("Laser"), Bullet: cloneShot("Bullet"), Phase: index * .43,
    }));
    const escapeShots = Array.from({length: 7}, (_, i) => ({
      Rocket: cloneShot("Rocket"), Missile: cloneShot("Missile"), Index: i,
    }));
    const hexShips = [escape, ships[ships.length - 1], ...traffic.filter(ship => ship.Hex).map(ship => ship.Entity)];
    return {Ships: ships, Traffic: traffic, HexShips: hexShips, PursuerShots: pursuerShots, EscapeShots: escapeShots};
  }

  function chasePosition(index, seconds) {
    const drift = index * .008;
    const angle = seconds * .21 - index * .22 + .22 * Math.sin(seconds * (.24 + drift) - index * .94);
    const radius = 4.7 + .7 * Math.sin(angle * 2) + index * .13
      + .16 * Math.sin(seconds * (.72 + index * .11) + index);
    const height = .75 * Math.sin(angle) + .23 * Math.sin(seconds * (.51 + index * .08) + index * 1.4);
    return n3.fromValues(radius * Math.cos(angle), height, radius * Math.sin(angle));
  }

  function pointAlong(engine, entity, direction, rotation) {
    if(direction[1] < -.9999) quat.set(rotation, 1, 0, 0, 0);
    else quat.normalize(rotation, quat.set(rotation, direction[2], 0, -direction[0], 1 + direction[1]));
    engine.SetOrientation(entity, rotation);
  }

  function showShot(engine, shot, from, to, fraction, width, length, spread = 0) {
    engine.Scene.RenderNodes.Flags[shot.Node].NoDraw = fraction < 0 || fraction >= 1;
    if(fraction < 0 || fraction >= 1) return;
    const path = n3.subtract(n3.create(), to, from);
    const distance = n3.length(path);
    if(distance < .001) return;
    const direction = n3.scale(n3.create(), path, 1 / distance);
    const location = n3.scaleAndAdd(n3.create(), from, path, fraction);
    n3.scaleAndAdd(location, location, [direction[2], 0, -direction[0]], spread * fraction);
    engine.SetPosition(shot.Entity, location);
    pointAlong(engine, shot.Entity, direction, quat.create());
    m4.fromScaling(engine.Scene.RenderNodes.BaseTransforms[shot.Node].Model, [width, length || distance, width]);
  }

  function updateHexFormation(engine, ship, seconds, phase) {
    const radius = 2.5 * moduleScale * (1 + .34 * Math.sin(seconds * 1.2 + phase));
    for(const orbit of engine.Entities.GetChildren(ship))
      engine.SetPosition(engine.Entities.GetChildren(orbit)[0], [radius, 0, 0]);
  }

  function updateFleet(engine, fleet, seconds) {
    fleet.HexShips.forEach((ship, index) => updateHexFormation(engine, ship, seconds, index * 1.7));
    updateTraffic(engine, fleet.Traffic, seconds);
    const positions = fleet.Ships.map((_, index) => chasePosition(index, seconds));
    const rotation = quat.create();
    for(let index = 0; index < fleet.Ships.length; ++index) {
      const entity = fleet.Ships[index];
      engine.SetPosition(entity, positions[index]);
      const ahead = chasePosition(index, seconds + .015);
      n3.normalize(ahead, n3.subtract(ahead, ahead, positions[index]));
      pointAlong(engine, entity, ahead, rotation);
    }

    for(let index = 0; index < fleet.PursuerShots.length; ++index) {
      const shot = fleet.PursuerShots[index];
      const t = seconds + shot.Phase;
      const from = positions[index + 1], to = positions[0];
      showShot(engine, shot.Laser, from, to, t % 2.7 < .19 ? 0 : -1, .035, 0);
      showShot(engine, shot.Bullet, from, to, (t % .82) / .33, .075, .05);
    }

    const volleyTime = seconds % 5.6, rockets = Math.floor(seconds / 5.6) % 2 === 0;
    for(const shot of fleet.EscapeShots) {
      const useSpread = shot.Index < 5;
      const age = useSpread ? volleyTime / 1.45 : (volleyTime - 2.1 - (shot.Index - 5) * .13) / .8;
      const target = positions[1 + shot.Index % 5];
      const spread = useSpread ? (shot.Index - 2) * .22 : 0;
      showShot(engine, shot.Rocket, positions[0], target, rockets ? age : -1, .105, .075, spread);
      showShot(engine, shot.Missile, positions[0], target, rockets ? -1 : age, .09, .092, spread);
    }
  }

  return {createFleet, updateFleet, moduleScale};
})();
