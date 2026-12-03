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

    function attach(entity, prototype, name, radius, color, image) {
      const id = scene.Clone(prototype, true, false, false);
      engine.Entities.Entities[entity].RenderNode = id;
      const node = scene.RenderNodes.RenderNodes[id];
      const base = scene.RenderNodes.BaseTransforms[id];
      base.NodeSize = [radius, radius, radius];
      m4.fromScaling(base.Model, base.NodeSize);
      const skin = graphics.Skins.Elements[node.Skin];
      skin.Material.Color.Diffuse = color;
      if(image) skin.Textures[0] = graphics.Surfaces.Create({Source: "./solar-textures/" + image}, name);
    }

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
      const tiltQuat = quat.setAxisAngle(quat.create(), [0, 0, 1], tilt);
      const orbitAxis = n3.transformQuat(n3.create(), [0, -1, 0], inclinationQuat);
      const spinAxis = n3.transformQuat(n3.create(), [0, 1, 0], tiltQuat);
      const phase = bodies.size * 2.399963229728653;
      const start = quat.setAxisAngle(quat.create(), orbitAxis, phase);
      quat.multiply(start, start, inclinationQuat);
      engine.SetOrientation(orbit, start);
      engine.SetPosition(center, [distance, 0, 0]);
      engine.SetOrientation(entity, tiltQuat);
      if(body.orbital_period)
        engine.SetRotation(orbit, n3.scale(orbitAxis, orbitAxis, -18 / Math.sqrt(body.orbital_period)));
      if(body.rotation_period)
        engine.SetRotation(entity, n3.scale(spinAxis, spinAxis, 3 / Math.cbrt(body.rotation_period)));
      if(distance)
        attach(orbit, orbitNode, name + " orbit", distance, [.23, .31, .41, 1]);
      const image = body.image_color || (name === "Io" || name === "Ganymede" ? null : name.toLowerCase() + "_color.png");
      attach(entity, sphereNode, name, radius, diffuse.get(name) || [.72, .77, .83, 1], image);
      bodies.set(name, {Orbit: orbit, Center: center, Body: entity});
    }
    for(const [name, body] of entries) {
      if(!body.parent) continue;
      const parent = bodies.get(body.parent);
      if(!parent) throw new Error("Unknown parent: " + body.parent);
      engine.SetParent(bodies.get(name).Orbit, parent.Center);
    }
    const fleet = galaxyShip.createFleet(engine);
    engine.UpdateTransforms();
    return {Engine: engine, Bodies: bodies, Fleet: fleet};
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
        viewNormal = mat3(modelView) * normal;
        viewTangent = mat3(modelView) * tangent;
        viewPosition = (modelView * vec4(vertex, 1.0)).xyz;
        surfaceNormal = normal;
        uv = texCoord;
      }
    `));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform vec4 color;
      uniform sampler2D albedo;
      uniform bool textured;
      uniform vec3 pilotGlow;
      uniform mediump float time;
      uniform mediump int effect;
      varying mediump vec3 viewNormal, viewTangent, viewPosition;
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
          gl_FragColor = vec4(metal + metallicSpecular(normal, light) * vec3(0.68, 0.83, 1.0) + pilotGlow + vec3(0.12, 0.35, 0.55) * (0.22 + 0.28 * pow(abs(sin(time * 17.0)), 6.0)) * max(0.0, -viewNormal.y), 1.0);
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
    const orientation = quat.setAxisAngle(quat.create(), [1, 0, 0], .36);
    m4.fromRotationTranslation(view, orientation, [0, 0, -20]);
    let elapsed = 0;
    gl.clearColor(.008, .012, .032, 1);
    gl.enable(gl.DEPTH_TEST);
    for(const location of locations) gl.enableVertexAttribArray(location);
    let previous;
    function frame(now) {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      if(canvas.width !== width || canvas.height !== height || previous === undefined) {
        canvas.width = width;
        canvas.height = height;
        const aspect = width / height;
        const fieldOfView = 2 * Math.atan(Math.tan(Math.PI / 6) / Math.min(1, aspect));
        m4.perspective(projection, fieldOfView, aspect, .1, 100);
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      }
      const duration = previous === undefined ? 0 : Math.min((now - previous) * .001, .05);
      previous = now;
      elapsed += duration;
      galaxyShip.updateFleet(engine, world.Fleet, elapsed);
      engine.Update(duration * .5);
      const pulse = Math.abs(Math.sin(elapsed * 3));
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
        const pilot = skin.PilotColor;
        const glow = pilot && pulse >= .5 ? pulse * .5 : 0;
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
        gl.uniform1i(effectLocation, metal ? 1 : sparks ? 2 : mesh.Desc.Type === "Beam" ? 3 : 0);
        if(metal) {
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
        if(id === EID_INVALID) continue;
        const type = graphics.Meshes.Elements[nodes.RenderNodes[id].Mesh].Desc.Type;
        if(type === "Point" || type === "Beam") emissive.push(id);
        else drawNode(id);
      }
      gl.enable(gl.BLEND);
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
