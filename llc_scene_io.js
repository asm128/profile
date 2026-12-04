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
