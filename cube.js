// Friday cube and its original namespaces, recovered from 5f885ec (2026-12-04).
// Friday source: llc_math.js
const llcMath = (() => {
  class n3 extends Float32Array {
    static get [Symbol.species]() { return Float32Array; }
    constructor(x = 0, y = 0, z = 0) {
      super(3);
      if(ArrayBuffer.isView(x)) this.set(x);
      else n3.set(this, x, y, z);
    }

    static create() { return new n3(); }
    static fromValues(x, y, z) { return new n3(x, y, z); }
    static set(out, x, y, z) {
      out[0] = x;
      out[1] = y;
      out[2] = z;
      return out;
    }

    static copy(out, a) { return n3.set(out, a[0], a[1], a[2]); }
    static add(out, a, b) { return n3.set(out, a[0] + b[0], a[1] + b[1], a[2] + b[2]); }
    static subtract(out, a, b) { return n3.set(out, a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    static scale(out, a, s) { return n3.set(out, a[0] * s, a[1] * s, a[2] * s); }
    static scaleAndAdd(out, a, b, s) { return n3.set(out, a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s); }
    static dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    static squaredLength(a) { return n3.dot(a, a); }
    static length(a) { return Math.sqrt(n3.squaredLength(a)); }
    static normalize(out, a) {
      const square = n3.squaredLength(a);
      return n3.scale(out, a, square > 0 ? 1 / Math.sqrt(square) : square);
    }

    static cross(out, a, b) {
      const [x, y, z] = a, [bx, by, bz] = b;
      return n3.set(out, y * bz - z * by, z * bx - x * bz, x * by - y * bx);
    }

    static transformMat3(out, a, m) {
      const [x, y, z] = a;
      return n3.set(out, m[0] * x + m[3] * y + m[6] * z,
        m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z);
    }

    static transformMat4(out, a, m) {
      const [x, y, z] = a;
      const w = (m[3] * x + m[7] * y + m[11] * z + m[15]) || 1;
      return n3.set(out, (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
        (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
        (m[2] * x + m[6] * y + m[10] * z + m[14]) / w);
    }

    static transformQuat(out, a, q) {
      const [x, y, z] = a, [qx, qy, qz, qw] = q;
      const uvx = qy * z - qz * y, uvy = qz * x - qx * z, uvz = qx * y - qy * x;
      return n3.set(out, x + 2 * (qw * uvx + qy * uvz - qz * uvy),
        y + 2 * (qw * uvy + qz * uvx - qx * uvz),
        z + 2 * (qw * uvz + qx * uvy - qy * uvx));
    }
  }

  class quat extends Float32Array {
    static get [Symbol.species]() { return Float32Array; }
    constructor(x = 0, y = 0, z = 0, w = 1) {
      super(4);
      if(ArrayBuffer.isView(x)) this.set(x);
      else quat.set(this, x, y, z, w);
    }

    static create() { return new quat(); }
    static fromValues(x, y, z, w) { return new quat(x, y, z, w); }
    static set(out, x, y, z, w) {
      out[0] = x;
      out[1] = y;
      out[2] = z;
      out[3] = w;
      return out;
    }

    static copy(out, a) { return quat.set(out, a[0], a[1], a[2], a[3]); }
    static normalize(out, a) {
      const [x, y, z, w] = a;
      const square = x * x + y * y + z * z + w * w;
      const scale = square > 0 ? 1 / Math.sqrt(square) : square;
      return quat.set(out, x * scale, y * scale, z * scale, w * scale);
    }

    static setAxisAngle(out, axis, angle) {
      const halfAngle = angle * .5, s = Math.sin(halfAngle);
      return quat.set(out, axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(halfAngle));
    }

    static multiply(out, a, b) {
      const [x, y, z, w] = a, [bx, by, bz, bw] = b;
      return quat.set(out, x * bw + w * bx + y * bz - z * by,
        y * bw + w * by + z * bx - x * bz,
        z * bw + w * bz + x * by - y * bx, w * bw - x * bx - y * by - z * bz);
    }
  }

  // WebGL storage is column-major. Matrices act on column vectors.
  function multiply(out, a, b, width) {
    const left = out === a ? new Float32Array(a) : a;
    const right = out === b ? new Float32Array(b) : b;
    for(let column = 0; column < width; ++column) {
      const start = column * width;
      for(let row = 0; row < width; ++row) {
        let value = left[row] * right[start];
        for(let i = 1; i < width; ++i)
          value += left[i * width + row] * right[start + i];
        out[start + row] = value;
      }
    }
    return out;
  }

  function transpose(out, a, width) {
    for(let column = 0; column < width; ++column) {
      out[column * width + column] = a[column * width + column];
      for(let row = 0; row < column; ++row) {
        const first = column * width + row, second = row * width + column;
        const value = a[first];
        out[first] = a[second];
        out[second] = value;
      }
    }
    return out;
  }

  function minor3(a, row, column, values) {
    let index = 0;
    for(let c = 0; c < 4; ++c)
      for(let r = 0; r < 4; ++r)
        if(r !== row && c !== column) values[index++] = a[c * 4 + r];
    const [x0, y0, z0, x1, y1, z1, x2, y2, z2] = values;
    return x0 * (y1 * z2 - y2 * z1) - x1 * (y0 * z2 - y2 * z0) + x2 * (y0 * z1 - y1 * z0);
  }

  class m3a3 extends Float32Array {
    static get [Symbol.species]() { return Float32Array; }
    constructor(source) {
      super(9);
      if(source) this.set(source);
      else this[0] = this[4] = this[8] = 1;
    }

    static create() { return new m3a3(); }
    static multiply(out, a, b) { return multiply(out, a, b, 3); }
    static transpose(out, a) { return transpose(out, a, 3); }
    static fromMat4(out, a) {
      for(let column = 0; column < 3; ++column)
        for(let row = 0; row < 3; ++row)
          out[column * 3 + row] = a[column * 4 + row];
      return out;
    }
  }

  class m4 extends Float32Array {
    static get [Symbol.species]() { return Float32Array; }
    constructor(source) {
      super(16);
      if(source) this.set(source);
      else this[0] = this[5] = this[10] = this[15] = 1;
    }

    static create() { return new m4(); }
    static copy(out, a) { out.set(a); return out; }
    static multiply(out, a, b) { return multiply(out, a, b, 4); }
    static transpose(out, a) { return transpose(out, a, 4); }

    static invert(out, a) {
      const cofactors = new Float64Array(16), minor = new Float64Array(9);
      for(let column = 0; column < 4; ++column)
        for(let row = 0; row < 4; ++row)
          cofactors[row * 4 + column] = ((row + column) % 2 ? -1 : 1) * minor3(a, row, column, minor);
      const determinant = a[0] * cofactors[0] + a[4] * cofactors[1] + a[8] * cofactors[2] + a[12] * cofactors[3];
      if(!determinant) return null;
      for(let i = 0; i < 16; ++i) out[i] = cofactors[i] / determinant;
      return out;
    }

    static perspective(out, angle, aspect, near, far) {
      const scale = 1 / Math.tan(angle * .5), depth = 1 / (near - far);
      out.fill(0);
      out[0] = scale / aspect;
      out[5] = scale;
      out[10] = (far + near) * depth;
      out[11] = -1;
      out[14] = 2 * far * near * depth;
      return out;
    }

    static fromScaling(out, scale) {
      out.fill(0);
      out[0] = scale[0];
      out[5] = scale[1];
      out[10] = scale[2];
      out[15] = 1;
      return out;
    }

    static fromRotationTranslation(out, orientation, position) {
      const [x, y, z, w] = orientation;
      const x2 = x + x, y2 = y + y, z2 = z + z;
      const xx = x * x2, xy = x * y2, xz = x * z2;
      const yy = y * y2, yz = y * z2, zz = z * z2;
      const wx = w * x2, wy = w * y2, wz = w * z2;
      out[0] = 1 - (yy + zz);
      out[1] = xy + wz;
      out[2] = xz - wy;
      out[3] = 0;
      out[4] = xy - wz;
      out[5] = 1 - (xx + zz);
      out[6] = yz + wx;
      out[7] = 0;
      out[8] = xz + wy;
      out[9] = yz - wx;
      out[10] = 1 - (xx + yy);
      out[11] = 0;
      out[12] = position[0];
      out[13] = position[1];
      out[14] = position[2];
      out[15] = 1;
      return out;
    }
  }

  return {n3, quat, m3a3, m4};
})();

// Friday source: llc_event.js
"use strict";

const llcEvent = (() => {
  const SYSTEM_EVENT = Object.freeze({
    Runtime: 0, Screen: 1, Keyboard: 2, Mouse: 3, Touch: 4, Joypad: 5,
    Text: 6, GUI: 7, Microphone: 8, Speaker: 9, Camera: 10, Raster: 11,
    Device: 12, Wire: 13, Bus: 14, Command: 15,
  });
  const EVENT_KEYBOARD = Object.freeze({Up: 0, Down: 1, SysUp: 2, SysDown: 3});
  const EVENT_MOUSE = Object.freeze({Position: 0, Up: 1, Down: 2, DoubleClick: 3, Wheel: 4});

  class SEvent {
    constructor(type, data) {
      this.Type = type;
      this.Data = structuredClone(data);
    }

    ExtractChild() { return new SEvent(this.Data.Type, this.Data.Data); }
  }

  class SEventQueue {
    constructor() { this.Events = []; }

    EnqueueChild(parentType, childType, data) {
      this.Events.push(new SEvent(parentType, {Type: childType, Data: data}));
    }

    Take() {
      const events = this.Events;
      this.Events = [];
      return events;
    }
  }

  return {SYSTEM_EVENT, EVENT_KEYBOARD, EVENT_MOUSE, SEvent, SEventQueue};
})();

// Friday source: llc_geometry.js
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

// Friday source: gpk_engine.js
"use strict";

// Scene, resource managers and entity hierarchy shared by the GPK and LLC samples.
// IDs index parallel manager arrays, as they do in the C++ engine.
const gpkEngine = (() => {
  const EID_INVALID = 0xFFFFFFFF;

  function copy(value) {
    if(ArrayBuffer.isView(value)) return new value.constructor(value);
    if(Array.isArray(value)) return value.map(copy);
    if(value && typeof value === "object")
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item)]));
    return value;
  }

  class SResourceManager {
    constructor(type = "") {
      this.Type = type;
      this.Elements = [];
      this.Names = [];
    }
    Save() { return llcSceneIO.saveManager(this); }
    Load(input) { return llcSceneIO.loadManager(this, input); }
    find(name, offset = 0) { return this.Names.indexOf(name, offset); }
    get(key) { return this.Elements[typeof key === "string" ? this.find(key) : key]; }
    Create(value = null, name = "") {
      if(typeof value === "string" && arguments.length === 1) return this.push_back(null, value);
      return this.push_back(value, name);
    }
    push_back(value, name = "") {
      this.Names.push(name);
      return this.Elements.push(value) - 1;
    }
    Clone(id) {
      if(!Number.isInteger(id) || id < 0 || id >= this.size()) throw new RangeError("Invalid resource ID");
      return this.push_back(copy(this.Elements[id]), this.Names[id]);
    }
    Delete(id) {
      if(!Number.isInteger(id) || id < 0 || id >= this.size()) throw new RangeError("Invalid resource ID");
      const last = this.Elements.length - 1;
      this.Elements[id] = this.Elements[last];
      this.Names[id] = this.Names[last];
      this.Elements.pop();
      this.Names.pop();
    }
    size() { return this.Elements.length; }
  }

  class SVirtualEntityManager {
    constructor() {
      this.Entities = [];
      this.Names = [];
      this.Children = [];
    }
    Create(name = "") {
      this.Names.push(name);
      this.Children.push([]);
      return this.Entities.push({RenderNode: EID_INVALID, RigidBody: EID_INVALID, Parent: EID_INVALID}) - 1;
    }
    SetParent(id, idParent) {
      if(idParent !== EID_INVALID && !this.Entities[idParent]) throw new RangeError("Invalid parent entity");
      if(!this.Entities[id]) throw new RangeError("Invalid child entity");
      const oldParent = this.Entities[id].Parent;
      if(oldParent === idParent) return;
      for(let ancestor = idParent; ancestor !== EID_INVALID; ancestor = this.Entities[ancestor].Parent)
        if(ancestor === id) throw new RangeError("Entity hierarchy cannot contain a cycle");
      if(oldParent !== EID_INVALID) {
        const siblings = this.Children[oldParent];
        const index = siblings.indexOf(id);
        if(index >= 0) siblings.splice(index, 1);
      }
      this.Entities[id].Parent = idParent;
      if(idParent !== EID_INVALID) this.Children[idParent].push(id);
    }
    GetChildren(id) { return this.Children[id]; }
    GetChildCount(id) { return this.Children[id].length; }
    size() { return this.Entities.length; }
  }

  function nodeConstants() {
    return {
      Material: {Color: {Diffuse: [1, 0, 0, 1], Ambient: [0, 1, 0, 1], Specular: [.75, .75, .75, 1]}, Emission: [0, 0, 0], SpecularPower: 0},
      MVP: llcMath.m4.create(),
      Model: llcMath.m4.create(),
      ModelInverse: llcMath.m4.create(),
      ModelInverseTranspose: llcMath.m4.create(),
      NodeSize: [0, 0, 0],
      PaddingC: 0,
    };
  }

  class SRenderNodeManager {
    constructor() {
      this.RenderNodes = [];
      this.Flags = [];
      this.Transforms = [];
      this.BaseTransforms = [];
      this.Lights = [];
      this.Cameras = [];
      this.LightsDirectional = [];
      this.LightsPoint = [];
      this.LightsSpot = [];
    }
    Create() {
      this.Flags.push({NoAmbient: false, NoDiffuse: false, NoSpecular: false, NoAlphaTest: false, NoAlphaBlend: false, NoDraw: false});
      this.Transforms.push(nodeConstants());
      this.BaseTransforms.push(nodeConstants());
      this.Lights.push(null);
      this.Cameras.push(null);
      return this.RenderNodes.push({Mesh: EID_INVALID, Slice: EID_INVALID, Shader: EID_INVALID, Skin: EID_INVALID}) - 1;
    }
    Clone(id) {
      const result = this.Create();
      this.RenderNodes[result] = copy(this.RenderNodes[id]);
      this.Flags[result] = copy(this.Flags[id]);
      this.Transforms[result] = copy(this.Transforms[id]);
      this.BaseTransforms[result] = copy(this.BaseTransforms[id]);
      this.Lights[result] = this.Lights[id];
      this.Cameras[result] = this.Cameras[id];
      return result;
    }
    Save() { return llcSceneIO.saveNodes(this); }
    Load(input) { return llcSceneIO.loadNodes(this, input); }
    Delete(id) {
      if(!Number.isInteger(id) || id < 0 || id >= this.size()) throw new RangeError("Invalid render node");
      for(const array of [this.RenderNodes, this.Flags, this.Transforms, this.BaseTransforms, this.Lights, this.Cameras]) {
        array[id] = array[array.length - 1];
        array.pop();
      }
    }
    size() { return this.RenderNodes.length; }
  }

  class SEngineGraphics {
    constructor() {
      this.Buffers = new SResourceManager("Buffers");
      this.Surfaces = new SResourceManager("Surfaces");
      this.Meshes = new SResourceManager("Meshes");
      this.Skins = new SResourceManager("Skins");
      this.Shaders = new SResourceManager("Shaders");
      this.Fonts = new SResourceManager("Fonts");
    }
    Save() { return llcSceneIO.saveGraphics(this); }
    Load(input) { return llcSceneIO.loadGraphics(this, input); }
  }

  class SEngineScene {
    constructor() {
      this.Graphics = new SEngineGraphics();
      this.RenderNodes = new SRenderNodeManager();
    }
    Save() { return llcSceneIO.save(this); }
    Load(input) { return llcSceneIO.load(this, input); }
    BuildRenderList(cameraPosition, cameraFront, list, candidates = this.RenderNodes.RenderNodes.keys()) {
      list.Solid.length = list.Alpha.length = 0;
      const nodes = this.RenderNodes, graphics = this.Graphics;
      const depths = new Map(), model = new Float64Array(16);
      for(const id of candidates) {
        const node = nodes.RenderNodes[id], skin = graphics.Skins.get(node.Skin);
        if(nodes.Flags[id].NoDraw || !graphics.Meshes.get(node.Mesh) || !skin) continue;
        llcMath.m4.multiply(model, nodes.Transforms[id].Model, nodes.BaseTransforms[id].Model);
        const depth = (model[12] - cameraPosition[0]) * cameraFront[0]
          + (model[13] - cameraPosition[1]) * cameraFront[1] + (model[14] - cameraPosition[2]) * cameraFront[2];
        if(depth <= 0) continue;
        depths.set(id, depth);
        (skin.Material.Color.Diffuse[3] < 1 ? list.Alpha : list.Solid).push(id);
      }
      list.Solid.sort((a, b) => depths.get(a) - depths.get(b));
      list.Alpha.sort((a, b) => depths.get(b) - depths.get(a));
      return list;
    }
    CreateRenderNode(geometry, name, createSkin, nativeMaterial = true) {
      const graphics = this.Graphics;
      const vertexCount = geometry.Positions.length / 3;
      const indexData = vertexCount <= 255 ? new Uint8Array(geometry.PositionIndices)
        : vertexCount <= 65535 ? new Uint16Array(geometry.PositionIndices)
          : new Uint32Array(geometry.PositionIndices);
      const buffers = [
        graphics.Buffers.Create({Desc: {Usage: "Index", Format: indexData.constructor.name}, Data: indexData}),
        graphics.Buffers.Create({Desc: {Usage: "Position", Format: "Float32x3"}, Data: new Float32Array(geometry.Positions)}),
        graphics.Buffers.Create({Desc: {Usage: "Normal", Format: "Float32x3"}, Data: new Float32Array(geometry.Normals)}),
        graphics.Buffers.Create({Desc: {Usage: "UV", Format: "Float32x2"}, Data: new Float32Array(geometry.TextureCoords)}),
      ];
      const mesh = {GeometryBuffers: buffers, ConstantBuffers: [], GeometrySlices: [], Desc: {Mode: "List", Type: "Triangle", NormalMode: "Point"}};
      const idMesh = graphics.Meshes.Create(mesh, name);
      const idNode = this.RenderNodes.Create();
      const node = this.RenderNodes.RenderNodes[idNode];
      node.Mesh = idMesh;
      if(createSkin) {
        const skin = {Material: {Color: {Diffuse: [1, 1, 1, 1]}}, Textures: []};
        node.Skin = graphics.Skins.Create(skin);
        skin.Textures.push(graphics.Surfaces.Create({Desc: {ColorType: "RGBA", Dimensions: [32, 32]}, Data: new Uint8Array(32 * 32 * 4).fill(255)}));
        if(nativeMaterial) {
          const half = 128 / 255, ambient = (Math.floor(128 * .1) / 255) * .1;
          skin.Material = {Color: {Diffuse: [half, half, 0, 1], Ambient: [ambient, ambient, 0, 1], Specular: [1, 1, 1, 1]},
            Emission: [0, 0, 0], SpecularPower: .5};
          const surface = graphics.Surfaces.get(skin.Textures[0]), band = Math.floor(Math.random() * 16);
          const intensity = band < 8 ? 128 : 255;
          const color = band === 7 ? [192, 192, 192] : band === 8 ? [128, 128, 128]
            : [band & 4 ? intensity : 0, band & 2 ? intensity : 0, band & 1 ? intensity : 0];
          surface.Desc.ColorType = "BGRA";
          const bgra = [color[2], color[1], color[0], 255];
          for(let pixel = 32 * 10; pixel < 32 * 20; ++pixel) surface.Data.set(bgra, pixel * 4);
        }
        mesh.GeometrySlices.push({Slice: [0, geometry.PositionIndices.length]});
        node.Slice = 0;
        node.Shader = graphics.Shaders.Create({Name: "psSolid"}, "psSolid");
      }
      return idNode;
    }
    Clone(idNode, cloneSkin, cloneSurfaces, cloneShaders) {
      const idNew = this.RenderNodes.Clone(idNode);
      const node = this.RenderNodes.RenderNodes[idNew];
      if(cloneShaders && node.Shader < this.Graphics.Shaders.size())
        node.Shader = this.Graphics.Shaders.Clone(node.Shader);
      if(cloneSkin && node.Skin < this.Graphics.Skins.size()) {
        node.Skin = this.Graphics.Skins.Clone(node.Skin);
        const skin = this.Graphics.Skins.Elements[node.Skin];
        if(cloneSurfaces && skin) skin.Textures = skin.Textures.map(id => this.Graphics.Surfaces.Clone(id));
      }
      return idNew;
    }
  }

  // VOXEL_FACE_VERTICES, VOXEL_FACE_NORMALS, VOXEL_FACE_UV and
  // VOXEL_FACE_INDICES_16 from gpk_voxel.h, used by geometryBuildBox.
  const faceVertices = [
    [[0,1,0],[1,1,0],[0,1,1],[1,1,1]],
    [[1,0,0],[1,1,0],[1,0,1],[1,1,1]],
    [[0,0,1],[1,0,1],[0,1,1],[1,1,1]],
    [[0,0,0],[1,0,0],[0,0,1],[1,0,1]],
    [[0,0,0],[0,1,0],[0,0,1],[0,1,1]],
    [[0,0,0],[1,0,0],[0,1,0],[1,1,0]],
  ];
  const faceNormals = [[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
  const faceOrder = [3, 4, 5, 0, 1, 2];
  const forwardIndices = [0, 1, 2, 1, 3, 2];
  const reverseIndices = [0, 2, 1, 1, 2, 3];

  function geometryBuildBox(params) {
    const geometry = {Positions: [], Normals: [], TextureCoords: [], PositionIndices: []};
    const transformed = llcMath.n3.create();
    for(let face = 0; face < faceVertices.length; ++face) {
      for(let vertex = 0; vertex < 4; ++vertex) {
        const corner = faceVertices[face][vertex];
        const position = corner.map((value, axis) => value * params.HalfSizes[axis] * 2 - params.Origin[axis]);
        llcMath.n3.transformQuat(transformed, position, params.Orientation);
        geometry.Positions.push(...transformed);
        geometry.Normals.push(...llcMath.n3.transformQuat(transformed, faceNormals[face], params.Orientation));
        geometry.TextureCoords.push(vertex & 1, vertex >> 1);
      }
    }
    for(const face of faceOrder) {
      const pattern = face === 0 || face === 4 || face === 5 ? reverseIndices : forwardIndices;
      for(const vertex of pattern) geometry.PositionIndices.push(face * 4 + vertex);
    }
    return geometry;
  }

  class SRigidBodyIntegrator {
    constructor() {
      this.Frames = [];
      this.Flags = [];
      this.Masses = [];
      this.Forces = [];
      this.Centers = [];
      this.BoundingVolumes = [];
      this.TransformsLocal = [];
    }
    Create() {
      const {m3a3, m4, quat, n3} = llcMath;
      this.Frames.push({
        InverseInertiaTensorWorld: m3a3.create(),
        LastFrameAcceleration: n3.create(),
        AccumulatedForce: n3.create(),
        AccumulatedTorque: n3.create(),
      });
      this.Flags.push({BVType: 0, Collides: false, Active: false, Falling: false, UpdatedTransform: false, UpdatedTensorWorld: false});
      this.Masses.push({LinearDamping: 1, AngularDamping: 1, InverseMass: 0, InverseAngularMassTensor: m3a3.create()});
      this.Forces.push({Velocity: n3.create(), Acceleration: n3.create(), Rotation: n3.create()});
      this.Centers.push({Position: n3.create(), Orientation: quat.create()});
      this.BoundingVolumes.push({HalfSizes: [.5, .5, .5]});
      return this.TransformsLocal.push(m4.create()) - 1;
    }
    Clone(id) {
      this.Frames.push(copy(this.Frames[id]));
      this.Flags.push(copy(this.Flags[id]));
      this.Masses.push(copy(this.Masses[id]));
      this.Forces.push(copy(this.Forces[id]));
      this.Centers.push(copy(this.Centers[id]));
      this.BoundingVolumes.push(copy(this.BoundingVolumes[id]));
      return this.TransformsLocal.push(copy(this.TransformsLocal[id])) - 1;
    }
    GetTransform(id) {
      const {m3a3, m4, quat} = llcMath;
      const flags = this.Flags[id];
      const transform = this.TransformsLocal[id];
      if(!flags.UpdatedTransform) {
        const center = this.Centers[id];
        quat.normalize(center.Orientation, center.Orientation);
        m4.fromRotationTranslation(transform, center.Orientation, center.Position);
        flags.UpdatedTransform = true;
        flags.UpdatedTensorWorld = false;
      }
      if(!flags.UpdatedTensorWorld) {
        const rotation = m3a3.fromMat4(m3a3.create(), transform);
        const inverseRotation = m3a3.transpose(m3a3.create(), rotation);
        const tensor = m3a3.multiply(m3a3.create(), rotation, this.Masses[id].InverseAngularMassTensor);
        m3a3.multiply(this.Frames[id].InverseInertiaTensorWorld, tensor, inverseRotation);
        flags.UpdatedTensorWorld = true;
      }
      return transform;
    }
    SetPosition(id, position) {
      const center = this.Centers[id];
      if(position.every((value, axis) => Object.is(Math.fround(value), center.Position[axis]))) return;
      llcMath.n3.copy(center.Position, position);
      this.Flags[id].UpdatedTransform = this.Flags[id].UpdatedTensorWorld = false;
    }
    SetOrientation(id, orientation) {
      const center = this.Centers[id];
      if(orientation.every((value, axis) => Object.is(Math.fround(value), center.Orientation[axis]))) return;
      llcMath.quat.copy(center.Orientation, orientation);
      this.Flags[id].UpdatedTransform = this.Flags[id].UpdatedTensorWorld = false;
    }
    SetVelocity(id, velocity) {
      if(velocity.every((value, axis) => Object.is(Math.fround(value), this.Forces[id].Velocity[axis]))) return;
      llcMath.n3.copy(this.Forces[id].Velocity, velocity);
      this.Flags[id].Active = true;
      if(velocity[1]) this.Flags[id].Falling = true;
    }
    SetAcceleration(id, acceleration) {
      if(acceleration.every((value, axis) => Object.is(Math.fround(value), this.Forces[id].Acceleration[axis]))) return;
      llcMath.n3.copy(this.Forces[id].Acceleration, acceleration);
      this.Flags[id].Active = true;
    }
    SetRotation(id, rotation) {
      if(rotation.every((value, axis) => Object.is(Math.fround(value), this.Forces[id].Rotation[axis]))) return;
      llcMath.n3.copy(this.Forces[id].Rotation, rotation);
      this.Flags[id].Active = true;
      if(rotation[0] || rotation[2]) this.Flags[id].Falling = true;
    }
    SetMass(id, mass) { this.Masses[id].InverseMass = 1 / mass; }
    SetMassInverse(id, inverseMass) { this.Masses[id].InverseMass = inverseMass; }
    SetHalfSizes(id, halfSizes) { this.BoundingVolumes[id].HalfSizes = copy(halfSizes); }
    AddForce(id, force) { llcMath.n3.add(this.Frames[id].AccumulatedForce, this.Frames[id].AccumulatedForce, force); }
    AddForceAtPoint(id, force, point) {
      const {n3} = llcMath;
      const frame = this.Frames[id];
      const offset = n3.subtract(n3.create(), point, this.Centers[id].Position);
      const torque = n3.cross(n3.create(), offset, force);
      n3.add(frame.AccumulatedTorque, frame.AccumulatedTorque, torque);
      n3.add(frame.AccumulatedForce, frame.AccumulatedForce, force);
      this.Flags[id].Active = true;
    }
    Integrate(frameDuration) {
      const {quat, n3} = llcMath;

      for(let id = 0; id < this.Flags.length; ++id) {
        const flags = this.Flags[id];
        if(!flags.Active) continue;
        const duration = frameDuration * (flags.TimeScale ?? 1), durationHalfSquared = duration * duration * .5;
        this.GetTransform(id);
        const frame = this.Frames[id];
        const forces = this.Forces[id];
        const mass = this.Masses[id];
        const center = this.Centers[id];
        n3.scaleAndAdd(frame.LastFrameAcceleration, forces.Acceleration, frame.AccumulatedForce, mass.InverseMass);
        n3.scaleAndAdd(forces.Velocity, forces.Velocity, frame.LastFrameAcceleration, duration);
        const angularAcceleration = n3.transformMat3(n3.create(), frame.AccumulatedTorque, frame.InverseInertiaTensorWorld);
        n3.scaleAndAdd(forces.Rotation, forces.Rotation, angularAcceleration, duration);
        n3.scale(forces.Velocity, forces.Velocity, Math.pow(mass.LinearDamping, duration));
        n3.scale(forces.Rotation, forces.Rotation, Math.pow(mass.AngularDamping, duration));
        n3.set(frame.AccumulatedForce, 0, 0, 0);
        n3.set(frame.AccumulatedTorque, 0, 0, 0);
        n3.scaleAndAdd(center.Position, center.Position, forces.Velocity, duration);
        n3.scaleAndAdd(center.Position, center.Position, forces.Velocity, durationHalfSquared);
        const deltaRotation = quat.fromValues(forces.Rotation[0] * duration, forces.Rotation[1] * duration, forces.Rotation[2] * duration, 0);
        quat.multiply(deltaRotation, deltaRotation, center.Orientation);
        for(let axis = 0; axis < 4; ++axis) center.Orientation[axis] += deltaRotation[axis] * .5;
        quat.normalize(center.Orientation, center.Orientation);
        flags.UpdatedTransform = flags.UpdatedTensorWorld = false;
        if(n3.squaredLength(forces.Acceleration) < .001 && n3.squaredLength(forces.Velocity) < .001 && n3.squaredLength(forces.Rotation) < .00000001) {
          flags.Active = false;
          n3.set(forces.Velocity, 0, 0, 0);
          n3.set(forces.Acceleration, 0, 0, 0);
          n3.set(forces.Rotation, 0, 0, 0);
        }
      }
    }
  }

  class SEngine {
    constructor(doubleWorldTransforms = false) {
      this.DoubleWorldTransforms = doubleWorldTransforms;
      this.Scene = new SEngineScene();
      this.Entities = new SVirtualEntityManager();
      this.Integrator = new SRigidBodyIntegrator();
      this.ParamsBox = [];
      this.ParamsSphere = [];
      this.ParamsTube = [];
      this.ParamsDisc = [];
      this.ParamsCylinder = [];
    }
    CreateEntity(name = "") {
      const id = this.Entities.Create(name);
      this.Entities.Entities[id].RigidBody = this.Integrator.Create();
      return id;
    }

    GetRenderNode(idEntity) { return this.Entities.Entities[idEntity].RenderNode; }
    GetRigidBody(idEntity) { return this.Entities.Entities[idEntity].RigidBody; }
    CreateEntityFromGeometry(name, halfSizes, createSkin, params, cache, builder, nativeMaterial = true) {
      const idEntity = this.CreateEntity(name);
      const entity = this.Entities.Entities[idEntity];
      this.Integrator.SetHalfSizes(entity.RigidBody, halfSizes);
      // SParams equality in llc_geometry.h excludes Orientation.
      const key = Object.keys(params).filter(field => field !== "Orientation").sort()
        .map(field => String(params[field])).join("|");
      const cached = cache.find(entry => entry.Key === key && entry.NativeMaterial === nativeMaterial);
      if(cached) entity.RenderNode = this.Scene.Clone(cached.RenderNode, true, true, true);
      else {
        entity.RenderNode = this.Scene.CreateRenderNode(builder(params), name, createSkin, nativeMaterial);
        cache.push({Key: key, NativeMaterial: nativeMaterial, RenderNode: entity.RenderNode});
      }
      return idEntity;
    }
    CreateBox(params = {}, name = "Box", nativeMaterial = true) {
      const box = {
        Origin: params.Origin || [.5,.5,.5],
        HalfSizes: params.HalfSizes || [.5,.5,.5],
        Orientation: params.Orientation || [0,0,0,1],
      };
      return this.CreateEntityFromGeometry(name, box.HalfSizes, true, box, this.ParamsBox, geometryBuildBox, nativeMaterial);
    }
    CreateSphere(params = {}, name = "Sphere") {
      const p = {...llcGeometry.defaults, CellCount: [32, 32], Reverse: false, Radius: .5, ...params};
      return this.CreateEntityFromGeometry(name, Array(3).fill(p.Radius), true, p, this.ParamsSphere, llcGeometry.sphere);
    }
    CreateDisc(params = {}, name = "Disc") {
      const p = {...llcGeometry.defaults, Slices: 16, Radius: .5, ...params};
      return this.CreateEntityFromGeometry(name, [p.Radius, 0, p.Radius], true, p, this.ParamsDisc, llcGeometry.disc);
    }
    CreateTube(params = {}, name = "Tube") {
      const p = {...llcGeometry.defaults, CellCount: [16, 1], Reverse: false, RadiusYMin: [.45, .5], RadiusYMax: [.45, .5], Height: 1, ...params};
      const radius = Math.max(p.RadiusYMin[1], p.RadiusYMax[1]);
      return this.CreateEntityFromGeometry(name, Array(3).fill(radius), true, p, this.ParamsTube, llcGeometry.tube);
    }
    CreateCylinder(params = {}, name = "Cylinder") {
      const p = {...llcGeometry.defaults, CellCount: [16, 2], Reverse: false, Radius: [.5, .5], Height: 1, ...params};
      const radius = Math.max(...p.Radius);
      return this.CreateEntityFromGeometry(name, [radius, p.Height * .5, radius], true, p, this.ParamsCylinder, llcGeometry.cylinder);
    }
    SetColorDiffuse(entity, color) {
      const node = this.Scene.RenderNodes.RenderNodes[this.GetRenderNode(entity)];
      this.Scene.Graphics.Skins.get(node.Skin).Material.Color.Diffuse = Array.from(color);
    }
    Clone(idSource, cloneSkin, cloneSurfaces, cloneShaders) {
      const source = this.Entities.Entities[idSource];
      const idNew = this.Entities.Create();
      const entity = this.Entities.Entities[idNew];
      entity.RenderNode = source.RenderNode === EID_INVALID ? EID_INVALID
        : this.Scene.Clone(source.RenderNode, cloneSkin, cloneSurfaces, cloneShaders);
      entity.RigidBody = source.RigidBody === EID_INVALID ? EID_INVALID
        : this.Integrator.Clone(source.RigidBody);
      entity.Parent = source.Parent;
      for(const idChild of this.Entities.Children[idSource]) {
        const idNewChild = this.Clone(idChild, cloneSkin, cloneSurfaces, cloneShaders);
        this.Entities.Entities[idNewChild].Parent = idNew;
        this.Entities.Children[idNew].push(idNewChild);
      }
      return idNew;
    }
    SetPosition(idEntity, position) { this.Integrator.SetPosition(this.GetRigidBody(idEntity), position); }
    SetOrientation(idEntity, orientation) { this.Integrator.SetOrientation(this.GetRigidBody(idEntity), orientation); }
    SetVelocity(idEntity, velocity) { this.Integrator.SetVelocity(this.GetRigidBody(idEntity), velocity); }
    SetAcceleration(idEntity, acceleration) { this.Integrator.SetAcceleration(this.GetRigidBody(idEntity), acceleration); }
    SetRotation(idEntity, rotation) { this.Integrator.SetRotation(this.GetRigidBody(idEntity), rotation); }
    SetMass(idEntity, mass) { this.Integrator.SetMass(this.GetRigidBody(idEntity), mass); }
    AddForceAtPoint(idEntity, force, point) { this.Integrator.AddForceAtPoint(this.GetRigidBody(idEntity), force, point); }
    SetMeshPosition(idEntity, position) {
      const node = this.GetRenderNode(idEntity);
      const model = this.Scene.RenderNodes.BaseTransforms[node].Model;
      model[12] = position[0];
      model[13] = position[1];
      model[14] = position[2];
    }
    SetParent(idEntity, idParent) { this.Entities.SetParent(idEntity, idParent); }
    Update(duration) {
      this.Integrator.Integrate(duration);
      this.UpdateTransforms();
    }
    UpdateTransforms() {
      const {m4} = llcMath;
      const nodes = this.Scene.RenderNodes;
      const identity = m4.create();
      const update = (id, parentModel) => {
        const entity = this.Entities.Entities[id];
        const transforms = entity.RenderNode === EID_INVALID ? null : nodes.Transforms[entity.RenderNode];
        const local = entity.RigidBody === EID_INVALID ? null : this.Integrator.GetTransform(entity.RigidBody);
        if(this.DoubleWorldTransforms && transforms && !(transforms.Model instanceof Float64Array))
          transforms.Model = new Float64Array(transforms.Model);
        let world = local || parentModel;
        if(parentModel && local)
          world = m4.multiply(transforms ? transforms.Model : this.DoubleWorldTransforms ? new Float64Array(16) : m4.create(), parentModel, local);
        if(transforms) {
          if(world !== transforms.Model) m4.copy(transforms.Model, world || identity);
          if(!m4.invert(transforms.ModelInverse, transforms.Model))
            m4.copy(transforms.ModelInverse, identity);
          m4.transpose(transforms.ModelInverseTranspose, transforms.ModelInverse);
          world = transforms.Model;
        }
        for(const child of this.Entities.Children[id]) update(child, world);
      };
      for(let id = 0; id < this.Entities.size(); ++id)
        if(this.Entities.Entities[id].Parent === EID_INVALID) update(id, null);
    }
  }

  return {EID_INVALID, SResourceManager, SVirtualEntityManager, SRenderNodeManager, SEngineGraphics, SEngineScene, SRigidBodyIntegrator, SEngine, geometryBuildBox};
})();

// Friday source: llc_scene_io.js
"use strict";

// Packed scene stream from llc_engine_scene.h and llc_engine_rendernode.h.
// Shader functions, fonts and the renderer's transient caches are runtime resources.
const llcSceneIO = (() => {
  class Stream {
    constructor(input) {
      this.reading = input !== undefined;
      this.bytes = input instanceof Uint8Array ? input : new Uint8Array(input ?? 1024);
      this.view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
      this.offset = 0;
    }
    take(size) {
      const start = this.offset, end = start + size;
      if(end > this.bytes.length) {
        if(this.reading) throw new RangeError("Truncated LLC scene");
        const larger = new Uint8Array(Math.max(end, this.bytes.length * 2));
        larger.set(this.bytes);
        this.bytes = larger;
        this.view = new DataView(larger.buffer);
      }
      this.offset = end;
      return start;
    }
    number(type, size, value) {
      const start = this.take(size);
      if(this.reading) return this.view["get" + type](start, true);
      this.view["set" + type](start, value, true);
      return value;
    }
    count(value) {
      if(this.reading) {
        const head = this.number("Uint8", 1), width = head & 3;
        let n = (head >>> 2) * 256 ** width;
        for(let i = 0; i < width; ++i) n += this.number("Uint8", 1) * 256 ** i;
        return n;
      }
      if(value > 0x3fffffff) throw new RangeError("View exceeds packedu32");
      let width = 0;
      while(value >= 64 * 256 ** width) ++width;
      this.number("Uint8", 1, Math.floor(value / 256 ** width) * 4 + width);
      for(let i = 0; i < width; ++i) this.number("Uint8", 1, Math.floor(value / 256 ** i) & 255);
      return value;
    }
  }

  const scalar = (type, size) => (s, v) => s.number(type, size, v);
  const u8 = scalar("Uint8", 1), i8 = scalar("Int8", 1), u16 = scalar("Uint16", 2);
  const u32 = scalar("Uint32", 4), f32 = scalar("Float32", 4), f64 = scalar("Float64", 8);
  function items(s, value, length, element) {
    if(s.reading && length > s.bytes.length - s.offset) throw new RangeError("Invalid LLC array length");
    const result = s.reading ? [] : value;
    for(let i = 0; i < length; ++i) {
      const item = element(s, value?.[i]);
      if(s.reading) result.push(item);
    }
    return result;
  }
  const fixed = (length, element) => (s, v) => items(s, v, length, element);
  const array = element => (s, v) => items(s, v, s.count(v?.length ?? 0), element);
  const record = fields => (s, v) => {
    const result = s.reading ? {} : v;
    for(const [key, field] of Object.entries(fields)) {
      const value = field(s, v?.[key]);
      if(s.reading) result[key] = value;
    }
    return result;
  };
  function blob(s, v) {
    const size = s.count(v?.byteLength ?? 0), start = s.take(size);
    if(s.reading) return s.bytes.slice(start, start + size);
    if(size) s.bytes.set(new Uint8Array(v.buffer, v.byteOffset, size), start);
  }
  const encoder = new TextEncoder(), decoder = new TextDecoder("utf-8", {fatal: true});
  function label(s, v) {
    if(s.reading) return decoder.decode(blob(s));
    blob(s, encoder.encode(v));
  }
  function enumeration(base, names) {
    return (s, v) => {
      if(s.reading) { const id = base(s); return names[id] ?? id; }
      const id = typeof v === "number" ? v : Object.keys(names).find(key => names[key] === v);
      if(id === undefined) throw new RangeError("Unknown LLC enum value " + v);
      base(s, Number(id));
    };
  }

  const formatNames = {2055: "Uint8Array", 2063: "Uint16Array", 2079: "Uint32Array",
    4639: "Float32x2", 8735: "Float32x3"};
  const typed = {Uint16Array, Uint32Array, Float32x2: Float32Array, Float32x3: Float32Array};
  const buffDesc = record({Format: enumeration(u32, formatNames), Usage: enumeration(u8,
    ["Position", "Index", "Color", "ColorIndex", "Normal", "UV", "Shadow", "Light", "BlendIndex", "BlendWeight", "Palette", "RasterSource", "RasterDestination"]),
    PitchStride: u8});
  function buffer(s, v) {
    const Desc = buffDesc(s, v?.Desc);
    const pitch = u16(s, (v?.Desc.PitchRow ?? 0) | ((v?.Desc.Frequency ?? 0) << 15));
    const data = blob(s, v?.Data);
    if(s.reading) {
      Desc.PitchRow = pitch & 32767;
      Desc.Frequency = pitch >>> 15;
      const Type = typed[Desc.Format];
      return {Desc, Data: Type ? new Type(data.buffer) : data};
    }
  }
  const surface = record({Desc: record({ColorType: enumeration(u8, {6: "RGBA", 8: "BGRA"}), BitDepth: i8,
    MethodCompression: i8, MethodFilter: i8, MethodInterlace: i8, Dimensions: fixed(2, u16)}), Data: blob});
  const mesh = record({Desc: record({Type: enumeration(u8, ["Point", "Line", "Triangle", "Quad"]),
    Mode: enumeration(u8, ["List", "Strip", "Fan"]), NormalMode: enumeration(u8, ["Point", "Line", "Triangle", "Quad"])}),
    GeometryBuffers: array(u32), ConstantBuffers: array(u32), GeometrySlices: array(record({Slice: fixed(2, u32)}))});
  const vector = fixed(3, f32), rgba = fixed(4, f32), matrix = fixed(16, f32);
  const color = record({Diffuse: rgba, Ambient: rgba, Specular: rgba});
  const material = record({Color: color, Emission: vector, SpecularPower: f32});
  const skin = record({Material: material, Textures: array(u32)});
  const constants = record({Material: material, MVP: matrix, Model: matrix, ModelInverse: matrix,
    ModelInverseTranspose: matrix, NodeSize: vector, PaddingC: f32});
  const flagNames = ["NoAmbient", "NoDiffuse", "NoSpecular", "NoAlphaTest", "NoAlphaBlend", "NoDraw"];
  function flags(s, v) {
    if(s.reading) {
      const bits = u8(s);
      return Object.fromEntries(flagNames.map((name, bit) => [name, !!(bits & (1 << bit))]));
    }
    u8(s, flagNames.reduce((bits, name, bit) => bits | (Number(!!v[name]) << bit), 0));
  }
  const node = record({Mesh: u32, Slice: u32, Shader: u32, Skin: u32});
  const light = record({Type: u8, Index: u16});
  const camera = record({Position: vector, Target: vector, NearFar: fixed(2, f32), Angle: f64, Zoom: f64,
    Front: vector, Up: vector, Right: vector});
  const resources = {Buffers: buffer, Surfaces: surface, Meshes: mesh, Skins: skin};
  const lights = {LightsDirectional: record({Direction: vector, Color: color}), LightsPoint: record({Color: color, Range: f32}),
    LightsSpot: record({Direction: vector, Color: color, SpotPower: f32, Range: f32})};

  function resource(s, manager) {
    const codec = resources[manager.Type];
    if(!codec) throw new TypeError("No native stream for " + manager.Type);
    const count = u32(s, manager.size());
    for(let i = 0; i < count; ++i) {
      if(!s.reading && !manager.Elements[i]) throw new Error("Cannot serialize empty " + manager.Type + " entry");
      const element = codec(s, manager.Elements[i]), name = label(s, manager.Names[i]);
      if(s.reading) manager.push_back(element, name);
    }
  }
  function graphics(s, target) {
    for(const key of Object.keys(resources)) resource(s, target[key]);
  }
  function nodes(s, manager) {
    for(const [key, codec] of Object.entries({RenderNodes: node, Flags: flags, Transforms: constants, BaseTransforms: constants})) {
      const values = array(codec)(s, manager[key]);
      if(s.reading) manager[key] = values;
      if(manager[key].length !== manager.size()) throw new RangeError("Mismatched render node arrays");
    }
    for(let i = 0; i < manager.size(); ++i) {
      for(const [key, codec] of [["Lights", light], ["Cameras", camera]]) {
        const values = array(codec)(s, manager[key][i]);
        if(s.reading) manager[key].push(values);
      }
    }
    for(const [key, codec] of Object.entries(lights)) {
      const values = items(s, manager[key], u32(s, manager[key].length), array(codec));
      if(s.reading) manager[key] = values;
    }
  }
  function save(scene) {
    const s = new Stream();
    graphics(s, scene.Graphics);
    nodes(s, scene.RenderNodes);
    return s.bytes.slice(0, s.offset);
  }
  function load(scene, input) {
    const s = new Stream(input), next = new gpkEngine.SEngineScene();
    graphics(s, next.Graphics);
    nodes(s, next.RenderNodes);
    // Commit after the entire scene validates. The shader and font registries are external.
    for(const key of Object.keys(resources)) scene.Graphics[key] = next.Graphics[key];
    scene.RenderNodes = next.RenderNodes;
    return s.offset;
  }
  function savePart(codec, value) {
    const s = new Stream();
    codec(s, value);
    return s.bytes.slice(0, s.offset);
  }
  function loadPart(codec, target, input) {
    const s = new Stream(input), next = new target.constructor(target.Type);
    codec(s, next);
    const keys = codec === graphics ? Object.keys(resources) : Object.keys(next);
    for(const key of keys) target[key] = next[key];
    return s.offset;
  }
  return {save, load,
    saveManager: value => savePart(resource, value), loadManager: (target, input) => loadPart(resource, target, input),
    saveGraphics: value => savePart(graphics, value), loadGraphics: (target, input) => loadPart(graphics, target, input),
    saveNodes: value => savePart(nodes, value), loadNodes: (target, input) => loadPart(nodes, target, input)};
})();

// Friday source: galaxy_explosion.js
"use strict";

// Galaxy Hell explosion behavior represented entirely by gpk_engine resources.
// The ssiege-style game owner creates and updates this entity/node/skin/body state.
const galaxyExplosion = (() => {
  const {m4, n3, quat} = llcMath;
  function randomDirection(random, rotateZ = false) {
    const angleX = random() * Math.PI * 2;
    const angleY = random() * Math.PI * 2;
    const x = -Math.cos(angleX) * Math.sin(angleY);
    const y = Math.sin(angleX);
    const z = Math.cos(angleX) * Math.cos(angleY);
    if(!rotateZ) return n3.fromValues(x, y, z);
    const angleZ = random() * Math.PI * 2;
    return n3.fromValues(x * Math.cos(angleZ) - y * Math.sin(angleZ), x * Math.sin(angleZ) + y * Math.cos(angleZ), z);
  }

  class SExplosion {
    constructor(engine, source, random = Math.random) {
      this.Source = source;
      this.Random = random;
      this.Slices = [];
      this.Parts = [];
      this.PartDirections = [];
      this.VelocityScratch = n3.create();
      this.Debris = [];
      this.DebrisDirections = [];
      this.DebrisSpeed = [];
      this.DebrisBrightness = [];
      this.Active = false;
      this.Center = n3.create();
      this.SparkPosition = n3.create();

      const scene = engine.Scene;
      const graphics = scene.Graphics;
      const sourceNode = scene.RenderNodes.RenderNodes[engine.GetRenderNode(source)];
      const mesh = graphics.Meshes.Elements[sourceNode.Mesh];
      const indices = graphics.Buffers.Elements[mesh.GeometryBuffers[0]].Data;
      this.IndexMesh = sourceNode.Mesh;
      this.IndexImage = graphics.Skins.Elements[sourceNode.Skin].Textures[0];

      for(let offset = 0; offset < indices.length; offset += 3) {
        const part = engine.Clone(source, false, false, false);
        const nodeId = engine.GetRenderNode(part);
        scene.RenderNodes.RenderNodes[nodeId].Slice = mesh.GeometrySlices.push({Slice: [offset, 3]}) - 1;
        scene.RenderNodes.Flags[nodeId].NoDraw = true;
        this.Slices.push({Offset: offset, Count: 3});
        this.Parts.push(part);
      }

      const sparkSurface = graphics.Surfaces.Create({
        Desc: {ColorType: "RGBA", Dimensions: [1, 1]},
        Data: new Uint8Array([255, 192, 66, 255]),
      });
      const sparkSkin = graphics.Skins.Clone(sourceNode.Skin);
      graphics.Skins.Elements[sparkSkin].Textures[0] = sparkSurface;
      for(let particle = 0; particle < 20; ++particle) {
        const spark = engine.Clone(source, false, false, false);
        const nodeId = engine.GetRenderNode(spark);
        scene.RenderNodes.RenderNodes[nodeId].Skin = sparkSkin;
        scene.RenderNodes.Flags[nodeId].NoDraw = true;
        m4.fromScaling(scene.RenderNodes.BaseTransforms[nodeId].Model, [.035, .035, .035]);
        this.Debris.push(spark);
      }
    }
    LaunchBody(engine, entity, position, orientation, direction, speed, spin) {
      const integrator = engine.Integrator;
      const body = engine.GetRigidBody(entity);
      const frame = integrator.Frames[body];
      n3.set(frame.AccumulatedForce, 0, 0, 0);
      n3.set(frame.AccumulatedTorque, 0, 0, 0);
      integrator.SetPosition(body, position);
      integrator.SetOrientation(body, orientation);
      integrator.SetVelocity(body, n3.scale(n3.create(), direction, speed));
      integrator.SetRotation(body, spin);
      integrator.SetAcceleration(body, [0, 0, 0]);
      integrator.SetMass(body, 1);
      integrator.Masses[body].LinearDamping = 1;
      integrator.Masses[body].AngularDamping = 1;
      engine.Scene.RenderNodes.Flags[engine.GetRenderNode(entity)].NoDraw = false;
    }
    Start(engine) {
      engine.UpdateTransforms();
      const sourceNode = engine.GetRenderNode(this.Source);
      const sourceModel = engine.Scene.RenderNodes.Transforms[sourceNode].Model;
      const orientation = engine.Integrator.Centers[engine.GetRigidBody(this.Source)].Orientation;
      const center = n3.fromValues(sourceModel[12], sourceModel[13], sourceModel[14]);
      n3.copy(this.Center, center);
      engine.Scene.RenderNodes.Flags[sourceNode].NoDraw = true;
      this.Active = true;

      for(let slice = 0; slice < this.Slices.length; ++slice) {
        const direction = randomDirection(this.Random, true);
        const spin = n3.fromValues(0, 0, 0);
        if(slice % 2) spin[2] = 2;
        else if(slice % 3) spin[0] = 2;
        else if(slice % 5) spin[1] = 2;
        this.PartDirections[slice] = direction;
        this.LaunchBody(engine, this.Parts[slice], center, orientation, direction, 13, spin);
      }
      for(let index = 0; index < this.Debris.length; ++index) {
        const spark = this.Debris[index];
        const direction = randomDirection(this.Random);
        this.DebrisDirections[index] = direction;
        this.DebrisSpeed[index] = 13;
        this.DebrisBrightness[index] = 2.8;
        this.LaunchBody(engine, spark, center, orientation, direction, 13, [0, 0, 0]);
        engine.Integrator.Flags[engine.GetRigidBody(spark)].Active = false;
      }
    }
    Update(engine, duration) {
      if(!this.Active) return;
      const integrator = engine.Integrator;
      if(duration > 0) {
        for(let index = 0; index < this.Parts.length; ++index) {
          const body = engine.GetRigidBody(this.Parts[index]);
          const speed = n3.length(integrator.Forces[body].Velocity);
          if(speed <= 4) continue;
          const nextSpeed = Math.max(4, speed - duration * Math.floor(this.Random() * 16));
          n3.scale(this.VelocityScratch, this.PartDirections[index], nextSpeed);
          integrator.SetVelocity(body, this.VelocityScratch);
        }
      }
      for(let index = 0; index < this.Debris.length; ++index) {
        const spark = this.Debris[index];
        const flags = engine.Scene.RenderNodes.Flags[engine.GetRenderNode(spark)];
        if(flags.NoDraw) continue;
        const body = engine.GetRigidBody(spark);
        const direction = this.DebrisDirections[index];
        const speed = this.DebrisSpeed[index];
        n3.scaleAndAdd(this.SparkPosition, integrator.Centers[body].Position, direction, speed * duration);
        this.DebrisBrightness[index] -= duration;
        if(this.DebrisBrightness[index] < 0 || n3.dot(n3.subtract(this.VelocityScratch, this.SparkPosition, this.Center), direction) < 0) {
          flags.NoDraw = true;
          integrator.Flags[body].Active = false;
          continue;
        }
        integrator.SetPosition(body, this.SparkPosition);
        this.DebrisSpeed[index] = speed - duration * Math.floor(this.Random() * 16) * (speed < 0 ? 5 : 1);
        n3.scale(this.VelocityScratch, direction, this.DebrisSpeed[index]);
        integrator.SetVelocity(body, this.VelocityScratch);
        integrator.Flags[body].Active = false;
      }
    }
  }

  // Integral of Galaxy Hell's death slowdown: 1 -> .1 at -.35/s, then back at +.45/s.
  // Integrating the ramp also handles a long frame crossing either turning point.
  function advanceDeathClock(clock, seconds) {
    if(clock.Age === Infinity || seconds === 0) return seconds;
    const down = .9 / .35, up = .9 / .45;
    function elapsed(age) {
      const a = Math.min(age, down), b = Math.min(Math.max(0, age - down), up);
      return a * (1 - .175 * a) + b * (.1 + .225 * b) + Math.max(0, age - down - up);
    }
    const end = clock.Age + seconds, delta = elapsed(end) - elapsed(clock.Age);
    clock.Age = end >= down + up ? Infinity : end;
    return delta;
  }

  class ShipBreakup {
    constructor(engine, part, ship, pose, atCore, unit) {
      this.Node = part.Node;
      this.Ship = ship.Entity;
      this.Core = atCore;
      this.Origin = n3.copy(n3.create(), atCore ? ship.Position : part.Position);
      this.Sink = this.Origin;
      this.Center = n3.copy(n3.create(), this.Origin);
      this.Age = 0;
      this.Lifetime = atCore ? 2.8 : 2;
      this.Speed = (atCore ? 13 : 60) * unit;
      this.Radius = this.Void = 0;
      this.Scale = 1;
      this.Basis = new m4(pose);
      this.Basis[12] = this.Basis[13] = this.Basis[14] = 0;
      this.Spin = quat.create();
      this.Rotation = m4.create();
      const {Graphics, RenderNodes} = engine.Scene;
      const node = RenderNodes.RenderNodes[this.Node];
      const mesh = Graphics.Meshes.Elements[node.Mesh];
      const [first, count] = mesh.GeometrySlices[node.Slice].Slice;
      this.Shards = [];
      for(let offset = first; offset < first + count;) {
        const size = Math.min(first + count - offset, (1 + Math.floor(Math.random() * 31)) * 3);
        this.Shards.push({Slice: [offset, size], Model: m4.create(), Direction: randomDirection(Math.random, true),
          Axis: randomDirection(Math.random), Spin: 2 * (Math.random() < .5 ? -1 : 1)});
        offset += size;
      }
      // One point stream per burst. The first point is the void, the remainder are sparks.
      this.Points = new Float32Array((1 + (atCore ? 80 : 20)) * 4);
      this.Points[3] = -1;
      for(let i = 4; i < this.Points.length; i += 4) {
        const direction = randomDirection(Math.random);
        const scatter = .45 + .55 * Math.random();
        for(let axis = 0; axis < 3; ++axis) this.Points[i + axis] = direction[axis] * scatter;
        this.Points[i + 3] = scatter;
      }
      this.Update(0);
    }
    Update(seconds) {
      this.Age = Math.min(this.Lifetime, this.Age + seconds);
      const turn = .60 * this.Lifetime, t = Math.min(this.Age, turn);
      const inward = (this.Age - t) / (this.Lifetime - turn);
      const pull = inward * inward;
      this.Radius = this.Speed * t * (1 - .5 * t / turn) * (1 - pull);
      this.Scale = 1 - pull;
      this.Void = this.Core ? Math.sin(Math.PI * inward) : 0;
      for(let i = 0; i < 3; ++i) this.Center[i] = this.Origin[i] + (this.Sink[i] - this.Origin[i]) * pull;
      for(const shard of this.Shards) {
        quat.setAxisAngle(this.Spin, shard.Axis, shard.Spin * this.Age);
        m4.fromRotationTranslation(this.Rotation, this.Spin, this.Center);
        m4.multiply(shard.Model, this.Rotation, this.Basis);
        for(let i = 0; i < 12; ++i) shard.Model[i] *= this.Scale;
        for(let i = 0; i < 3; ++i) shard.Model[12 + i] += shard.Direction[i] * this.Radius;
      }
      return this.Age < this.Lifetime;
    }
  }

  return {SExplosion, ShipBreakup, advanceDeathClock};
})();

// Friday source: galaxy_game.js
"use strict";

// Galaxy Hell behavior arranged like ssiege: the game owns state and SEngine,
// while the browser presenter only reads the engine scene and forwards input.
const galaxyGame = (() => {
  const {SYSTEM_EVENT, EVENT_KEYBOARD, EVENT_MOUSE, SEventQueue} = llcEvent;

  class SGalaxyGame {
    constructor(random = Math.random) {
      this.Engine = new gpkEngine.SEngine();
      this.Cube = gpkEngine.EID_INVALID;
      this.Explosions = [];
      this.Random = random;
      this.Events = new SEventQueue();
    }
  }

  function galaxyGameSetup(world) {
    world.Cube = world.Engine.CreateBox({Origin: [1, 1, 1], HalfSizes: [1, 1, 1]}, "Logo cube", false);
    world.Engine.SetPosition(world.Cube, [0, 0, -12]);
    world.Explosions.push(new galaxyExplosion.SExplosion(world.Engine, world.Cube, world.Random));
    world.Engine.UpdateTransforms();
    return world.Cube;
  }

  function galaxyGameExplode(world) {
    if(!world.Explosions.length || world.Explosions[0].Active)
      return false;
    world.Explosions[0].Start(world.Engine);
    return true;
  }

  function galaxyGameUpdate(world, secondsElapsed, orientation) {
    for(const event of world.Events.Take()) {
      if(event.Type === SYSTEM_EVENT.Mouse) {
        const child = event.ExtractChild();
        if(child.Type === EVENT_MOUSE.Up && child.Data === 0) galaxyGameExplode(world);
      }
      else if(event.Type === SYSTEM_EVENT.Keyboard) {
        const child = event.ExtractChild();
        if(child.Type === EVENT_KEYBOARD.Down && (child.Data === "Enter" || child.Data === " "))
          galaxyGameExplode(world);
      }
    }
    if(orientation)
      world.Engine.SetOrientation(world.Cube, orientation);
    world.Engine.Update(secondsElapsed);
    let transformsInvalidated = false;
    for(const explosion of world.Explosions) {
      explosion.Update(world.Engine, secondsElapsed);
      transformsInvalidated ||= explosion.Active;
    }
    if(transformsInvalidated)
      world.Engine.UpdateTransforms();
  }

  return {SGalaxyGame, galaxyGameSetup, galaxyGameExplode, galaxyGameUpdate};
})();

// Friday source: cube.js
"use strict";

const cubeVertexShader = `
attribute vec4 aVertexPosition;
attribute vec2 aTextureCoord;
uniform mat4 uModelViewMatrix, uProjectionMatrix;
varying highp vec2 vTextureCoord;
void main() {
  gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition;
  vTextureCoord = aTextureCoord;
}
`;

const cubeFragmentShader = `
precision mediump float;
varying highp vec2 vTextureCoord;
uniform sampler2D uSampler;
void main() { gl_FragColor = texture2D(uSampler, vTextureCoord); }
`;

const circuitPaths = [
  [[18, 48], [92, 48], [92, 102], [119, 102]],
  [[18, 208], [72, 208], [72, 154], [119, 154]],
  [[238, 40], [172, 40], [172, 102], [137, 102]],
  [[238, 216], [184, 216], [184, 154], [137, 154]],
  [[34, 126], [86, 126], [86, 128], [119, 128]],
  [[222, 128], [170, 128], [137, 128]],
];

function pointOnCircuit(path, progress) {
  let total = 0;
  const lengths = [];
  for(let i = 1; i < path.length; ++i) {
    const length = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    lengths.push(length);
    total += length;
  }

  let distance = progress * total;
  for(let i = 0; i < lengths.length; ++i) {
    if(distance <= lengths[i]) {
      const ratio = lengths[i] ? distance / lengths[i] : 0;
      return [
        path[i][0] + (path[i + 1][0] - path[i][0]) * ratio,
        path[i][1] + (path[i + 1][1] - path[i][1]) * ratio,
      ];
    }
    distance -= lengths[i];
  }
  return path[path.length - 1];
}

function drawCubeTexture(context, size, time) {
  const scale = size / 256;
  context.save();
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const background = context.createLinearGradient(0, 0, 256, 256);
  background.addColorStop(0, "#07120d");
  background.addColorStop(1, "#0b0e12");
  context.fillStyle = background;
  context.fillRect(0, 0, 256, 256);

  context.strokeStyle = "rgba(97, 208, 149, 0.12)";
  context.lineWidth = 1;
  for(let coordinate = 16; coordinate < 256; coordinate += 16) {
    context.beginPath();
    context.moveTo(coordinate, 0);
    context.lineTo(coordinate, 256);
    context.moveTo(0, coordinate);
    context.lineTo(256, coordinate);
    context.stroke();
  }

  context.strokeStyle = "rgba(97, 208, 149, 0.72)";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.lineJoin = "round";
  for(const path of circuitPaths) {
    context.beginPath();
    context.moveTo(path[0][0], path[0][1]);
    for(let i = 1; i < path.length; ++i)
      context.lineTo(path[i][0], path[i][1]);
    context.stroke();
  }

  const pulse = (time * .24) % 1;
  for(let i = 0; i < circuitPaths.length; ++i) {
    const point = pointOnCircuit(circuitPaths[i], (pulse + i / circuitPaths.length) % 1);
    context.shadowColor = "#e3b341";
    context.shadowBlur = 12;
    context.fillStyle = "#e3b341";
    context.beginPath();
    context.arc(point[0], point[1], 5, 0, Math.PI * 2);
    context.fill();
  }
  context.shadowBlur = 0;

  context.fillStyle = "#101b17";
  context.strokeStyle = "#e8edf2";
  context.lineWidth = 3;
  context.fillRect(112, 92, 32, 72);
  context.strokeRect(112, 92, 32, 72);
  context.fillStyle = "#e8edf2";
  context.font = "700 18px Consolas, monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("IO", 128, 128);

  const scanY = (time * 42) % 256;
  const scan = context.createLinearGradient(0, scanY - 14, 0, scanY + 14);
  scan.addColorStop(0, "rgba(97, 208, 149, 0)");
  scan.addColorStop(.5, "rgba(97, 208, 149, 0.18)");
  scan.addColorStop(1, "rgba(97, 208, 149, 0)");
  context.fillStyle = scan;
  context.fillRect(0, scanY - 14, 256, 28);

  context.restore();
}

function compileCubeShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if(gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    return shader;
  console.error(gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

function createCubeProgram(gl) {
  const vertexShader = compileCubeShader(gl, gl.VERTEX_SHADER, cubeVertexShader);
  const fragmentShader = compileCubeShader(gl, gl.FRAGMENT_SHADER, cubeFragmentShader);
  if(!vertexShader || !fragmentShader)
    return null;

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if(gl.getProgramParameter(program, gl.LINK_STATUS))
    return program;
  console.error(gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

function createFrameStats() {
  const fps = document.getElementById("cube-fps");
  const frameTime = document.getElementById("cube-frame-time");
  const tooltip = document.getElementById("cube-tooltip");
  let previousFrame;
  return now => {
    if(previousFrame === undefined) {
      previousFrame = now;
      return;
    }
    const lastFrame = now - previousFrame;
    previousFrame = now;
    if(lastFrame <= 0)
      return;
    fps.textContent = `FPS ${(1000 / lastFrame).toFixed(2)}`;
    frameTime.textContent = `Frame ${lastFrame.toFixed(2)} ms`;
    tooltip.textContent = `${fps.textContent} · ${frameTime.textContent}`;
  };
}

function startCanvasFallback(canvas, frameStats) {
  const context = canvas.getContext("2d");
  if(!context)
    return 0;
  const render = now => {
    const width=Math.round(canvas.clientWidth*devicePixelRatio),height=Math.round(canvas.clientHeight*devicePixelRatio);
    if(width>0&&height>0&&(canvas.width!==width||canvas.height!==height)){canvas.width=width;canvas.height=height;}
    drawCubeTexture(context, canvas.width, now * .001);
    frameStats(now);
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
  return 1;
}

function startCube(gl, canvas, frameStats) {
  const game = new galaxyGame.SGalaxyGame();
  galaxyGame.galaxyGameSetup(game);
  const engine = game.Engine;
  const cube = game.Cube;
  const explosion = game.Explosions[0];
  const scene = engine.Scene;
  const graphics = scene.Graphics;
  const node = scene.RenderNodes.RenderNodes[engine.GetRenderNode(cube)];
  const mesh = graphics.Meshes.Elements[node.Mesh];
  const [indicesId, positionsId, , uvId] = mesh.GeometryBuffers;
  const indices = graphics.Buffers.Elements[indicesId].Data;
  const positions = graphics.Buffers.Elements[positionsId].Data;
  const uv = graphics.Buffers.Elements[uvId].Data;
  const vertices = new Float32Array(positions.length / 3 * 5);
  for(let vertex = 0; vertex < positions.length / 3; ++vertex) {
    vertices.set(positions.subarray(vertex * 3, vertex * 3 + 3), vertex * 5);
    vertices.set(uv.subarray(vertex * 2, vertex * 2 + 2), vertex * 5 + 3);
  }
  const skin = graphics.Skins.Elements[node.Skin];
  const sourceSurface = skin.Textures[0];
  const surface = graphics.Surfaces.Elements[sourceSurface];

  const program = createCubeProgram(gl);
  if(!program)
    return 0;
  gl.useProgram(program);

  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const indexType = indices.BYTES_PER_ELEMENT === 1 ? gl.UNSIGNED_BYTE
    : indices.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
  if(indices.BYTES_PER_ELEMENT === 4 && !gl.getExtension("OES_element_index_uint"))
    return 0;

  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

  const positionLocation = gl.getAttribLocation(program, "aVertexPosition");
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 20, 0);

  const textureCoordinateLocation = gl.getAttribLocation(program, "aTextureCoord");
  gl.enableVertexAttribArray(textureCoordinateLocation);
  gl.vertexAttribPointer(textureCoordinateLocation, 2, gl.FLOAT, false, 20, 12);

  const samplerLocation = gl.getUniformLocation(program, "uSampler");
  const modelViewLocation = gl.getUniformLocation(program, "uModelViewMatrix");
  const projectionLocation = gl.getUniformLocation(program, "uProjectionMatrix");

  const textureCanvas = document.createElement("canvas");
  textureCanvas.width = textureCanvas.height = 256;
  const textureContext = textureCanvas.getContext("2d");
  drawCubeTexture(textureContext, 256, 0);
  surface.Desc.Dimensions = [256, 256];
  surface.Data = new Uint8Array(textureContext.getImageData(0, 0, 256, 256).data.buffer);

  const gpuTextures = new Map();
  let boundSurface = gpkEngine.EID_INVALID;
  const bindSurface = id => {
    if(boundSurface === id) return;
    let texture = gpuTextures.get(id);
    if(!texture) {
      const source = graphics.Surfaces.Elements[id];
      texture = gl.createTexture();
      gpuTextures.set(id, texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, source.Desc.Dimensions[0], source.Desc.Dimensions[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, source.Data);
    }
    else {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    }
    boundSurface = id;
  };
  bindSurface(sourceSurface);
  gl.uniform1i(samplerLocation, 0);

  const {m4, quat, n3} = llcMath;
  const projection = m4.create();
  const modelView = m4.create();
  const orientation = quat.create();
  const rotationAxis = n3.normalize(n3.create(), [1, 1, 1]);
  m4.perspective(projection, Math.PI / 4, canvas.width / canvas.height, .1, 100);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LESS);
  gl.disable(gl.CULL_FACE);

  const sourceNode = engine.GetRenderNode(cube);
  const projected = new Float32Array(positions.length / 3 * 2);
  const hitModel = m4.create();
  const hitTransform = m4.create();
  const hitVertex = n3.create();
  const hitCube = (clientX, clientY) => {
    if(explosion.Active || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return false;
    const bounds = canvas.getBoundingClientRect();
    if(!bounds.width || !bounds.height) return false;
    const x = (clientX - bounds.left) / bounds.width * 2 - 1;
    const y = 1 - (clientY - bounds.top) / bounds.height * 2;
    m4.multiply(hitModel, scene.RenderNodes.Transforms[sourceNode].Model, scene.RenderNodes.BaseTransforms[sourceNode].Model);
    m4.multiply(hitTransform, projection, hitModel);
    for(let index = 0; index < positions.length / 3; ++index) {
      n3.set(hitVertex, positions[index * 3], positions[index * 3 + 1], positions[index * 3 + 2]);
      n3.transformMat4(hitVertex, hitVertex, hitTransform);
      projected[index * 2] = hitVertex[0];
      projected[index * 2 + 1] = hitVertex[1];
    }
    for(let index = 0; index < indices.length; index += 3) {
      const a = indices[index] * 2;
      const b = indices[index + 1] * 2;
      const c = indices[index + 2] * 2;
      const ab = (x - projected[a]) * (projected[b + 1] - projected[a + 1]) - (y - projected[a + 1]) * (projected[b] - projected[a]);
      const bc = (x - projected[b]) * (projected[c + 1] - projected[b + 1]) - (y - projected[b + 1]) * (projected[c] - projected[b]);
      const ca = (x - projected[c]) * (projected[a + 1] - projected[c + 1]) - (y - projected[c + 1]) * (projected[a] - projected[c]);
      if((ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0)) return true;
    }
    return false;
  };

  canvas.setAttribute("role", "button");
  const {SYSTEM_EVENT, EVENT_KEYBOARD, EVENT_MOUSE} = llcEvent;
  canvas.setAttribute("aria-label", "Explode the rotating 3D cube");
  canvas.tabIndex = 0;
  canvas.addEventListener("pointermove", event => {
    canvas.style.cursor = hitCube(event.clientX, event.clientY) ? "pointer" : "default";
  });
  canvas.addEventListener("click", event => {
    if(hitCube(event.clientX, event.clientY)) game.Events.EnqueueChild(SYSTEM_EVENT.Mouse, EVENT_MOUSE.Up, 0);
  });
  canvas.addEventListener("keydown", event => {
    if(event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    game.Events.EnqueueChild(SYSTEM_EVENT.Keyboard, EVENT_KEYBOARD.Down, event.key);
  });

  const drawEntity = entity => {
    const nodeId = engine.GetRenderNode(entity);
    if(nodeId === gpkEngine.EID_INVALID || scene.RenderNodes.Flags[nodeId].NoDraw) return;
    const renderNode = scene.RenderNodes.RenderNodes[nodeId];
    const renderMesh = graphics.Meshes.Elements[renderNode.Mesh];
    const renderSkin = graphics.Skins.Elements[renderNode.Skin];
    bindSurface(renderSkin.Textures[0]);
    m4.multiply(modelView, scene.RenderNodes.Transforms[nodeId].Model, scene.RenderNodes.BaseTransforms[nodeId].Model);
    gl.uniformMatrix4fv(modelViewLocation, false, modelView);
    const slice = renderMesh.GeometrySlices[renderNode.Slice].Slice;
    gl.drawElements(gl.TRIANGLES, slice[1], indexType, slice[0] * indices.BYTES_PER_ELEMENT);
  };

  let textureTime = -1;
  let lastRenderTime;
  const render = now => {
    const width=Math.round(canvas.clientWidth*devicePixelRatio),height=Math.round(canvas.clientHeight*devicePixelRatio);
    if(width>0&&height>0&&(canvas.width!==width||canvas.height!==height)){
      canvas.width=width;canvas.height=height;
      m4.perspective(projection,Math.PI/4,width/height,.1,100);
      gl.viewport(0,0,width,height);
    }
    const time = now * .001;
    const duration = lastRenderTime === undefined ? 0 : Math.min(Math.max((now - lastRenderTime) * .001, 0), .05);
    lastRenderTime = now;
    if(time - textureTime >= 1 / 30) {
      drawCubeTexture(textureContext, 256, time);
      surface.Data = new Uint8Array(textureContext.getImageData(0, 0, 256, 256).data.buffer);
      bindSurface(sourceSurface);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, surface.Data);
      textureTime = time;
    }

    gl.clearColor(.043, .055, .071, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    quat.setAxisAngle(orientation, rotationAxis, time * .5);
    galaxyGame.galaxyGameUpdate(game, duration, orientation);
    gl.uniformMatrix4fv(projectionLocation, false, projection);
    for(let entity = 0; entity < engine.Entities.size(); ++entity)
      drawEntity(entity);
    frameStats(now);
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
  return 1;
}

function initLogo() {
  const canvas = document.getElementById("hero-cube-canvas");
  const gl = canvas.getContext("webgl");
  const frameStats = createFrameStats();
  return gl ? startCube(gl, canvas, frameStats) : startCanvasFallback(canvas, frameStats);
}
