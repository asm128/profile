"use strict";

const solarSystem = (() => {
  const {n3, quat, m3a3, m4} = llcMath;
  const {SEngine, EID_INVALID} = gpkEngine;
  const turn = 2 * Math.PI;
  const orbitColorGain = 2;
  const radians = Math.PI / 180;
  const atmosphereRadius = 1.16; // Outer edge of the rendered atmospheric shell, in body radii.
  function smoothUnit(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }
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
    ["Mercury", [1, .375, 0]], ["Venus", [.25, 0, 0]], ["Earth", [0, 1, 0]],
    ["Moon", [1, 1, 1]], ["Mars", [1, 0, 0]], ["Jupiter", [.5, .1, 1]],
    ["Saturn", [1, .647, 0]], ["Uranus", [.20, .70, .75]], ["Neptune", [0, 0, 1]],
    ["Pluto", [.42, .247, .19]], ["Io", [1, 0, 0]], ["Ganymede", [.5, .1, 1]],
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
    // Retain the established display phase only for bodies without an absolute orbit epoch.
    const startupDays = 38011;
    const j2000Centuries = (Date.now() - Date.UTC(2000, 0, 1, 12)) / (86400000 * 36525);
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
    const localX = [1, 0, 0], localY = [0, 1, 0];
    const rotation = quat.create(), inclinationRotation = quat.create();
    const perihelionRotation = quat.create(), orbitOrientation = quat.create();
    function updateCelestial(seconds) {
      const days = seconds / 86400;
      const centuries = j2000Centuries + days / 36525;
      for(const motion of celestialRotations) {
        if(motion.center !== undefined) {
          const epoch = motion.epoch;
          let meanAnomaly;
          if(epoch) {
            const perihelion = epoch.longitude_perihelion + epoch.longitude_perihelion_rate * centuries;
            const node = epoch.longitude_ascending_node + epoch.longitude_ascending_node_rate * centuries;
            const inclination = (epoch.inclination + epoch.inclination_rate * centuries) * radians;
            const correctionAngle = (epoch.anomaly_f || 0) * centuries * radians;
            const meanAnomalyDegrees = epoch.mean_longitude + epoch.mean_longitude_rate * centuries - perihelion
              + (epoch.anomaly_b || 0) * centuries * centuries
              + (epoch.anomaly_c || 0) * Math.cos(correctionAngle)
              + (epoch.anomaly_s || 0) * Math.sin(correctionAngle);
            meanAnomaly = ((((meanAnomalyDegrees + 180) % 360) + 360) % 360 - 180) * radians;
            quat.setAxisAngle(rotation, localY, node * radians);
            quat.setAxisAngle(inclinationRotation, localX, inclination);
            quat.setAxisAngle(perihelionRotation, localY, (perihelion - node) * radians);
            quat.multiply(orbitOrientation, inclinationRotation, perihelionRotation);
            quat.multiply(orbitOrientation, rotation, orbitOrientation);
            engine.SetOrientation(motion.orbit, orbitOrientation);
          } else {
            meanAnomaly = -turn * (((motion.phaseDays + days) % motion.period) / motion.period);
          }
          let eccentricAnomaly = meanAnomaly + motion.eccentricity * Math.sin(meanAnomaly);
          eccentricAnomaly -= (eccentricAnomaly - motion.eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly)
            / (1 - motion.eccentricity * Math.cos(eccentricAnomaly));
          eccentricAnomaly -= (eccentricAnomaly - motion.eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly)
            / (1 - motion.eccentricity * Math.cos(eccentricAnomaly));
          eccentricAnomaly -= (eccentricAnomaly - motion.eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly)
            / (1 - motion.eccentricity * Math.cos(eccentricAnomaly));
          const cosine = Math.cos(eccentricAnomaly), sine = Math.sin(eccentricAnomaly);
          motion.position[0] = motion.semiMajor * (cosine - motion.eccentricity);
          motion.position[2] = -motion.semiMinor * sine;
          motion.base.OrbitBodyPosition[0] = .5 * cosine;
          motion.base.OrbitBodyPosition[1] = -.5 * sine;
          engine.SetPosition(motion.center, motion.position);
          continue;
        }
        const {entity, tilt, period, phaseDays} = motion;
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
      const perihelion = body.parent ? (body.perihelion ?? body.distance_from_sun) * distanceScale : 0;
      const aphelion = body.parent ? (body.aphelion ?? body.distance_from_sun) * distanceScale : 0;
      const semiMajor = (perihelion + aphelion) * .5;
      const eccentricity = body.orbital_eccentricity || 0;
      const semiMinor = semiMajor * Math.sqrt(1 - eccentricity * eccentricity);
      const epoch = body.orbit_epoch_j2000;
      const inclination = (epoch?.inclination ?? body.orbital_inclination ?? 0) * radians;
      const tilt = (body.obliquity_to_orbit || 0) * radians;
      const inclinationQuat = quat.setAxisAngle(quat.create(), [1, 0, 0], inclination);
      // Match LLC initOrbiterOrbit/initOrbiterBody.
      const axialOrientation = quat.setAxisAngle(quat.create(), [1, 0, 0], tilt);
      engine.SetOrientation(orbit, inclinationQuat);
      engine.SetPosition(center, [semiMajor, 0, 0]);
      engine.SetOrientation(entity, axialOrientation);
      if(body.rotation_period)
        celestialRotations.push({entity, tilt: axialOrientation, period: body.rotation_period / 24, phaseDays: 0});
      if(semiMajor) {
        const opacity = Math.max(.27, Math.min(.62, .27 * Math.sqrt(bodyRadius(jupiter) / radius)));
        const orbitColor = orbitColors.get(name) || bodyColor.slice(0, 3);
        attach(orbit, orbitNode, name + " orbit", semiMajor * 2, [...orbitColor, opacity]);
        const base = scene.RenderNodes.BaseTransforms[engine.GetRenderNode(orbit)];
        base.NodeSize[2] = semiMinor * 2;
        m4.fromScaling(base.Model, base.NodeSize);
        base.Model[12] = -semiMajor * eccentricity;
        base.OrbitDialHalfWidth = jupiterDialHalfWidth * (radius / semiMajor) / jupiterBodyToOrbit;
        base.OrbitBodyRadius = radius / (semiMajor * 2);
        base.OrbitBodyPosition = new Float32Array([.5, 0]);
        base.OrbitEccentricity = eccentricity;
        base.OrbitSurfaceTintWave = name === "Pluto" ? 1 : 0;
        base.OrbitWaveFrequency = body.type === "moon" ? 1000 : 1;
        if(body.orbital_period)
          celestialRotations.push({orbit, center, base, semiMajor, semiMinor, eccentricity,
            epoch, period: body.orbital_period, phaseDays: startupDays, position: [semiMajor, 0, 0]});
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
      const groupCount = 2 * (gasGiant ? 4 : moon ? 2 : 1);
      const chaseLocations = [0];
      const planetRadius = scene.RenderNodes.BaseTransforms[node].NodeSize[0];
      // Allow for the fleet's vertical flight paths and hulls above each pole.
      const clearance = gasGiant || moon ? planetRadius * 1.05 + 3.5 * scale : 0;
      return Array.from({length: groupCount}, (_, index) => ({
        IncludesNode: id => chaseByNode[id] < 0 || chaseLocations[chaseByNode[id]] === index,
        Chase: chaseLocations.indexOf(index),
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
    return {Engine: engine, Bodies: bodies, KilometersToScene: kilometersToScene, Fleet: fleet, FleetNodes: fleetNodes, ChaseByNode: chaseByNode, FleetLocations: fleetLocations, PlanetFacts: planets, Clouds: clouds, UpdateCelestial: updateCelestial};
  }

  function createCameraControls(canvas, world, view) {
    const {Engine: engine, Bodies: bodies} = world;
    const nodes = engine.Scene.RenderNodes;
    const targets = new Map([["", null]]);
    for(const [name, body] of bodies) targets.set(name, engine.GetRenderNode(body.Body));
    const earth = targets.get("Earth");
    const earthRadius = earth === undefined ? 0 : nodes.BaseTransforms[earth].NodeSize[0];
    const earthRadiusKm = earthRadius / world.KilometersToScene;
    // Ceilings in km above the terrain: 30,000 ft, 100,000 ft, and the edge of space.
    const earthFlightBands = [[9.144, 2], [30.48, 5], [100, 15], [Infinity, Infinity]];
    const spaceAltitudeKm = earthFlightBands[2][0];
    // Standard-atmosphere layer temperatures.
    const airLayers = [[0, 288.15], [11, 216.65], [20, 216.65], [32, 228.65],
      [47, 270.65], [51, 270.65], [71, 214.65], [84.852, 186.946]];
    function soundSpeedKm(altitudeKm) {
      let temperature = airLayers[airLayers.length - 1][1];
      for(let i = 1; i < airLayers.length; ++i) {
        const [top, atTop] = airLayers[i];
        if(altitudeKm > top) continue;
        const [base, atBase] = airLayers[i - 1];
        temperature = atBase + (atTop - atBase) * (Math.max(0, altitudeKm) - base) / (top - base);
        break;
      }
      return Math.sqrt(1.4 * 287.05 * temperature) / 1000;
    }

    // Spend the available real time in each band the step crosses, in flight order.
    function flyEarthSegment(budget, lengthKm, fromKm, toKm, commandedSpeed) {
      const climb = toKm >= fromKm, slope = toKm - fromKm;
      let band = earthFlightBands.findIndex(([top]) => climb ? fromKm < top : fromKm <= top);
      let start = 0;
      while(start < 1 && budget.seconds > 0) {
        const [top, mach] = earthFlightBands[band];
        const boundary = climb ? top : (band ? earthFlightBands[band - 1][0] : -Infinity);
        const end = slope ? Math.min(1, (boundary - fromKm) / slope) : 1;
        const speed = Math.min(commandedSpeed, mach * soundSpeedKm(fromKm + start * slope));
        const segment = (end - start) * lengthKm;
        const seconds = Math.min(budget.seconds, segment / speed);
        budget.km += seconds * speed;
        budget.seconds -= seconds;
        start = end;
        band += climb ? 1 : -1;
      }
    }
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
    const timeRate = document.createElement("input");
    timeRate.type = "range";
    timeRate.min = "0";
    timeRate.max = "2.5";
    timeRate.step = ".01";
    timeRate.value = "1";
    timeRate.setAttribute("aria-label", "Simulation speed");
    timeRate.title = "Simulation speed: 0× to 2.5×";
    panel.append(timeRate);
    const websiteToggle = document.createElement("button");
    websiteToggle.type = "button";
    websiteToggle.className = "website-toggle";
    websiteToggle.setAttribute("aria-label", "Toggle website");
    websiteToggle.setAttribute("aria-pressed", "false");
    panel.append(websiteToggle);
    let timeScale = 1;
    const secondsToStop = 3;
    const speedupPerSecond = 1.0625;
    canvas.after(panel);

    const compactView = canvas.clientWidth <= 700 || (canvas.clientHeight <= 700 && window.matchMedia("(pointer: coarse)").matches);
    const overviewDistance = compactView ? .8 : 20;
    // A 45-degree diagonal viewed from 30 degrees above gives the classic 2:1 game angle.
    const overviewFront = n3.normalize(n3.create(), compactView ? [-1, -Math.sqrt(2 / 3), -1] : [.45, -.05, .125]);
    const front = n3.copy(n3.create(), overviewFront), right = n3.create(), up = n3.create();
    const position = n3.scale(new Float64Array(3), front, -overviewDistance), origin = n3.create(), toTarget = n3.create();
    const worldUp = [0, 1, 0];
    const distances = new Map();
    const keyboardSpeed = .25;
    const movementKeys = new Set(["KeyW", "KeyS", "KeyA", "KeyD", "Space", "KeyQ", "KeyC", "KeyZ"]);
    const held = new Set();
    const heldTimeKeys = new Map();
    timeRate.addEventListener("input", () => {
      heldTimeKeys.clear();
      timeScale = Number(timeRate.value);
    });
    websiteToggle.addEventListener("click", () => {
      const hidden = document.body.classList.toggle("website-hidden");
      websiteToggle.setAttribute("aria-pressed", String(hidden));
    });
    let tracking = true, fast = false, selectedPlanet = planets[0], surface = null;
    const approachRadius = 3, eyeHeight = .00002; // In body radii.
    function updateMode() {
      mode.textContent = surface ? (surface.height === eyeHeight ? "Landed" : "Approach") : tracking ? "Orbit" : "Free";
      mode.title = surface ? "W to follow the landing approach, S to back up. WASD on the ground. Space to lift off." : "Toggle orbit tracking. Hold W near a solid world to land.";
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
    let target = null, distance = overviewDistance, minimum = .01;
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
      distance = distances.get(name) ?? (target === null ? overviewDistance : radius * 6);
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
      const radius = landingBodyRadius();
      if(radius && distance < currentDistance && currentDistance >= approachRadius * radius && distance <= approachRadius * radius) {
        distance = approachRadius * radius;
        n3.scaleAndAdd(position, targetCenter(), toTarget, -distance / currentDistance);
        enterApproach(radius);
        return;
      }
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
    let maxFacePlaneLength = 1;
    function groundRadius(direction, bodyNode = target) {
      if(!facePlanes.length) {
        const graphics = engine.Scene.Graphics;
        const mesh = graphics.Meshes.Elements[nodes.RenderNodes[bodyNode].Mesh];
        const [indexBuffer, positionBuffer] = mesh.GeometryBuffers;
        const indices = graphics.Buffers.Elements[indexBuffer].Data, vertices = graphics.Buffers.Elements[positionBuffer].Data;
        const edge = n3.create(), side = n3.create(), normal = n3.create();
        const vertex = index => vertices.subarray(indices[index] * 3, indices[index] * 3 + 3);
        for(let i = 0; i < indices.length; i += 3) {
          const a = vertex(i);
          n3.cross(normal, n3.subtract(edge, vertex(i + 1), a), n3.subtract(side, vertex(i + 2), a));
          const offset = n3.dot(normal, a);
          if(Math.abs(offset) > 1e-10) {
            const plane = n3.scale(n3.create(), normal, 1 / offset);
            facePlanes.push(plane);
            maxFacePlaneLength = Math.max(maxFacePlaneLength, n3.length(plane));
          }
        }
      }
      let inverseRadius = 0;
      for(const plane of facePlanes) inverseRadius = Math.max(inverseRadius, n3.dot(plane, direction));
      return 1 / inverseRadius;
    }

    const axes = m3a3.create(), radial = new Float64Array(3), tangent = n3.create(), move = n3.create();
    const turnAxis = n3.create(), walkRotation = quat.create();
    function landingBodyRadius() {
      const type = bodies.get(select.value)?.Subtype;
      return tracking && target !== null && (type === "terrestrial" || type === "dwarf") ? nodes.BaseTransforms[target].NodeSize[0] : 0;
    }
    function enterApproach(radius) {
      const inverse = m3a3.fromMat4(axes, nodes.Transforms[target].ModelInverse);
      if(distance > 0) n3.normalize(radial, n3.subtract(radial, position, targetCenter()));
      else n3.scale(radial, front, -1);
      const normal = n3.normalize(new Float64Array(3), n3.transformMat3(tangent, radial, inverse));
      // Tip the nose toward the current screen-up direction as the horizon comes into view.
      const reference = n3.squaredLength(up) > .5 && Math.abs(n3.dot(up, radial)) < .95 ? up : (Math.abs(radial[1]) < .95 ? worldUp : [1, 0, 0]);
      n3.scaleAndAdd(tangent, reference, radial, -n3.dot(reference, radial));
      const heading = n3.normalize(new Float64Array(3), n3.transformMat3(tangent, tangent, inverse));
      const ground = groundRadius(normal);
      surface = {radius, normal, heading, ground, height: Math.max(eyeHeight, distance / radius - ground)};
      updateMode();
    }

    function moveAlongSurface(s, forward, sideways, angle) {
      n3.normalize(tangent, n3.cross(tangent, s.normal, s.heading));
      n3.scale(move, s.heading, forward);
      n3.normalize(move, n3.scaleAndAdd(move, move, tangent, sideways));
      n3.normalize(turnAxis, n3.cross(turnAxis, s.normal, move));
      quat.setAxisAngle(walkRotation, turnAxis, angle);
      n3.normalize(s.normal, n3.transformQuat(s.normal, s.normal, walkRotation));
      n3.normalize(s.heading, n3.transformQuat(s.heading, s.heading, walkRotation));
      s.ground = groundRadius(s.normal);
    }

    function approachPitch(radiusRatio) {
      // Turn from the inbound radial heading onto a 24-degree glide toward the limb.
      return (24 + 66 * smoothUnit((radiusRatio - 2) / (approachRadius - 2))) * radians;
    }

    function updateSurface(dt, forward, sideways, vertical, inputRate) {
      const s = surface, landed = s.height === eyeHeight;
      if(landed && vertical <= 0 && (forward || sideways)) {
        // On a convex unit mesh the longest face-plane normal bounds distance along a facet per radian.
        const angularSpeed = target === earth ? Math.min(.05, earthFlightBands[0][1] * soundSpeedKm(0) / (earthRadiusKm * inputRate * (maxFacePlaneLength + eyeHeight))) : .05;
        moveAlongSurface(s, forward, sideways, angularSpeed * dt);
      } else if(vertical || forward) {
        // Limit integration steps even during fast flight. Movement stays in the rotating body's frame.
        for(let remaining = dt; remaining > 0;) {
          const step = Math.min(remaining, 1 / 30);
          remaining -= step;
          const ratio = s.ground + s.height;
          const speed = Math.min(1.1, .035 + 1.6 * s.height);
          let travel = speed * step;
          const nearEarthAir = target === earth && ratio - travel <= atmosphereRadius;
          const bend = smoothUnit((atmosphereRadius - ratio) / (atmosphereRadius - 1.035));
          const pitch = approachPitch(ratio) * (1 - bend) + Math.PI / 2 * bend;
          if(target === earth && (s.height - travel) * earthRadiusKm <= spaceAltitudeKm) {
            const seconds = step / inputRate, budget = {seconds, km: 0};
            const fromKm = s.height * earthRadiusKm, lengthKm = travel * earthRadiusKm;
            const toKm = fromKm + lengthKm * (vertical || -forward * Math.sin(pitch));
            flyEarthSegment(budget, lengthKm, fromKm, toKm, lengthKm / seconds);
            travel = budget.km / earthRadiusKm;
          }
          if(vertical) {
            s.height = Math.max(eyeHeight, s.height + vertical * travel);
          } else {
            travel = forward > 0 ? Math.min(travel, (s.height - eyeHeight) / Math.sin(pitch)) : -travel;
            if(bend < 1 && travel) {
              // Use the outer radius of this step for the arc length, including a reversing climb.
              const arcRadius = nearEarthAir ? Math.max(ratio, ratio - travel * Math.sin(pitch)) : ratio;
              moveAlongSurface(s, 1, 0, travel * Math.cos(pitch) / arcRadius);
              if(nearEarthAir) s.height = ratio - s.ground;
            }
            s.height = Math.max(eyeHeight, s.height - travel * Math.sin(pitch));
          }
          if(s.height === eyeHeight) break;
        }
      }
      const basis = m3a3.fromMat4(axes, nodes.Transforms[target].Model);
      n3.normalize(radial, n3.transformMat3(radial, s.normal, basis));
      n3.normalize(tangent, n3.transformMat3(tangent, s.heading, basis));
      distance = (s.ground + s.height) * s.radius;
      n3.scaleAndAdd(position, targetCenter(), radial, distance);
      // Level the cockpit as the flight path curves down into a vertical touchdown.
      const ratio = distance / s.radius;
      const pitch = approachPitch(ratio) * smoothUnit((ratio - 1.035) / (atmosphereRadius - 1.035));
      n3.scale(front, tangent, Math.cos(pitch));
      n3.normalize(front, n3.scaleAndAdd(front, front, radial, -Math.sin(pitch)));
      n3.normalize(right, n3.cross(right, radial, tangent));
      if(ratio > approachRadius && (vertical > 0 || forward < 0)) surface = null;
      if(!surface || landed !== (s.height === eyeHeight)) updateMode();
    }

    function limitEarthFlight(delta, duration) {
      const travel = n3.length(delta);
      if(!travel) return;
      const transform = nodes.Transforms[earth];
      const x = position[0] - transform.Model[12], y = position[1] - transform.Model[13], z = position[2] - transform.Model[14];
      const range = Math.hypot(x, y, z), shell = earthRadius + spaceAltitudeKm * world.KilometersToScene;
      if(range - travel >= shell) return;
      const along = -(x * delta[0] + y * delta[1] + z * delta[2]) / travel;
      const chordSquared = shell * shell - (range - along) * (range + along);
      if(chordSquared <= 0) return;
      const halfChord = Math.sqrt(chordSquared), unit = world.KilometersToScene;
      const entry = Math.max(0, along - halfChord) / unit;
      const exit = Math.min(travel, along + halfChord) / unit;
      if(entry >= exit) return;
      const lengthKm = travel / unit, speed = lengthKm / duration;
      const budget = {seconds: duration - entry / speed, km: entry};
      const inverse = m3a3.fromMat4(axes, transform.ModelInverse);
      function altitudeAt(km) {
        const t = km / lengthKm;
        n3.set(move, x + delta[0] * t, y + delta[1] * t, z + delta[2] * t);
        const rangeKm = n3.length(move) / unit;
        if(!rangeKm) return -earthRadiusKm;
        n3.normalize(move, n3.transformMat3(move, move, inverse));
        return rangeKm - groundRadius(move, earth) * earthRadiusKm;
      }
      // Follow the drawn facets through a boosted or grazing pass. Skip open space on either end.
      let fromKm = altitudeAt(entry);
      for(let at = entry; at < exit && budget.seconds > 0;) {
        const next = Math.min(exit, at + Math.max(1, (fromKm - spaceAltitudeKm) * .5), at + speed * budget.seconds);
        if(next <= at) break;
        const toKm = altitudeAt(next);
        flyEarthSegment(budget, next - at, fromKm, toKm, speed);
        at = next;
        fromKm = toKm;
      }
      const allowed = Math.min(lengthKm, budget.km + budget.seconds * speed);
      n3.scale(delta, delta, allowed / lengthKm);
    }

    function updateView(duration) {
      const inputRate = keyboardSpeed * (fast ? 10 : 1);
      let movementTime = duration * inputRate;
      const step = Math.max(minimum, distance * .25) * movementTime;
      const planarStep = step * .5;
      const forward = Number(held.has("KeyW")) - Number(held.has("KeyS"));
      const sideways = Number(held.has("KeyD")) - Number(held.has("KeyA"));
      const vertical = Number(held.has("Space") || held.has("KeyQ")) - Number(held.has("KeyC") || held.has("KeyZ"));
      if(!surface && forward > 0) {
        const radius = landingBodyRadius();
        distance = n3.length(n3.subtract(toTarget, targetCenter(), position));
        if(radius && distance - planarStep <= radius * approachRadius) {
          if(distance > radius * approachRadius) {
            const inbound = distance - radius * approachRadius;
            n3.scaleAndAdd(position, position, toTarget, inbound / distance);
            movementTime *= 1 - inbound / planarStep;
            distance = radius * approachRadius;
          }
          enterApproach(radius);
        }
      }
      if(surface) updateSurface(movementTime, forward, sideways, vertical, inputRate);
      else {
        n3.scale(radial, front, planarStep * forward);
        n3.scaleAndAdd(radial, radial, right, planarStep * sideways);
        n3.scaleAndAdd(radial, radial, worldUp, step * vertical);
        if(earthRadius && (forward || sideways || vertical)) limitEarthFlight(radial, duration);
        n3.add(position, position, radial);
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
          if(Number.isFinite(next * duration)) timeScale = Math.min(2.5, Math.max(0, next < 1e-12 ? 0 : next));
        }
        timeRate.value = String(Math.min(2.5, Math.max(0, timeScale)));
      }
      return timeScale;
    }
    return {updateView, updateTimeScale, position, front,
      get target() { return target; },
      get surfaceActive() { return surface !== null; },
    };
  }

  function createPlanetReadouts(canvas, world, nodes, drawPanel) {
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
    // GPK rasterFontDefaults, indices 7 and 1. Each atlas band has 32 glyphs per row.
    const nameFont = {width: 8, height: 16, top: 0}, factFont = {width: 5, height: 12, top: 128};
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
    function makePanel(rows, face, orbitColor) {
      const {width: glyphWidth, height: glyphHeight, top} = face;
      const panel = document.createElement("canvas");
      panel.width = Math.max(...rows.map(row => row.length)) * glyphWidth + 12;
      panel.height = rows.length * glyphHeight + 8;
      const pixels = panel.getContext("2d");
      rows.forEach((row, y) => {
        for(let x = 0; x < row.length; ++x) {
          const code = row[x] === "°" ? 248 : row.charCodeAt(x);
          pixels.drawImage(font, code % 32 * glyphWidth, top + (code >> 5) * glyphHeight,
            glyphWidth, glyphHeight, 6 + x * glyphWidth, 4 + y * glyphHeight, glyphWidth, glyphHeight);
        }
      });
      if(orbitColor) {
        pixels.globalCompositeOperation = "source-in";
        // Match the orbit and link shader at the base of its brightness wave.
        const rgb = orbitColor.slice(0, 3).map(c => Math.round(255 * Math.min(1, c * orbitColorGain)));
        pixels.fillStyle = `rgb(${rgb.join(",")})`;
        pixels.fillRect(0, 0, panel.width, panel.height);
      }
      return panel;
    }

    const bodies = Array.from(world.Bodies.values(), body => {
      const node = world.Engine.GetRenderNode(body.Body);
      return {node, radius: nodes.BaseTransforms[node].NodeSize[0]};
    });
    const planets = [];
    const scorePanels = new Map(), gaugePanels = new Map(), scoreTint = document.createElement("canvas"), scorePixels = scoreTint.getContext("2d");
    font.onload = () => {
      for(const [name, body] of world.PlanetFacts) {
        const entities = world.Bodies.get(name);
        const node = world.Engine.GetRenderNode(entities.Body);
        const orbit = nodes.RenderNodes[world.Engine.GetRenderNode(entities.Orbit)];
        const orbitColor = orbit && world.Engine.Scene.Graphics.Skins.Elements[orbit.Skin].Material.Color.Diffuse;
        planets.push({node, radius: nodes.BaseTransforms[node].NodeSize[0],
          title: makePanel([name], nameFont, orbitColor),
          left: makePanel(makeRows(body, leftFields), factFont),
          right: makePanel(makeRows(body, rightFields), factFont)});
      }
    };
    font.src = "data:image/png;base64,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";

    return (view, projection, near, width, height, target, closeUp, heightOpacity, fleetLocations, facts) => {
      if(!facts) {
        if(overlay.width !== width || overlay.height !== height) {
          overlay.width = width;
          overlay.height = height;
        }
        context.clearRect(0, 0, width, height);
        galaxyDraw.drawCombatReadouts(context, canvas, font, nameFont, factFont, makePanel, scorePanels, gaugePanels, scoreTint, scorePixels,
          view, projection, near, width, height, fleetLocations, world.Fleet);
        return;
      }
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
        projected.push({planet, screenX, screenY, radius, depth, distance, hidden});
      }

      function draw(panel, x, y, depth = -Infinity, node = EID_INVALID) {
        drawPanel(panel, Math.round(x), Math.round(y), depth, context.globalAlpha, width, height);
      }
      let hovered = null;
      for(const entry of projected) {
        if(entry.hidden) continue;
        const hitRadius = Math.max(6, entry.radius);
        if(Math.hypot(mouseX - entry.screenX, mouseY - entry.screenY) <= hitRadius
          && (!hovered || entry.distance < hovered.distance)) hovered = entry;
      }
      projected.sort((a, b) => a.radius - b.radius);
      const factBounds = [];
      for(const {planet, screenX, screenY, radius, depth, distance} of projected) {
        const isHovered = planet === hovered?.planet;
        if(planet.node !== target && !isHovered) continue;
        // Fade both columns between 15 and 30 planet radii from the center.
        const distanceFade = Math.max(0, Math.min(1, (detailFarRadii - distance / planet.radius) / (detailFarRadii - detailNearRadii)));
        const opacity = isHovered ? 1 : distanceFade * distanceFade * (3 - 2 * distanceFade);
        if(opacity === 0) continue;
        context.globalAlpha = opacity;
        const gap = Math.max(radius, planet.title.width / 2) + 8;
        for(const panel of [planet.left, planet.right]) {
          const x = Math.round(panel === planet.left ? screenX - gap - panel.width : screenX + gap);
          const y = Math.round(screenY - panel.height / 2);
          draw(panel, x, y, depth, planet.node);
          factBounds.push({left: x, top: y, right: x + panel.width, bottom: y + panel.height});
        }
      }

      const horizontalHalfFov = Math.atan(1 / projection[0]);
      for(const {planet, screenX, screenY, radius, depth, hidden} of projected) {
        const yaw = Math.atan(Math.abs(2 * screenX / width - 1) / projection[0]);
        const selected = planet.node === target;
        const sideOpacity = .1 + .9 * (1 - yaw / horizontalHalfFov) ** 2;
        const fadedOpacity = hidden ? .1 : Math.max(.1, heightOpacity * sideOpacity);
        context.globalAlpha = selected ? 1 : 1 - closeUp * (1 - fadedOpacity);
        const title = planet.title;
        let x = Math.round(screenX - title.width / 2), y = Math.round(screenY - Math.max(5, radius) - 8 - title.height);
        x = Math.max(0, Math.min(x, width - title.width));
        y = Math.max(0, Math.min(y, height - title.height));
        const overlapsFacts = (cx, cy) => factBounds.some(r =>
          cx < r.right && cx + title.width > r.left && cy < r.bottom && cy + title.height > r.top);
        if(overlapsFacts(x, y)) {
          // A neighboring planet's facts may straddle this anchor. Find the nearest clear spot.
          const xs = [Math.max(0, Math.min(x, width - title.width))];
          const ys = [Math.max(0, Math.min(y, height - title.height))];
          for(const r of factBounds) {
            xs.push(r.left - title.width, r.right);
            ys.push(r.top - title.height, r.bottom);
          }
          const anchorX = x, anchorY = y;
          let bestArea = -1, bestDistance = Infinity;
          for(const cx of xs) for(const cy of ys) {
            if(overlapsFacts(cx, cy)) continue;
            const visibleWidth = Math.max(0, Math.min(width, cx + title.width) - Math.max(0, cx));
            const visibleHeight = Math.max(0, Math.min(height, cy + title.height) - Math.max(0, cy));
            const area = visibleWidth * visibleHeight, distance = (cx - anchorX) ** 2 + (cy - anchorY) ** 2;
            if(area > bestArea || (area === bestArea && distance < bestDistance)) {
              bestArea = area; bestDistance = distance; x = cx; y = cy;
            }
          }
        }
        draw(title, x, y, depth, planet.node);
      }
      context.globalAlpha = 1;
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
    const lightCapacity = Math.min(48, Math.floor((gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) - 11) / 2));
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
      uniform vec4 reactorLight; // view-space center and inverse portal radius
      uniform mat4 orbitModel;
      uniform highp float orbitDialHalfWidth;
      uniform ${orbitPrecision} float orbitBodyRadius;
      uniform ${orbitPrecision} vec2 orbitBodyPosition;
      uniform ${orbitPrecision} float orbitEccentricity;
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
          vec2 orbitFocus = vec2(orbitEccentricity * 0.5, 0.0);
          if(texCoord.y >= 2.0) {
            vec2 linkDirection = orbitBodyPosition - orbitFocus;
            vec2 linkNormal = normalize(vec2(-linkDirection.y, linkDirection.x));
            vertex.xz = mix(orbitFocus, orbitBodyPosition, texCoord.x)
              + linkNormal * (texCoord.y - 2.5) * 1.57079633 * orbitDialHalfWidth;
          } else {
            // Keep the outer edge on the orbit and make the band one body diameter wide.
            vertex.xz = normalize(vertex.xz) * (0.5 - texCoord.y * 2.0 * orbitBodyRadius);
            orbitBodyOffset = vertex.xz - orbitBodyPosition;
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
          vec2 orbitFocus = vec2(orbitEccentricity * 0.5, 0.0);
          vec2 linkCenter = mix(orbitFocus, orbitBodyPosition, texCoord.x);
          vec4 center = mvp * vec4(linkCenter.x, vertex.y, linkCenter.y, 1.0);
          vec4 focus = mvp * vec4(orbitFocus.x, vertex.y, orbitFocus.y, 1.0);
          vec4 body = mvp * vec4(orbitBodyPosition.x, vertex.y, orbitBodyPosition.y, 1.0);
          vec2 direction = (body.xy * focus.w - focus.xy * body.w) * linkViewport;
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
        hullToEye = effect == 1 || effect == 8 || effect == 10 || effect == ${energyEffect.core} || effect == ${energyEffect.halo}
          ? -(modelView * vec4(vertex, 1.0)).xyz / max(length(modelView[3].xyz), 1e-12)
          : vec3(0.0, 0.0, 1.0);
        hullOffset = effect == 1 ? (mat3(modelView) * vertex) / hullScale : vec3(0.0);
        if(effect == 10) hullOffset = (reactorLight.xyz - (modelView * vec4(vertex, 1.0)).xyz) * reactorLight.w;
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
      uniform vec3 reactorAxis; // view-space normal to the energy ring
      uniform vec4 boltState[3]; // bearing, two successive discharge seeds, fractional strike age
      const float sunlightIntensity = 2.0;
      uniform bool textured;
      uniform vec4 shotPosition[${lightCapacity}];
      uniform vec3 shotColor[${lightCapacity}];
      uniform vec3 orbitParameters; // diameter, link opacity, surface-tinted wave flag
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
        float orbitDiameter = orbitParameters.x;
        // SSiege psOrbit: world-space wave drives alpha, scaled UV wave drives RGB.
        ${orbitPrecision} float radialPhase = link ? uv.x * 31.41593 - time * 4.0 : (length(orbitPosition) * 1200.0) * orbitWaveFrequency + time * 10.0;
        float diffuseFactor = max(0.0, sin(radialPhase));
        ${orbitPrecision} float waveDiameter = orbitDiameter * orbitWaveFrequency;
        ${orbitPrecision} vec2 scaledUV = uv * waveDiameter;
        ${orbitPrecision} float uvPhase = link ? uv.x * 18.84956 - time * 2.0 : (distance(scaledUV, vec2(waveDiameter * 0.5))
          - time * (0.005 / waveDiameter)) * 3.14159 * 100.0;
        float randFactor = max(0.0, sin(uvPhase));
        vec3 base = clamp(color.rgb * ${orbitColorGain.toFixed(1)}, 0.0, 1.0);
        vec3 rgb = clamp(base * (1.0 + randFactor), 0.0, 1.0);
        if(orbitParameters.z > 0.0) {
          // Bring a little pale ice into the crest over Pluto's reddish terrain color.
          float wave = link ? smoothstep(0.12, 0.95, randFactor) : randFactor;
          rgb = mix(base, vec3(1.0), 0.30 * wave);
        }
        if(link) {
          float across = 1.0 - smoothstep(0.2, 0.5, abs(uv.y - 2.5));
          return vec4(rgb, min(.50, color.a * 1.6) * across * mix(0.65, 1.0, diffuseFactor) * orbitParameters.y);
        }
        float clearance = smoothstep(orbitBodyRadius, orbitBodyRadius * 1.6, length(orbitBodyOffset));
        float edge = 1.0 - abs(uv.y - 0.5) * 2.0;
        return vec4(rgb, min(.50, color.a * diffuseFactor * edge * clearance));
      }

      float boltNoise(float key) {
        return fract(103.17 * sin(key));
      }

      float boltPath(float t, float seed) {
        float knot = t * (5.0 + floor(8.0 * boltNoise(seed + 1.9)));
        float k = 2.39 * floor(knot) + seed;
        return mix(boltNoise(k), boltNoise(k + 2.39), fract(knot)) * 2.0 - 1.0;
      }

      float boltFork(float t, float side, float bend, float seed) {
        float along = t - (0.23 + 0.40 * boltNoise(seed + 3.1));
        float span = 0.16 + 0.28 * boltNoise(seed + 4.9);
        float slope = (0.45 + 0.55 * boltNoise(seed + 8.6)) * sign(boltNoise(seed + 5.2) - 0.5);
        float fork = abs(side - bend - along * slope);
        float extent = smoothstep(0.0, 0.035, along) * (1.0 - smoothstep(0.55 * span, span, along));
        return extent * (1.0 - smoothstep(0.004, 0.019, fork));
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
          vec4 state = boltState[i];
          vec2 axis = vec2(cos(state.x), sin(state.x));
          float t = dot(point, axis), side = dot(point, vec2(-axis.y, axis.x));
          if(t <= 0.0) continue;
          // Taper the jagged displacement to zero where the discharge meets the rim and core.
          float blend = smoothstep(0.0, 1.0, state.w);
          float bend = 0.88 * t * (1.0 - t) * mix(boltPath(t, state.y), boltPath(t, state.z), blend);
          float gap = abs(side - bend);
          float branch = mix(boltFork(t, side, bend, state.y), boltFork(t, side, bend, state.z), blend);
          float crest = 0.5 + 0.5 * cos(12.0 * t - 6.2831853 * state.w + state.x);
          float pulse = 0.74 + 0.26 * crest * crest;
          filament = max(filament, pulse * max(1.0 - smoothstep(0.009, 0.029, gap), branch));
          glow = max(glow, pulse * (1.0 - smoothstep(0.012, 0.079, gap)));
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
          vec3 n = normalize(viewNormal), eye = normalize(hullToEye);
          vec3 reflected = reflect(-eye, n);
          float incidence = max(0.0, dot(n, sunDirection));
          float sunGlint = max(0.0, dot(reflected, sunDirection));
          float value = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));
          vec3 steel = mix(vec3(0.14, 0.15, 0.16), vec3(0.32, 0.34, 0.35), value);
          float edge = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 3.0);
          float distance2 = dot(hullOffset, hullOffset);
          vec3 toCore = hullOffset * inversesqrt(max(0.0001, distance2));
          float coreFill = max(0.0, dot(n, toCore)) / (1.0 + distance2);
          float coreGlint = max(0.0, dot(reflected, toCore));
          vec3 metal = steel * (0.29 + 0.51 * incidence) + vec3(0.20, 0.22, 0.24) * edge;
          metal += vec3(1.0) * smoothstep(0.0, 0.22, incidence) * (0.5 * pow(sunGlint, 9.0) + 2.4 * pow(sunGlint, 78.0));
          metal += vec3(0.68, 0.91, 1.0) * coreFill * (0.12 + 0.65 * pow(coreGlint, 6.0) + 4.0 * pow(coreGlint, 36.0));
          // Where the reflection ray crosses the actual ring, give the rim a polished highlight.
          float slope = dot(reflected, reactorAxis);
          if(distance2 > 0.0 && abs(slope) > 0.001) {
            float t = dot(hullOffset, reactorAxis) / slope;
            if(t > 0.0) {
              float r = length(reflected * t - hullOffset);
              float rim = 1.0 - smoothstep(0.025, 0.14, abs(r - 1.0));
              metal += vec3(0.55, 0.84, 0.94) * rim / (1.0 + 0.3 * t * t);
            }
          }
          gl_FragColor = vec4(metal, color.a);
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
    const activeShotLights = [];
    const debrisLightColors = [[1, 0xAF / 255, 0x80 / 255], [1, 0x80 / 255, 0x40 / 255],
      [1, 0x80 / 255, 0x20 / 255], [1, 0, 0]];
    const orbitModelLocation = gl.getUniformLocation(program, "orbitModel");
    const orbitParametersLocation = gl.getUniformLocation(program, "orbitParameters");
    const orbitWaveFrequencyLocation = gl.getUniformLocation(program, "orbitWaveFrequency");
    const orbitDialHalfWidthLocation = gl.getUniformLocation(program, "orbitDialHalfWidth");
    const orbitBodyRadiusLocation = gl.getUniformLocation(program, "orbitBodyRadius");
    const orbitBodyPositionLocation = gl.getUniformLocation(program, "orbitBodyPosition");
    const orbitEccentricityLocation = gl.getUniformLocation(program, "orbitEccentricity");
    const modelViewLocation = gl.getUniformLocation(program, "modelView");
    const hullScaleLocation = gl.getUniformLocation(program, "hullScale");
    const exhaustScaleLocation = gl.getUniformLocation(program, "exhaustScale");
    const effectLocation = gl.getUniformLocation(program, "effect");
    const timeLocation = gl.getUniformLocation(program, "time");
    const cannonballPulseLocation = gl.getUniformLocation(program, "cannonballPulse");
    const reactorPhaseLocation = gl.getUniformLocation(program, "reactorPhase");
    const reactorLightLocation = gl.getUniformLocation(program, "reactorLight");
    const reactorAxisLocation = gl.getUniformLocation(program, "reactorAxis");
    const boltStateLocation = gl.getUniformLocation(program, "boltState[0]");
    const colorLocation = gl.getUniformLocation(program, "color");
    const texturedLocation = gl.getUniformLocation(program, "textured");
    const exhaustByModule = new Map();
    const exhaustJets = new Map();
    const jetLength = 1.6 * ssiegeShip.gripHeight, jetRadius = 0.7 * ssiegeShip.gripMin;
    const gripJet = {offset: -ssiegeShip.gripHeight / 2, length: jetLength, radius: jetRadius, extent: jetLength + jetRadius};
    for(const chase of world.Fleet.Chases) for(const player of chase.Players)
      for(const part of player.Parts) for(const grip of part.Grips)
        exhaustJets.set(engine.GetRenderNode(grip), {...gripJet, part});
    const fleetMeshRadii = new Map();
    const fleetNodeRadii = new Float64Array(nodes.size());
    for(const {RenderNode: id, Parent} of engine.Entities.Entities) {
      if(!world.FleetNodes.has(id)) continue;
      const index = nodes.RenderNodes[id].Mesh;
      const mesh = graphics.Meshes.Elements[index];
      if(mesh.Desc.Type === "Point") {
        exhaustByModule.set(engine.GetRenderNode(Parent), id);
        const size = nodes.BaseTransforms[id].Model[5];
        exhaustJets.set(id, {offset: nozzleY * size, length: 1.75 * size, radius: 0.24 * size, extent: 2 * size});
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
    const shipReactors = world.Fleet.Chases.map(chase => {
      const body = chase.Players[0].BodyNodes;
      const core = body.find(id => energyCores.has(id)), disc = body.find(id => portalDiscs.has(id));
      return {core, disc, radius: fleetMeshRadii.get(nodes.RenderNodes[disc].Mesh)};
    });
    const reactorView = new Float64Array(16), discView = new Float64Array(16);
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
    // Host planets instance the same chase geometry, but each visible portal has its own discharges.
    const boltState = new Float32Array(12);
    for(const location of world.FleetLocations) {
      location.PortalBolts = new Map();
      for(const id of portalDiscs) if(location.IncludesNode(id))
        location.PortalBolts.set(id, Array.from({length: 3}, () => ({
          bearing: skyRandom() * turn, drift: (skyRandom() - 0.5) * 0.9,
          rate: 3.1 + 4.6 * skyRandom(), offset: 80 * skyRandom(), salt: 49 * skyRandom(),
        })));
    }
    function uploadPortalBolts(location, id, seconds) {
      location.PortalBolts.get(id).forEach(({bearing, drift, rate, offset, salt}, i) => {
        const clock = seconds * rate + offset, strike = Math.floor(clock);
        const slot = 4 * i;
        boltState[slot] = (bearing + seconds * drift + 0.20 * Math.sin(seconds * rate * 0.37 + offset)) % turn;
        boltState[slot + 1] = salt + strike % 251;
        boltState[slot + 2] = salt + (strike + 1) % 251;
        boltState[slot + 3] = clock - strike;
      });
      gl.uniform4fv(boltStateLocation, boltState);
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
        float radius = nozzle.w * projection[1].y * viewport.y * 0.5;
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
    const exhaustData = new Float32Array(exhaustJets.size * world.FleetLocations.length * 7);
    const exhaustView = new Float64Array(16), moduleView = new Float64Array(16);
    gl.bindBuffer(gl.ARRAY_BUFFER, exhaustBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, exhaustData.byteLength, gl.DYNAMIC_DRAW);

    function drawFleetExhaust(locations, near, pixelDiameterScale) {
      let cursor = 0;
      for(const location of locations) {
        m4.multiply(exhaustView, view, location.Model);
        for(const [id, jet] of exhaustJets) {
          if(nodes.Flags[id].NoDraw || (jet.part && !jet.part.Thrusting) || !location.IncludesNode(id)) continue;
          m4.multiply(moduleView, exhaustView, nodes.Transforms[id].Model);
          // The bright end sits at the nozzle. The exhaust extends along local -Y.
          const dx = moduleView[4], dy = moduleView[5], dz = moduleView[6];
          const vx = moduleView[12] + jet.offset * dx, vy = moduleView[13] + jet.offset * dy, vz = moduleView[14] + jet.offset * dz;
          const extent = jet.extent * location.Scale;
          const depth = -vz;
          if(vx * vx + vy * vy + vz * vz > (location.LightDrawRange + extent) ** 2
            || depth + extent < near || depth - extent > lightFarPlane
            || Math.abs(vx) * projection[0] > depth + extent * (1 + projection[0])
            || Math.abs(vy) * projection[5] > depth + extent * (1 + projection[5])
            || extent * pixelDiameterScale < depth - extent) continue;
          exhaustData[cursor++] = vx;
          exhaustData[cursor++] = vy;
          exhaustData[cursor++] = vz;
          exhaustData[cursor++] = jet.radius * location.Scale;
          exhaustData[cursor++] = jet.length * dx;
          exhaustData[cursor++] = jet.length * dy;
          exhaustData[cursor++] = jet.length * dz;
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
          float rim = smoothstep(0.96, 1.015, radius) * (1.0 - smoothstep(1.015, ${atmosphereRadius}, radius));
          float shellDepth = sqrt(max(0.0, ${atmosphereRadius} * ${atmosphereRadius} - radius * radius));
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
        gl.uniform2f(haloUniforms.radii, limbRadius, solar ? 3.5 : atmosphereRadius);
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
      attribute float particleIndex;
      uniform mat4 localView, projection;
      uniform float prebrightness;
      varying mediump vec3 finalColor;
      void main() {
        gl_Position = projection * localView * vec4(particle.xyz, 1.0);
        vec3 color = particleIndex < 0.5 ? vec3(1.0, 0.686, 0.502)
          : particleIndex < 1.5 ? vec3(1.0, 0.502, 0.251)
          : particleIndex < 2.5 ? vec3(1.0, 0.502, 0.125) : vec3(1.0, 0.0, 0.0);
        finalColor = color * particle.w;
        finalColor.g = max(0.0, finalColor.g - (1.0 - min(1.0, particle.w * prebrightness * particleIndex * 2.0)));
        finalColor.b = max(0.0, finalColor.b - (1.0 - min(1.0, particle.w * prebrightness * particleIndex)));
        gl_PointSize = 4.0;
      }`));
    gl.attachShader(debrisProgram, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 finalColor;
      void main() {
        vec2 position = 4.0 * (gl_PointCoord - 0.5);
        float distanceSquared = dot(position, position);
        if(distanceSquared > 2.25) discard;
        gl_FragColor = vec4(finalColor * (1.0 - distanceSquared / 2.25), 1.0);
      }`));
    const debrisAttribute = locations[0], debrisIndexAttribute = locations[1];
    gl.bindAttribLocation(debrisProgram, debrisAttribute, "particle");
    gl.bindAttribLocation(debrisProgram, debrisIndexAttribute, "particleIndex");
    gl.linkProgram(debrisProgram);
    if(!gl.getProgramParameter(debrisProgram, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(debrisProgram));
    const debrisUniforms = Object.fromEntries(["localView", "projection", "prebrightness"]
      .map(name => [name, gl.getUniformLocation(debrisProgram, name)]));
    const debrisBuffer = gl.createBuffer(), debrisView = new Float64Array(16);
    function drawDebris(chases, visibleFleets) {
      gl.useProgram(debrisProgram);
      gl.uniformMatrix4fv(debrisUniforms.projection, false, lightProjection);
      gl.bindBuffer(gl.ARRAY_BUFFER, debrisBuffer);
      gl.vertexAttribPointer(debrisAttribute, 4, gl.FLOAT, false, 20, 0);
      gl.vertexAttribPointer(debrisIndexAttribute, 1, gl.FLOAT, false, 20, 16);
      gl.blendFunc(gl.ONE, gl.ONE);
      chases.forEach((chase, chaseIndex) => {
        const particles = chase.Debris.Particles;
        if(!particles.length) return;
        const data = new Float32Array(particles.length * 5);
        particles.forEach((particle, index) => {
          data.set(particle.Position, index * 5);
          data[index * 5 + 3] = particle.Brightness;
          data[index * 5 + 4] = index % 4;
        });
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
        gl.uniform1f(debrisUniforms.prebrightness, 2.5 / particles.length);
        for(const location of visibleFleets) {
          if(location.Chase !== chaseIndex) continue;
          m4.multiply(debrisView, view, location.Model);
          gl.uniformMatrix4fv(debrisUniforms.localView, false, debrisView);
          gl.drawArrays(gl.POINTS, 0, particles.length);
        }
      });
      gl.useProgram(program);
    }

    const panelProgram = gl.createProgram();
    gl.attachShader(panelProgram, shader(gl.VERTEX_SHADER, `
      attribute vec2 corner;
      uniform vec4 rectangle;
      uniform vec2 viewport;
      uniform float clipDepth;
      varying vec2 panelUV;
      void main() {
        vec2 pixel = rectangle.xy + corner * rectangle.zw;
        gl_Position = vec4(2.0 * pixel.x / viewport.x - 1.0,
          1.0 - 2.0 * pixel.y / viewport.y, clipDepth, 1.0);
        panelUV = corner;
      }
    `));
    gl.attachShader(panelProgram, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform sampler2D panelTexture;
      uniform float opacity;
      varying vec2 panelUV;
      void main() {
        vec4 sampleColor = texture2D(panelTexture, panelUV);
        if(sampleColor.a <= 0.0) discard;
        gl_FragColor = vec4(sampleColor.rgb, sampleColor.a * opacity);
      }
    `));
    const panelAttribute = locations[0];
    gl.bindAttribLocation(panelProgram, panelAttribute, "corner");
    gl.linkProgram(panelProgram);
    if(!gl.getProgramParameter(panelProgram, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(panelProgram));
    const panelRectangle = gl.getUniformLocation(panelProgram, "rectangle");
    const panelViewport = gl.getUniformLocation(panelProgram, "viewport");
    const panelDepth = gl.getUniformLocation(panelProgram, "clipDepth");
    const panelOpacity = gl.getUniformLocation(panelProgram, "opacity");
    const panelTexture = gl.getUniformLocation(panelProgram, "panelTexture");
    const panelBuffer = gl.createBuffer(), panelTextures = new Map();
    gl.bindBuffer(gl.ARRAY_BUFFER, panelBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    function drawPanel(panel, x, y, depth, opacity, width, height) {
      let texture = panelTextures.get(panel);
      if(!texture) {
        texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, panel);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        panelTextures.set(panel, texture);
      }
      gl.useProgram(panelProgram);
      gl.bindBuffer(gl.ARRAY_BUFFER, panelBuffer);
      gl.vertexAttribPointer(panelAttribute, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(panelTexture, 0);
      gl.uniform4f(panelRectangle, x, y, panel.width, panel.height);
      gl.uniform2f(panelViewport, width, height);
      gl.uniform1f(panelDepth, (-projection[10] * depth + projection[14]) / depth);
      gl.uniform1f(panelOpacity, opacity);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    const camera = createCameraControls(canvas, world, view);
    const drawPlanetReadouts = createPlanetReadouts(canvas, world, nodes, drawPanel);
    let fieldOfView, aspect, nearPlane, solidDepthMax;
    let elapsed = 0, simulationSeconds = 0, dischargeSeconds = 0;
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
      const pixelRatio = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
      const height = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));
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
      const simulationDelta = galaxyExplosion.advanceDeathClock(world.Fleet.DeathClock, realSeconds, timeScale);
      if(timeScale > 0) dischargeSeconds += Math.max(simulationDelta, realSeconds * 0.5);
      const nextSimulationSeconds = simulationSeconds + simulationDelta;
      const elapsedSimulationSeconds = nextSimulationSeconds - simulationSeconds;
      if(firstFrame || nextSimulationSeconds !== simulationSeconds) {
        simulationSeconds = nextSimulationSeconds;
        world.UpdateCelestial(simulationSeconds);
        engine.Integrator.Integrate(simulationDelta / 60);
        galaxyShip.updateFleet(engine, world.Fleet, simulationSeconds, simulationDelta, realSeconds);
        galaxyShip.alignPlayerGrips(engine, world.Fleet, simulationDelta);
        engine.UpdateTransforms();
      }
      activeShotLights.length = 0;
      world.Fleet.Chases.forEach((chase, chaseIndex) => {
        chase.Combatants.forEach(ship => {
          activeShotLights.push({Chase: chaseIndex, Position: ship.Position,
            Color: ship.Team ? [0x88 / 255, 0x88 / 255, 1] : [1, 0x88 / 255, 1], Intensity: 1});
          ship.Parts.forEach(part => part.Shots.forEach(shot => {
            shot.Flash = Math.max(0, shot.Flash - elapsedSimulationSeconds / .12);
            if(!nodes.Flags[shot.Node].NoDraw)
              activeShotLights.push({Chase: chaseIndex, Position: shot.Position, Color: shot.LightColor, Intensity: 1});
          }));
        });
        chase.Debris.Particles.forEach((particle, index) => activeShotLights.push({Chase: chaseIndex,
          Position: particle.Position, Color: debrisLightColors[index % debrisLightColors.length], Intensity: particle.Brightness}));
      });


      const near = camera.updateView(duration);
      const focus = camera.target;
      let closeUp = 0, heightOpacity = 1;
      if(focus !== null && focus !== sunNode) {
        const body = nodes.Transforms[focus].Model, radius = nodes.BaseTransforms[focus].NodeSize[0];
        const dx = body[12] - camera.position[0], dy = body[13] - camera.position[1], dz = body[14] - camera.position[2];
        const range = Math.hypot(dx, dy, dz);
        if(range > 0 && range < 10 * radius) {
          const cosine = (dx * camera.front[0] + dy * camera.front[1] + dz * camera.front[2]) / range;
          // Ease into a close-up over 10 to 8 body radii and 15 to 10 degrees off-axis.
          const outerCos = Math.cos(15 * radians), innerCos = Math.cos(10 * radians);
          const alignment = smoothUnit((cosine - outerCos) / (innerCos - outerCos));
          closeUp = smoothUnit((10 - range / radius) / 2) * alignment;
          heightOpacity = .1 + .9 * smoothUnit(Math.min(Math.abs(camera.position[1]), Math.abs(dy)) / (8 * radius));
        }
      }
      const linkOpacity = camera.surfaceActive ? .1 : 1 - closeUp * (1 - heightOpacity);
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
        if(native && nativeEffect === 10) {
          const reactor = fleetLocation.ReactorLights[world.ChaseByNode[id]];
          gl.uniform4fv(reactorLightLocation, reactor.Light);
          gl.uniform3fv(reactorAxisLocation, reactor.Axis);
        }
        if(nativeEffect === energyEffect.portal) uploadPortalBolts(fleetLocation, id, dischargeSeconds);
        gl.uniform1i(effectLocation, native ? nativeEffect : mesh.Desc.Type === "Orbit" ? 7 : metal ? 1 : sparks ? 2 : mesh.Desc.Type === "ShotTrail" ? 3 : cannonball ? 8 : guidedShot ? 9 : id === cloudNode ? 5 : id === sunNode ? 6 : bodyNodes.has(id) ? 4 : 0);
        if(mesh.Desc.Type === "Orbit") {
          uniformMatrix.set(model);
          gl.uniformMatrix4fv(orbitModelLocation, false, uniformMatrix);
          const base = nodes.BaseTransforms[id];
          gl.uniform3f(orbitParametersLocation, base.NodeSize[0], linkOpacity, base.OrbitSurfaceTintWave);
          gl.uniform1f(orbitWaveFrequencyLocation, base.OrbitWaveFrequency);
          gl.uniform1f(orbitDialHalfWidthLocation, base.OrbitDialHalfWidth);
          gl.uniform1f(orbitBodyRadiusLocation, base.OrbitBodyRadius);
          gl.uniform2fv(orbitBodyPositionLocation, base.OrbitBodyPosition);
          gl.uniform1f(orbitEccentricityLocation, base.OrbitEccentricity);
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
          const jet = exhaustJets.get(id);
          const jetBound = jet ? Math.abs(jet.offset) + jet.extent : 0;
          if(transparent || portalDiscs.has(id) || jet) largestLightRadius = Math.max(largestLightRadius, radius, jetBound);
          if(energyCores.has(id)) largestLightRadius = Math.max(largestLightRadius, radius * coreHaloScale);
          localFleetRadius = Math.max(localFleetRadius, Math.hypot(transform[12], transform[13], transform[14]) + Math.max(radius, jetBound));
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
        location.ReactorLights ??= shipReactors.map(() => ({Light: new Float32Array(4), Axis: new Float32Array(3)}));
        m4.multiply(reactorView, view, location.Model);
        shipReactors.forEach(({core, disc, radius}, i) => {
          const {Light: light, Axis: axis} = location.ReactorLights[i];
          m4.multiply(discView, reactorView, nodes.Transforms[disc].Model);
          n3.normalize(axis, discView.subarray(4, 7));
          n3.transformMat4(light, nodes.Transforms[core].Model.subarray(12, 15), reactorView);
          light[3] = nodes.Flags[core].NoDraw ? 0 : 1 / (radius * location.Scale);
        });
        location.ShotLights = activeShotLights.filter(light => light.Chase === location.Chase);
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
      drawPlanetReadouts(view, projection, near, width, height, focus, closeUp, heightOpacity, visibleFleets, true);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.useProgram(program);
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
      drawDebris(world.Fleet.Chases, visibleFleets);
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
      drawPlanetReadouts(view, projection, near, width, height, focus, closeUp, heightOpacity, visibleFleets, false);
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
