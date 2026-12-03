"use strict";

const solarSystem = (() => {
  const {n3, quat, m4} = llcMath;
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

  function orbitRing() {
    const ring = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    const slices = 32, stride = slices + 1;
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
    return ring;
  }

  function setup(definition) {
    const engine = new SEngine(), scene = engine.Scene, graphics = scene.Graphics;
    const entries = Object.entries(definition);
    const furthest = Math.max(...entries.map(([, body]) => body.distance_from_sun || 0));
    const distanceScale = 10 / furthest;
    const moonScale = 25;
    const bodies = new Map();
    const sphereNode = scene.CreateRenderNode(sphere(), "Sphere", true);
    const orbitNode = scene.CreateRenderNode(orbitRing(), "Orbit", true);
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

    let clouds = EID_INVALID;
    for(const [name, body] of entries) {
      const orbit = engine.CreateEntity(name + " orbit");
      const center = engine.CreateEntity(name + " center");
      const entity = engine.CreateEntity(name);
      engine.SetParent(center, orbit);
      engine.SetParent(entity, center);
      const moon = body.type === "moon";
      const star = body.type === "star";
      // Match LLC's mesh scales on this unit-radius sphere.
      const radius = star ? .00625 * .5 : body.diameter * distanceScale * .0001 * (moon ? moonScale * .05 : 1) * .5;
      const distance = body.parent ? body.distance_from_sun * distanceScale * (moon ? moonScale : 1) : 0;
      const inclination = (body.orbital_inclination || 0) * radians;
      const tilt = (body.obliquity_to_orbit || 0) * radians;
      const inclinationQuat = quat.setAxisAngle(quat.create(), [1, 0, 0], inclination);
      // Match LLC initOrbiterOrbit/initOrbiterBody.
      const axialOrientation = quat.setAxisAngle(quat.create(), [1, 0, 0], tilt);
      engine.SetOrientation(orbit, inclinationQuat);
      engine.SetPosition(center, [distance, 0, 0]);
      engine.SetOrientation(entity, axialOrientation);
      if(body.orbital_period)
        engine.SetRotation(orbit, n3.transformQuat(n3.create(), [0, -turn / body.orbital_period, 0], inclinationQuat));
      if(body.rotation_period)
        engine.SetRotation(entity, n3.transformQuat(n3.create(), [0, -turn * 23.9 / body.rotation_period, 0], axialOrientation));
      if(distance)
        attach(orbit, orbitNode, name + " orbit", distance * 2.002, [...(diffuse.get(name) || [.72, .77, .83, 1]).slice(0, 3), .125]);
      const image = body.image_color || (name === "Io" || name === "Ganymede" ? null : name.toLowerCase() + "_color.png");
      attach(entity, sphereNode, name, radius, diffuse.get(name) || [.72, .77, .83, 1], image);
      if(body.image_light) attachSecondaryTexture(entity, body.image_light);
      if(body.image_cloud_color && body.image_cloud_alpha) {
        clouds = engine.CreateEntity(name + " clouds");
        engine.SetParent(clouds, entity);
        engine.SetRotation(clouds, [0, 1, .5]);
        attach(clouds, sphereNode, name + " clouds", radius * 1.01, [1, 1, 1, 1], body.image_cloud_color);
        attachSecondaryTexture(clouds, body.image_cloud_alpha);
      }
      bodies.set(name, {Orbit: orbit, Center: center, Body: entity, Type: body.type});
    }
    for(const [name, body] of entries) {
      if(!body.parent) continue;
      const parent = bodies.get(body.parent);
      if(!parent) throw new Error("Unknown parent: " + body.parent);
      engine.SetParent(bodies.get(name).Orbit, parent.Center);
    }
    const fleet = galaxyShip.createFleet(engine);
    engine.UpdateTransforms();
    return {Engine: engine, Bodies: bodies, Fleet: fleet, Clouds: clouds};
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
    canvas.after(panel);

    const overviewFront = n3.normalize(n3.create(), [.45, -.05, .125]);
    const front = n3.copy(n3.create(), overviewFront), right = n3.create(), up = n3.create();
    const position = n3.scale(n3.create(), front, -20), origin = n3.create(), toTarget = n3.create();
    const worldUp = [0, 1, 0];
    const distances = new Map();
    const movementKeys = new Set(["KeyW", "KeyS", "KeyA", "KeyD", "Space", "KeyQ", "KeyC", "KeyZ"]);
    const held = new Set();
    let tracking = true, fast = false, selectedPlanet = planets[0];
    function updateMode() {
      mode.textContent = tracking ? "Orbit" : "Free";
      mode.setAttribute("aria-pressed", String(tracking));
    }
    function toggleMode() {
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
      distances.set(select.dataset.target || "", distance);
      select.value = name;
      select.dataset.target = name;
      target = targets.get(name);
      if(planets.includes(name)) selectedPlanet = name;
      const radius = target === null ? 0 : nodes.BaseTransforms[target].NodeSize[0];
      minimum = Math.max(.001, radius * 2.2);
      distance = distances.get(name) ?? (target === null ? 20 : Math.max(.01, radius * 6));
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
      fast = event.shiftKey;
    });
    window.addEventListener("blur", () => {
      held.clear();
      fast = false;
    });

    return function updateView(duration) {
      const step = Math.max(minimum, distance * .25) * duration * (fast ? 10 : 1);
      const forward = Number(held.has("KeyW")) - Number(held.has("KeyS"));
      const sideways = Number(held.has("KeyD")) - Number(held.has("KeyA"));
      const vertical = Number(held.has("Space") || held.has("KeyQ")) - Number(held.has("KeyC") || held.has("KeyZ"));
      n3.scaleAndAdd(position, position, front, step * forward);
      n3.scaleAndAdd(position, position, right, step * sideways);
      n3.scaleAndAdd(position, position, worldUp, step * vertical);
      n3.subtract(toTarget, targetCenter(), position);
      distance = n3.length(toTarget);
      if(tracking && distance > 1e-6) n3.scale(front, toTarget, 1 / distance);
      n3.normalize(right, n3.cross(right, Math.abs(front[1]) < .98 ? worldUp : [1, 0, 0], front));
      n3.cross(up, front, right);
      view.set([
        right[0], up[0], -front[0], 0,
        right[1], up[1], -front[1], 0,
        right[2], up[2], -front[2], 0,
        -n3.dot(position, right), -n3.dot(position, up), n3.dot(position, front), 1,
      ]);
      return Math.max(.0001, Math.min(.1, distance * .005));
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
    const lightRange = 10 * galaxyShip.moduleScale;
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, `
      attribute vec3 position, normal;
      attribute vec2 texCoord;
      uniform mat4 modelView;
      uniform mat4 orbitModel;
      uniform mediump int effect;
      uniform mediump float time;
      varying mediump vec3 viewNormal;
      varying mediump vec3 hullOffset;
      varying mediump float life;
      uniform mat4 mvp;
      varying vec3 surfaceNormal;
      varying mediump vec3 orbitPosition;
      varying vec2 uv;
      void main() {
        vec3 vertex = position;
        life = fract(time * (0.7 + texCoord.y * 0.6) + texCoord.x);
        if(effect == 2) {
          vertex.xz *= 1.0 + life * 3.5;
          vertex.y -= life * (2.5 + texCoord.y);
        }
        gl_Position = mvp * vec4(vertex, 1.0);
        gl_PointSize = clamp((22.0 - 10.0 * life) / max(1.0, gl_Position.w), 1.4, 5.4);
        viewNormal = normalize(mat3(modelView) * normal);
        hullOffset = mat3(modelView) * vertex;
        surfaceNormal = normal;
        orbitPosition = effect == 7 ? (orbitModel * vec4(vertex, 1.0)).xyz : vec3(0.0);
        uv = texCoord;
      }
    `));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform vec4 color;
      uniform sampler2D albedo;
      uniform sampler2D secondary;
      uniform bool secondaryReady;
      uniform vec3 sunDirection;
      uniform bool textured;
      uniform vec4 shotPosition[${lightCapacity}];
      uniform vec3 shotColor[${lightCapacity}];
      uniform vec3 pilotGlow;
      uniform float orbitDiameter;
      uniform mediump float time;
      uniform mediump int effect;
      varying mediump vec3 viewNormal;
      varying mediump vec3 hullOffset;
      varying mediump float life;
      varying vec3 surfaceNormal;
      varying mediump vec3 orbitPosition;
      varying vec2 uv;
      vec3 shadeHull(vec3 texel, vec3 normal) {
        vec3 illumination = vec3(0.0);
        float count = 0.0, inRange = 0.0;
        for(int i = 0; i < ${lightCapacity}; ++i) {
          float inverseRangeSquared = shotPosition[i].w;
          if(inverseRangeSquared == 0.0) break;
          count += 1.0;
          vec3 delta = shotPosition[i].xyz - hullOffset;
          float attenuation = 1.0 - dot(delta, delta) * inverseRangeSquared;
          if(attenuation < 0.0) continue;
          inRange += 1.0;
          if(dot(delta, normal) > 0.0) illumination += texel * shotColor[i] * attenuation;
        }
        illumination += texel * (0.1 * inRange / max(1.0, count));
        vec3 light = sunDirection;
        return clamp(texel * (0.2 + max(0.0, dot(normal, light))) + clamp(illumination, 0.0, 1.0), 0.0, 1.0);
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
        float markDistance = abs(fract(uv.x * 4.0 + 0.5) - 0.5);
        bool mark = markDistance < 0.001;
        float wave = max(0.0, sin(length(orbitPosition) * 1200.0 + time * 10.0));
        vec2 scaledUV = uv * orbitDiameter;
        float phase = distance(scaledUV, vec2(orbitDiameter * 0.5)) - time * (0.005 / orbitDiameter);
        float grain = max(0.0, sin(phase * 314.159));
        vec3 rgb = color.rgb * 2.0;
        float alpha = color.a * wave * (1.0 - abs(uv.y - 0.5) * 2.0);
        if(mark) {
          rgb += color.brg * wave * 2.0 + color.gbr * grain;
          alpha = max(color.a * wave * 4.0, 0.25);
        }
        return vec4(clamp(clamp(rgb, 0.0, 1.0) * (1.0 + grain), 0.0, 1.0), min(1.0, alpha));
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
          gl_FragColor = vec4(shadeHull(texture2D(albedo, uv).rgb, normalize(viewNormal)), 1.0);
          return;
        }
        if(effect == 7) {
          gl_FragColor = shadeOrbit();
          return;
        }
        if(effect >= 4) {
          vec3 day = textured ? texture2D(albedo, uv).rgb : color.rgb;
          if(effect == 6) {
            gl_FragColor = vec4(day, 1.0);
            return;
          }
          float incidence = dot(normalize(viewNormal), sunDirection);
          float illumination = max(0.025, incidence);
          vec3 extra = texture2D(secondary, uv).rgb;
          if(effect == 5) {
            float opacity = textured && secondaryReady ? 1.0 - extra.r : 0.0;
            gl_FragColor = vec4(day * illumination, opacity);
          }
          else {
            float night = 1.0 - smoothstep(-0.1, 0.05, incidence);
            gl_FragColor = vec4(day * illumination + (secondaryReady ? extra * night : vec3(0.0)), 1.0);
          }
          return;
        }
        float shade = 0.65 + 0.35 * max(0.0, dot(normalize(surfaceNormal), vec3(0.3, 0.7, -0.6)));
        gl_FragColor = textured ? vec4(texture2D(albedo, uv).rgb * mix(vec3(1.0), color.rgb, 0.25) * shade + pilotGlow, 1.0) : color;
      }
    `));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const locations = ["position", "normal", "texCoord"].map(name => gl.getAttribLocation(program, name));
    const mvpLocation = gl.getUniformLocation(program, "mvp");
    const secondaryReadyLocation = gl.getUniformLocation(program, "secondaryReady");
    const sunDirectionLocation = gl.getUniformLocation(program, "sunDirection");
    gl.uniform1i(gl.getUniformLocation(program, "secondary"), 1);
    const bodyNodes = new Set([...world.Bodies.values()].map(body => world.Engine.GetRenderNode(body.Body)));
    const sunNode = world.Engine.GetRenderNode(world.Bodies.get("Sun").Body);
    const cloudNode = world.Clouds === EID_INVALID ? EID_INVALID : world.Engine.GetRenderNode(world.Clouds);
    const shotPositionLocation = gl.getUniformLocation(program, "shotPosition[0]");
    const shotColorLocation = gl.getUniformLocation(program, "shotColor[0]");
    const nearbyPositions = new Float32Array(lightCapacity * 4), nearbyColors = new Float32Array(lightCapacity * 3);
    const shotLights = [
      ...world.Fleet.Ships.map((entity, i) => ({Entity: entity, Color: i === 0 ? [1, .533, 1] : [.533, .533, 1]})),
      ...world.Fleet.Traffic.map(ship => ({Entity: ship.Entity, Color: [.533, .533, 1]})),
      ...world.Fleet.PursuerShots.flatMap(shot => [
        ...shot.Rays.map(ray => ({Node: ray.Node, Position: ray.Position, Color: [1, .1, 0]})),
        ...shot.Bullets.map(bullet => ({Node: bullet.Node, Position: bullet.Position, Color: [.5, .5, .5]})),
      ]),
      ...world.Fleet.EscapeShots.flatMap(weapon =>
        weapon.Shots.map(shot => ({Node: shot.Node, Color: [1, 1, 1]}))),
    ];
    const orbitModelLocation = gl.getUniformLocation(program, "orbitModel");
    const orbitDiameterLocation = gl.getUniformLocation(program, "orbitDiameter");
    const modelViewLocation = gl.getUniformLocation(program, "modelView");
    const effectLocation = gl.getUniformLocation(program, "effect");
    const timeLocation = gl.getUniformLocation(program, "time");
    const colorLocation = gl.getUniformLocation(program, "color");
    const texturedLocation = gl.getUniformLocation(program, "textured");
    const pilotGlowLocation = gl.getUniformLocation(program, "pilotGlow");
    const {Engine: engine} = world;
    const {Graphics: graphics, RenderNodes: nodes} = engine.Scene;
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
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, surface.Data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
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
      gl.uniformMatrix4fv(skyView, false, view);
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
      gl.drawArrays(gl.POINTS, 0, sky.length / 4);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(program);
    }

    const projection = m4.create(), view = m4.create(), model = m4.create(), mvp = m4.create();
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
      gl.uniformMatrix4fv(haloUniforms.projection, false, projection);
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
        if(-vz <= radius) continue;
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

    const updateView = createCameraControls(canvas, world, view);
    let fieldOfView, aspect, nearPlane;
    let elapsed = 0;
    gl.clearColor(0, 0, 0, 1);
    gl.enable(gl.DEPTH_TEST);
    for(const location of locations) gl.enableVertexAttribArray(location);
    let previous;
    function uploadShotLights(model) {
      let count = 0;
      nearbyPositions.fill(0);
      const rangeSquared = lightRange * lightRange;
      for(const light of shotLights) {
        if(count === lightCapacity) break;
        if(light.Node !== undefined && nodes.Flags[light.Node].NoDraw) continue;
        const transform = light.Node === undefined
          ? engine.Integrator.GetTransform(engine.GetRigidBody(light.Entity))
          : nodes.Transforms[light.Node].Model;
        const x = (light.Position?.[0] ?? transform[12]) - model[12];
        const y = (light.Position?.[1] ?? transform[13]) - model[13];
        const z = (light.Position?.[2] ?? transform[14]) - model[14];
        if(x * x + y * y + z * z >= rangeSquared) continue;
        nearbyPositions.set([
          view[0] * x + view[4] * y + view[8] * z,
          view[1] * x + view[5] * y + view[9] * z,
          view[2] * x + view[6] * y + view[10] * z,
          1 / rangeSquared,
        ], count * 4);
        nearbyColors.set(light.Color, count * 3);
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
      }
      const duration = previous === undefined ? 0 : Math.min((now - previous) * .001, .05);
      previous = now;
      elapsed += duration;
      galaxyShip.updateFleet(engine, world.Fleet, elapsed, duration);
      engine.Update(duration / 60);
      const near = updateView(duration);
      if(near !== nearPlane) {
        m4.perspective(projection, fieldOfView, aspect, near, 220);
        nearPlane = near;
      }
      gl.uniform1f(timeLocation, elapsed);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      drawSky(elapsed);
      const emissive = [], orbits = [];
      function drawNode(id) {
        if(nodes.Flags[id].NoDraw) return;
        const node = nodes.RenderNodes[id];
        const mesh = graphics.Meshes.Elements[node.Mesh];
        const skin = graphics.Skins.Elements[node.Skin];
        const texture = textures[skin.Textures[0]];
        gl.uniform4fv(colorLocation, skin.Material.Color.Diffuse);
        if(bodyNodes.has(id) || id === cloudNode) {
          const secondaryTexture = textures[skin.Textures[1]];
          gl.uniform1i(secondaryReadyLocation, secondaryTexture?.Ready ? 1 : 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, secondaryTexture?.Ready ? secondaryTexture.Texture : white);
          gl.activeTexture(gl.TEXTURE0);
          const center = nodes.Transforms[id].Model;
          const x = -center[12], y = -center[13], z = -center[14];
          const distance = Math.hypot(x, y, z) || 1;
          gl.uniform3f(sunDirectionLocation, (view[0] * x + view[4] * y + view[8] * z) / distance,
            (view[1] * x + view[5] * y + view[9] * z) / distance,
            (view[2] * x + view[6] * y + view[10] * z) / distance);
        }
        const pilot = skin.PilotColor;
        const glow = pilot ? .18 : 0;
        gl.uniform3f(pilotGlowLocation, pilot ? pilot[0] * glow : 0,
          pilot ? pilot[1] * glow : 0, pilot ? pilot[2] * glow : 0);
        gl.uniform1i(texturedLocation, texture?.Ready ? 1 : 0);
        gl.bindTexture(gl.TEXTURE_2D, texture?.Ready ? texture.Texture : white);
        m4.multiply(model, nodes.Transforms[id].Model, nodes.BaseTransforms[id].Model);
        m4.multiply(mvp, view, model);
        gl.uniformMatrix4fv(modelViewLocation, false, mvp);
        m4.multiply(mvp, projection, mvp);
        gl.uniformMatrix4fv(mvpLocation, false, mvp);
        const [index, ...attributes] = mesh.GeometryBuffers;
        locations.forEach((location, i) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[attributes[i]]);
          gl.vertexAttribPointer(location, i === 2 ? 2 : 3, gl.FLOAT, false, 0, 0);
        });
        const metal = mesh.TangentBuffer !== undefined;
        const sparks = mesh.Desc.Type === "Point";
        gl.uniform1i(effectLocation, mesh.Desc.Type === "Orbit" ? 7 : metal ? 1 : sparks ? 2 : mesh.Desc.Type === "ShotTrail" ? 3 : id === cloudNode ? 5 : id === sunNode ? 6 : bodyNodes.has(id) ? 4 : 0);
        if(mesh.Desc.Type === "Orbit") {
          gl.uniformMatrix4fv(orbitModelLocation, false, model);
          gl.uniform1f(orbitDiameterLocation, nodes.BaseTransforms[id].NodeSize[0]);
        }
        if(metal) {
          gl.uniform3f(sunDirectionLocation, -view[4], -view[5], -view[6]);
          uploadShotLights(model);
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[index]);
        const indices = graphics.Buffers.Elements[index].Data;
        const indexType = indices instanceof Uint8Array ? gl.UNSIGNED_BYTE : gl.UNSIGNED_SHORT;
        const [offset, count] = mesh.GeometrySlices[node.Slice].Slice;
        gl.drawElements(sparks ? gl.POINTS : mesh.Desc.Type === "Line" ? gl.LINE_LOOP : gl.TRIANGLES, count, indexType, offset * indices.BYTES_PER_ELEMENT);
      }
      for(const {RenderNode: id} of engine.Entities.Entities) {
        if(id === EID_INVALID || id === cloudNode) continue;
        const type = graphics.Meshes.Elements[nodes.RenderNodes[id].Mesh].Desc.Type;
        if(type === "Point" || type === "ShotTrail") emissive.push(id);
        else if(type === "Orbit") orbits.push(id);
        else drawNode(id);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for(const id of orbits) drawNode(id);
      if(cloudNode !== EID_INVALID) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        drawNode(cloudNode);
      }
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      drawHalos();
      for(const id of emissive) drawNode(id);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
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
