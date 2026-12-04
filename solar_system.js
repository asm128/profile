"use strict";

const solarSystem = (() => {
  const {n3, quat, m3a3, m4} = llcMath;
  const {SEngine, EID_INVALID} = gpkEngine;
  const turn = 2 * Math.PI;
  const radians = Math.PI / 180;
  const diffuse = new Map([
    ["Sun",      [1, .66, .18, 1]],
    ["Mercury",  [.64, .60, .55, 1]],
    ["Venus",    [.94, .76, .48, 1]],
    ["Earth",    [.30, .61, 1, 1]],
    ["Moon",     [.74, .76, .80, 1]],
    ["Mars",     [.98, .46, .24, 1]],
    ["Jupiter",  [.88, .65, .48, 1]],
    ["Saturn",   [.91, .78, .55, 1]],
    ["Uranus",   [.42, .84, .85, 1]],
    ["Neptune",  [.35, .48, .96, 1]],
    ["Pluto",    [.77, .65, .58, 1]],
    ["Io",       [.96, .78, .32, 1]],
    ["Ganymede", [.65, .61, .57, 1]],
  ]);

  function parse(source) {
    // LLC's input permits line comments. Preserve quoted strings when stripping them.
    return JSON.parse(source.replace(/"(?:[^"\\]|\\[\s\S])*"|\/\/[^\r\n]*/g,
      token => token.startsWith("//") ? "" : token));
  }

  function sphere() {
    const geometry = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    const rings = 16, segments = 32, stride = segments + 1;
    for(let row = 0; row <= rings; ++row) {
      const latitude = row * Math.PI / rings;
      for(let column = 0; column <= segments; ++column) {
        const longitude = column * turn / segments;
        const x = Math.sin(latitude) * Math.cos(longitude);
        const y = Math.cos(latitude);
        const z = Math.sin(latitude) * Math.sin(longitude);
        geometry.Positions.push(x, y, z);
        geometry.Normals.push(x, y, z);
        geometry.TextureCoords.push(column / segments, row / rings);
        if(row < rings && column < segments) {
          const vertex = row * stride + column;
          geometry.PositionIndices.push(vertex, vertex + stride, vertex + 1, vertex + 1, vertex + stride, vertex + stride + 1);
        }
      }
    }
    return geometry;
  }

  // GPK planetarySystemSetup PLANET_COLORS, keyed by body name.
  const orbitColors = new Map([
    ["Mercury", [1, .647, 0]], ["Venus", [.25, 0, 0]], ["Earth", [0, 1, 0]],
    ["Moon", [1, 1, 1]], ["Mars", [1, 0, 0]], ["Jupiter", [.5, .1, 1]],
    ["Saturn", [0, 0, 1]], ["Uranus", [.20, .70, .75]], ["Neptune", [1, .647, 0]],
    ["Pluto", [.52, .27, .14]], ["Io", [1, 0, 0]], ["Ganymede", [.5, .1, 1]],
  ]);

  function orbitRing() {
    const ring = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    const slices = 256, stride = slices + 1;
    for(let edge = 0; edge < 2; ++edge) {
      const radius = edge === 0 ? .5 : .45;
      for(let i = 0; i <= slices; ++i) {
        const u = i / slices, angle = u * turn;
        ring.Positions.push(-radius * Math.sin(angle), 0, radius * Math.cos(angle));
        ring.Normals.push(0, 1, 0);
        ring.TextureCoords.push(u, edge);
      }
    }
    for(let i = 0; i < slices; ++i)
      ring.PositionIndices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride);
    const link = ring.Positions.length / 3;
    for(const end of [0, 1]) {
      for(const edge of [0, 1]) {
        ring.Positions.push(end * .5, 0, 0);
        ring.Normals.push(0, 1, 0);
        ring.TextureCoords.push(end, 2 + edge);
      }
    }
    ring.PositionIndices.push(link, link + 2, link + 1, link + 1, link + 2, link + 3);
    return ring;
  }

  const detailNearRadii = 15, detailFarRadii = 30, farPlane = 440;
  const lightFarPlane = 2 * farPlane;

  function setup(definition) {
    const engine = new SEngine(true), scene = engine.Scene, graphics = scene.Graphics;
    const entries = Object.entries(definition);
    // This epoch separates the nine planet tracks by at least 28 degrees in orbital phase.
    const startupDays = 38011;
    const furthest = Math.max(...entries.map(([, body]) => body.distance_from_sun || 0));
    const distanceScale = 10 / furthest;
    // Orbit distances are stored in millions of kilometers; body sizes are in kilometers.
    const kilometersToScene = distanceScale / 1_000_000;
    const jupiter = definition.Jupiter;
    const jupiterBodyToOrbit = bodyRadius(jupiter) / (jupiter.distance_from_sun * distanceScale);
    const jupiterDialHalfWidth = .00001;
    const bodies = new Map();
    const sphereNode = scene.CreateRenderNode(sphere(), "Sphere", true, false);
    const orbitNode = scene.CreateRenderNode(orbitRing(), "Orbit", true, false);
    const orbitMesh = graphics.Meshes.Elements[scene.RenderNodes.RenderNodes[orbitNode].Mesh];
    orbitMesh.Desc.Type = "Orbit";

    function textureSource(image) {
      return location.protocol === "file:" ? solarTextureData[image] : "./solar_system/" + image;
    }

    function attachSecondaryTexture(entity, image) {
      const node = scene.RenderNodes.RenderNodes[engine.GetRenderNode(entity)];
      graphics.Skins.Elements[node.Skin].Textures[1] =
        graphics.Surfaces.Create({Source: textureSource(image)}, image);
    }

    function attach(entity, prototype, name, radius, color, image) {
      const id = scene.Clone(prototype, true, false, false);
      engine.Entities.Entities[entity].RenderNode = id;
      const node = scene.RenderNodes.RenderNodes[id];
      const base = scene.RenderNodes.BaseTransforms[id];
      base.NodeSize = [radius, radius, radius];
      m4.fromScaling(base.Model, base.NodeSize);
      const skin = graphics.Skins.Elements[node.Skin];
      skin.Material.Color.Diffuse = color;
      if(image) skin.Textures[0] = graphics.Surfaces.Create({Source: textureSource(image)}, name);
    }

    function bodyRadius(body) {
      return (body.volumetric_mean_radius ?? body.diameter * .5) * kilometersToScene;
    }

    const celestialRotations = [];
    const localY = [0, 1, 0];
    const rotation = quat.create();
    function updateCelestial(seconds) {
      const days = seconds / 86400;
      for(const {entity, tilt, period, phaseDays} of celestialRotations) {
        const phase = -turn * (((phaseDays + days) % period) / period);
        quat.setAxisAngle(rotation, localY, phase);
        quat.multiply(rotation, tilt, rotation);
        engine.SetOrientation(entity, rotation);
      }
    }

    let clouds = EID_INVALID;
    for(const [name, body] of entries) {
      const orbit = engine.CreateEntity(name + " orbit");
      const center = engine.CreateEntity(name + " center");
      const entity = engine.CreateEntity(name);
      engine.SetParent(center, orbit);
      engine.SetParent(entity, center);

      const star = body.type === "star";
      const bodyColor = diffuse.get(name) || [.72, .77, .83, 1];
      const radius = bodyRadius(body);
      const distance = body.parent ? body.distance_from_sun * distanceScale : 0;
      const inclination = (body.orbital_inclination || 0) * radians;
      const tilt = (body.obliquity_to_orbit || 0) * radians;
      const inclinationQuat = quat.setAxisAngle(quat.create(), [1, 0, 0], inclination);
      // Match LLC initOrbiterOrbit/initOrbiterBody.
      const axialOrientation = quat.setAxisAngle(quat.create(), [1, 0, 0], tilt);
      engine.SetOrientation(orbit, inclinationQuat);
      engine.SetPosition(center, [distance, 0, 0]);
      engine.SetOrientation(entity, axialOrientation);
      if(body.orbital_period)
        celestialRotations.push({entity: orbit, tilt: inclinationQuat, period: body.orbital_period, phaseDays: startupDays});
      if(body.rotation_period)
        celestialRotations.push({entity, tilt: axialOrientation, period: body.rotation_period / 24, phaseDays: 0});
      if(distance) {
        const opacity = Math.max(.27, Math.min(.62, .27 * Math.sqrt(bodyRadius(jupiter) / radius)));
        const orbitColor = orbitColors.get(name) || bodyColor.slice(0, 3);
        attach(orbit, orbitNode, name + " orbit", distance * 2, [...orbitColor, opacity]);
        const base = scene.RenderNodes.BaseTransforms[engine.GetRenderNode(orbit)];
        base.OrbitDialHalfWidth = jupiterDialHalfWidth * (radius / distance) / jupiterBodyToOrbit;
        base.OrbitBodyRadius = radius / (distance * 2);
        base.OrbitWaveFrequency = body.type === "moon" ? 1000 : 1;
      }
      const image = body.image_color || (name === "Io" || name === "Ganymede" ? null : name.toLowerCase() + "_color.png");
      attach(entity, sphereNode, name, radius, bodyColor, image);
      if(body.image_light) attachSecondaryTexture(entity, body.image_light);
      if(body.image_cloud_color && body.image_cloud_alpha) {
        clouds = engine.CreateEntity(name + " clouds");
        engine.SetParent(clouds, entity);
        engine.SetRotation(clouds, [0, 1, .5]);
        attach(clouds, sphereNode, name + " clouds", radius * 1.01, [1, 1, 1, 1], body.image_cloud_color);
        attachSecondaryTexture(clouds, body.image_cloud_alpha);
      }
      bodies.set(name, {Orbit: orbit, Center: center, Body: entity, Type: body.type, Subtype: body.subtype});
    }
    for(const [name, body] of entries) {
      if(!body.parent) continue;
      const parent = bodies.get(body.parent);
      if(!parent) throw new Error("Unknown parent: " + body.parent);
      engine.SetParent(bodies.get(name).Orbit, parent.Center);
    }
    const firstFleetEntity = engine.Entities.Entities.length;
    const fleet = galaxyShip.createFleet(engine);
    const fleetNodes = new Set(engine.Entities.Entities.slice(firstFleetEntity)
      .map(entity => entity.RenderNode).filter(id => id !== EID_INVALID));
    const chaseByNode = new Int8Array(scene.RenderNodes.size()).fill(-1);
    fleet.Chases.forEach((chase, index) => {
      for(const ship of chase.Combatants) {
        for(const node of ship.BodyNodes) chaseByNode[node] = index;
        for(const part of ship.Parts) {
          for(const node of part.Nodes) chaseByNode[node] = index;
          for(const shot of part.Shots) {
            chaseByNode[shot.Node] = index;
            if(shot.Trail) chaseByNode[shot.Trail.Node] = index;
          }
        }
      }
    });
    const planets = entries.filter(([, body]) => body.type === "planet");
    const fleetExtent = 18;
    const earthDiameter = definition.Earth.diameter * kilometersToScene;
    // The original shotgun span calibrates fleet paths and speeds in world space.
    const originalModuleSpan = .01554;
    const moduleScale = earthDiameter * .01 / originalModuleSpan;
    const standardModuleSpan = originalModuleSpan * galaxyShip.hullScale / galaxyShip.shipScale;
    const fleetHosts = entries.filter(([name, body]) => body.type === "planet" || name === "Io");
    const fleetLocations = fleetHosts.flatMap(([name, body]) => {
      const moon = body.type === "moon";
      const nearestOrbit = (moon ? body.distance_from_sun : Math.min(...planets.filter(([other]) => other !== name)
        .map(([, other]) => Math.abs(other.distance_from_sun - body.distance_from_sun)))) * distanceScale;
      const scale = Math.min(moduleScale * (moon ? .25 : 1), nearestOrbit * .4 / fleetExtent);
      const node = engine.GetRenderNode(bodies.get(name).Body);
      const phase = Math.random() * turn;
      const gasGiant = body.subtype === "gas_giant";
      const groupCount = gasGiant ? 4 : moon ? 2 : 1;
      const chaseLocations = gasGiant || body.subtype === "ice_giant" ? [0, groupCount - 1] : [0];
      const planetRadius = scene.RenderNodes.BaseTransforms[node].NodeSize[0];
      // Allow for the fleet's vertical flight paths and hulls above each pole.
      const clearance = gasGiant || moon ? planetRadius * 1.05 + 3.5 * scale : 0;
      return Array.from({length: groupCount}, (_, index) => ({
        IncludesNode: id => chaseByNode[id] < 0 || chaseLocations[chaseByNode[id]] === index,
        PlayerNodes: Array.from(fleet.NativeNodes).filter(id => chaseLocations[chaseByNode[id]] === index),
        Node: node, Scale: scale,
        ShipSpan: standardModuleSpan * scale * 4,
        HeightOffset: index % 2 === 0 ? clearance : -clearance,
        SideOffset: gasGiant ? (index < 2 ? -9 : 9) * scale : 0,
        DrawRange: 2 * planetRadius * (detailFarRadii - (detailFarRadii - detailNearRadii) * index / groupCount),
        Center: [0, 0, 0],
        Rotation: quat.setAxisAngle(quat.create(), [0, 1, 0], phase + index * turn / groupCount),
        Model: new Float64Array(16),
      }));
    });
    updateCelestial(0);
    engine.UpdateTransforms();
    return {Engine: engine, Bodies: bodies, Fleet: fleet, FleetNodes: fleetNodes, ChaseByNode: chaseByNode, FleetLocations: fleetLocations, PlanetFacts: planets, Clouds: clouds, UpdateCelestial: updateCelestial};
  }

  function createCameraControls(canvas, world, view) {
    const {Engine: engine, Bodies: bodies} = world;
    const nodes = engine.Scene.RenderNodes;
    const targets = new Map([["", null]]);
    for(const [name, body] of bodies) targets.set(name, engine.GetRenderNode(body.Body));
    const planets = [...bodies].filter(([, body]) => body.Type === "planet").map(([name]) => name);
    const panel = document.createElement("label");
    panel.className = "solar-camera-controls";
    panel.textContent = "Camera ";
    const select = document.createElement("select");
    for(const name of targets.keys()) {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name || "Solar system";
      select.append(option);
    }
    panel.append(select);
    const mode = document.createElement("button");
    mode.type = "button";
    panel.append(mode);
    const timeRate = document.createElement("button");
    timeRate.type = "button";
    timeRate.textContent = " Time 1×";
    timeRate.title = "Hold - to slow to a stop. Hold + to speed up. Click to reset to 1x.";
    panel.append(timeRate);
    let timeScale = 1;
    const secondsToStop = 3;
    const speedupPerSecond = 1.0625;
    canvas.after(panel);

    const overviewFront = n3.normalize(n3.create(), [.45, -.05, .125]);
    const front = n3.copy(n3.create(), overviewFront), right = n3.create(), up = n3.create();
    const position = n3.scale(new Float64Array(3), front, -20), origin = n3.create(), toTarget = n3.create();
    const worldUp = [0, 1, 0];
    const distances = new Map();
    const movementKeys = new Set(["KeyW", "KeyS", "KeyA", "KeyD", "Space", "KeyQ", "KeyC", "KeyZ"]);
    const held = new Set();
    const heldTimeKeys = new Map();
    timeRate.addEventListener("click", () => {
      heldTimeKeys.clear();
      timeScale = 1;
      timeRate.textContent = " Time 1x";
      timeRate.blur();
    });
    let tracking = true, fast = false, selectedPlanet = planets[0], surface = null;
    const approachHeight = .3, eyeHeight = .00002; // Fractions of the body's radius.
    function updateMode() {
      mode.textContent = surface ? (surface.height === eyeHeight ? "Landed" : "Approach") : tracking ? "Orbit" : "Free";
      mode.title = surface ? "W/S to descend or climb. WASD on the ground. Space to lift off." : "Toggle orbit tracking. Hold W near a solid world to land.";
      mode.setAttribute("aria-pressed", String(tracking));
    }
    function toggleMode() {
      surface = null;
      tracking = !tracking;
      updateMode();
    }
    updateMode();
    mode.addEventListener("click", () => {
      toggleMode();
      mode.blur();
    });
    let target = null, distance = 20, minimum = .01;
    function targetCenter() {
      return target === null ? origin : nodes.Transforms[target].Model.subarray(12, 15);
    }

    function selectTarget(name) {
      distances.set(select.dataset.target || "", surface ? minimum : distance);
      surface = null;
      updateMode();
      select.value = name;
      select.dataset.target = name;
      target = targets.get(name);
      if(planets.includes(name)) selectedPlanet = name;
      const radius = target === null ? 0 : nodes.BaseTransforms[target].NodeSize[0];
      minimum = target === null ? .01 : radius * 2.2;
      distance = distances.get(name) ?? (target === null ? 20 : radius * 6);
      if(target === null) n3.copy(front, overviewFront);
      else if(planets.includes(name)) {
        const sun = targets.get("Sun");
        const sunCenter = sun === undefined ? origin : nodes.Transforms[sun].Model.subarray(12, 15);
        const sunward = n3.subtract(n3.create(), sunCenter, targetCenter());
        const sunDistance = n3.length(sunward);
        if(sunDistance > 1e-6) {
          n3.scale(sunward, sunward, 1 / sunDistance);
          const lateral = n3.normalize(n3.create(), n3.cross(n3.create(), worldUp, sunward));
          const elevated = n3.cross(n3.create(), sunward, lateral);
          const offset = n3.normalize(lateral, n3.scaleAndAdd(lateral, lateral, elevated, .45));
          // Keep the Sun's center clear of the planet's limb at saved close zooms.
          const limbAngle = Math.asin(Math.min(1, radius / distance))
            + Math.asin(Math.min(1, radius / sunDistance));
          const angle = Math.max(20 * radians, limbAngle + 2 * radians);
          n3.scale(front, sunward, Math.cos(angle));
          n3.scaleAndAdd(front, front, offset, -Math.sin(angle));
        }
      }
      n3.scaleAndAdd(position, targetCenter(), front, -distance);
    }

    select.addEventListener("change", () => {
      selectTarget(select.value);
      select.blur();
    });
    window.addEventListener("wheel", event => {
      if(!event.shiftKey || event.ctrlKey || event.deltaY === 0 || !event.cancelable) return;
      event.preventDefault();
      if(surface) {
        if(event.deltaY < 0) return;
        surface = null;
        updateMode();
      }
      const unit = event.deltaMode === 1 ? 3 : event.deltaMode === 2 ? 1 : 100;
      n3.subtract(toTarget, targetCenter(), position);
      const currentDistance = n3.length(toTarget);
      if(currentDistance <= 1e-6) return;
      distance = Math.min(200, Math.max(minimum, currentDistance * Math.pow(.85, -event.deltaY / unit)));
      n3.scaleAndAdd(position, position, toTarget, 1 - distance / currentDistance);
    }, {passive: false});
    window.addEventListener("keydown", event => {
      if(event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey
        || event.target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(event.target?.tagName || "")) return;
      fast = event.shiftKey;
      if(movementKeys.has(event.code)) {
        held.add(event.code);
        event.preventDefault();
        return;
      }
      const faster = event.code === "NumpadAdd" || event.key === "+";
      if(faster || event.code === "NumpadSubtract" || event.key === "-") {
        event.preventDefault();
        heldTimeKeys.set(event.code, faster ? 1 : -1);
        return;
      }
      if(event.repeat) return;
      if(event.code === "KeyT") {
        event.preventDefault();
        toggleMode();
        return;
      }
      if(event.code === "Tab" && selectedPlanet && targets.has("Sun") && targets.has("Moon")) {
        const cycle = ["Sun", selectedPlanet, "Moon"];
        const current = cycle.indexOf(select.value);
        event.preventDefault();
        selectTarget(current < 0 ? cycle[event.shiftKey ? 2 : 0] : cycle[(current + (event.shiftKey ? 2 : 1)) % 3]);
        return;
      }
      const index = /^[0-9]$/.test(event.key) ? Number(event.key) : -1;
      const name = index === 0 ? "" : planets[index - 1];
      if(name === undefined) return;
      event.preventDefault();
      selectTarget(name);
    });
    window.addEventListener("keyup", event => {
      held.delete(event.code);
      heldTimeKeys.delete(event.code);
      fast = event.shiftKey;
    });
    window.addEventListener("blur", () => {
      held.clear();
      heldTimeKeys.clear();
      fast = false;
    });

    // The shared planet mesh is convex. Cache its face planes so touchdown follows the drawn triangles.
    const facePlanes = [];
    function groundRadius(direction) {
      if(!facePlanes.length) {
        const graphics = engine.Scene.Graphics;
        const mesh = graphics.Meshes.Elements[nodes.RenderNodes[target].Mesh];
        const [indexBuffer, positionBuffer] = mesh.GeometryBuffers;
        const indices = graphics.Buffers.Elements[indexBuffer].Data, vertices = graphics.Buffers.Elements[positionBuffer].Data;
        const edge = n3.create(), side = n3.create(), normal = n3.create();
        const vertex = index => vertices.subarray(indices[index] * 3, indices[index] * 3 + 3);
        for(let i = 0; i < indices.length; i += 3) {
          const a = vertex(i);
          n3.cross(normal, n3.subtract(edge, vertex(i + 1), a), n3.subtract(side, vertex(i + 2), a));
          const offset = n3.dot(normal, a);
          if(Math.abs(offset) > 1e-10) facePlanes.push(n3.scale(n3.create(), normal, 1 / offset));
        }
      }
      let inverseRadius = 0;
      for(const plane of facePlanes) inverseRadius = Math.max(inverseRadius, n3.dot(plane, direction));
      return 1 / inverseRadius;
    }

    const axes = m3a3.create(), radial = n3.create(), tangent = n3.create(), move = n3.create();
    const turnAxis = n3.create(), walkRotation = quat.create();
    function enterApproach(radius) {
      const inverse = m3a3.fromMat4(axes, nodes.Transforms[target].ModelInverse);
      if(distance > 0) n3.scale(radial, toTarget, -1 / distance);
      else n3.scale(radial, front, -1);
      const normal = n3.normalize(n3.create(), n3.transformMat3(tangent, radial, inverse));
      // Tip the nose toward the current screen-up direction as the horizon comes into view.
      const reference = n3.squaredLength(up) > .5 && Math.abs(n3.dot(up, radial)) < .95 ? up : (Math.abs(radial[1]) < .95 ? worldUp : [1, 0, 0]);
      n3.scaleAndAdd(tangent, reference, radial, -n3.dot(reference, radial));
      const heading = n3.normalize(n3.create(), n3.transformMat3(tangent, tangent, inverse));
      const ground = groundRadius(normal);
      surface = {radius, normal, heading, ground, height: Math.max(eyeHeight, distance / radius - ground)};
      updateMode();
    }

    function updateSurface(dt, forward, sideways, vertical) {
      const s = surface, landed = s.height === eyeHeight;
      if(landed && vertical <= 0 && (forward || sideways)) {
        n3.normalize(tangent, n3.cross(tangent, s.normal, s.heading));
        n3.scale(move, s.heading, forward);
        n3.normalize(move, n3.scaleAndAdd(move, move, tangent, sideways));
        n3.normalize(turnAxis, n3.cross(turnAxis, s.normal, move));
        quat.setAxisAngle(walkRotation, turnAxis, .05 * dt);
        n3.normalize(s.normal, n3.transformQuat(s.normal, s.normal, walkRotation));
        n3.normalize(s.heading, n3.transformQuat(s.heading, s.heading, walkRotation));
        s.ground = groundRadius(s.normal);
      } else {
        const climb = vertical || -forward;
        s.height = Math.max(eyeHeight, s.height + climb * (.035 + 1.6 * s.height) * dt);
      }
      const basis = m3a3.fromMat4(axes, nodes.Transforms[target].Model);
      n3.normalize(radial, n3.transformMat3(radial, s.normal, basis));
      n3.normalize(tangent, n3.transformMat3(tangent, s.heading, basis));
      distance = (s.ground + s.height) * s.radius;
      n3.scaleAndAdd(position, targetCenter(), radial, distance);
      const t = Math.min(1, (s.height - eyeHeight) / approachHeight);
      const pitch = t * t * (3 - 2 * t) * Math.PI / 2;
      n3.scale(front, tangent, Math.cos(pitch));
      n3.normalize(front, n3.scaleAndAdd(front, front, radial, -Math.sin(pitch)));
      n3.normalize(right, n3.cross(right, radial, tangent));
      if(s.height > approachHeight + eyeHeight && (vertical > 0 || forward < 0)) surface = null;
      if(!surface || landed !== (s.height === eyeHeight)) updateMode();
    }

    function updateView(duration) {
      const step = Math.max(minimum, distance * .25) * duration * (fast ? 10 : 1);
      const planarStep = step * .5;
      const forward = Number(held.has("KeyW")) - Number(held.has("KeyS"));
      const sideways = Number(held.has("KeyD")) - Number(held.has("KeyA"));
      const vertical = Number(held.has("Space") || held.has("KeyQ")) - Number(held.has("KeyC") || held.has("KeyZ"));
      if(!surface && tracking && target !== null && forward > 0) {
        const subtype = bodies.get(select.value)?.Subtype;
        const radius = nodes.BaseTransforms[target].NodeSize[0];
        distance = n3.length(n3.subtract(toTarget, targetCenter(), position));
        if((subtype === "terrestrial" || subtype === "dwarf") && distance - planarStep <= radius * (1 + approachHeight))
          enterApproach(radius);
      }
      if(surface) updateSurface(duration * (fast ? 10 : 1), forward, sideways, vertical);
      else {
        n3.scaleAndAdd(position, position, front, planarStep * forward);
        n3.scaleAndAdd(position, position, right, planarStep * sideways);
        n3.scaleAndAdd(position, position, worldUp, step * vertical);
        n3.subtract(toTarget, targetCenter(), position);
        distance = n3.length(toTarget);
        if(tracking && distance > 1e-6) n3.scale(front, toTarget, 1 / distance);
        n3.normalize(right, n3.cross(right, Math.abs(front[1]) < .98 ? worldUp : [1, 0, 0], front));
      }
      n3.cross(up, front, right);
      view.set([
        right[0], up[0], -front[0], 0,
        right[1], up[1], -front[1], 0,
        right[2], up[2], -front[2], 0,
        -n3.dot(position, right), -n3.dot(position, up), n3.dot(position, front), 1,
      ]);
      if(surface) return Math.max(1e-12, Math.min(distance * .005, surface.height * surface.radius * .25));
      return Math.max(1e-8, Math.min(.1, distance * .005));
    }
    function updateTimeScale(duration) {
      if(duration > 0 && heldTimeKeys.size) {
        const directions = [...heldTimeKeys.values()];
        const direction = Number(directions.includes(1)) - Number(directions.includes(-1));
        if(direction) {
          // Below 1x the control is linear so it can reach and leave zero.
          const secondsFromNormal = timeScale <= 1 ? (timeScale - 1) * secondsToStop
            : Math.log(timeScale) / Math.log(speedupPerSecond);
          const seconds = secondsFromNormal + direction * duration;
          const next = seconds <= 0 ? 1 + seconds / secondsToStop : speedupPerSecond ** seconds;
          // Land on exact zero even when frame durations leave a tiny rounding remainder.
          if(Number.isFinite(next * duration)) timeScale = next < 1e-12 ? 0 : next;
        }
        timeRate.textContent = " Time " + Number(timeScale.toPrecision(3)) + "x";
      }
      return timeScale;
    }
    return {updateView, updateTimeScale, position, front, get target() { return target; }};
  }

  function createPlanetReadouts(canvas, world, nodes) {
    const overlay = document.createElement("canvas");
    const context = overlay.getContext("2d");
    if(!context) return () => {};
    overlay.className = canvas.className;
    overlay.style.opacity = "1";
    overlay.setAttribute("aria-hidden", "true");
    canvas.after(overlay);
    let mouseX = -Infinity, mouseY = -Infinity;
    window.addEventListener("pointermove", event => {
      if(event.pointerType !== "mouse") return;
      mouseX = event.clientX;
      mouseY = event.clientY;
    }, {passive: true});
    document.documentElement.addEventListener("pointerleave", () => {
      mouseX = mouseY = -Infinity;
    });

    const font = new Image();
    const glyphWidth = 9, glyphHeight = 16;
    const leftFields = [
      ["Diameter", "diameter", " km"], ["Mass", "mass", " E24 kg"],
      ["Density", "density", " kg/m3"], ["Gravity", "gravity", " m/s2"],
      ["Escape", "escape_velocity", " km/s"], ["Rotation", "rotation_period", " h"],
      ["Day", "length_of_day", " h"], ["Mean temp", "mean_temperature", " °C"],
      ["Pressure", "surface_pressure", " bar"],
    ];
    const rightFields = [
      ["Sun dist", "distance_from_sun", " Mkm"], ["Perihelion", "perihelion", " Mkm"],
      ["Aphelion", "aphelion", " Mkm"], ["Year", "orbital_period", " d"],
      ["Orbit speed", "orbital_velocity", " km/s"], ["Inclination", "orbital_inclination", "°"],
      ["Eccentricity", "orbital_eccentricity", ""], ["Axial tilt", "obliquity_to_orbit", "°"],
      ["Moons", "number_of_moons", ""], ["Rings", "ring_system", ""],
      ["Mag field", "global_magnetic_field", ""],
    ];
    const makeRows = (body, fields) => fields.flatMap(([label, key, unit]) => {
      const value = body[key];
      if(value == null) return [];
      const text = typeof value === "number" ? value + unit : typeof value === "boolean" ? (value ? "Yes" : "No") : value === "unknown" ? "Unknown" : String(value);
      return [label + " " + text];
    });
    function makePanel(rows) {
      const panel = document.createElement("canvas");
      panel.width = Math.max(...rows.map(row => row.length)) * glyphWidth + 12;
      panel.height = rows.length * glyphHeight + 8;
      const pixels = panel.getContext("2d");
      rows.forEach((row, y) => {
        for(let x = 0; x < row.length; ++x) {
          const code = row[x] === "°" ? 248 : row.charCodeAt(x);
          pixels.drawImage(font, code % 32 * glyphWidth, (code >> 5) * glyphHeight,
            glyphWidth, glyphHeight, 6 + x * glyphWidth, 4 + y * glyphHeight, glyphWidth, glyphHeight);
        }
      });
      return panel;
    }

    const bodies = Array.from(world.Bodies.values(), body => {
      const node = world.Engine.GetRenderNode(body.Body);
      return {node, radius: nodes.BaseTransforms[node].NodeSize[0]};
    });
    const planets = [];
    font.onload = () => {
      for(const [name, body] of world.PlanetFacts) {
        const node = world.Engine.GetRenderNode(world.Bodies.get(name).Body);
        planets.push({node, radius: nodes.BaseTransforms[node].NodeSize[0],
          title: makePanel([name]),
          left: makePanel(makeRows(body, leftFields)),
          right: makePanel(makeRows(body, rightFields))});
      }
    };
    font.src = "data:image/png;base64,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";

    return (view, projection, near, width, height, target) => {
      if(overlay.width !== width || overlay.height !== height) {
        overlay.width = width;
        overlay.height = height;
      }
      context.clearRect(0, 0, width, height);
      const cameraX = -(view[0] * view[12] + view[1] * view[13] + view[2] * view[14]);
      const cameraY = -(view[4] * view[12] + view[5] * view[13] + view[6] * view[14]);
      const cameraZ = -(view[8] * view[12] + view[9] * view[13] + view[10] * view[14]);
      const projected = [];
      for(const planet of planets) {
        const model = nodes.Transforms[planet.node].Model;
        const x = model[12], y = model[13], z = model[14];
        const depth = -(view[2] * x + view[6] * y + view[10] * z + view[14]);
        if(depth <= Math.max(near, planet.radius) || depth >= farPlane) continue;
        const screenX = width * (.5 + .5 * projection[0] * (view[0] * x + view[4] * y + view[8] * z + view[12]) / depth);
        const screenY = height * (.5 - .5 * projection[5] * (view[1] * x + view[5] * y + view[9] * z + view[13]) / depth);
        const radius = height * .5 * projection[5] * planet.radius / Math.sqrt(depth * depth - planet.radius * planet.radius);
        if(screenX < 0 || screenX >= width || screenY < 0 || screenY >= height) continue;
        const dx = x - cameraX, dy = y - cameraY, dz = z - cameraZ;
        const distance = Math.hypot(dx, dy, dz);
        const rayX = dx / distance, rayY = dy / distance, rayZ = dz / distance;
        const hidden = bodies.some(body => {
          if(body.node === planet.node || body.radius <= planet.radius) return false;
          const blocker = nodes.Transforms[body.node].Model;
          const bx = blocker[12] - cameraX, by = blocker[13] - cameraY, bz = blocker[14] - cameraZ;
          const along = bx * rayX + by * rayY + bz * rayZ;
          if(along <= 0 || along >= distance - planet.radius) return false;
          const clearance = body.radius - planet.radius;
          return (bx - along * rayX) ** 2 + (by - along * rayY) ** 2 + (bz - along * rayZ) ** 2 < clearance ** 2;
        });
        if(!hidden) projected.push({planet, screenX, screenY, radius, distance});
      }

      function draw(panel, x, y) {
        context.drawImage(panel, Math.round(x), Math.round(y));
      }
      let hovered = null;
      for(const entry of projected) {
        const hitRadius = Math.max(6, entry.radius);
        if(Math.hypot(mouseX - entry.screenX, mouseY - entry.screenY) <= hitRadius
          && (!hovered || entry.distance < hovered.distance)) hovered = entry;
      }
      projected.sort((a, b) => a.radius - b.radius);
      const horizontalHalfFov = Math.atan(1 / projection[0]);
      for(const {planet, screenX, screenY, radius, distance} of projected) {
        const gap = Math.max(5, radius) + 8;
        const yaw = Math.atan(Math.abs(2 * screenX / width - 1) / projection[0]);
        context.globalAlpha = .3 + .7 * (1 - yaw / horizontalHalfFov) ** 2;
        draw(planet.title, screenX - planet.title.width / 2, screenY - gap - planet.title.height);
        context.globalAlpha = 1;
        const isHovered = planet === hovered?.planet;
        if(planet.node !== target && !isHovered) continue;
        const left = screenX - gap - planet.left.width;
        const right = screenX + gap;

        // Fade both columns between 15 and 30 planet radii from the center.
        const distanceFade = Math.max(0, Math.min(1, (detailFarRadii - distance / planet.radius) / (detailFarRadii - detailNearRadii)));
        const opacity = isHovered ? 1 : distanceFade * distanceFade * (3 - 2 * distanceFade);
        if(opacity === 0) continue;
        context.globalAlpha = opacity;
        draw(planet.left, left, screenY - planet.left.height / 2);
        draw(planet.right, right, screenY - planet.right.height / 2);
        context.globalAlpha = 1;
      }
    };
  }

  function render(canvas, world) {
    const gl = canvas.getContext("webgl");
    if(!gl) throw new Error("WebGL is unavailable");
    function shader(type, source) {
      const handle = gl.createShader(type);
      gl.shaderSource(handle, source);
      gl.compileShader(handle);
      if(!gl.getShaderParameter(handle, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(handle));
      return handle;
    }
    const lightCapacity = Math.min(48, Math.floor((gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) - 10) / 2));
    const lightRange = 10 * galaxyShip.shipScale;
    const nozzleY = -1.1;
    const orbitPrecision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision ? "highp" : "mediump";
    // Expand around the projected axis so the strip keeps a round tip even end-on.
    const plumeVertex = `
      vec4 expandPlume(vec4 tail, vec4 axis, inout vec2 corner, inout float along, float radius, vec2 viewport) {
        vec4 head = tail + axis;
        vec4 nearest = tail.w < head.w ? tail : head;
        vec2 direction = (axis.xy * tail.w - tail.xy * axis.w) * viewport;
        float span = length(direction);
        direction = span > 0.0 ? direction / span : vec2(0.0, 1.0);
        vec2 across = vec2(-direction.y, direction.x);
        // Keep the bright core of a resolved jet, then let its width shrink with its projected length.
        float axisPixels = 0.5 * span / max(1e-20, abs(tail.w * head.w));
        float coreRadius = min(${(2.2 * galaxyShip.modelSizeFactor).toFixed(2)}, 0.5 * axisPixels);
        float nearWidth = max(radius, coreRadius * abs(nearest.w));
        float sideView = smoothstep(0.0, 1.0, span / max(1e-20, 4.0 * abs(nearest.w) * nearWidth));
        vec4 center = mix(nearest, tail + along * axis, sideView);
        float fullWidth = max(radius, coreRadius * abs(center.w));
        along = mix(1.0, along, sideView);
        corner *= mix(0.16, 1.0, along);
        center.xy += (corner.x * across + corner.y * direction) * (2.0 * fullWidth) / viewport;
        return center;
      }
    `;
    const plumeFragment = `
      vec4 shadePlume(vec3 tint, vec3 hot, vec2 corner, float along) {
        float radius = length(corner) / mix(0.16, 1.0, along);
        float core = 1.0 - smoothstep(0.12, 0.60, radius);
        float halo = pow(max(0.0, 1.0 - radius), 1.25);
        float heat = smoothstep(0.0, 1.0, along);
        return vec4(mix(tint, hot, core * heat * heat),
          mix(0.18, 1.0, smoothstep(0.0, 0.75, along)) * (core + (1.0 - core) * halo));
      }
    `;
    const energyEffect = {core: 11, portal: 12, halo: 13}, coreHaloScale = 3;
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, `
      attribute vec3 position, normal;
      attribute vec2 texCoord;
      uniform mat4 modelView;
      uniform float hullScale;
      uniform float exhaustScale;
      uniform mat4 orbitModel;
      uniform highp float orbitDialHalfWidth;
      uniform ${orbitPrecision} float orbitBodyRadius;
      uniform mediump int effect;
      uniform mediump float time;
      varying mediump vec3 viewNormal;
      varying mediump vec3 hullToEye;
      varying mediump vec3 hullOffset;
      varying mediump vec3 toExhaust;
      varying mediump float life;
      uniform mat4 mvp;
      uniform vec2 linkViewport;
      varying vec3 surfaceNormal;
      varying ${orbitPrecision} vec3 orbitPosition;
      varying ${orbitPrecision} vec2 orbitBodyOffset;
      varying vec2 uv;
      varying mediump float plumeAlong;
      ${plumeVertex}
      void main() {
        vec3 vertex = position;
        uv = texCoord;
        orbitBodyOffset = vec2(0.0);
        if(effect == 7) {
          if(texCoord.y >= 2.0) {
            vertex.z = (texCoord.y - 2.5) * 1.57079633 * orbitDialHalfWidth;
          } else {
            // Keep the outer edge on the orbit and make the band one body diameter wide.
            vertex.xz = normalize(vertex.xz) * (0.5 - texCoord.y * 2.0 * orbitBodyRadius);
            orbitBodyOffset = vertex.xz - vec2(0.5, 0.0);
          }
        }
        life = fract(time * (0.7 + texCoord.y * 0.6) + texCoord.x);
        if(effect == 2) {
          vertex.xz *= 1.0 + life * 3.5;
          vertex.y -= life * (2.5 + texCoord.y);
        }
        gl_Position = mvp * vec4(vertex, 1.0);
        plumeAlong = 0.0;
        if(effect == 9) {
          plumeAlong = 0.5 * position.y;
          float radius = 0.22 * length(vec3(mvp[0].x, mvp[1].x, mvp[2].x)) * linkViewport.x * 0.5;
          gl_Position = expandPlume(mvp[3], 2.0 * mvp[1], uv, plumeAlong, radius, linkViewport);
        }
        if(effect == 7 && texCoord.y >= 2.0) {
          vec4 center = mvp * vec4(vertex.xy, 0.0, 1.0);
          vec2 direction = (mvp[0].xy * center.w - center.xy * mvp[0].w) * linkViewport;
          float directionLength = length(direction);
          if(center.w > 0.0 && gl_Position.w > 0.0 && directionLength > 0.0) {
            vec2 across = vec2(-direction.y, direction.x) / directionLength;
            vec2 offsetPixels = (gl_Position.xy / gl_Position.w - center.xy / center.w) * linkViewport * 0.5;
            float signedWidth = dot(offsetPixels, across);
            // Keep the soft-edged link at least three pixels wide.
            if(abs(signedWidth) < 1.5) {
              float side = signedWidth == 0.0 ? sign(texCoord.y - 2.5) : sign(signedWidth);
              gl_Position.xy = (center.xy / center.w + side * 3.0 * across / linkViewport) * center.w;
              gl_Position.zw = center.zw;
            }
          }
        }
        gl_PointSize = clamp((22.0 - 10.0 * life) / max(1.0, gl_Position.w), 1.4, 5.4);
        viewNormal = normalize(mat3(modelView) * normal);
        // Keep the interpolated eye vector in mediump range for planet-local meshes.
        hullToEye = effect == 1 || effect == 8 || effect == ${energyEffect.core} || effect == ${energyEffect.halo}
          ? -(modelView * vec4(vertex, 1.0)).xyz / max(length(modelView[3].xyz), 1e-12)
          : vec3(0.0, 0.0, 1.0);
        hullOffset = effect == 1 ? (mat3(modelView) * vertex) / hullScale : vec3(0.0);
        // In units of the spill radius, relative to the luminous gas just aft of the nozzle.
        toExhaust = vec3(2.0);
        if(effect == 1 && exhaustScale > 0.0) {
          vec3 delta = vec3(0.0, ${nozzleY} - 0.38, 0.0) - vertex / exhaustScale;
          toExhaust = mat3(modelView) * delta / (1.85 * length(modelView[1].xyz));
        }
        surfaceNormal = normal;
        orbitPosition = effect == 7 ? (mat3(orbitModel) * position) : vec3(0.0);
      }
    `));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform vec4 color;
      uniform sampler2D albedo;
      uniform sampler2D secondary;
      uniform bool secondaryReady;
      uniform vec3 sunDirection;
      uniform float cannonballPulse;
      uniform float reactorPhase;
      const float sunlightIntensity = 2.0;
      uniform bool textured;
      uniform vec4 shotPosition[${lightCapacity}];
      uniform vec3 shotColor[${lightCapacity}];
      uniform float orbitDiameter;
      uniform ${orbitPrecision} float orbitWaveFrequency;
      uniform ${orbitPrecision} float orbitBodyRadius;
      uniform mediump float time;
      uniform mediump int effect;
      varying mediump vec3 viewNormal;
      varying mediump vec3 hullToEye;
      varying mediump vec3 hullOffset;
      varying mediump vec3 toExhaust;
      varying mediump float life;
      varying vec3 surfaceNormal;
      varying ${orbitPrecision} vec3 orbitPosition;
      varying ${orbitPrecision} vec2 orbitBodyOffset;
      varying vec2 uv;
      varying mediump float plumeAlong;
      ${plumeFragment}
      vec3 preserveHighlightColor(vec3 lit) {
        return lit / max(1.0, max(lit.r, max(lit.g, lit.b)));
      }

      vec3 shadeHull(vec3 texel, vec3 normal) {
        vec3 illumination = vec3(0.0);
        for(int i = 0; i < ${lightCapacity}; ++i) {
          float inverseRangeSquared = shotPosition[i].w;
          if(inverseRangeSquared == 0.0) break;
          vec3 delta = shotPosition[i].xyz - hullOffset;
          float attenuation = 1.0 - dot(delta, delta) * inverseRangeSquared;
          if(attenuation < 0.0) continue;
          if(dot(delta, normal) > 0.0) illumination += texel * shotColor[i] * attenuation;
        }
        float incidence = max(0.0, dot(normal, sunDirection));
        float peak = max(texel.r, max(texel.g, texel.b));
        vec3 hull = min(vec3(1.0), texel * (0.06 + sunlightIntensity * incidence));
        hull = mix(hull, vec3(1.0), 0.64 * peak * incidence * incidence * incidence);
        vec3 eye = normalize(hullToEye);
        float alignment = clamp(dot(reflect(-sunDirection, normal), eye), 0.0, 1.0);
        float glint = incidence * pow(alignment, 18.0) * step(0.0, dot(normal, eye));
        hull = mix(hull, vec3(1.0), glint);
        float distanceSquared = dot(toExhaust, toExhaust);
        if(distanceSquared < 1.0) {
          float distanceToJet = sqrt(distanceSquared);
          // A finite flame mouth also lights grazing faces around the nozzle lip.
          float facing = clamp((dot(normal, toExhaust) + 0.28) / (distanceToJet + 0.28), 0.0, 1.0);
          float falloff = 1.0 - distanceSquared;
          vec3 reflection = vec3(0.48) + 0.52 * texel;
          illumination += vec3(1.0, 0.26, 0.07) * reflection * facing * falloff * falloff;
        }
        return clamp(hull + clamp(illumination, 0.0, 1.0), 0.0, 1.0);
      }

      float lightningFilament(vec2 point, float phase) {
        float zig = 0.24 * (1.0 - 4.0 * abs(fract(point.y * 2.4 + phase) - 0.5));
        float mainArc = 1.0 - smoothstep(0.018, 0.10, abs(point.x - zig));
        float fork = 1.0 - smoothstep(0.018, 0.07, abs(point.x + zig * 0.65 + point.y * 0.4));
        return max(mainArc, fork * smoothstep(-0.5, 0.4, point.y) * 0.6);
      }

      vec4 plasmaJet(float age) {
        vec2 point = gl_PointCoord * 2.0 - 1.0;
        float radius = length(point);
        float fade = (1.0 - age) * (1.0 - smoothstep(0.28, 1.0, radius));
        float core = 1.0 - smoothstep(0.02, 0.5, radius);
        float phase = fract(floor(time * 11.0) * 0.37 + age * 0.71);
        float arc = lightningFilament(point, phase) * (1.0 - smoothstep(0.35, 0.9, radius));
        vec3 color = mix(vec3(0.08, 0.52, 1.0), vec3(0.72, 0.24, 1.0), age);
        color = mix(color, vec3(0.83, 0.99, 1.0), max(core, arc));
        return vec4(color, fade * (0.18 + 0.55 * core + 0.34 * arc));
      }

      vec4 shadeOrbit() {
        bool link = uv.y >= 2.0;
        // SSiege psOrbit: world-space wave drives alpha, scaled UV wave drives RGB.
        ${orbitPrecision} float radialPhase = link ? uv.x * 31.41593 - time * 4.0 : (length(orbitPosition) * 1200.0) * orbitWaveFrequency + time * 10.0;
        float diffuseFactor = max(0.0, sin(radialPhase));
        ${orbitPrecision} float waveDiameter = orbitDiameter * orbitWaveFrequency;
        ${orbitPrecision} vec2 scaledUV = uv * waveDiameter;
        ${orbitPrecision} float uvPhase = link ? uv.x * 18.84956 - time * 2.0 : (distance(scaledUV, vec2(waveDiameter * 0.5))
          - time * (0.005 / waveDiameter)) * 3.14159 * 100.0;
        float randFactor = max(0.0, sin(uvPhase));
        vec3 rgb = clamp(clamp(color.rgb * 2.0, 0.0, 1.0) * (1.0 + randFactor), 0.0, 1.0);
        if(link) {
          float across = 1.0 - smoothstep(0.2, 0.5, abs(uv.y - 2.5));
          return vec4(rgb, min(.60, color.a * 1.6) * across * mix(0.65, 1.0, diffuseFactor));
        }
        float clearance = smoothstep(orbitBodyRadius, orbitBodyRadius * 1.6, length(orbitBodyOffset));
        float edge = 1.0 - abs(uv.y - 0.5) * 2.0;
        return vec4(rgb, color.a * diffuseFactor * edge * clearance);
      }

      vec4 shadePortal(vec2 point) {
        float r = length(point);
        float angle = dot(point, point) > 0.00001 ? atan(point.y, point.x) : 0.0;
        float spiral = 0.5 + 0.5 * sin(3.0 * angle + 14.0 * r - reactorPhase);
        float ripples = 0.5 + 0.5 * cos(32.0 * r - 2.0 * reactorPhase + 1.6 * spiral);
        float field = 0.14 + 0.25 * spiral * spiral * ripples;
        float rim = smoothstep(0.88, 0.985, r);
        float filament = 0.0, glow = 0.0;
        for(int i = 0; i < 3; ++i) {
          float seed = float(i) * 2.0944;
          float bearing = seed + 0.19 * sin(seed + reactorPhase);
          vec2 axis = vec2(cos(bearing), sin(bearing));
          float t = dot(point, axis), side = dot(point, vec2(-axis.y, axis.x));
          if(t <= 0.0) continue;
          // Taper the jagged displacement to zero where the discharge meets the rim and core.
          float envelope = 4.0 * t * (1.0 - t);
          float shift = 0.15 * sin(reactorPhase * 4.0 + seed);
          float coarse = abs(fract(t * 3.1 + shift + seed) - 0.5) * 4.0 - 1.0;
          float fine = abs(fract(t * 8.2 - shift + seed) - 0.5) * 4.0 - 1.0;
          float bend = envelope * (0.085 * coarse + 0.037 * fine);
          float gap = abs(side - bend);
          float fork = abs(side - bend - 0.42 * (t - 0.46));
          float branch = smoothstep(0.46, 0.51, t) * (1.0 - smoothstep(0.63, 0.80, t));
          filament = max(filament, max(1.0 - smoothstep(0.006, 0.022, gap),
            branch * (1.0 - smoothstep(0.003, 0.014, fork))));
          glow = max(glow, 1.0 - smoothstep(0.008, 0.070, gap));
        }
        vec3 tint = mix(vec3(0.015, 0.65, 0.88), vec3(0.87, 1.0, 1.0), filament);
        return vec4(tint, min(1.0, field + 0.38 * rim + 0.34 * glow * glow + 0.88 * filament));
      }

      vec4 shadeShotTrail() {
        float across = abs(uv.x * 2.0 - 1.0);
        float core = 1.0 - smoothstep(0.06, 0.24, across);
        float halo = pow(max(0.0, 1.0 - across), 2.2);
        float ends = smoothstep(0.0, 0.05, uv.y) * (1.0 - smoothstep(0.94, 1.0, uv.y));
        return vec4(color.rgb, ends * max(core, halo * 0.45));
      }

      void main() {
        if(effect == 3) {
          gl_FragColor = shadeShotTrail();
          return;
        }
        if(effect == 2) {
          gl_FragColor = plasmaJet(life);
          return;
        }
        if(effect == 1) {
          // The reflected view basis projects outward-facing triangles clockwise.
          vec3 normal = normalize(gl_FrontFacing ? -viewNormal : viewNormal);
          vec3 hull = shadeHull(texture2D(albedo, uv).rgb, normal);

          gl_FragColor = vec4(min(hull, vec3(1.0)), 1.0);
          return;
        }
        if(effect == 7) {
          gl_FragColor = shadeOrbit();
          return;
        }
        if(effect == 9) {
          gl_FragColor = shadePlume(color.rgb, mix(color.rgb, vec3(1.0), 0.80), uv, plumeAlong);
          return;
        }
        if(effect == ${energyEffect.portal}) {
          // The native disc has coincident triangles of opposite winding on its two faces.
          if(gl_FrontFacing) discard;
          gl_FragColor = shadePortal(uv * 2.0 - 1.0);
          return;
        }
        if(effect == ${energyEffect.core} || effect == ${energyEffect.halo}) {
          if(gl_FrontFacing) discard;
          float facing = clamp(dot(normalize(viewNormal), normalize(hullToEye)), 0.0, 1.0);
          float r = sqrt(max(0.0, 1.0 - facing * facing));
          if(effect == ${energyEffect.halo}) {
            float haze = 1.0 - smoothstep(0.05, 1.0, r);
            gl_FragColor = vec4(0.12, 0.92, 1.0, 0.64 * haze * haze);
          } else {
            float hot = 1.0 - smoothstep(0.45, 1.0, r);
            gl_FragColor = vec4(mix(vec3(0.10, 0.93, 1.0), vec3(0.97, 1.0, 1.0), hot), 1.0);
          }
          return;
        }
        if(effect == 10) {
          // The reflected camera basis presents LLC's outside faces clockwise.
          if(gl_FrontFacing) discard;
          // The native primitive texture has a test stripe. The ship supplies its own material colors.
          float lighting = .28 + .72 * max(0.0, dot(normalize(viewNormal), sunDirection));
          gl_FragColor = vec4(color.rgb * lighting, color.a);
          return;
        }
        if(effect == 8) {
          vec3 normal = normalize(viewNormal);
          float facing = dot(normal, normalize(hullToEye));
          if(facing <= 0.0) discard;
          float incidence = max(0.0, dot(normal, sunDirection));
          // Chord length through a hollow sphere with inner radius 0.92.
          float outer = clamp(facing, 0.0, 1.0);
          float inner = sqrt(max(0.0, outer * outer - (1.0 - 0.92 * 0.92)));
          float shell = (outer - inner) * smoothstep(0.0, 0.12, outer);
          float core = outer * outer * outer;
          float glow = core * (0.82 + 0.12 * cannonballPulse) + shell * (0.35 + 0.20 * incidence);
          gl_FragColor = vec4(color.rgb, min(1.0, glow));
          return;
        }
        if(effect >= 4) {
          vec3 day = textured ? texture2D(albedo, uv).rgb : color.rgb;
          if(effect == 6) {
            gl_FragColor = vec4(day, 1.0);
            return;
          }
          float incidence = dot(normalize(viewNormal), sunDirection);
          vec3 litDay = preserveHighlightColor(day * max(0.025, sunlightIntensity * incidence));
          vec3 extra = texture2D(secondary, uv).rgb;
          if(effect == 5) {
            float opacity = textured && secondaryReady ? 1.0 - extra.r : 0.0;
            gl_FragColor = vec4(litDay, opacity);
          }
          else {
            float night = 1.0 - smoothstep(-0.1, 0.05, incidence);
            gl_FragColor = vec4(litDay + (secondaryReady ? extra * night : vec3(0.0)), 1.0);
          }
          return;
        }
        float shade = 0.65 + 0.35 * max(0.0, dot(normalize(surfaceNormal), vec3(0.3, 0.7, -0.6)));
        gl_FragColor = textured ? vec4(texture2D(albedo, uv).rgb * mix(vec3(1.0), color.rgb, 0.25) * shade, 1.0) : color;
      }
    `));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const locations = ["position", "normal", "texCoord"].map(name => gl.getAttribLocation(program, name));
    const mvpLocation = gl.getUniformLocation(program, "mvp");
    const linkViewportLocation = gl.getUniformLocation(program, "linkViewport");
    const secondaryReadyLocation = gl.getUniformLocation(program, "secondaryReady");
    const sunDirectionLocation = gl.getUniformLocation(program, "sunDirection");
    gl.uniform1i(gl.getUniformLocation(program, "secondary"), 1);
    const bodyNodes = new Set([...world.Bodies.values()].map(body => world.Engine.GetRenderNode(body.Body)));
    const sunNode = world.Engine.GetRenderNode(world.Bodies.get("Sun").Body);
    const cloudNode = world.Clouds === EID_INVALID ? EID_INVALID : world.Engine.GetRenderNode(world.Clouds);
    const shotPositionLocation = gl.getUniformLocation(program, "shotPosition[0]");
    const shotColorLocation = gl.getUniformLocation(program, "shotColor[0]");
    const nearbyPositions = new Float32Array(lightCapacity * 4), nearbyColors = new Float32Array(lightCapacity * 3);
    const {Engine: engine} = world;
    const {EnergyCores: energyCores, PortalDiscs: portalDiscs} = world.Fleet;
    const {Graphics: graphics, RenderNodes: nodes} = engine.Scene;
    const shotLights = world.Fleet.Shots.map(shot => ({
      Shot: shot, Color: graphics.Skins.Elements[nodes.RenderNodes[shot.Node].Skin].Material.Color.Diffuse,
    }));
    const activeShotLights = [];
    const orbitModelLocation = gl.getUniformLocation(program, "orbitModel");
    const orbitDiameterLocation = gl.getUniformLocation(program, "orbitDiameter");
    const orbitWaveFrequencyLocation = gl.getUniformLocation(program, "orbitWaveFrequency");
    const orbitDialHalfWidthLocation = gl.getUniformLocation(program, "orbitDialHalfWidth");
    const orbitBodyRadiusLocation = gl.getUniformLocation(program, "orbitBodyRadius");
    const modelViewLocation = gl.getUniformLocation(program, "modelView");
    const hullScaleLocation = gl.getUniformLocation(program, "hullScale");
    const exhaustScaleLocation = gl.getUniformLocation(program, "exhaustScale");
    const effectLocation = gl.getUniformLocation(program, "effect");
    const timeLocation = gl.getUniformLocation(program, "time");
    const cannonballPulseLocation = gl.getUniformLocation(program, "cannonballPulse");
    const reactorPhaseLocation = gl.getUniformLocation(program, "reactorPhase");
    const colorLocation = gl.getUniformLocation(program, "color");
    const texturedLocation = gl.getUniformLocation(program, "textured");
    const exhaustByModule = new Map();
    const fleetMeshRadii = new Map();
    const fleetNodeRadii = new Float64Array(nodes.size());
    for(const {RenderNode: id, Parent} of engine.Entities.Entities) {
      if(!world.FleetNodes.has(id)) continue;
      const index = nodes.RenderNodes[id].Mesh;
      const mesh = graphics.Meshes.Elements[index];
      if(mesh.Desc.Type === "Point") {
        exhaustByModule.set(engine.GetRenderNode(Parent), id);
        fleetMeshRadii.set(index, Math.abs(nozzleY) + 2);
        continue;
      }
      if(fleetMeshRadii.has(index)) continue;
      const positions = graphics.Buffers.Elements[mesh.GeometryBuffers[1]].Data;
      let radiusSquared = 0;
      for(let i = 0; i < positions.length; i += 3)
        radiusSquared = Math.max(radiusSquared, positions[i] ** 2 + positions[i + 1] ** 2 + positions[i + 2] ** 2);
      fleetMeshRadii.set(index, Math.sqrt(radiusSquared));
    }
    if(graphics.Buffers.Elements.some(b => b.Desc.Usage === "Index" && b.Data instanceof Uint32Array)
      && !gl.getExtension("OES_element_index_uint")) throw new Error("32-bit mesh indices require OES_element_index_uint");
    const buffers = graphics.Buffers.Elements.map(({Desc, Data}) => {
      const target = Desc.Usage === "Index" ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
      const buffer = gl.createBuffer();
      gl.bindBuffer(target, buffer);
      gl.bufferData(target, Data, gl.STATIC_DRAW);
      return buffer;
    });
    const white = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, white);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const textures = graphics.Surfaces.Elements.map(surface => {
      if(!surface.Source) {
        if(!surface.Data || !surface.Desc) return null;
        const texture = gl.createTexture();
        const [width, height] = surface.Desc.Dimensions;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        const native = surface.Desc.ColorType === "BGRA";
        const pixels = native ? surface.Data.slice() : surface.Data;
        if(native) {
          for(let i = 0; i < pixels.length; i += 4) {
            pixels[i] = surface.Data[i + 2];
            pixels[i + 2] = surface.Data[i];
          }
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        const repeat = native && (width & (width - 1)) === 0 && (height & (height - 1)) === 0;
        const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        const filter = native ? gl.LINEAR : gl.NEAREST;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        return {Texture: texture, Ready: true};
      }
      const image = new Image(), texture = gl.createTexture();
      const entry = {Texture: texture, Ready: false};
      image.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        entry.Ready = true;
      };
      image.src = surface.Source;
      return entry;
    });

    const starProgram = gl.createProgram();
    gl.attachShader(starProgram, shader(gl.VERTEX_SHADER, `
      attribute vec4 star;
      uniform mat4 skyView, skyProjection;
      uniform float skyTime;
      varying mediump vec4 skyColor;
      varying mediump float cloudTile;

      void main() {
        gl_Position = skyProjection * vec4(mat3(skyView) * star.xyz, 1.0);
        gl_Position.z = gl_Position.w;
        bool cloud = star.w < 0.0;
        float style = abs(star.w);
        cloudTile = cloud ? floor(style) - 1.0 : -1.0;
        float tint = cloud ? mod(cloudTile, 3.0) + 1.0 : mod(floor(style), 4.0);
        float seed = fract(style);
        vec3 hue = tint < 1.0 ? vec3(0.86, 0.92, 1.0)
          : tint < 2.0 ? vec3(1.0, 0.61, 0.36)
          : tint < 3.0 ? vec3(0.49, 0.71, 1.0)
          : vec3(0.76, 0.79, 0.83);
        float shine = seed < 0.72 ? 0.66 : 0.64 + 0.33 * sin(skyTime * (1.1 + seed) + seed * 67.0);
        skyColor = vec4(hue, cloud ? mix(0.25, 0.40, seed) : shine);
        gl_PointSize = cloud ? mix(145.0, 245.0, seed) : ((seed < 0.85 ? 1.0 : 2.0) + float(style >= 4.0));
      }
    `));
    gl.attachShader(starProgram, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform sampler2D cloudMap;
      varying mediump vec4 skyColor;
      varying mediump float cloudTile;

      void main() {
        float opacity = skyColor.a;
        if(cloudTile >= 0.0) {
          vec2 tile = vec2(mod(cloudTile, 3.0), floor(cloudTile / 3.0));
          vec2 uv = (tile + mix(vec2(0.5 / 24.0), vec2(23.5 / 24.0), gl_PointCoord)) / vec2(3.0, 2.0);
          opacity *= texture2D(cloudMap, uv).a;
        }
        gl_FragColor = vec4(skyColor.rgb, opacity);
      }
    `));
    const starAttribute = locations[0];
    gl.bindAttribLocation(starProgram, starAttribute, "star");
    gl.linkProgram(starProgram);
    if(!gl.getProgramParameter(starProgram, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(starProgram));
    const skyView = gl.getUniformLocation(starProgram, "skyView");
    const skyProjection = gl.getUniformLocation(starProgram, "skyProjection");
    const skyTime = gl.getUniformLocation(starProgram, "skyTime");
    const cloudMap = gl.getUniformLocation(starProgram, "cloudMap");

    let seed = (Math.random() * 4294967296) >>> 0;
    function skyRandom() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const size = 24, atlasWidth = size * 3, atlasHeight = size * 2;
    const cloudPixels = new Uint8Array(atlasWidth * atlasHeight);
    let originalSkySeed;
    for(let tile = 0; tile < 6; ++tile) {
      if(tile === 4) originalSkySeed = seed;
      const angle = skyRandom() * turn;
      const centerCount = 3 + Math.floor(skyRandom() * 4);
      const centers = Array.from({length: centerCount}, (_, i) => {
        const along = (i / (centerCount - 1) - .5) * (1.05 + .25 * skyRandom());
        const across = (skyRandom() - .5) * .46;
        return [along * Math.cos(angle) - across * Math.sin(angle),
          along * Math.sin(angle) + across * Math.cos(angle), .22 + .42 * skyRandom(),
          .42 + .58 * skyRandom()];
      });
      for(let y = 0; y < size; ++y) {
        for(let x = 0; x < size; ++x) {
          const u = x * 2 / (size - 1) - 1, v = y * 2 / (size - 1) - 1;
          let density = 0;
          for(const [cx, cy, radius, weight] of centers) {
            const fade = Math.max(0, 1 - Math.hypot(u - cx, v - cy) / radius);
            density += weight * fade * fade * (3 - 2 * fade);
          }
          const edge = Math.min(1, 5 * (1 - Math.max(Math.abs(u), Math.abs(v))));
          const atlasX = (tile % 3) * size + x, atlasY = Math.floor(tile / 3) * size + y;
          cloudPixels[atlasY * atlasWidth + atlasX] = 255 * edge * Math.min(1, density * (.68 + .32 * skyRandom()));
        }
      }
    }
    seed = originalSkySeed;
    const cloudTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, cloudTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, atlasWidth, atlasHeight, 0, gl.ALPHA, gl.UNSIGNED_BYTE, cloudPixels);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const sky = [];
    const cloudDirections = [[1, .23, .64], [1, -.16, -.31], [-1, .2, .57], [-1, -.22, -.52]];
    for(let i = 0; i < cloudDirections.length; ++i) {
      const [x, baseY, baseZ] = cloudDirections[i];
      const y = baseY + (skyRandom() - .5) * .34;
      const z = baseZ + (skyRandom() - .5) * .5;
      const length = Math.hypot(x, y, z);
      sky.push(x / length, y / length, z / length, -(i + 1 + skyRandom() * .999));
    }
    for(let i = 0; i < 360; ++i) {
      const height = skyRandom() * 2 - 1;
      const azimuth = skyRandom() * turn;
      const radius = Math.sqrt(1 - height * height);
      const tint = i % 5 === 0 ? 1 + i % 3 : 0;
      sky.push(radius * Math.cos(azimuth), height, radius * Math.sin(azimuth), tint + skyRandom() * .999);
    }
    const extraClouds = [[.1, .46, 1], [.19, -.42, -.92]];
    for(let i = 0; i < extraClouds.length; ++i) {
      const [baseX, baseY, z] = extraClouds[i];
      const x = baseX + (skyRandom() - .5) * .36, y = baseY + (skyRandom() - .5) * .24;
      const length = Math.hypot(x, y, z);
      sky.push(x / length, y / length, z / length, -(5 + i + skyRandom() * .999));
    }
    for(let i = 0; i < 220; ++i) {
      const height = skyRandom() * 2 - 1;
      const azimuth = skyRandom() * turn;
      const radius = Math.sqrt(1 - height * height);
      const tint = i % 4 === 0 ? 1 + i % 3 : 0;
      sky.push(radius * Math.cos(azimuth), height, radius * Math.sin(azimuth), 4 + tint + skyRandom() * .999);
    }
    const starBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sky), gl.STATIC_DRAW);

    function drawSky(seconds) {
      gl.useProgram(starProgram);
      uniformMatrix.set(view);
      gl.uniformMatrix4fv(skyView, false, uniformMatrix);
      gl.uniformMatrix4fv(skyProjection, false, projection);
      gl.uniform1f(skyTime, seconds % 1024);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, cloudTexture);
      gl.uniform1i(cloudMap, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuffer);
      gl.vertexAttribPointer(starAttribute, 4, gl.FLOAT, false, 0, 0);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      for(const attribute of locations) if(attribute !== starAttribute) gl.disableVertexAttribArray(attribute);
      gl.drawArrays(gl.POINTS, 0, sky.length / 4);
      for(const attribute of locations) if(attribute !== starAttribute) gl.enableVertexAttribArray(attribute);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(program);
    }

    const projection = m4.create(), view = new Float64Array(16), model = new Float64Array(16), mvp = m4.create();
    const lightProjection = m4.create();
    const fleetModel = new Float64Array(16), uniformMatrix = new Float32Array(16);
    const exhaustProgram = gl.createProgram();
    gl.attachShader(exhaustProgram, shader(gl.VERTEX_SHADER, `
      attribute vec3 corner;
      attribute vec4 nozzle;
      attribute vec3 jetAxis;
      uniform mat4 projection;
      uniform vec2 viewport;
      varying mediump vec2 offset;
      varying mediump float plumeAlong;
      ${plumeVertex}
      void main() {
        vec4 tail = projection * vec4(nozzle.xyz - jetAxis, 1.0);
        float radius = 0.24 * nozzle.w * projection[1].y * viewport.y * 0.5;
        plumeAlong = corner.z;
        offset = corner.xy;
        gl_Position = expandPlume(tail, projection * vec4(jetAxis, 0.0), offset, plumeAlong, radius, viewport);
      }
    `));
    gl.attachShader(exhaustProgram, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying mediump vec2 offset;
      varying mediump float plumeAlong;
      ${plumeFragment}
      void main() {
        gl_FragColor = shadePlume(vec3(1.0, 0.055, 0.025), vec3(1.0, 0.86, 0.68), offset, plumeAlong);
      }
    `));
    const [cornerAttribute, nozzleAttribute, axisAttribute] = locations;
    gl.bindAttribLocation(exhaustProgram, cornerAttribute, "corner");
    gl.bindAttribLocation(exhaustProgram, nozzleAttribute, "nozzle");
    gl.bindAttribLocation(exhaustProgram, axisAttribute, "jetAxis");
    gl.linkProgram(exhaustProgram);
    if(!gl.getProgramParameter(exhaustProgram, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(exhaustProgram));
    const exhaustProjection = gl.getUniformLocation(exhaustProgram, "projection");
    const exhaustViewport = gl.getUniformLocation(exhaustProgram, "viewport");
    const instancing = gl.getExtension("ANGLE_instanced_arrays");
    const cornerBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(galaxyShip.plumeCorners.flat()), gl.STATIC_DRAW);
    const exhaustBuffer = gl.createBuffer();
    const exhaustData = new Float32Array(exhaustByModule.size * world.FleetLocations.length * 7);
    const exhaustView = new Float64Array(16), moduleView = new Float64Array(16);
    gl.bindBuffer(gl.ARRAY_BUFFER, exhaustBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, exhaustData.byteLength, gl.DYNAMIC_DRAW);

    function drawFleetExhaust(locations, near, pixelDiameterScale) {
      let cursor = 0;
      for(const location of locations) {
        m4.multiply(exhaustView, view, location.Model);
        for(const id of exhaustByModule.values()) {
          if(nodes.Flags[id].NoDraw || !location.IncludesNode(id)) continue;
          m4.multiply(moduleView, exhaustView, nodes.Transforms[id].Model);
          const size = nodes.BaseTransforms[id].Model[5];
          const dx = size * moduleView[4], dy = size * moduleView[5], dz = size * moduleView[6];
          const vx = moduleView[12] + nozzleY * dx, vy = moduleView[13] + nozzleY * dy, vz = moduleView[14] + nozzleY * dz;
          const scale = Math.abs(size) * location.Scale, extent = 2 * scale;
          const depth = -vz;
          if(vx * vx + vy * vy + vz * vz > (location.LightDrawRange + extent) ** 2
            || depth + extent < near || depth - extent > lightFarPlane
            || Math.abs(vx) * projection[0] > depth + extent * (1 + projection[0])
            || Math.abs(vy) * projection[5] > depth + extent * (1 + projection[5])
            || extent * pixelDiameterScale < depth - extent) continue;
          exhaustData[cursor++] = vx;
          exhaustData[cursor++] = vy;
          exhaustData[cursor++] = vz;
          exhaustData[cursor++] = scale;
          exhaustData[cursor++] = 1.75 * dx;
          exhaustData[cursor++] = 1.75 * dy;
          exhaustData[cursor++] = 1.75 * dz;
        }
      }
      if(!cursor) return;
      gl.useProgram(exhaustProgram);
      gl.uniformMatrix4fv(exhaustProjection, false, lightProjection);
      gl.uniform2f(exhaustViewport, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
      gl.vertexAttribPointer(cornerAttribute, 3, gl.FLOAT, false, 0, 0);
      if(instancing) {
        gl.bindBuffer(gl.ARRAY_BUFFER, exhaustBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, exhaustData.subarray(0, cursor));
        gl.vertexAttribPointer(nozzleAttribute, 4, gl.FLOAT, false, 28, 0);
        gl.vertexAttribPointer(axisAttribute, 3, gl.FLOAT, false, 28, 16);
        instancing.vertexAttribDivisorANGLE(nozzleAttribute, 1);
        instancing.vertexAttribDivisorANGLE(axisAttribute, 1);
        instancing.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP, 0, galaxyShip.plumeCorners.length, cursor / 7);
        instancing.vertexAttribDivisorANGLE(nozzleAttribute, 0);
        instancing.vertexAttribDivisorANGLE(axisAttribute, 0);
      } else {
        gl.disableVertexAttribArray(nozzleAttribute);
        gl.disableVertexAttribArray(axisAttribute);
        for(let i = 0; i < cursor; i += 7) {
          gl.vertexAttrib4f(nozzleAttribute, exhaustData[i], exhaustData[i+1], exhaustData[i+2], exhaustData[i+3]);
          gl.vertexAttrib3f(axisAttribute, exhaustData[i+4], exhaustData[i+5], exhaustData[i+6]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, galaxyShip.plumeCorners.length);
        }
        gl.enableVertexAttribArray(nozzleAttribute);
        gl.enableVertexAttribArray(axisAttribute);
      }
      gl.useProgram(program);
    }

    const haloProgram = gl.createProgram();
    gl.attachShader(haloProgram, shader(gl.VERTEX_SHADER, `
      attribute vec2 corner;
      uniform mat4 projection;
      uniform vec3 center;
      uniform vec2 radii;
      varying mediump vec2 offset;
      void main() {
        offset = corner * radii.y;
        gl_Position = projection * vec4(center + vec3(offset * radii.x, 0.0), 1.0);
      }
    `));
    gl.attachShader(haloProgram, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform vec3 tint, lightDirection;
      uniform float solar;
      varying mediump vec2 offset;
      void main() {
        float radius = length(offset);
        float alpha;
        if(solar > 0.5) {
          alpha = 0.47 * exp(-2.1 * max(0.0, radius - 1.0)) * (1.0 - smoothstep(1.4, 3.5, radius));
        } else {
          float rim = smoothstep(0.96, 1.015, radius) * (1.0 - smoothstep(1.015, 1.16, radius));
          float shellDepth = sqrt(max(0.0, 1.16 * 1.16 - radius * radius));
          float surfaceDepth = sqrt(max(0.0, 1.0 - radius * radius));
          float frontDepth = radius < 1.0 ? surfaceDepth : -shellDepth;
          float light = 0.0;
          for(int i = 0; i < 5; ++i) {
            float depth = mix(frontDepth, shellDepth, (float(i) + 0.5) / 5.0);
            vec3 samplePosition = vec3(offset, depth);
            float towardSun = dot(samplePosition, lightDirection);
            float closestSquared = dot(samplePosition, samplePosition) - min(0.0, towardSun) * min(0.0, towardSun);
            float sunlight = towardSun >= 0.0 ? 1.0 : smoothstep(1.0, 1.035, closestSquared);
            float density = exp(-24.0 * max(0.0, length(samplePosition) - 1.0));
            light += sunlight * density;
          }
          alpha = rim * light * (shellDepth - frontDepth) * 0.10;
        }
        gl_FragColor = vec4(tint, alpha);
      }
    `));
    const haloAttribute = locations[0];
    gl.bindAttribLocation(haloProgram, haloAttribute, "corner");
    gl.linkProgram(haloProgram);
    if(!gl.getProgramParameter(haloProgram, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(haloProgram));
    const haloUniforms = Object.fromEntries(["projection", "center", "radii", "tint", "lightDirection", "solar"]
      .map(name => [name, gl.getUniformLocation(haloProgram, name)]));
    const haloBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, haloBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const haloBodies = [
      ["Sun", [1, .65, .24]], ["Venus", [.93, .72, .39]], ["Earth", [.28, .57, 1]],
      ["Mars", [.75, .38, .24]], ["Jupiter", [.76, .61, .44]], ["Saturn", [.81, .69, .45]],
      ["Uranus", [.31, .73, .78]], ["Neptune", [.27, .45, 1]],
    ].filter(([name]) => world.Bodies.has(name)).map(([name, tint]) => ({
      id: engine.GetRenderNode(world.Bodies.get(name).Body), tint,
    }));

    function drawHalos() {
      gl.useProgram(haloProgram);
      gl.uniformMatrix4fv(haloUniforms.projection, false, lightProjection);
      gl.bindBuffer(gl.ARRAY_BUFFER, haloBuffer);
      gl.vertexAttribPointer(haloAttribute, 2, gl.FLOAT, false, 0, 0);
      const sun = nodes.Transforms[sunNode].Model;
      for(const {id, tint} of haloBodies) {
        if(nodes.Flags[id].NoDraw) continue;
        const matrix = nodes.Transforms[id].Model;
        const x = matrix[12], y = matrix[13], z = matrix[14];
        const vx = view[0] * x + view[4] * y + view[8] * z + view[12];
        const vy = view[1] * x + view[5] * y + view[9] * z + view[13];
        const vz = view[2] * x + view[6] * y + view[10] * z + view[14];
        const radius = nodes.BaseTransforms[id].NodeSize[0];
        if(-vz <= radius || -vz > farPlane) continue;
        const solar = id === sunNode;
        const dx = sun[12] - x, dy = sun[13] - y, dz = sun[14] - z;
        const length = Math.hypot(dx, dy, dz) || 1;
        const distance = Math.hypot(vx, vy, vz);
        const limbRadius = radius / Math.sqrt(1 - (radius / distance) ** 2);
        gl.uniform3f(haloUniforms.center, vx, vy, vz);
        gl.uniform2f(haloUniforms.radii, limbRadius, solar ? 3.5 : 1.16);
        gl.uniform3fv(haloUniforms.tint, tint);
        gl.uniform1f(haloUniforms.solar, solar ? 1 : 0);
        gl.uniform3f(haloUniforms.lightDirection, (view[0] * dx + view[4] * dy + view[8] * dz) / length,
          (view[1] * dx + view[5] * dy + view[9] * dz) / length,
          (view[2] * dx + view[6] * dy + view[10] * dz) / length);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.useProgram(program);
    }

    const debrisProgram = gl.createProgram();
    gl.attachShader(debrisProgram, shader(gl.VERTEX_SHADER, `
      attribute vec4 particle;
      uniform mat4 localView, projection;
      uniform float radius, pixels, voidSize, brightness;
      varying mediump float heat, alpha;
      void main() {
        gl_Position = projection * localView * vec4(particle.xyz * radius, 1.0);
        heat = particle.w;
        float size = pixels / max(1e-8, gl_Position.w);
        float diameter = heat < 0.0 ? size * 4.0 * voidSize : size * (0.08 + 0.12 * heat);
        gl_PointSize = clamp(diameter, 1.0, heat < 0.0 ? 96.0 : 6.0);
        alpha = heat < 0.0 ? min(1.0, diameter) : brightness * min(1.0, size * 0.8);
      }`));
    gl.attachShader(debrisProgram, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying float heat, alpha;
      void main() {
        float r = length(2.0 * gl_PointCoord - 1.0);
        if(r >= 1.0) discard;
        if(heat < 0.0) {
          float rim = smoothstep(0.60, 0.77, r) * (1.0 - smoothstep(0.77, 1.0, r));
          gl_FragColor = vec4(mix(vec3(0.006, 0.003, 0.012), vec3(0.55, 0.31, 0.68), rim),
            alpha * (1.0 - smoothstep(0.80, 1.0, r)));
        } else {
          gl_FragColor = vec4(mix(vec3(1.0, 0.34, 0.09), vec3(1.0, 0.86, 0.54), heat),
            alpha * (1.0 - smoothstep(0.3, 1.0, r)));
        }
      }`));
    const debrisAttribute = locations[0];
    gl.bindAttribLocation(debrisProgram, debrisAttribute, "particle");
    gl.linkProgram(debrisProgram);
    if(!gl.getProgramParameter(debrisProgram, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(debrisProgram));
    const debrisUniforms = Object.fromEntries(["localView", "projection", "radius", "pixels", "voidSize", "brightness"]
      .map(name => [name, gl.getUniformLocation(debrisProgram, name)]));
    const debrisBuffer = gl.createBuffer(), debrisView = new Float64Array(16), debrisCenter = new Float64Array(3);
    function drawDebris(bursts, visibleFleets, near) {
      if(!bursts.length) return;
      gl.useProgram(debrisProgram);
      gl.uniformMatrix4fv(debrisUniforms.projection, false, lightProjection);
      gl.bindBuffer(gl.ARRAY_BUFFER, debrisBuffer);
      gl.vertexAttribPointer(debrisAttribute, 4, gl.FLOAT, false, 0, 0);
      for(const burst of bursts) {
        gl.bufferData(gl.ARRAY_BUFFER, burst.Points, gl.STREAM_DRAW);
        gl.uniform1f(debrisUniforms.radius, burst.Radius);
        gl.uniform1f(debrisUniforms.voidSize, burst.Void);
        gl.uniform1f(debrisUniforms.brightness, .8 * Math.sqrt(burst.Scale));
        for(const location of visibleFleets) {
          if(!location.IncludesNode(burst.Node)) continue;
          m4.multiply(debrisView, view, location.Model);
          n3.transformMat4(debrisCenter, burst.Center, debrisView);
          const extent = (burst.Radius + 2 * galaxyShip.hullScale) * location.Scale;
          if(Math.hypot(...debrisCenter) > location.LightDrawRange + extent
            || -debrisCenter[2] + extent < near || -debrisCenter[2] - extent > lightFarPlane) continue;
          uniformMatrix.set(debrisView);
          uniformMatrix.set(debrisCenter, 12);
          gl.uniformMatrix4fv(debrisUniforms.localView, false, uniformMatrix);
          gl.uniform1f(debrisUniforms.pixels, galaxyShip.hullScale * location.Scale * projection[5] * gl.drawingBufferHeight);
          const first = burst.Void > 0 ? 0 : 1;
          gl.drawArrays(gl.POINTS, first, burst.Points.length / 4 - first);
        }
      }
      gl.useProgram(program);
    }

    const camera = createCameraControls(canvas, world, view);
    const drawPlanetReadouts = createPlanetReadouts(canvas, world, nodes);
    let fieldOfView, aspect, nearPlane, solidDepthMax;
    let elapsed = 0, simulationSeconds = 0;
    gl.clearColor(0, 0, 0, 1);
    gl.enable(gl.DEPTH_TEST);
    for(const location of locations) gl.enableVertexAttribArray(location);
    let previous;
    const lightOffset = n3.create();
    function uploadSunlight(model, blockerNode = EID_INVALID) {
      const sun = nodes.Transforms[sunNode].Model;
      const dx = sun[12] - model[12], dy = sun[13] - model[13], dz = sun[14] - model[14];
      const distance = Math.hypot(dx, dy, dz) || 1;
      const x = dx / distance, y = dy / distance, z = dz / distance;
      if(blockerNode !== EID_INVALID) {
        const blocker = nodes.Transforms[blockerNode].Model;
        const bx = blocker[12] - model[12], by = blocker[13] - model[13], bz = blocker[14] - model[14];
        const along = bx * x + by * y + bz * z;
        const radius = nodes.BaseTransforms[blockerNode].NodeSize[0];
        if(along > 0 && along < distance && Math.hypot(bx - along * x, by - along * y, bz - along * z) < radius) {
          gl.uniform3f(sunDirectionLocation, 0, 0, 0);
          return;
        }
      }
      gl.uniform3f(sunDirectionLocation, view[0] * x + view[4] * y + view[8] * z,
        view[1] * x + view[5] * y + view[9] * z, view[2] * x + view[6] * y + view[10] * z);
    }

    function uploadShotLights(model, fleetLocation) {
      let count = 0;
      nearbyPositions.fill(0);
      const rangeSquared = lightRange * lightRange;
      for(const {Position, Color, Intensity} of fleetLocation?.ShotLights ?? activeShotLights) {
        if(count === lightCapacity) break;
        const x = Position[0] - model[12], y = Position[1] - model[13], z = Position[2] - model[14];
        if(x * x + y * y + z * z >= rangeSquared) continue;
        n3.set(lightOffset, x, y, z);
        if(fleetLocation) n3.transformQuat(lightOffset, lightOffset, fleetLocation.Rotation);
        const [lx, ly, lz] = lightOffset;
        nearbyPositions.set([
          view[0] * lx + view[4] * ly + view[8] * lz,
          view[1] * lx + view[5] * ly + view[9] * lz,
          view[2] * lx + view[6] * ly + view[10] * lz,
          1 / rangeSquared,
        ], count * 4);
        for(let channel = 0; channel < 3; ++channel)
          nearbyColors[count * 3 + channel] = Color[channel] * Intensity;
        ++count;
      }
      gl.uniform4fv(shotPositionLocation, nearbyPositions);
      gl.uniform3fv(shotColorLocation, nearbyColors);
    }

    function frame(now) {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      if(canvas.width !== width || canvas.height !== height || previous === undefined) {
        canvas.width = width;
        canvas.height = height;
        aspect = width / height;
        fieldOfView = 2 * Math.atan(Math.tan(Math.PI / 6) / Math.min(1, aspect));
        nearPlane = undefined;
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.useProgram(program);
        gl.uniform2f(linkViewportLocation, gl.drawingBufferWidth, gl.drawingBufferHeight);
      }
      const firstFrame = previous === undefined;
      const realSeconds = firstFrame ? 0 : (now - previous) * .001;
      const duration = Math.min(realSeconds, .05);
      previous = now;
      const timeScale = camera.updateTimeScale(realSeconds);
      elapsed += duration * Math.min(1, timeScale);
      const simulationDelta = galaxyExplosion.advanceDeathClock(world.Fleet.DeathClock, realSeconds * timeScale);
      const nextSimulationSeconds = simulationSeconds + simulationDelta;
      const elapsedSimulationSeconds = nextSimulationSeconds - simulationSeconds;
      if(firstFrame || nextSimulationSeconds !== simulationSeconds) {
        simulationSeconds = nextSimulationSeconds;
        world.UpdateCelestial(simulationSeconds);
        engine.Integrator.Integrate(simulationDelta / 60);
        galaxyShip.updateFleet(engine, world.Fleet, simulationSeconds, simulationDelta, realSeconds);
        galaxyShip.alignPlayerGrips(engine, world.Fleet);
        engine.UpdateTransforms();
      }
      activeShotLights.length = 0;
      for(const {Shot, Color} of shotLights) {
        if(Shot.Flash <= 0) continue;
        activeShotLights.push({Node: Shot.Node, Position: Shot.FlashPosition, Color, Intensity: Shot.Flash * 1.5});
        Shot.Flash = Math.max(0, Shot.Flash - elapsedSimulationSeconds / .12);
      }
      for(const {Shot, Color} of shotLights)
        if(!nodes.Flags[Shot.Node].NoDraw) activeShotLights.push({Node: Shot.Node, Position: Shot.Position, Color, Intensity: 1});


      const near = camera.updateView(duration);
      if(near !== nearPlane) {
        m4.perspective(projection, fieldOfView, aspect, near, farPlane);
        m4.perspective(lightProjection, fieldOfView, aspect, near, lightFarPlane);
        // Map the two perspective passes to the same depth buffer for correct hull/planet occlusion.
        solidDepthMax = (1 - near / farPlane) / (1 - near / lightFarPlane);
        nearPlane = near;
      }
      gl.uniform1f(timeLocation, elapsed);
      gl.uniform1f(cannonballPulseLocation, Math.abs(Math.sin(2 * (simulationSeconds % Math.PI))));
      gl.uniform1f(reactorPhaseLocation, simulationSeconds % (2 * Math.PI));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.depthRange(0, solidDepthMax);
      drawSky(elapsed);
      const emissive = [], orbits = [];
      const fleetOpaque = [], fleetEmissive = [];
      let passProjection = projection;
      const cornerSlope = Math.hypot(1, 1 / projection[0], 1 / projection[5]);
      // Upper bound on the projected diameter, including the stretch near the edge of the view.
      const pixelDiameterScale = projection[5] * height * cornerSlope;
      function drawNode(id, fleetLocation, shard, coreHalo = false) {
        if((!shard && nodes.Flags[id].NoDraw) || (fleetLocation && !fleetLocation.IncludesNode(id))) return;
        const node = nodes.RenderNodes[id];
        const mesh = graphics.Meshes.Elements[node.Mesh];
        if(shard) model.set(shard.Model);
        else m4.multiply(model, nodes.Transforms[id].Model, nodes.BaseTransforms[id].Model);
        if(coreHalo) for(let i = 0; i < 12; ++i) model[i] *= coreHaloScale;
        if(fleetLocation) {
          m4.multiply(fleetModel, fleetLocation.Model, model);
          m4.multiply(mvp, view, fleetModel);
        } else m4.multiply(mvp, view, model);
        const guidedShot = mesh.Desc.Type === "GuidedShot";
        if(fleetLocation) {
          const radius = (shard ? fleetMeshRadii.get(node.Mesh) * Math.hypot(model[0], model[1], model[2]) : fleetNodeRadii[id])
            * fleetLocation.Scale * (coreHalo ? coreHaloScale : 1);
          const x = mvp[12], y = mvp[13], depth = -mvp[14];
          // Civilian hulls consist of several smaller meshes. Cull detail at ship scale.
          const detailRadius = world.ChaseByNode[id] < 0 && mesh.TangentBuffer !== undefined
            ? Math.max(radius, fleetLocation.ShipSpan * .5) : radius;
          const light = passProjection === lightProjection;
          const range = light ? fleetLocation.LightDrawRange : fleetLocation.DrawRange;
          if(x * x + y * y + depth * depth > (range + radius) ** 2
            || depth + radius < near || depth - radius > (light ? lightFarPlane : farPlane)
            || Math.abs(x) * projection[0] > depth + radius * Math.hypot(projection[0], 1)
            || Math.abs(y) * projection[5] > depth + radius * Math.hypot(projection[5], 1)
            || (light ? radius * pixelDiameterScale : detailRadius * projection[5] * height * .5) < depth - radius) return;
        }
        const skin = graphics.Skins.Elements[node.Skin];
        const texture = textures[skin.Textures[0]];
        gl.uniform4fv(colorLocation, skin.Material.Color.Diffuse);
        if(bodyNodes.has(id) || id === cloudNode) {
          const secondaryTexture = textures[skin.Textures[1]];
          gl.uniform1i(secondaryReadyLocation, secondaryTexture?.Ready ? 1 : 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, secondaryTexture?.Ready ? secondaryTexture.Texture : white);
          gl.activeTexture(gl.TEXTURE0);
          uploadSunlight(model);
        }
        gl.uniform1i(texturedLocation, texture?.Ready ? 1 : 0);
        gl.bindTexture(gl.TEXTURE_2D, texture?.Ready ? texture.Texture : white);
        gl.uniformMatrix4fv(modelViewLocation, false, mvp);
        m4.multiply(mvp, passProjection, mvp);
        gl.uniformMatrix4fv(mvpLocation, false, mvp);
        const [index, ...attributes] = mesh.GeometryBuffers;
        locations.forEach((location, i) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[attributes[i]]);
          gl.vertexAttribPointer(location, i === 2 ? 2 : 3, gl.FLOAT, false, 0, 0);
        });
        const metal = mesh.TangentBuffer !== undefined;
        const sparks = mesh.Desc.Type === "Point";
        const cannonball = mesh.Desc.Type === "Cannonball";
        const native = world.Fleet.NativeNodes.has(id);
        let nativeEffect = 10;
        if(native && !shard) {
          if(energyCores.has(id)) nativeEffect = coreHalo ? energyEffect.halo : energyEffect.core;
          else if(portalDiscs.has(id)) nativeEffect = energyEffect.portal;
        }
        if(cannonball || (native && nativeEffect === 10)) uploadSunlight(fleetLocation ? fleetModel : model, fleetLocation?.Node);
        gl.uniform1i(effectLocation, native ? nativeEffect : mesh.Desc.Type === "Orbit" ? 7 : metal ? 1 : sparks ? 2 : mesh.Desc.Type === "ShotTrail" ? 3 : cannonball ? 8 : guidedShot ? 9 : id === cloudNode ? 5 : id === sunNode ? 6 : bodyNodes.has(id) ? 4 : 0);
        if(mesh.Desc.Type === "Orbit") {
          uniformMatrix.set(model);
          gl.uniformMatrix4fv(orbitModelLocation, false, uniformMatrix);
          const base = nodes.BaseTransforms[id];
          gl.uniform1f(orbitDiameterLocation, base.NodeSize[0]);
          gl.uniform1f(orbitWaveFrequencyLocation, base.OrbitWaveFrequency);
          gl.uniform1f(orbitDialHalfWidthLocation, base.OrbitDialHalfWidth);
          gl.uniform1f(orbitBodyRadiusLocation, base.OrbitBodyRadius);
        }
        if(metal) {
          uploadSunlight(fleetLocation ? fleetModel : model, fleetLocation?.Node);
          gl.uniform1f(hullScaleLocation, fleetLocation?.Scale ?? 1);
          const exhaust = exhaustByModule.get(id);
          gl.uniform1f(exhaustScaleLocation, exhaust !== undefined && !nodes.Flags[exhaust].NoDraw
            ? nodes.BaseTransforms[exhaust].Model[5] / nodes.BaseTransforms[id].Model[5] : 0);
          uploadShotLights(model, fleetLocation);
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[index]);
        const indices = graphics.Buffers.Elements[index].Data;
        const indexType = indices instanceof Uint8Array ? gl.UNSIGNED_BYTE : indices instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
        const [offset, count] = shard ? shard.Slice : mesh.GeometrySlices[node.Slice].Slice;
        gl.drawElements(sparks ? gl.POINTS : mesh.Desc.Type === "Line" ? gl.LINE_LOOP : gl.TRIANGLES, count, indexType, offset * indices.BYTES_PER_ELEMENT);
      }
      let localFleetRadius = 0, largestLightRadius = 0;
      for(const {RenderNode: id} of engine.Entities.Entities) {
        if(id === EID_INVALID || id === cloudNode) continue;
        const mesh = nodes.RenderNodes[id].Mesh;
        const type = graphics.Meshes.Elements[mesh].Desc.Type;
        const transparent = type === "Point" || type === "ShotTrail" || type === "Cannonball" || type === "GuidedShot";
        if(world.FleetNodes.has(id)) {
          if(nodes.Flags[id].NoDraw) continue;
          const base = nodes.BaseTransforms[id].Model, transform = nodes.Transforms[id].Model;
          // Fleet poses are rigid. Mesh size and trail length live in the base scale.
          const radius = fleetMeshRadii.get(mesh) * Math.max(Math.abs(base[0]), Math.abs(base[5]), Math.abs(base[10]));
          fleetNodeRadii[id] = radius;
          if(transparent || portalDiscs.has(id)) largestLightRadius = Math.max(largestLightRadius, radius);
          if(energyCores.has(id)) largestLightRadius = Math.max(largestLightRadius, radius * coreHaloScale);
          localFleetRadius = Math.max(localFleetRadius, Math.hypot(transform[12], transform[13], transform[14]) + radius);
          if(type !== "Point" && !world.Fleet.NativeNodes.has(id)) (transparent ? fleetEmissive : fleetOpaque).push(id);
        }
        else if(transparent) emissive.push(id);
        else if(type === "Orbit") orbits.push(id);
        else drawNode(id);
      }
      const bursts = world.Fleet.Chases.flatMap(chase => chase.Explosions);
      for(const burst of bursts) {
        largestLightRadius = Math.max(largestLightRadius, 2 * galaxyShip.hullScale);
        const mesh = nodes.RenderNodes[burst.Node].Mesh;
        const radius = Math.max(2, fleetMeshRadii.get(mesh)) * galaxyShip.hullScale;
        localFleetRadius = Math.max(localFleetRadius, Math.hypot(...burst.Center) + burst.Radius + radius);
      }
      const visibleFleets = world.FleetLocations.filter(location => {
        const planet = nodes.Transforms[location.Node].Model, center = location.Center;
        center[0] = planet[12] + location.SideOffset;
        center[1] = planet[13] + location.HeightOffset;
        center[2] = planet[14];
        const [x, y, z] = center;
        const vx = view[0] * x + view[4] * y + view[8] * z + view[12];
        const vy = view[1] * x + view[5] * y + view[9] * z + view[13];
        const vz = view[2] * x + view[6] * y + view[10] * z + view[14];
        // Double the local range, and retain longer streaks while they can still cover a pixel.
        location.LightDrawRange = Math.max(2 * location.DrawRange,
          largestLightRadius * location.Scale * (1 + pixelDiameterScale) * cornerSlope);
        const extent = localFleetRadius * location.Scale;
        const distanceSquared = vx * vx + vy * vy + vz * vz;
        if(-vz - extent > lightFarPlane || distanceSquared > (location.LightDrawRange + extent) ** 2) return false;
        location.SolidsInRange = -vz - extent <= farPlane && distanceSquared <= (location.DrawRange + extent) ** 2;
        m4.fromRotationTranslation(location.Model, location.Rotation, center);
        for(let i = 0; i < 12; ++i) location.Model[i] *= location.Scale;
        location.ShotLights = activeShotLights.filter(light => location.IncludesNode(light.Node));
        return true;
      });
      for(const location of visibleFleets) {
        if(!location.SolidsInRange) continue;
        for(const id of fleetOpaque) drawNode(id, location);
        const q = location.Rotation, inverseRotation = [-q[0], -q[1], -q[2], q[3]];
        const eye = n3.subtract(new Float64Array(3), camera.position, location.Center);
        n3.transformQuat(eye, eye, inverseRotation);
        n3.scale(eye, eye, 1 / location.Scale);
        const front = n3.transformQuat(n3.create(), camera.front, inverseRotation);
        location.PlayerList ??= {Solid: [], Alpha: []};
        engine.Scene.BuildRenderList(eye, front, location.PlayerList, location.PlayerNodes);
        for(const id of location.PlayerList.Solid) drawNode(id, location);
        for(const burst of bursts)
          if(location.IncludesNode(burst.Node))
            for(const shard of burst.Shards) drawNode(burst.Node, location, shard);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for(const location of visibleFleets)
        if(location.SolidsInRange)
          for(const id of location.PlayerList.Alpha) if(!portalDiscs.has(id)) drawNode(id, location);
      for(const id of orbits) drawNode(id);
      if(cloudNode !== EID_INVALID) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        drawNode(cloudNode);
      }
      passProjection = lightProjection;
      gl.depthRange(0, 1);
      drawDebris(bursts, visibleFleets, near);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      drawHalos();
      drawFleetExhaust(visibleFleets, near, pixelDiameterScale);
      for(const id of emissive) drawNode(id);
      for(const location of visibleFleets) {
        for(const id of energyCores) drawNode(id, location, null, true);
        for(const id of portalDiscs) drawNode(id, location);
        for(const id of fleetEmissive) drawNode(id, location);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      drawPlanetReadouts(view, projection, near, width, height, camera.target);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function start(canvas) {
    try {
      const source = document.getElementById("solar-system-data").textContent;
      render(canvas, setup(parse(source)));
    }
    catch(error) {
      console.error(error);
      canvas.remove();
    }
  }

  return {parse, setup, start};
})();
