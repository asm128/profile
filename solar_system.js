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

  function orbitLine() {
    const geometry = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    for(let i = 0; i < 96; ++i) {
      const angle = i * turn / 96;
      geometry.Positions.push(Math.cos(angle), 0, Math.sin(angle));
      geometry.Normals.push(0, 1, 0);
      geometry.TextureCoords.push(0, 0);
      geometry.PositionIndices.push(i);
    }
    return geometry;
  }

  function setup(definition) {
    const engine = new SEngine(), scene = engine.Scene, graphics = scene.Graphics;
    const entries = Object.entries(definition);
    const furthest = Math.max(...entries.map(([, body]) => body.distance_from_sun || 0));
    const distanceScale = 10 / furthest;
    const moonScale = 25;
    const bodies = new Map();
    const sphereNode = scene.CreateRenderNode(sphere(), "Sphere", true);
    const orbitNode = scene.CreateRenderNode(orbitLine(), "Orbit", true);
    const orbitMesh = graphics.Meshes.Elements[scene.RenderNodes.RenderNodes[orbitNode].Mesh];
    orbitMesh.Desc.Mode = "Loop";
    orbitMesh.Desc.Type = "Line";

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
        attach(orbit, orbitNode, name + " orbit", distance, [.23, .31, .41, 1]);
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
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, `
      attribute vec3 position, normal;
      attribute vec2 texCoord;
      attribute vec3 tangent;
      uniform mat4 modelView;
      uniform mediump int effect;
      uniform mediump float time;
      varying mediump vec3 viewNormal, viewTangent, viewPosition;
      varying mediump vec3 hullOffset;
      varying mediump float life;
      uniform mat4 mvp;
      varying vec3 surfaceNormal;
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
        viewNormal = effect >= 4 ? normalize(mat3(modelView) * normal) : mat3(modelView) * normal;
        viewTangent = mat3(modelView) * tangent;
        hullOffset = mat3(modelView) * vertex;
        viewPosition = (modelView * vec4(vertex, 1.0)).xyz;
        surfaceNormal = normal;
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
      uniform vec4 shotPosition[4];
      uniform vec3 shotColor[4];
      uniform vec3 pilotGlow;
      uniform mediump float time;
      uniform mediump int effect;
      varying mediump vec3 viewNormal, viewTangent, viewPosition;
      varying mediump vec3 hullOffset;
      varying mediump float life;
      varying vec3 surfaceNormal;
      varying vec2 uv;
      vec3 bumpSurface(vec3 normal, vec3 tangent, vec2 coord) {
        vec2 slope = cos(coord * vec2(75.398, 37.699));
        return normalize(normal + 0.18 * (slope.x * tangent + slope.y * cross(normal, tangent)));
      }

      float metallicSpecular(vec3 normal, vec3 light) {
        vec3 halfVector = normalize(light - normalize(viewPosition));
        return pow(max(0.0, dot(normal, halfVector)), 32.0);
      }

      vec3 shadeShotLights(vec3 normal, vec3 metal) {
        vec3 illumination = vec3(0.0);
        for(int i = 0; i < 4; ++i) {
          vec3 delta = shotPosition[i].xyz - hullOffset;
          float distance = length(delta);
          vec3 direction = delta / max(distance, 0.001);
          float falloff = max(0.0, 1.0 - distance * shotPosition[i].w);
          float diffuse = max(0.0, dot(normal, direction));
          float shine = metallicSpecular(normal, direction);
          illumination += shotColor[i] * falloff * falloff * (metal * diffuse + 0.65 * shine);
        }
        return illumination;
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

      vec4 laserBloom() {
        float across = abs(uv.x * 2.0 - 1.0);
        float core = 1.0 - smoothstep(0.06, 0.24, across);
        float halo = pow(max(0.0, 1.0 - across), 2.2);
        float ends = smoothstep(0.0, 0.05, uv.y) * (1.0 - smoothstep(0.94, 1.0, uv.y));
        return vec4(mix(color.rgb, vec3(0.9, 1.0, 1.0), core), ends * max(core, halo * 0.65));
      }

      void main() {
        if(effect == 3) {
          gl_FragColor = laserBloom();
          return;
        }
        if(effect == 2) {
          gl_FragColor = plasmaJet(life);
          return;
        }
        if(effect == 1) {
          vec3 normal = bumpSurface(normalize(viewNormal), normalize(viewTangent), uv);
          vec3 light = normalize(vec3(0.4, 0.7, 1.0));
          float diffuse = 0.46 + 0.54 * max(0.0, dot(normal, light));
          vec3 metal = texture2D(albedo, uv).rgb * diffuse;
          gl_FragColor = vec4(metal + shadeShotLights(normal, texture2D(albedo, uv).rgb) + metallicSpecular(normal, light) * vec3(0.68, 0.83, 1.0) + pilotGlow + vec3(0.12, 0.35, 0.55) * 0.22 * max(0.0, -viewNormal.y), 1.0);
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
    const nearbyPositions = new Float32Array(16), nearbyColors = new Float32Array(12);
    const nearbyStrength = new Float32Array(4);
    const shotLights = [
      ...world.Fleet.PursuerShots.flatMap(shot => [
        {Node: shot.Laser.Node, Beam: true, Range: .55, Power: 2.8},
        {Node: shot.Bullet.Node, Range: .38, Power: 2.4},
      ]),
      ...world.Fleet.EscapeShots.flatMap(shot => [
        {Node: shot.Rocket.Node, Range: .52, Power: 3},
        {Node: shot.Missile.Node, Range: .48, Power: 2.8},
      ]),
    ];
    const modelViewLocation = gl.getUniformLocation(program, "modelView");
    const effectLocation = gl.getUniformLocation(program, "effect");
    const timeLocation = gl.getUniformLocation(program, "time");
    const tangentLocation = gl.getAttribLocation(program, "tangent");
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

    const projection = m4.create(), view = m4.create(), model = m4.create(), mvp = m4.create();
    const updateView = createCameraControls(canvas, world, view);
    let fieldOfView, aspect, nearPlane;
    let elapsed = 0;
    gl.clearColor(.008, .012, .032, 1);
    gl.enable(gl.DEPTH_TEST);
    for(const location of locations) gl.enableVertexAttribArray(location);
    let previous;
    function uploadShotLights(model) {
      nearbyStrength.fill(0);
      nearbyPositions.fill(0);
      nearbyColors.fill(0);
      for(const light of shotLights) {
        if(nodes.Flags[light.Node].NoDraw) continue;
        const transform = nodes.Transforms[light.Node].Model;
        let x = transform[12] - model[12], y = transform[13] - model[13], z = transform[14] - model[14];
        if(light.Beam) {
          const length = nodes.BaseTransforms[light.Node].Model[5];
          const bx = transform[4] * length, by = transform[5] * length, bz = transform[6] * length;
          const lengthSquared = bx * bx + by * by + bz * bz;
          const along = Math.max(0, Math.min(1, -(x * bx + y * by + z * bz) / Math.max(lengthSquared, .000001)));
          x += bx * along;
          y += by * along;
          z += bz * along;
        }
        const falloff = 1 - Math.hypot(x, y, z) / light.Range;
        if(falloff <= 0) continue;
        const strength = light.Power * falloff * falloff;
        let slot = 0;
        for(let i = 1; i < nearbyStrength.length; ++i)
          if(nearbyStrength[i] < nearbyStrength[slot]) slot = i;
        if(strength <= nearbyStrength[slot]) continue;
        nearbyStrength[slot] = strength;
        nearbyPositions.set([
          view[0] * x + view[4] * y + view[8] * z,
          view[1] * x + view[5] * y + view[9] * z,
          view[2] * x + view[6] * y + view[10] * z,
          1 / light.Range,
        ], slot * 4);
        const skin = graphics.Skins.Elements[nodes.RenderNodes[light.Node].Skin];
        const color = skin.Material.Color.Diffuse;
        nearbyColors.set([color[0] * light.Power, color[1] * light.Power, color[2] * light.Power], slot * 3);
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
      galaxyShip.updateFleet(engine, world.Fleet, elapsed);
      engine.Update(duration / 60);
      const near = updateView(duration);
      if(near !== nearPlane) {
        m4.perspective(projection, fieldOfView, aspect, near, 220);
        nearPlane = near;
      }
      gl.uniform1f(timeLocation, elapsed);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const emissive = [];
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
        gl.uniform1i(effectLocation, metal ? 1 : sparks ? 2 : mesh.Desc.Type === "Beam" ? 3 : id === cloudNode ? 5 : id === sunNode ? 6 : bodyNodes.has(id) ? 4 : 0);
        if(metal) {
          uploadShotLights(model);
          gl.enableVertexAttribArray(tangentLocation);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[mesh.TangentBuffer]);
          gl.vertexAttribPointer(tangentLocation, 3, gl.FLOAT, false, 0, 0);
        }
        else gl.disableVertexAttribArray(tangentLocation);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[index]);
        const indices = graphics.Buffers.Elements[index].Data;
        const indexType = indices instanceof Uint8Array ? gl.UNSIGNED_BYTE : gl.UNSIGNED_SHORT;
        const [offset, count] = mesh.GeometrySlices[node.Slice].Slice;
        gl.drawElements(sparks ? gl.POINTS : mesh.Desc.Type === "Line" ? gl.LINE_LOOP : gl.TRIANGLES, count, indexType, offset * indices.BYTES_PER_ELEMENT);
      }
      for(const {RenderNode: id} of engine.Entities.Entities) {
        if(id === EID_INVALID || id === cloudNode) continue;
        const type = graphics.Meshes.Elements[nodes.RenderNodes[id].Mesh].Desc.Type;
        if(type === "Point" || type === "Beam") emissive.push(id);
        else drawNode(id);
      }
      gl.enable(gl.BLEND);
      if(cloudNode !== EID_INVALID) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        drawNode(cloudNode);
      }
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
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
