"use strict";

// Direct JavaScript translation of the current LLC engine ownership and runtime
// contracts in llc_engine_entity.h, llc_engine_rendernode.h,
// llc_engine_renderbuffer.h/.cpp, llc_engine_rendermesh.h,
// llc_engine_scene.h/.cpp, llc_engine.h/.cpp and llc_rigid_body.h/.cpp.
const llcEngineDirect = (() => {
  const {f32, n3f32, random, removeUnordered} = galaxyHellState;
  const {
    quatf32, m4f32, m3f32, SBodyForces, SBodyMass, SBodyCenter,
    SBodyFlags, SBodyFrame, SRigidBodyIntegrator,
  } = galaxyHellPhysics;

  const EID_INVALID = 0xFFFFFFFF;
  const INDEX_INVALID = 0xFFFFFFFF;

  const BUFFER_USAGE = Object.freeze({
    Position: 0, Index: 1, Color: 2, ColorIndex: 3, Normal: 4, UV: 5,
    Shadow: 6, Light: 7, BlendIndex: 8, BlendWeight: 9, Palette: 10,
    RasterSource: 11, RasterDestination: 12, Bitfield: 100,
  });
  const ELEMENT_FREQUENCY = Object.freeze({Element: 0, Instance: 1, Bitfield: 2, BitfieldSizeMask: 12});
  const NORMAL_MODE = Object.freeze({Point: 0, Line: 1, Triangle: 2, Quad: 3});
  const MESH_MODE = Object.freeze({List: 0, Strip: 1, Fan: 2});
  const GEOMETRY_TYPE = Object.freeze({Point: 0, Line: 1, Triangle: 2, Quad: 3});
  const LIGHT_TYPE = Object.freeze({Directional: 0, Point: 1, Spot: 2});
  const COLOR_TYPE = Object.freeze({GRAYSCALE: 0, RGB: 2, PALETTE: 3, GRAYSCALE_ALPHA: 4, RGBA: 6, BGR: 7, BGRA: 8, FILE: 255});

  const ASCII_PALETTE = Object.freeze([
    0xFF000000, 0xFF800000, 0xFF008000, 0xFF808000,
    0xFF000080, 0xFF800080, 0xFF008080, 0xFFC0C0C0,
    0xFF808080, 0xFFFF0000, 0xFF00FF00, 0xFFFFFF00,
    0xFF0000FF, 0xFFFF00FF, 0xFF00FFFF, 0xFFFFFFFF,
  ]);

  class SDataTypeID {
    constructor(sizeInBits = 1, elementCount = 1, isFloat = false, isSigned = true, isNorm = false, elementPad = false, isBigEndian = false) {
      this.SizeInBits = (sizeInBits - 1) & 0x7F;
      this.ElementPad = elementPad ? 1 : 0;
      this.IsBigEndian = isBigEndian ? 1 : 0;
      this.IsFloat = isFloat ? 1 : 0;
      this.IsNorm = isNorm ? 1 : 0;
      this.IsSigned = isSigned ? 0 : 1;
      this.ElementCount = (elementCount - 1) & 0xFFFFF;
    }
    static copy(source) {
      const result = new SDataTypeID();
      result.SizeInBits = source.SizeInBits;
      result.ElementPad = source.ElementPad;
      result.IsBigEndian = source.IsBigEndian;
      result.IsFloat = source.IsFloat;
      result.IsNorm = source.IsNorm;
      result.IsSigned = source.IsSigned;
      result.ElementCount = source.ElementCount;
      return result;
    }
    ElementBytes() {
      const elementBits = this.SizeInBits + 1;
      return (elementBits >>> 3) + ((elementBits & 7) ? 1 : 0);
    }
    TotalBytes() {
      const elementBits = this.SizeInBits + 1;
      const elementCount = this.ElementCount + 1;
      return this.ElementPad
        ? this.ElementBytes() * elementCount
        : ((elementBits * elementCount) >>> 3) + (((elementBits * elementCount) & 7) ? 1 : 0);
    }
    Packed() {
      return (
        this.SizeInBits
        | (this.ElementPad << 7)
        | (this.IsBigEndian << 8)
        | (this.IsFloat << 9)
        | (this.IsNorm << 10)
        | (this.IsSigned << 11)
        | (this.ElementCount << 12)
      ) >>> 0;
    }
    static FromPacked(value) {
      const result = new SDataTypeID();
      result.SizeInBits = value & 0x7F;
      result.ElementPad = (value >>> 7) & 1;
      result.IsBigEndian = (value >>> 8) & 1;
      result.IsFloat = (value >>> 9) & 1;
      result.IsNorm = (value >>> 10) & 1;
      result.IsSigned = (value >>> 11) & 1;
      result.ElementCount = (value >>> 12) & 0xFFFFF;
      return result;
    }
  }

  const DATA_TYPE_UINT8 = Object.freeze(new SDataTypeID(8, 1, false, false));
  const DATA_TYPE_UINT16 = Object.freeze(new SDataTypeID(16, 1, false, false));
  const DATA_TYPE_UINT32 = Object.freeze(new SDataTypeID(32, 1, false, false));
  const DATA_TYPE_FLOAT32_2 = Object.freeze(new SDataTypeID(32, 2, true, true));
  const DATA_TYPE_FLOAT32_3 = Object.freeze(new SDataTypeID(32, 3, true, true));

  const colorFromBGRA = value => ({
    r: f32(((value >>> 16) & 0xFF) / 255),
    g: f32(((value >>> 8) & 0xFF) / 255),
    b: f32((value & 0xFF) / 255),
    a: f32(((value >>> 24) & 0xFF) / 255),
  });
  const copyColor = value => ({r: f32(value.r), g: f32(value.g), b: f32(value.b), a: f32(value.a)});
  const scaleColor = (value, scale) => ({r: f32(value.r * scale), g: f32(value.g * scale), b: f32(value.b * scale), a: value.a});
  const copyN3 = value => new n3f32(value.x, value.y, value.z);

  class SEntity {
    constructor(source) {
      this.RenderNode = source ? source.RenderNode >>> 0 : INDEX_INVALID;
      this.RigidBody = source ? source.RigidBody >>> 0 : INDEX_INVALID;
      this.Parent = source ? source.Parent >>> 0 : EID_INVALID;
    }
  }

  class SVirtualEntityManager {
    constructor() {
      this.Entities = [];
      this.Names = [];
      this.Children = [];
    }
    size() { return this.Names.length; }
    clear() {
      this.Entities.length = 0;
      this.Names.length = 0;
      this.Children.length = 0;
      return 0;
    }
    Create() {
      this.Children.push(null);
      this.Names.push(new Uint8Array());
      return this.Entities.push(new SEntity()) - 1;
    }
    Delete(id) {
      removeUnordered(this.Children, id);
      removeUnordered(this.Names, id);
      removeUnordered(this.Entities, id);
      return this.Entities.length;
    }
    GetIndexParent(id) { return this.Entities[id].Parent; }
    GetIndexChild(id, iChild) { return this.Children[id][iChild]; }
    GetParent(id) { return this.Entities[this.GetIndexParent(id)]; }
    GetChild(id, iChild) { return this.Entities[this.GetIndexChild(id, iChild)]; }
    GetChildCount(id) { return this.Children[id] ? this.Children[id].length : 0; }
    GetChildren(id) { return this.Children[id] || [];
    }
    SetParent(id, idParent) {
      if(idParent !== EID_INVALID && idParent >= this.Entities.length)
        return -1;
      const oldParent = this.Entities[id].Parent;
      if(oldParent < this.Entities.length && this.Children[oldParent]) {
        const oldIndex = this.Children[oldParent].indexOf(id);
        if(oldIndex >= 0)
          this.Children[oldParent].splice(oldIndex, 1);
      }
      this.Entities[id].Parent = idParent >>> 0;
      if(idParent === EID_INVALID)
        return 0;
      const children = this.Children[idParent] || (this.Children[idParent] = []);
      return children.push(id) - 1;
    }
  }

  class SRenderNodeFlags {
    constructor(source) {
      this.NoAmbient = !!(source && source.NoAmbient);
      this.NoDiffuse = !!(source && source.NoDiffuse);
      this.NoSpecular = !!(source && source.NoSpecular);
      this.NoAlphaTest = !!(source && source.NoAlphaTest);
      this.NoAlphaBlend = !!(source && source.NoAlphaBlend);
      this.NoDraw = !!(source && source.NoDraw);
    }
    Packed() {
      return (this.NoAmbient ? 1 : 0)
        | (this.NoDiffuse ? 2 : 0)
        | (this.NoSpecular ? 4 : 0)
        | (this.NoAlphaTest ? 8 : 0)
        | (this.NoAlphaBlend ? 16 : 0)
        | (this.NoDraw ? 32 : 0);
    }
    static FromPacked(value) {
      return new SRenderNodeFlags({
        NoAmbient: value & 1, NoDiffuse: value & 2, NoSpecular: value & 4,
        NoAlphaTest: value & 8, NoAlphaBlend: value & 16, NoDraw: value & 32,
      });
    }
  }

  class SRenderNode {
    constructor(source) {
      this.Mesh = source ? source.Mesh >>> 0 : INDEX_INVALID;
      this.Slice = source ? source.Slice >>> 0 : INDEX_INVALID;
      this.Shader = source ? source.Shader >>> 0 : INDEX_INVALID;
      this.Skin = source ? source.Skin >>> 0 : INDEX_INVALID;
    }
  }

  class SRenderColor {
    constructor(source) {
      this.Diffuse = source ? copyColor(source.Diffuse) : {r: 1, g: 0, b: 0, a: 1};
      this.Ambient = source ? copyColor(source.Ambient) : {r: 0, g: 1, b: 0, a: 1};
      this.Specular = source ? copyColor(source.Specular) : {r: .75, g: .75, b: .75, a: 1};
    }
  }

  class SRenderMaterial {
    constructor(source) {
      this.Color = new SRenderColor(source && source.Color);
      this.Emission = source ? copyN3(source.Emission) : new n3f32();
      this.SpecularPower = source ? f32(source.SpecularPower) : 0;
    }
  }

  class SRenderNodeConstants {
    constructor(source) {
      this.Material = new SRenderMaterial(source && source.Material);
      this.MVP = source ? m4f32.copy(source.MVP) : new m4f32();
      this.Model = source ? m4f32.copy(source.Model) : new m4f32();
      this.ModelInverse = source ? m4f32.copy(source.ModelInverse) : new m4f32();
      this.ModelInverseTranspose = source ? m4f32.copy(source.ModelInverseTranspose) : new m4f32();
      this.NodeSize = source ? copyN3(source.NodeSize) : new n3f32();
      this.PaddingC = source ? f32(source.PaddingC) : 0;
    }
  }

  class SEngineSceneConstants {
    constructor(source) {
      this.View = source ? m4f32.copy(source.View) : new m4f32(new Float32Array(16));
      this.Perspective = source ? m4f32.copy(source.Perspective) : new m4f32(new Float32Array(16));
      this.Screen = source ? m4f32.copy(source.Screen) : new m4f32(new Float32Array(16));
      this.VP = source ? m4f32.copy(source.VP) : new m4f32(new Float32Array(16));
      this.VPS = source ? m4f32.copy(source.VPS) : new m4f32(new Float32Array(16));
      this.CameraPosition = source ? copyN3(source.CameraPosition) : new n3f32();
      this.CameraAngle = source ? f32(source.CameraAngle) : 0;
      this.CameraFront = source ? copyN3(source.CameraFront) : new n3f32();
      this.Time = source ? f32(source.Time) : 0;
      this.LightDirection = source ? copyN3(source.LightDirection) : new n3f32();
      this.LightSpotPower = source ? f32(source.LightSpotPower) : 0;
      this.LightPosition = source ? copyN3(source.LightPosition) : new n3f32();
      this.PaddingB = source ? f32(source.PaddingB) : 0;
    }
  }

  class SRenderLight {
    constructor(source) {
      this.Color = new SRenderColor(source && source.Color);
      this.Position = source ? copyN3(source.Position) : new n3f32();
      this.Range = source ? f32(source.Range) : 0;
      this.Direction = source ? copyN3(source.Direction) : new n3f32();
      this.SpotPower = source ? f32(source.SpotPower) : 0;
      this.Type = source ? source.Type >>> 0 : LIGHT_TYPE.Point;
      this.Padding = source && source.Padding ? Uint32Array.from(source.Padding) : new Uint32Array(3);
    }
  }

  class SPSIn {
    constructor(nodeConstants) {
      this.NodeConstants = nodeConstants;
      this.WeightedPosition = new n3f32();
      this.WeightedNormal = new n3f32();
      this.WeightedUV = {x: 0, y: 0};
      this.Material = new SRenderMaterial();
      this.Surfaces = [];
      this.Lights = [];
    }
  }

  class SVSCache {
    constructor() { this.TriangleWeights = []; this.SolidPixelCoords = []; this.WireframePixelCoords = []; }
  }
  class SVSOutput {
    constructor() { this.PositionsWorld = []; this.PositionsScreen = []; this.Normals = []; this.NormalsScreen = []; this.UVs = []; }
  }
  class SEngineRenderCache {
    constructor() {
      this.VertexShaderOutput = new SVSOutput();
      this.VertexShaderCache = new SVSCache();
      this.LightsWorld = [];
      this.LightsNode = [];
    }
  }

  class SLightSpot {
    constructor(source) {
      this.Direction = source ? copyN3(source.Direction) : new n3f32();
      this.Color = new SRenderColor(source && source.Color);
      this.SpotPower = source ? f32(source.SpotPower) : 0;
      this.Range = source ? f32(source.Range) : 0;
    }
  }
  class SLightPoint {
    constructor(source) {
      this.Color = new SRenderColor(source && source.Color);
      this.Range = source ? f32(source.Range) : 0;
    }
  }
  class SLightDirectional {
    constructor(source) {
      this.Direction = source ? copyN3(source.Direction) : new n3f32();
      this.Color = new SRenderColor(source && source.Color);
    }
  }
  class SLight {
    constructor(type = 0, index = 0) { this.Type = type & 0xFF; this.Index = index & 0xFFFF; }
  }
  class SCamera {
    constructor(source) {
      this.Position = source ? copyN3(source.Position) : new n3f32(-.45, .05, -.125);
      this.Target = source ? copyN3(source.Target) : new n3f32();
      this.NearFar = source ? {Min: f32(source.NearFar.Min), Max: f32(source.NearFar.Max)} : {Min: f32(.0001), Max: f32(100)};
      this.Angle = source ? source.Angle : Math.PI * .25;
      this.Zoom = source ? source.Zoom : 1;
      this.Front = source ? copyN3(source.Front) : new n3f32(1, 0, 0);
      this.Up = source ? copyN3(source.Up) : new n3f32(0, 1, 0);
      this.Right = source ? copyN3(source.Right) : new n3f32(0, 0, 1);
    }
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
    size() { return this.RenderNodes.length; }
    Create() {
      this.Transforms.push(new SRenderNodeConstants());
      this.BaseTransforms.push(new SRenderNodeConstants());
      this.Lights.push(null);
      this.Cameras.push(null);
      this.Flags.push(new SRenderNodeFlags());
      return this.RenderNodes.push(new SRenderNode()) - 1;
    }
    Clone(iNode) {
      this.Transforms.push(new SRenderNodeConstants(this.Transforms[iNode]));
      this.BaseTransforms.push(new SRenderNodeConstants(this.BaseTransforms[iNode]));
      this.Lights.push(this.Lights[iNode]);
      this.Cameras.push(this.Cameras[iNode]);
      this.Flags.push(new SRenderNodeFlags(this.Flags[iNode]));
      return this.RenderNodes.push(new SRenderNode(this.RenderNodes[iNode])) - 1;
    }
    Delete(indexNode) {
      removeUnordered(this.Transforms, indexNode);
      removeUnordered(this.BaseTransforms, indexNode);
      removeUnordered(this.Lights, indexNode);
      removeUnordered(this.Cameras, indexNode);
      removeUnordered(this.Flags, indexNode);
      removeUnordered(this.RenderNodes, indexNode);
      return this.RenderNodes.length;
    }
  }

  class SRenderBufferDescription {
    constructor(source) {
      this.Format = source ? SDataTypeID.copy(source.Format) : new SDataTypeID();
      this.Usage = source ? source.Usage & 0xFF : 0;
      this.PitchStride = source ? source.PitchStride & 0xFF : 0;
      this.PitchRow = source ? source.PitchRow & 0x7FFF : 0;
      this.Frequency = source ? source.Frequency & 1 : 0;
    }
  }
  class SRenderBuffer {
    constructor(source) {
      this.Desc = new SRenderBufferDescription(source && source.Desc);
      this.Data = source ? new Uint8Array(source.Data) : new Uint8Array();
    }
  }
  class SGeometrySlice {
    constructor(offset = 0, count = 0) { this.Slice = {Offset: offset >>> 0, Count: count >>> 0}; }
  }
  class SMeshDescription {
    constructor(source) {
      this.Type = source ? source.Type & 0xFF : 0;
      this.Mode = source ? source.Mode & 0xFF : 0;
      this.NormalMode = source ? source.NormalMode & 0xFF : 0;
    }
  }
  class SGeometryMesh {
    constructor(source) {
      this.Desc = new SMeshDescription(source && source.Desc);
      this.GeometryBuffers = source ? source.GeometryBuffers.slice() : [];
      this.ConstantBuffers = source ? source.ConstantBuffers.slice() : [];
      this.GeometrySlices = source ? source.GeometrySlices.map(slice => new SGeometrySlice(slice.Slice.Offset, slice.Slice.Count)) : [];
    }
  }
  class SSurfaceDescription {
    constructor(source) {
      this.ColorType = source ? source.ColorType & 0xFF : 0;
      this.BitDepth = source ? source.BitDepth | 0 : 0;
      this.MethodCompression = source ? source.MethodCompression | 0 : 0;
      this.MethodFilter = source ? source.MethodFilter | 0 : 0;
      this.MethodInterlace = source ? source.MethodInterlace | 0 : 0;
      this.Dimensions = source ? {x: source.Dimensions.x & 0xFFFF, y: source.Dimensions.y & 0xFFFF} : {x: 0, y: 0};
    }
  }
  class SSurface {
    constructor(source) {
      this.Desc = new SSurfaceDescription(source && source.Desc);
      this.Data = source ? new Uint8Array(source.Data) : new Uint8Array();
    }
  }
  class SSkin {
    constructor(source) {
      this.Material = new SRenderMaterial(source && source.Material);
      this.Textures = source ? source.Textures.slice() : [];
    }
  }

  class SLinearMapPobj {
    constructor(factory, clone) {
      this.Elements = [];
      this.Names = [];
      this.Factory = factory;
      this.CloneElement = clone;
    }
    size() { return this.Names.length; }
    find(key, offset = 0) { return this.Names.indexOf(key, offset); }
    push_back(instance, name = new Uint8Array()) {
      const index = this.Names.push(name) - 1;
      this.Elements.push(instance);
      return index;
    }
    Create(name = new Uint8Array()) { return this.push_back(null, name); }
    At(index) { return this.Elements[index] || (this.Elements[index] = this.Factory()); }
    Delete(index) {
      if(index >= this.size()) return -1;
      removeUnordered(this.Names, index);
      removeUnordered(this.Elements, index);
      return this.Elements.length;
    }
    Clone(index) {
      if(index >= this.size()) return -1;
      const cloned = this.Create(this.Names[index]);
      if(this.Elements[index])
        this.Elements[cloned] = this.CloneElement(this.Elements[index]);
      return cloned;
    }
  }

  class SLinearMapPod {
    constructor() { this.Values = []; this.Keys = []; }
    size() { return this.Keys.length; }
    FindKey(key, offset = 0) {
      return this.Keys.findIndex((candidate, index) => index >= offset && (candidate === key
        || (candidate && typeof candidate.Equals === "function" && candidate.Equals(key))
        || (key && typeof key.Equals === "function" && key.Equals(candidate))));
    }
    push_back(key, instance) {
      if(this.FindKey(key) >= 0) return -1;
      const index = this.Keys.push(key) - 1;
      this.Values.push(instance);
      return index;
    }
    Create(key) { return this.push_back(key, 0); }
    Delete(key) {
      const index = this.FindKey(key);
      if(index < 0) return index;
      removeUnordered(this.Keys, index);
      removeUnordered(this.Values, index);
      return this.Values.length;
    }
    Clone(key, index) {
      if(index >= this.Values.length) return -1;
      return this.push_back(key, this.Values[index]);
    }
  }

  const makeBufferManager = () => new SLinearMapPobj(() => new SRenderBuffer(), source => new SRenderBuffer(source));
  const makeSurfaceManager = () => new SLinearMapPobj(() => new SSurface(), source => new SSurface(source));
  const makeMeshManager = () => new SLinearMapPobj(() => new SGeometryMesh(), source => new SGeometryMesh(source));
  const makeSkinManager = () => new SLinearMapPobj(() => new SSkin(), source => new SSkin(source));
  const makeShaderManager = () => new SLinearMapPobj(() => null, source => source);

  class SEngineGraphics {
    constructor() {
      this.Buffers = makeBufferManager();
      this.Surfaces = makeSurfaceManager();
      this.Meshes = makeMeshManager();
      this.Skins = makeSkinManager();
      this.Shaders = makeShaderManager();
      this.Fonts = new SLinearMapPobj(() => null, source => source);
    }
  }

  const bytesFromF32Vectors = (values, componentCount) => {
    const typed = new Float32Array(values.length * componentCount);
    values.forEach((value, index) => {
      typed[index * componentCount] = f32(value.x);
      typed[index * componentCount + 1] = f32(value.y);
      if(componentCount === 3) typed[index * componentCount + 2] = f32(value.z);
    });
    return new Uint8Array(typed.buffer.slice(0));
  };

  const createBuffers = geometry => {
    const vertexCount = geometry.Positions.length;
    const indices = new SRenderBuffer();
    const vertices = new SRenderBuffer();
    const normals = new SRenderBuffer();
    const uv = new SRenderBuffer();
    vertices.Desc.Format = SDataTypeID.copy(DATA_TYPE_FLOAT32_3);
    vertices.Desc.Usage = BUFFER_USAGE.Position;
    normals.Desc.Format = SDataTypeID.copy(DATA_TYPE_FLOAT32_3);
    normals.Desc.Usage = BUFFER_USAGE.Normal;
    uv.Desc.Format = SDataTypeID.copy(DATA_TYPE_FLOAT32_2);
    uv.Desc.Usage = BUFFER_USAGE.UV;
    indices.Desc.Usage = BUFFER_USAGE.Index;
    indices.Desc.Format = SDataTypeID.copy(vertexCount > 0xFFFF ? DATA_TYPE_UINT32 : vertexCount > 0xFF ? DATA_TYPE_UINT16 : DATA_TYPE_UINT8);
    vertices.Data = bytesFromF32Vectors(geometry.Positions, 3);
    normals.Data = bytesFromF32Vectors(geometry.Normals, 3);
    uv.Data = bytesFromF32Vectors(geometry.TextureCoords, 2);
    const indexValues = vertexCount > 0xFFFF
      ? Uint32Array.from(geometry.PositionIndices, value => value >>> 0)
      : vertexCount > 0xFF
        ? Uint16Array.from(geometry.PositionIndices, value => value & 0xFFFF)
        : Uint8Array.from(geometry.PositionIndices, value => value & 0xFF);
    indices.Data = new Uint8Array(indexValues.buffer.slice(0));
    return {IndicesVertex: indices, Vertices: vertices, Normals: normals, UV: uv};
  };

  const createManagedBuffers = (manager, geometry) => {
    const buffers = createBuffers(geometry);
    return {
      IndicesVertex: manager.push_back(buffers.IndicesVertex),
      Vertices: manager.push_back(buffers.Vertices),
      Normals: manager.push_back(buffers.Normals),
      UV: manager.push_back(buffers.UV),
    };
  };

  class SRenderNodeList {
    constructor() { this.Solid = []; this.Alpha = []; }
  }

  class SEngineScene {
    constructor() {
      this.Graphics = null;
      this.RenderNodes = new SRenderNodeManager();
      this.RenderCache = new SEngineRenderCache();
    }
    BuildRenderList(cameraPosition, cameraFront, renderList) {
      renderList.Solid.length = 0;
      renderList.Alpha.length = 0;
      this.RenderNodes.RenderNodes.forEach((node, iNode) => {
        if(this.RenderNodes.Flags[iNode].NoDraw)
          return;
        if(node.Mesh >= this.Graphics.Meshes.size() || node.Skin >= this.Graphics.Skins.size() || !this.Graphics.Skins.Elements[node.Skin])
          return;
        const model = this.RenderNodes.BaseTransforms[iNode].Model.Multiplied(this.RenderNodes.Transforms[iNode].Model);
        if(model.GetTranslation().Subtract(cameraPosition).Normalize().Dot(cameraFront) <= 0)
          return;
        const skin = this.Graphics.Skins.Elements[node.Skin];
        (skin.Material.Color.Diffuse.a < 1 ? renderList.Alpha : renderList.Solid).push(iNode);
      });
      const nodeDepth = iNode => cameraFront.Dot(this.RenderNodes.BaseTransforms[iNode].Model.Multiplied(this.RenderNodes.Transforms[iNode].Model).GetTranslation());
      renderList.Solid.sort((a, b) => nodeDepth(a) - nodeDepth(b));
      renderList.Alpha.sort((a, b) => nodeDepth(b) - nodeDepth(a));
      return 0;
    }
    BuildLightList(lights) {
      lights.length = 0;
      for(let iNode = 0; iNode < this.RenderNodes.size(); ++iNode) {
        const references = this.RenderNodes.Lights[iNode];
        if(!references)
          continue;
        const model = this.RenderNodes.BaseTransforms[iNode].Model.Multiplied(this.RenderNodes.Transforms[iNode].Model);
        for(const reference of references) {
          const groups = reference.Type === LIGHT_TYPE.Directional ? this.RenderNodes.LightsDirectional
            : reference.Type === LIGHT_TYPE.Point ? this.RenderNodes.LightsPoint
              : reference.Type === LIGHT_TYPE.Spot ? this.RenderNodes.LightsSpot : null;
          if(!groups || reference.Index >= groups.length)
            return -1;
          const group = groups[reference.Index];
          if(!group)
            continue;
          for(const source of group) {
            const light = new SRenderLight();
            light.Type = reference.Type;
            light.Color = new SRenderColor(source.Color);
            light.Position = model.GetTranslation();
            if("Direction" in source)
              light.Direction = model.TransformDirection(source.Direction).Normalize();
            if("Range" in source)
              light.Range = f32(source.Range);
            if("SpotPower" in source)
              light.SpotPower = f32(source.SpotPower);
            lights.push(light);
          }
        }
      }
      return 0;
    }
    CreateRenderNode(geometry, name, createSkin) {
      if(!this.Graphics)
        throw new TypeError("SEngineScene.Graphics is null.");
      const bufferIds = createManagedBuffers(this.Graphics.Buffers, geometry);
      const iMesh = this.Graphics.Meshes.Create();
      const mesh = this.Graphics.Meshes.At(iMesh);
      this.Graphics.Meshes.Names[iMesh] = name;
      mesh.GeometryBuffers.push(bufferIds.IndicesVertex, bufferIds.Vertices, bufferIds.Normals, bufferIds.UV);
      mesh.Desc.Mode = MESH_MODE.List;
      mesh.Desc.Type = GEOMETRY_TYPE.Triangle;
      mesh.Desc.NormalMode = NORMAL_MODE.Point;
      const iRenderNode = this.RenderNodes.Create();
      const renderNode = this.RenderNodes.RenderNodes[iRenderNode];
      renderNode.Mesh = iMesh;
      if(createSkin) {
        const iSkin = this.Graphics.Skins.Create();
        const skin = this.Graphics.Skins.At(iSkin);
        skin.Material.Color.Ambient = scaleColor(colorFromBGRA(ASCII_PALETTE[3]), .1);
        skin.Material.Color.Diffuse = colorFromBGRA(ASCII_PALETTE[3]);
        skin.Material.Color.Specular = {r: 1, g: 1, b: 1, a: 1};
        skin.Material.SpecularPower = f32(.5);
        const iSurface = this.Graphics.Surfaces.Create();
        const surface = this.Graphics.Surfaces.At(iSurface);
        skin.Textures.push(iSurface);
        skin.Material.Color.Ambient = scaleColor(skin.Material.Color.Ambient, .1);
        surface.Desc.ColorType = COLOR_TYPE.BGRA;
        surface.Desc.MethodCompression = 0;
        surface.Desc.MethodFilter = 0;
        surface.Desc.MethodInterlace = 0;
        surface.Desc.Dimensions = {x: 32, y: 32};
        surface.Data = new Uint8Array(32 * 32 * 4);
        surface.Data.fill(0xFF);
        const color = ASCII_PALETTE[random.Rand() % 16] >>> 0;
        let y = surface.Desc.Dimensions.y / 3;
        while(y < surface.Desc.Dimensions.y / 3 * 2) {
          let x = 0;
          while(x < surface.Desc.Dimensions.x) {
            const pixel = (y * surface.Desc.Dimensions.x + x) * 4;
            surface.Data[pixel] = (color >>> 16) & 0xFF;
            surface.Data[pixel + 1] = (color >>> 8) & 0xFF;
            surface.Data[pixel + 2] = color & 0xFF;
            surface.Data[pixel + 3] = (color >>> 24) & 0xFF;
            ++x;
          }
          ++y;
        }
        mesh.GeometrySlices.length = 1;
        mesh.GeometrySlices[0] = new SGeometrySlice(0, geometry.PositionIndices.length);
        renderNode.Skin = iSkin;
        renderNode.Slice = 0;
        renderNode.Shader = this.Graphics.Shaders.push_back(null);
        this.Graphics.Shaders.Names[renderNode.Shader] = Uint8Array.of(0x70, 0x73, 0x53, 0x6F, 0x6C, 0x69, 0x64);
      }
      return iRenderNode;
    }
    Clone(iRenderNode, cloneSkin, cloneSurfaces, cloneShaders) {
      const iNewNode = this.RenderNodes.Clone(iRenderNode);
      const idShaderSource = this.RenderNodes.RenderNodes[iRenderNode].Shader;
      if(cloneShaders && idShaderSource < this.Graphics.Shaders.size())
        this.RenderNodes.RenderNodes[iNewNode].Shader = this.Graphics.Shaders.Clone(idShaderSource);
      const idSkinSource = this.RenderNodes.RenderNodes[iNewNode].Skin;
      if(cloneSkin && idSkinSource < this.Graphics.Skins.size()) {
        const idSkin = this.Graphics.Skins.Clone(idSkinSource);
        this.RenderNodes.RenderNodes[iNewNode].Skin = idSkin;
        if(cloneSurfaces) {
          const newSkin = this.Graphics.Skins.Elements[idSkin];
          if(newSkin)
            newSkin.Textures.forEach((idSurface, iTexture) => { newSkin.Textures[iTexture] = this.Graphics.Surfaces.Clone(idSurface); });
        }
      }
      return iNewNode;
    }
  }

  const lightFilter = (position, lights, selected) => {
    selected.length = 0;
    for(const light of lights)
      if(light.Type === LIGHT_TYPE.Directional || (light.Range > 0 && light.Position.Subtract(position).LengthSquared() < light.Range * light.Range))
        selected.push(light);
    return 0;
  };

  const patchRigidBodyInterface = () => {
    const prototype = SRigidBodyIntegrator.prototype;
    prototype.ZeroCenters = function() { this.Centers = this.Centers.map(() => new SBodyCenter()); return this.Centers.length; };
    prototype.ZeroForces = function() { this.Forces = this.Forces.map(() => new SBodyForces()); return this.Forces.length; };
    prototype.ZeroFrames = function() { this.Frames = this.Frames.map(() => new SBodyFrame()); return this.Frames.length; };
    prototype.Reset = function() { this.ZeroForces(); this.ZeroCenters(); return this.ZeroFrames(); };
    prototype.Clone = function(iBody) {
      const frame = new SBodyFrame();
      frame.InverseInertiaTensorWorld = new m3f32(this.Frames[iBody].InverseInertiaTensorWorld.m);
      frame.LastFrameAcceleration = copyN3(this.Frames[iBody].LastFrameAcceleration);
      frame.AccumulatedForce = copyN3(this.Frames[iBody].AccumulatedForce);
      frame.AccumulatedTorque = copyN3(this.Frames[iBody].AccumulatedTorque);
      const flags = new SBodyFlags(); Object.assign(flags, this.Flags[iBody]);
      const forces = new SBodyForces(); forces.Velocity = copyN3(this.Forces[iBody].Velocity); forces.Acceleration = copyN3(this.Forces[iBody].Acceleration); forces.Rotation = copyN3(this.Forces[iBody].Rotation);
      const mass = new SBodyMass(); Object.assign(mass, this.Masses[iBody]); mass.InverseAngularMassTensor = new m3f32(this.Masses[iBody].InverseAngularMassTensor.m);
      const center = new SBodyCenter(); center.Position = copyN3(this.Centers[iBody].Position); center.Orientation = quatf32.copy(this.Centers[iBody].Orientation);
      this.Frames.push(frame); this.Flags.push(flags); this.Forces.push(forces); this.Masses.push(mass); this.Centers.push(center);
      this.BoundingVolumes.push({HalfSizes: copyN3(this.BoundingVolumes[iBody].HalfSizes)});
      return this.TransformsLocal.push(m4f32.copy(this.TransformsLocal[iBody])) - 1;
    };
    prototype.Delete = function(iBody) {
      removeUnordered(this.Frames, iBody); removeUnordered(this.Flags, iBody); removeUnordered(this.Forces, iBody);
      removeUnordered(this.Masses, iBody); removeUnordered(this.Centers, iBody); removeUnordered(this.BoundingVolumes, iBody);
      removeUnordered(this.TransformsLocal, iBody); return this.TransformsLocal.length;
    };
    prototype.GetBodyFlags = function(iBody) { return this.Flags[iBody]; };
    prototype.GetBodyFrame = function(iBody) { return this.Frames[iBody]; };
    prototype.GetBodyForces = function(iBody) { return this.Forces[iBody]; };
    prototype.GetBodyMass = function(iBody) { return this.Masses[iBody]; };
    prototype.GetBodyCenter = function(iBody) { return this.Centers[iBody]; };
    prototype.Active = function(iBody) { return this.Flags[iBody].Active; };
    prototype.Collides = function(iBody) { return this.Flags[iBody].Collides; };
    prototype.GetMass = function(iBody) { return f32(1 / this.Masses[iBody].InverseMass); };
    prototype.GetPosition = function(iBody) { return copyN3(this.Centers[iBody].Position); };
    prototype.GetOrientation = function(iBody) { return quatf32.copy(this.Centers[iBody].Orientation); };
    prototype.GetRotation = function(iBody) { return copyN3(this.Forces[iBody].Rotation); };
    prototype.GetAcceleration = function(iBody) { return copyN3(this.Forces[iBody].Acceleration); };
    prototype.GetVelocity = function(iBody) { return copyN3(this.Forces[iBody].Velocity); };
    prototype.SetCollides = function(iBody, collides) { this.Flags[iBody].Collides = !!collides; };
    prototype.SetHalfSizes = function(iBody, halfSizes) { this.BoundingVolumes[iBody].HalfSizes = copyN3(halfSizes); };
    prototype.SetMassInverse = function(iBody, inverseMass) { this.Masses[iBody].InverseMass = f32(inverseMass); };
    prototype.SetMass = function(iBody, mass) { this.Masses[iBody].InverseMass = f32(1 / mass); };
    prototype.AddForce = function(iBody, force) { this.Frames[iBody].AccumulatedForce.AddInPlace(force); };
    prototype.AddForceAtPoint = function(iBody, force, point) {
      this.Frames[iBody].AccumulatedTorque.AddInPlace(point.Subtract(this.Centers[iBody].Position).Cross(force));
      this.Frames[iBody].AccumulatedForce.AddInPlace(force);
      this.Flags[iBody].Active = true;
    };
    prototype.SetPosition = function(iBody, position) {
      const center = this.Centers[iBody];
      if(center.Position.x === position.x && center.Position.y === position.y && center.Position.z === position.z) return;
      center.Position = copyN3(position); this.Flags[iBody].UpdatedTransform = false; this.Flags[iBody].UpdatedTensorWorld = false;
    };
    prototype.SetOrientation = function(iBody, orientation) {
      const center = this.Centers[iBody];
      if(center.Orientation.x === orientation.x && center.Orientation.y === orientation.y && center.Orientation.z === orientation.z && center.Orientation.w === orientation.w) return;
      center.Orientation = quatf32.copy(orientation); this.Flags[iBody].UpdatedTransform = false; this.Flags[iBody].UpdatedTensorWorld = false;
    };
    prototype.SetVelocity = function(iBody, velocity) {
      const forces = this.Forces[iBody];
      if(forces.Velocity.x === velocity.x && forces.Velocity.y === velocity.y && forces.Velocity.z === velocity.z) return;
      forces.Velocity = copyN3(velocity); this.Flags[iBody].Active = true; if(velocity.y) this.Flags[iBody].Falling = true;
    };
    prototype.SetAcceleration = function(iBody, acceleration) {
      const forces = this.Forces[iBody];
      if(forces.Acceleration.x === acceleration.x && forces.Acceleration.y === acceleration.y && forces.Acceleration.z === acceleration.z) return;
      forces.Acceleration = copyN3(acceleration); this.Flags[iBody].Active = true;
    };
    prototype.SetRotation = function(iBody, rotation) {
      const forces = this.Forces[iBody];
      if(forces.Rotation.x === rotation.x && forces.Rotation.y === rotation.y && forces.Rotation.z === rotation.z) return;
      forces.Rotation = copyN3(rotation); this.Flags[iBody].Active = true; if(rotation.z || rotation.x) this.Flags[iBody].Falling = true;
    };
  };
  patchRigidBodyInterface();

  const updateEntityTransforms = (iEntity, entity, managedEntities, integrator, renderNodes) => {
    const children = managedEntities.Children[iEntity];
    if(entity.RenderNode !== INDEX_INVALID) {
      const transforms = renderNodes.Transforms[entity.RenderNode];
      let worldTransform;
      if(entity.RigidBody === INDEX_INVALID)
        worldTransform = new m4f32();
      else {
        worldTransform = new m4f32();
        integrator.GetTransform(entity.RigidBody, worldTransform);
      }
      if(entity.Parent !== EID_INVALID) {
        const entityParent = managedEntities.Entities[entity.Parent];
        if(entityParent.RenderNode !== INDEX_INVALID)
          worldTransform = worldTransform.Multiplied(renderNodes.Transforms[entityParent.RenderNode].Model);
        else if(entityParent.RigidBody !== INDEX_INVALID)
          worldTransform = worldTransform.Multiplied(integrator.TransformsLocal[entityParent.RigidBody]);
      }
      transforms.Model = worldTransform;
      transforms.ModelInverse = worldTransform.GetInverse();
      transforms.ModelInverseTranspose = transforms.ModelInverse.GetTranspose();
    }
    else if(entity.RigidBody !== INDEX_INVALID) {
      let worldTransform = new m4f32();
      integrator.GetTransform(entity.RigidBody, worldTransform);
      if(entity.Parent !== EID_INVALID) {
        const entityParent = managedEntities.Entities[entity.Parent];
        if(entityParent.RenderNode !== INDEX_INVALID)
          worldTransform = worldTransform.Multiplied(renderNodes.Transforms[entityParent.RenderNode].Model);
        else if(entityParent.RigidBody !== INDEX_INVALID)
          worldTransform = worldTransform.Multiplied(integrator.TransformsLocal[entityParent.RigidBody]);
      }
      integrator.TransformsLocal[entity.RigidBody] = worldTransform;
    }
    if(children)
      children.forEach(iChildEntity => updateEntityTransforms(iChildEntity, managedEntities.Entities[iChildEntity], managedEntities, integrator, renderNodes));
    return 0;
  };

  const readN2 = (value, x = 0, y = 0) => ({
    x: f32(value && value.x !== undefined ? value.x : value && value[0] !== undefined ? value[0] : x),
    y: f32(value && value.y !== undefined ? value.y : value && value[1] !== undefined ? value[1] : y),
  });
  const readN3 = (value, x = 0, y = 0, z = 0) => new n3f32(
    value && value.x !== undefined ? value.x : value && value[0] !== undefined ? value[0] : x,
    value && value.y !== undefined ? value.y : value && value[1] !== undefined ? value[1] : y,
    value && value.z !== undefined ? value.z : value && value[2] !== undefined ? value[2] : z
  );
  const readQuat = value => value
    ? new quatf32(
      value.x !== undefined ? value.x : value[0],
      value.y !== undefined ? value.y : value[1],
      value.z !== undefined ? value.z : value[2],
      value.w !== undefined ? value.w : value[3]
    )
    : new quatf32();
  const readMinMax = (value, min, max) => ({
    Min: f32(value && value.Min !== undefined ? value.Min : value && value[0] !== undefined ? value[0] : min),
    Max: f32(value && value.Max !== undefined ? value.Max : value && value[1] !== undefined ? value[1] : max),
  });
  const equalN2 = (left, right) => !!right && left.x === right.x && left.y === right.y;
  const equalN3 = (left, right) => !!right && left.x === right.x && left.y === right.y && left.z === right.z;
  const equalMinMax = (left, right) => !!right && left.Min === right.Min && left.Max === right.Max;

  class SParamsBox {
    constructor(source = {}) {
      this.Origin = readN3(source.Origin, .5, .5, .5);
      this.HalfSizes = readN3(source.HalfSizes, .5, .5, .5);
      this.Orientation = readQuat(source.Orientation);
    }
    Equals(other) { return other instanceof SParamsBox && equalN3(this.Origin, other.Origin) && equalN3(this.HalfSizes, other.HalfSizes); }
  }
  class SParamsSphere {
    constructor(source = {}) {
      this.Origin = readN3(source.Origin);
      this.CellCount = readN2(source.CellCount, 32, 32);
      this.Reverse = !!source.Reverse;
      this.Circumference = f32(source.Circumference === undefined ? 1 : source.Circumference);
      this.Radius = f32(source.Radius === undefined ? .5 : source.Radius);
      this.Orientation = readQuat(source.Orientation);
    }
    Equals(other) {
      return other instanceof SParamsSphere && equalN3(this.Origin, other.Origin) && equalN2(this.CellCount, other.CellCount)
        && this.Reverse === other.Reverse && this.Circumference === other.Circumference && this.Radius === other.Radius;
    }
  }
  class SParamsDisc {
    constructor(source = {}) {
      this.Origin = readN3(source.Origin);
      this.Slices = source.Slices === undefined ? 16 : source.Slices & 0xFFFF;
      this.Circumference = f32(source.Circumference === undefined ? 1 : source.Circumference);
      this.Radius = f32(source.Radius === undefined ? .5 : source.Radius);
      this.Orientation = readQuat(source.Orientation);
    }
    Equals(other) {
      return other instanceof SParamsDisc && equalN3(this.Origin, other.Origin) && this.Slices === other.Slices
        && this.Circumference === other.Circumference && this.Radius === other.Radius;
    }
  }
  class SParamsCircle extends SParamsDisc {
    constructor(source = {}) { super(source); this.Reverse = !!source.Reverse; }
    Equals(other) { return other instanceof SParamsCircle && super.Equals(other) && this.Reverse === other.Reverse; }
  }
  class SParamsRingSide {
    constructor(source = {}) {
      this.Origin = readN3(source.Origin);
      this.Slices = source.Slices === undefined ? 16 : source.Slices & 0xFFFF;
      this.Reverse = !!source.Reverse;
      this.Circumference = f32(source.Circumference === undefined ? 1 : source.Circumference);
      this.Radius = readMinMax(source.Radius, .45, .5);
      this.Orientation = readQuat(source.Orientation);
    }
    Equals(other) {
      return other instanceof SParamsRingSide && equalN3(this.Origin, other.Origin) && this.Slices === other.Slices
        && this.Reverse === other.Reverse && this.Circumference === other.Circumference && equalMinMax(this.Radius, other.Radius);
    }
  }
  class SParamsTube {
    constructor(source = {}) {
      this.Origin = readN3(source.Origin);
      this.CellCount = readN2(source.CellCount, 16, 1);
      this.Reverse = !!source.Reverse;
      this.Circumference = f32(source.Circumference === undefined ? 1 : source.Circumference);
      this.RadiusYMin = readMinMax(source.RadiusYMin, .45, .5);
      this.RadiusYMax = readMinMax(source.RadiusYMax, .45, .5);
      this.Height = f32(source.Height === undefined ? 1 : source.Height);
      this.Orientation = readQuat(source.Orientation);
    }
    Equals(other) {
      return other instanceof SParamsTube && equalN3(this.Origin, other.Origin) && equalN2(this.CellCount, other.CellCount)
        && this.Reverse === other.Reverse && this.Circumference === other.Circumference
        && equalMinMax(this.RadiusYMin, other.RadiusYMin) && equalMinMax(this.RadiusYMax, other.RadiusYMax) && this.Height === other.Height;
    }
  }
  class SParamsCylinderWall {
    constructor(source = {}) {
      this.Origin = readN3(source.Origin);
      this.CellCount = readN2(source.CellCount, 16, 2);
      this.Reverse = !!source.Reverse;
      this.Circumference = f32(source.Circumference === undefined ? 1 : source.Circumference);
      this.Radius = readMinMax(source.Radius, .5, .5);
      this.Height = f32(source.Height === undefined ? 1 : source.Height);
      this.Orientation = readQuat(source.Orientation);
    }
    Equals(other) {
      return other instanceof SParamsCylinderWall && equalN3(this.Origin, other.Origin) && equalN2(this.CellCount, other.CellCount)
        && this.Reverse === other.Reverse && this.Circumference === other.Circumference
        && equalMinMax(this.Radius, other.Radius) && this.Height === other.Height;
    }
  }
  class SParamsGrid {
    constructor(source = {}) {
      this.Origin = readN3(source.Origin, .5, 0, .5);
      this.CellCount = readN2(source.CellCount, 9, 9);
      this.Reverse = !!source.Reverse;
      this.Outward = !!source.Outward;
      this.Size = readN2(source.Size, 1, 1);
      this.Orientation = readQuat(source.Orientation);
    }
    Equals(other) {
      return other instanceof SParamsGrid && equalN3(this.Origin, other.Origin) && equalN2(this.CellCount, other.CellCount)
        && this.Reverse === other.Reverse && this.Outward === other.Outward && equalN2(this.Size, other.Size);
    }
  }
  class SParamsHelix {
    constructor(source = {}) {
      this.Origin = readN3(source.Origin, 0, .5, 0);
      this.CellCount = readN2(source.CellCount, 9, 9);
      this.Radius = readMinMax(source.Radius, .5, .5);
      this.Length = f32(source.Length === undefined ? 1 : source.Length);
      this.Orientation = readQuat(source.Orientation);
    }
    Equals(other) {
      return other instanceof SParamsHelix && equalN3(this.Origin, other.Origin) && equalN2(this.CellCount, other.CellCount)
        && equalMinMax(this.Radius, other.Radius) && this.Length === other.Length;
    }
  }

  const VOXEL_FACE_VERTICES = [
    [0,1,0], [1,1,0], [0,1,1], [1,1,1], [1,0,0], [1,1,0], [1,0,1], [1,1,1],
    [0,0,1], [1,0,1], [0,1,1], [1,1,1], [0,0,0], [1,0,0], [0,0,1], [1,0,1],
    [0,0,0], [0,1,0], [0,0,1], [0,1,1], [0,0,0], [1,0,0], [0,1,0], [1,1,0],
  ];
  const VOXEL_FACE_NORMALS = [
    [0,1,0], [0,1,0], [0,1,0], [0,1,0], [1,0,0], [1,0,0], [1,0,0], [1,0,0],
    [0,0,1], [0,0,1], [0,0,1], [0,0,1], [0,-1,0], [0,-1,0], [0,-1,0], [0,-1,0],
    [-1,0,0], [-1,0,0], [-1,0,0], [-1,0,0], [0,0,-1], [0,0,-1], [0,0,-1], [0,0,-1],
  ];
  const VOXEL_FACE_INDICES_16 = [12,13,14,13,15,14, 16,18,17,17,18,19, 20,22,21,21,22,23,
    0,2,1,1,2,3, 4,5,6,5,7,6, 8,9,10,9,11,10];

  const geometryBuildGridIndices = (positionIndices, vertexOffset, cellCount, counterClockwise, outward) => {
    const pitch = cellCount.x + 1;
    const indices = counterClockwise ? [1, 0, pitch + 1, pitch] : [0, 1, pitch, pitch + 1];
    const indexModes = [
      [indices[0], indices[2], indices[3], indices[0], indices[3], indices[1]],
      [indices[0], indices[2], indices[1], indices[1], indices[2], indices[3]],
    ];
    const halfCount = {x: cellCount.x >> 1, y: cellCount.y >> 1};
    let vertexIndex = 0;
    for(let y = 0; y < cellCount.y; ++y)
      for(let x = 0; x < cellCount.x; ++x, ++vertexIndex) {
        const reverseQuad = (x >= halfCount.x && y < halfCount.y) || (x < halfCount.x && y >= halfCount.y);
        const relative = indexModes[((reverseQuad ? 1 : 0) + (outward ? 1 : 0)) % 2];
        relative.forEach(index => positionIndices.push(vertexOffset + vertexIndex + index));
      }
    return 0;
  };

  const geometryBuildBox = (geometry, source) => {
    const params = source instanceof SParamsBox ? source : new SParamsBox(source);
    const vertexOffset = geometry.Positions.length;
    VOXEL_FACE_VERTICES.forEach(vertex => {
      const scaled = new n3f32(vertex[0] * params.HalfSizes.x * 2, vertex[1] * params.HalfSizes.y * 2, vertex[2] * params.HalfSizes.z * 2);
      geometry.Positions.push(params.Orientation.RotateVector(scaled.Subtract(params.Origin)));
    });
    VOXEL_FACE_NORMALS.forEach(normal => geometry.Normals.push(params.Orientation.RotateVector(readN3(normal))));
    for(let face = 0; face < 6; ++face)
      geometry.TextureCoords.push({x: 0, y: 0}, {x: 1, y: 0}, {x: 0, y: 1}, {x: 1, y: 1});
    VOXEL_FACE_INDICES_16.forEach(index => geometry.PositionIndices.push(vertexOffset + index));
    return 0;
  };

  const geometryBuildGrid = (geometry, source) => {
    const params = source instanceof SParamsGrid ? source : new SParamsGrid(source);
    const vertexOffset = geometry.Positions.length;
    const vertexCount = {x: params.CellCount.x + 1, y: params.CellCount.y + 1};
    const cellUnits = {x: 1 / params.CellCount.x, y: 1 / params.CellCount.y};
    for(let y = 0; y < vertexCount.y; ++y)
      for(let x = 0; x < vertexCount.x; ++x)
        geometry.TextureCoords.push({x: f32(x * cellUnits.x), y: f32((params.CellCount.y - y) * cellUnits.y)});
    const normal = params.Orientation.RotateVector(new n3f32(0, params.Reverse ? -1 : 1, 0));
    for(let i = 0; i < vertexCount.x * vertexCount.y; ++i) geometry.Normals.push(n3f32.copy(normal));
    const scale = {x: params.Size.x * cellUnits.x, y: params.Size.y * cellUnits.y};
    for(let y = 0; y < vertexCount.y; ++y)
      for(let x = 0; x < vertexCount.x; ++x) {
        const position = new n3f32(x * scale.x, 0, y * scale.y).Subtract(params.Origin);
        geometry.Positions.push(params.Orientation.RotateVector(position));
      }
    return geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, params.Reverse, params.Outward);
  };

  const geometryBuildSphere = (geometry, source) => {
    const params = source instanceof SParamsSphere ? source : new SParamsSphere(source);
    const vertexOffset = geometry.Positions.length;
    const vertexCount = {x: params.CellCount.x + 1, y: params.CellCount.y + 1};
    const cellUnits = {x: 1 / params.CellCount.x, y: 1 / params.CellCount.y};
    for(let y = 0; y < vertexCount.y; ++y)
      for(let x = 0; x < vertexCount.x; ++x)
        geometry.TextureCoords.push({x: f32(x * cellUnits.x), y: f32((params.CellCount.y - y) * cellUnits.y)});
    const reverseScale = params.Reverse ? -1 : 1;
    const sliceScale = {x: 2 * Math.PI * cellUnits.x * reverseScale * params.Circumference, y: Math.PI * cellUnits.y};
    for(let y = 0; y < vertexCount.y; ++y) {
      const currentY = sliceScale.y * y;
      const currentRadius = Math.sin(currentY);
      for(let x = 0; x < vertexCount.x; ++x) {
        const currentX = sliceScale.x * x;
        const coord = {x: currentRadius * Math.cos(currentX), y: -Math.cos(currentY), z: currentRadius * Math.sin(currentX)};
        geometry.Normals.push(params.Orientation.RotateVector(new n3f32(coord.x * reverseScale, coord.y * reverseScale, coord.z * reverseScale)));
        geometry.Positions.push(params.Orientation.RotateVector(new n3f32(coord.x * params.Radius, coord.y * params.Radius, coord.z * params.Radius).Subtract(params.Origin)));
      }
    }
    return geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, false, false);
  };

  const geometryBuildCircleSide = (geometry, source) => {
    const params = source instanceof SParamsCircle ? source : new SParamsCircle(source);
    const vertexOffset = geometry.Positions.length;
    const vertexCount = params.Slices + 1;
    const reverseScale = params.Reverse ? -1 : 1;
    const sliceScale = 2 * Math.PI * params.Circumference * reverseScale / params.Slices;
    geometry.Positions.push(params.Orientation.RotateVector(params.Origin.Scaled(-1)));
    geometry.TextureCoords.push({x: .5, y: .5});
    for(let iVertex = 0; iVertex < vertexCount; ++iVertex) {
      const angle = sliceScale * iVertex;
      geometry.Positions.push(params.Orientation.RotateVector(new n3f32(params.Radius * Math.cos(angle), 0, params.Radius * Math.sin(angle)).Subtract(params.Origin)));
      const cos = Math.cos(angle), sin = Math.sin(angle);
      geometry.TextureCoords.push({x: f32(.5 * cos + .5), y: f32(.5 * sin + .5)});
    }
    const normal = params.Orientation.RotateVector(new n3f32(0, 1, 0));
    for(let i = 0; i < vertexCount + 1; ++i) geometry.Normals.push(n3f32.copy(normal));
    for(let iSlice = 0; iSlice < params.Slices + 1; ++iSlice)
      geometry.PositionIndices.push(vertexOffset, vertexOffset + iSlice + 1, vertexOffset + iSlice);
    return 0;
  };

  const geometryBuildCylinderWall = (geometry, source) => {
    const params = source instanceof SParamsCylinderWall ? source : new SParamsCylinderWall(source);
    const vertexOffset = geometry.Positions.length;
    const vertexCount = {x: params.CellCount.x + 1, y: params.CellCount.y + 1};
    const cellUnits = {x: 1 / params.CellCount.x, y: 1 / params.CellCount.y};
    for(let y = 0; y < vertexCount.y; ++y)
      for(let x = 0; x < vertexCount.x; ++x)
        geometry.TextureCoords.push({x: f32(x * cellUnits.x), y: f32((params.CellCount.y - y) * cellUnits.y)});
    const reverseScale = params.Reverse ? -1 : 1;
    const normalLength = Math.hypot(params.Height, -(params.Radius.Max - params.Radius.Min));
    const normalBase = {x: params.Height / normalLength * reverseScale, y: -(params.Radius.Max - params.Radius.Min) / normalLength * reverseScale};
    const lengthScale = cellUnits.y * params.Height;
    const sliceScale = cellUnits.x * 2 * Math.PI * params.Circumference * reverseScale;
    for(let y = 0; y < vertexCount.y; ++y)
      for(let x = 0; x < vertexCount.x; ++x) {
        const angle = sliceScale * x;
        geometry.Normals.push(params.Orientation.RotateVector(new n3f32(normalBase.x * Math.cos(angle), normalBase.y, normalBase.x * Math.sin(angle))));
      }
    for(let y = 0; y < vertexCount.y; ++y) {
      const radius = params.Radius.Min * (1 - cellUnits.y * y) + params.Radius.Max * cellUnits.y * y;
      for(let x = 0; x < vertexCount.x; ++x) {
        const angle = sliceScale * x;
        geometry.Positions.push(params.Orientation.RotateVector(new n3f32(radius * Math.cos(angle), y * lengthScale, radius * Math.sin(angle)).Subtract(params.Origin)));
      }
    }
    return geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, false, false);
  };

  const geometryBuildHelixSurface = (geometry, params, figure) => {
    const vertexOffset = geometry.Positions.length;
    const vertexCount = {x: params.CellCount.x + 1, y: params.CellCount.y + 1};
    const cellUnits = {x: 1 / params.CellCount.x, y: 1 / params.CellCount.y};
    for(let y = 0; y < vertexCount.y; ++y)
      for(let x = 0; x < vertexCount.x; ++x)
        geometry.TextureCoords.push({x: f32(x * cellUnits.x), y: f32((params.CellCount.y - y) * cellUnits.y)});
    const sliceScale = {x: 2 * Math.PI * cellUnits.x, y: Math.PI * cellUnits.y};
    for(let y = 0; y < vertexCount.y; ++y) {
      const radius = params.Radius.Min * (1 - cellUnits.y * y) + params.Radius.Max * cellUnits.y * y;
      for(let x = 0; x < vertexCount.x; ++x) {
        const position = new n3f32(
          Math.sin(sliceScale.y * y) * Math.sin(sliceScale.x * x) * radius,
          Math.sin(sliceScale.y * y) * (figure ? Math.sin(Math.PI * x / params.CellCount.x) : Math.cos(Math.PI * x / params.CellCount.x)) * params.Length,
          Math.cos(sliceScale.x * x) * radius
        ).Subtract(params.Origin);
        geometry.Positions.push(params.Orientation.RotateVector(position));
      }
    }
    const indexOffset = geometry.PositionIndices.length;
    geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, false, false);
    for(let i = indexOffset; i < geometry.PositionIndices.length; i += 3) {
      const a = geometry.Positions[geometry.PositionIndices[i]];
      const b = geometry.Positions[geometry.PositionIndices[i + 1]];
      const c = geometry.Positions[geometry.PositionIndices[i + 2]];
      geometry.Normals.push(params.Orientation.RotateVector(a.Subtract(b).Normalize().Cross(a.Subtract(c).Normalize()).Normalize()));
    }
    return 0;
  };
  const geometryBuildFigure0 = (geometry, source) => geometryBuildHelixSurface(geometry, source instanceof SParamsHelix ? source : new SParamsHelix(source), true);
  const geometryBuildHelixHalf = (geometry, source) => geometryBuildHelixSurface(geometry, source instanceof SParamsHelix ? source : new SParamsHelix(source), false);
  const geometryBuildHelix = (geometry, source) => {
    const params = source instanceof SParamsHelix ? source : new SParamsHelix(source);
    const vertexOffset = geometry.Positions.length;
    const normalOffset = geometry.Normals.length;
    const indexOffset = geometry.PositionIndices.length;
    geometryBuildHelixHalf(geometry, params);
    const vertexCount = geometry.Positions.length - vertexOffset;
    const normalCount = geometry.Normals.length - normalOffset;
    const indexCount = geometry.PositionIndices.length - indexOffset;
    geometry.TextureCoords.push(...geometry.TextureCoords.slice(vertexOffset, vertexOffset + vertexCount).map(value => ({x: value.x, y: value.y})));
    geometry.Positions.push(...geometry.Positions.slice(vertexOffset, vertexOffset + vertexCount).map(n3f32.copy));
    geometry.Normals.push(...geometry.Normals.slice(normalOffset, normalOffset + normalCount).map(n3f32.copy));
    for(let i = 0; i < indexCount; ++i) geometry.PositionIndices.push(geometry.PositionIndices[indexOffset + i] + vertexCount);
    for(let i = vertexOffset + vertexCount; i < geometry.Positions.length; ++i) { geometry.Positions[i].z = f32(-geometry.Positions[i].z); geometry.Positions[i].y = f32(-geometry.Positions[i].y); }
    for(let i = normalOffset + normalCount; i < geometry.Normals.length; ++i) { geometry.Normals[i].z = f32(-geometry.Normals[i].z); geometry.Normals[i].y = f32(-geometry.Normals[i].y); }
    return 0;
  };

  const geometryBuildRingSide = (geometry, source) => {
    const params = source instanceof SParamsRingSide ? source : new SParamsRingSide(source);
    const vertexOffset = geometry.Positions.length;
    geometryBuildGrid(geometry, new SParamsGrid({Origin: [0,0,0], CellCount: [params.Slices, 1], Reverse: params.Reverse}));
    const vertexCount = geometry.Positions.length - vertexOffset;
    const sliceScale = 2 * Math.PI * params.Circumference;
    for(let index = vertexOffset; index < vertexOffset + (vertexCount >> 1); ++index) {
      const weight = geometry.Positions[index].x * sliceScale;
      const sin = Math.sin(weight), negCos = -Math.cos(weight);
      const outer = new n3f32(-sin * params.Radius.Max, 0, -negCos * params.Radius.Max).Subtract(params.Origin);
      const inner = new n3f32(-sin * params.Radius.Min, 0, -negCos * params.Radius.Min).Subtract(params.Origin);
      geometry.Positions[index] = params.Orientation.RotateVector(outer);
      geometry.Positions[index + params.Slices + 1] = params.Orientation.RotateVector(inner);
    }
    return 0;
  };
  const geometryBuildRingFlat = (geometry, source) => {
    const params = source instanceof SParamsRingSide ? source : new SParamsRingSide(source);
    geometryBuildRingSide(geometry, params);
    const reverse = new SParamsRingSide(params); reverse.Reverse = true;
    geometryBuildRingSide(geometry, reverse);
    return 0;
  };
  const geometryBuildDisc = (geometry, source) => {
    const params = source instanceof SParamsDisc ? source : new SParamsDisc(source);
    geometryBuildCircleSide(geometry, new SParamsCircle(params));
    const reverse = new SParamsCircle(params); reverse.Reverse = true;
    geometryBuildCircleSide(geometry, reverse);
    return 0;
  };
  const geometryBuildRing = (geometry, source) => {
    const params = source instanceof SParamsTube ? source : new SParamsTube(source);
    const side = new SParamsRingSide({Origin: params.Origin, Slices: params.CellCount.x, Radius: params.RadiusYMin,
      Reverse: !params.Reverse, Circumference: params.Circumference, Orientation: params.Orientation});
    geometryBuildRingSide(geometry, side);
    const wall = new SParamsCylinderWall({Origin: params.Origin, CellCount: params.CellCount,
      Radius: [params.RadiusYMin.Max, params.RadiusYMax.Max], Circumference: params.Circumference,
      Height: params.Height, Orientation: params.Orientation, Reverse: params.Reverse});
    geometryBuildCylinderWall(geometry, wall);
    wall.Radius = readMinMax([params.RadiusYMin.Min, params.RadiusYMax.Min], 0, 0);
    wall.Reverse = !wall.Reverse;
    geometryBuildCylinderWall(geometry, wall);
    side.Origin.y = f32(side.Origin.y - params.Height);
    side.Radius = readMinMax(params.RadiusYMax, 0, 0);
    side.Reverse = !side.Reverse;
    geometryBuildRingSide(geometry, side);
    return 0;
  };
  const geometryBuildCylinder = (geometry, source) => {
    const params = source instanceof SParamsCylinderWall ? source : new SParamsCylinderWall(source);
    const cap = new SParamsCircle({Origin: params.Origin, Radius: params.Radius.Min, Reverse: !params.Reverse, Orientation: params.Orientation});
    geometryBuildCircleSide(geometry, cap);
    geometryBuildCylinderWall(geometry, params);
    cap.Reverse = !cap.Reverse;
    cap.Radius = params.Radius.Max;
    cap.Origin.y = f32(cap.Origin.y - params.Height);
    geometryBuildCircleSide(geometry, cap);
    return 0;
  };

  class SEngine {
    constructor() {
      this.Scene = new SEngineScene();
      this.Entities = new SVirtualEntityManager();
      this.Integrator = new SRigidBodyIntegrator();
      this.ParamsBox = new SLinearMapPod(); this.ParamsDisc = new SLinearMapPod(); this.ParamsCircleSide = new SLinearMapPod();
      this.ParamsCylinderWall = new SLinearMapPod(); this.ParamsCylinder = new SLinearMapPod(); this.ParamsFigure0 = new SLinearMapPod();
      this.ParamsGrid = new SLinearMapPod(); this.ParamsHelixHalf = new SLinearMapPod(); this.ParamsHelix = new SLinearMapPod();
      this.ParamsSphere = new SLinearMapPod(); this.ParamsTube = new SLinearMapPod(); this.ParamsRingSide = new SLinearMapPod(); this.ParamsRingFlat = new SLinearMapPod();
      this.Images = new SLinearMapPod();
      this.PNGCache = {};
    }
    GetRigidBody(idEntity) { return this.Entities.Entities[idEntity].RigidBody; }
    GetRenderNode(idEntity) { return this.Entities.Entities[idEntity].RenderNode; }
    GetParentIndex(idEntity) { return this.Entities.Entities[idEntity].Parent; }
    GetChildCount(idEntity) { return this.Entities.GetChildCount(idEntity); }
    GetChildren(idEntity) { return this.Entities.GetChildren(idEntity); }
    GetBodyFlags(idEntity) { return this.Integrator.GetBodyFlags(this.GetRigidBody(idEntity)); }
    GetBodyFrame(idEntity) { return this.Integrator.GetBodyFrame(this.GetRigidBody(idEntity)); }
    GetBodyForces(idEntity) { return this.Integrator.GetBodyForces(this.GetRigidBody(idEntity)); }
    GetBodyMass(idEntity) { return this.Integrator.GetBodyMass(this.GetRigidBody(idEntity)); }
    GetBodyCenter(idEntity) { return this.Integrator.GetBodyCenter(this.GetRigidBody(idEntity)); }
    SetParent(idEntity, idParent) { return this.Entities.SetParent(idEntity, idParent); }
    Update(secondsLastFrame) {
      this.Integrator.Integrate(secondsLastFrame);
      this.Entities.Entities.forEach((entity, iEntity) => {
        if(entity.Parent === EID_INVALID)
          updateEntityTransforms(iEntity, entity, this.Entities, this.Integrator, this.Scene.RenderNodes);
      });
      return 0;
    }
    Clone(iEntitySource, cloneSkin, cloneSurfaces, cloneShaders) {
      const entitySource = new SEntity(this.Entities.Entities[iEntitySource]);
      const iEntityNew = this.Entities.Create();
      const entityNew = this.Entities.Entities[iEntityNew];
      entityNew.RenderNode = this.Scene.Clone(entitySource.RenderNode, cloneSkin, cloneSurfaces, cloneShaders);
      entityNew.RigidBody = entitySource.RigidBody < this.Integrator.Flags.length ? this.Integrator.Clone(entitySource.RigidBody) : INDEX_INVALID;
      entityNew.Parent = entitySource.Parent;
      const childrenSource = this.Entities.Children[iEntitySource];
      if(childrenSource && childrenSource.length) {
        const childrenNew = this.Entities.Children[iEntityNew] = [];
        childrenSource.forEach(iChild => {
          const entityChild = this.Clone(iChild, cloneSkin, cloneSurfaces, cloneShaders);
          this.Entities.Entities[entityChild].Parent = iEntityNew;
          childrenNew.push(entityChild);
        });
      }
      return iEntityNew;
    }
    SetNodeSize(iEntity, size) { this.Scene.RenderNodes.BaseTransforms[this.GetRenderNode(iEntity)].NodeSize = copyN3(size); return 0; }
    SetMeshScale(iEntity, scale, halfSizes) {
      this.Scene.RenderNodes.BaseTransforms[this.GetRenderNode(iEntity)].Model.Scale(scale.x, scale.y, scale.z, true);
      if(halfSizes) { this.SetHalfSizes(iEntity, scale.Scaled(.5)); this.SetNodeSize(iEntity, scale); }
      return 0;
    }
    SetMeshPosition(iEntity, position) { this.Scene.RenderNodes.BaseTransforms[this.GetRenderNode(iEntity)].Model.SetTranslation(position, false); return 0; }
    SetColorDiffuse(iEntity, diffuse) { this.Scene.Graphics.Skins.Elements[this.Scene.RenderNodes.RenderNodes[this.GetRenderNode(iEntity)].Skin].Material.Color.Diffuse = copyColor(diffuse); return 0; }
    SetShader(iEntity, shader, name) {
      const iShader = this.Scene.RenderNodes.RenderNodes[this.GetRenderNode(iEntity)].Shader;
      this.Scene.Graphics.Shaders.Elements[iShader] = shader;
      this.Scene.Graphics.Shaders.Names[iShader] = name;
      return 0;
    }
    IsPhysicsActive(iEntity) { return this.Integrator.Active(this.GetRigidBody(iEntity)) ? 1 : 0; }
    GetMass(iEntity) { return this.Integrator.GetMass(this.GetRigidBody(iEntity)); }
    InvalidateTransform(iEntity) { this.Integrator.Flags[this.GetRigidBody(iEntity)].UpdatedTransform = false; return 0; }
    GetPosition(iEntity) { return this.Integrator.GetPosition(this.GetRigidBody(iEntity)); }
    GetVelocity(iEntity) { return this.Integrator.GetVelocity(this.GetRigidBody(iEntity)); }
    GetAcceleration(iEntity) { return this.Integrator.GetAcceleration(this.GetRigidBody(iEntity)); }
    GetRotation(iEntity) { return this.Integrator.GetRotation(this.GetRigidBody(iEntity)); }
    GetOrientation(iEntity) { return this.Integrator.GetOrientation(this.GetRigidBody(iEntity)); }
    SetPhysicsActive(iEntity, active) { this.Integrator.SetActive(this.GetRigidBody(iEntity), active); return 0; }
    SetCollides(iEntity, collides) { this.Integrator.SetCollides(this.GetRigidBody(iEntity), collides); return 0; }
    SetHalfSizes(iEntity, halfSizes) { this.Integrator.SetHalfSizes(this.GetRigidBody(iEntity), halfSizes); return 0; }
    SetMass(iEntity, mass) { this.Integrator.SetMass(this.GetRigidBody(iEntity), mass); return 0; }
    SetMassInverse(iEntity, inverseMass) { this.Integrator.SetMassInverse(this.GetRigidBody(iEntity), inverseMass); return 0; }
    SetPosition(iEntity, position) { this.Integrator.SetPosition(this.GetRigidBody(iEntity), position); return 0; }
    SetVelocity(iEntity, velocity) { this.Integrator.SetVelocity(this.GetRigidBody(iEntity), velocity); return 0; }
    SetAcceleration(iEntity, acceleration) { this.Integrator.SetAcceleration(this.GetRigidBody(iEntity), acceleration); return 0; }
    SetRotation(iEntity, rotation) { this.Integrator.SetRotation(this.GetRigidBody(iEntity), rotation); return 0; }
    SetOrientation(iEntity, orientation) { this.Integrator.SetOrientation(this.GetRigidBody(iEntity), orientation); return 0; }
    SetDampingLinear(iEntity, damping) { this.Integrator.Masses[this.GetRigidBody(iEntity)].LinearDamping = f32(damping); return 0; }
    SetDampingAngular(iEntity, damping) { this.Integrator.Masses[this.GetRigidBody(iEntity)].AngularDamping = f32(damping); return 0; }
    SetHidden(iEntity, hidden) { this.Scene.RenderNodes.Flags[this.GetRenderNode(iEntity)].NoDraw = !!hidden; return 0; }
    ToggleHidden(iEntity) { const flags = this.Scene.RenderNodes.Flags[this.GetRenderNode(iEntity)]; flags.NoDraw = !flags.NoDraw; return 0; }
    CreateEntityFromGeometry(name, halfSizes, createSkin, params, recycleRenderNodeMap, funcGeometry) {
      const iEntity = this.Entities.Create();
      this.Entities.Names[iEntity] = name;
      const entity = this.Entities.Entities[iEntity];
      entity.RigidBody = this.Integrator.Create();
      this.Integrator.BoundingVolumes[entity.RigidBody].HalfSizes = copyN3(halfSizes);
      const reuse = recycleRenderNodeMap.FindKey(params, 0);
      if(reuse >= 0)
        entity.RenderNode = this.Scene.Clone(recycleRenderNodeMap.Values[reuse], true, true, true);
      else {
        const geometry = {Positions: [], Normals: [], TextureCoords: [], Colors: [], PositionIndices: []};
        const result = funcGeometry(geometry);
        if(result < 0) return result;
        entity.RenderNode = this.Scene.CreateRenderNode(geometry, name, createSkin);
        recycleRenderNodeMap.push_back(params, entity.RenderNode);
      }
      return iEntity;
    }
    CreateBox(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsBox ? source : new SParamsBox(source);
      return this.CreateEntityFromGeometry(name, params.HalfSizes, true, params, this.ParamsBox,
        geometry => geometryBuildBox(geometry, params));
    }
    CreateSphere(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsSphere ? source : new SParamsSphere(source);
      const radius = params.Radius;
      return this.CreateEntityFromGeometry(name, new n3f32(radius, radius, radius), true, params, this.ParamsSphere,
        geometry => geometryBuildSphere(geometry, params));
    }
    CreateCylinderWall(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsCylinderWall ? source : new SParamsCylinderWall(source);
      const radius = Math.max(params.Radius.Min, params.Radius.Max);
      return this.CreateEntityFromGeometry(name, new n3f32(radius, params.Height * .5, radius), true, params, this.ParamsCylinderWall,
        geometry => geometryBuildCylinderWall(geometry, params));
    }
    CreateCylinder(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsCylinderWall ? source : new SParamsCylinderWall(source);
      const radius = Math.max(params.Radius.Min, params.Radius.Max);
      return this.CreateEntityFromGeometry(name, new n3f32(radius, params.Height * .5, radius), true, params, this.ParamsCylinder,
        geometry => geometryBuildCylinder(geometry, params));
    }
    CreateCircleSide(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsCircle ? source : new SParamsCircle(source);
      const radius = params.Radius;
      return this.CreateEntityFromGeometry(name, new n3f32(radius, 0, radius), true, params, this.ParamsCircleSide,
        geometry => geometryBuildCircleSide(geometry, params));
    }
    CreateDisc(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsDisc ? source : new SParamsDisc(source);
      const radius = params.Radius;
      return this.CreateEntityFromGeometry(name, new n3f32(radius, 0, radius), true, params, this.ParamsDisc,
        geometry => geometryBuildDisc(geometry, params));
    }
    CreateTube(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsTube ? source : new SParamsTube(source);
      const radius = Math.max(params.RadiusYMax.Max, params.RadiusYMin.Max);
      return this.CreateEntityFromGeometry(name, new n3f32(radius, radius, radius), true, params, this.ParamsTube,
        geometry => geometryBuildRing(geometry, params));
    }
    CreateRingSide(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsRingSide ? source : new SParamsRingSide(source);
      const radius = params.Radius.Max;
      return this.CreateEntityFromGeometry(name, new n3f32(radius, radius, radius), true, params, this.ParamsRingSide,
        geometry => geometryBuildRingSide(geometry, params));
    }
    CreateRingFlat(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsRingSide ? source : new SParamsRingSide(source);
      const radius = params.Radius.Max;
      return this.CreateEntityFromGeometry(name, new n3f32(radius, radius, radius), true, params, this.ParamsRingFlat,
        geometry => geometryBuildRingFlat(geometry, params));
    }
    CreateGrid(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsGrid ? source : new SParamsGrid(source);
      return this.CreateEntityFromGeometry(name, new n3f32(params.Size.x * .5, 0, params.Size.y * .5), true, params, this.ParamsGrid,
        geometry => geometryBuildGrid(geometry, params));
    }
    CreateHelixHalf(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsHelix ? source : new SParamsHelix(source);
      const radius = Math.max(params.Radius.Min, params.Radius.Max);
      return this.CreateEntityFromGeometry(name, new n3f32(radius, params.Length * .5, radius), true, params, this.ParamsHelixHalf,
        geometry => geometryBuildHelixHalf(geometry, params));
    }
    CreateHelix(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsHelix ? source : new SParamsHelix(source);
      const radius = Math.max(params.Radius.Min, params.Radius.Max);
      return this.CreateEntityFromGeometry(name, new n3f32(radius, params.Length * .5, radius), true, params, this.ParamsHelix,
        geometry => geometryBuildHelix(geometry, params));
    }
    CreateFigure0(source = {}, name = new Uint8Array()) {
      const params = source instanceof SParamsHelix ? source : new SParamsHelix(source);
      const radius = Math.max(params.Radius.Min, params.Radius.Max);
      return this.CreateEntityFromGeometry(name, new n3f32(radius, params.Length * .5, radius), true, params, this.ParamsFigure0,
        geometry => geometryBuildHelix(geometry, params));
    }
  }

  const bin = llcBinaryDirect;

  const saveN3 = (output, value) => { bin.saveF2(output, value.x); bin.saveF2(output, value.y); bin.saveF2(output, value.z); };
  const loadN3 = input => new n3f32(bin.loadF2(input), bin.loadF2(input), bin.loadF2(input));
  const saveQuat = (output, value) => { bin.saveF2(output, value.x); bin.saveF2(output, value.y); bin.saveF2(output, value.z); bin.saveF2(output, value.w); };
  const loadQuat = input => new quatf32(bin.loadF2(input), bin.loadF2(input), bin.loadF2(input), bin.loadF2(input));
  const saveM3 = (output, value) => value.m.forEach(component => bin.saveF2(output, component));
  const loadM3 = input => new m3f32(Array.from({length: 9}, () => bin.loadF2(input)));
  const saveM4 = (output, value) => value.m.forEach(component => bin.saveF2(output, component));
  const loadM4 = input => new m4f32(Array.from({length: 16}, () => bin.loadF2(input)));
  const saveColor = (output, value) => { bin.saveF2(output, value.r); bin.saveF2(output, value.g); bin.saveF2(output, value.b); bin.saveF2(output, value.a); };
  const loadColor = input => ({r: bin.loadF2(input), g: bin.loadF2(input), b: bin.loadF2(input), a: bin.loadF2(input)});
  const saveRenderColor = (output, value) => { saveColor(output, value.Diffuse); saveColor(output, value.Ambient); saveColor(output, value.Specular); };
  const loadRenderColor = input => { const value = new SRenderColor(); value.Diffuse = loadColor(input); value.Ambient = loadColor(input); value.Specular = loadColor(input); return value; };
  const saveRenderMaterial = (output, value) => { saveRenderColor(output, value.Color); saveN3(output, value.Emission); bin.saveF2(output, value.SpecularPower); };
  const loadRenderMaterial = input => { const value = new SRenderMaterial(); value.Color = loadRenderColor(input); value.Emission = loadN3(input); value.SpecularPower = bin.loadF2(input); return value; };
  const saveRenderNodeConstants = (output, value) => {
    saveRenderMaterial(output, value.Material); saveM4(output, value.MVP); saveM4(output, value.Model);
    saveM4(output, value.ModelInverse); saveM4(output, value.ModelInverseTranspose); saveN3(output, value.NodeSize); bin.saveF2(output, value.PaddingC);
  };
  const loadRenderNodeConstants = input => {
    const value = new SRenderNodeConstants();
    value.Material = loadRenderMaterial(input); value.MVP = loadM4(input); value.Model = loadM4(input);
    value.ModelInverse = loadM4(input); value.ModelInverseTranspose = loadM4(input); value.NodeSize = loadN3(input); value.PaddingC = bin.loadF2(input);
    return value;
  };

  const saveEntity = (output, value) => { bin.saveU2(output, value.RenderNode); bin.saveU2(output, value.RigidBody); bin.saveU2(output, value.Parent); };
  const loadEntity = input => new SEntity({RenderNode: bin.loadU2(input), RigidBody: bin.loadU2(input), Parent: bin.loadU2(input)});
  const saveRenderNode = (output, value) => { bin.saveU2(output, value.Mesh); bin.saveU2(output, value.Slice); bin.saveU2(output, value.Shader); bin.saveU2(output, value.Skin); };
  const loadRenderNode = input => new SRenderNode({Mesh: bin.loadU2(input), Slice: bin.loadU2(input), Shader: bin.loadU2(input), Skin: bin.loadU2(input)});
  const saveLight = (output, value) => { bin.saveU0(output, value.Type); bin.saveU1(output, value.Index); };
  const loadLight = input => new SLight(bin.loadU0(input), bin.loadU1(input));
  const saveLightDirectional = (output, value) => { saveN3(output, value.Direction); saveRenderColor(output, value.Color); };
  const loadLightDirectional = input => { const value = new SLightDirectional(); value.Direction = loadN3(input); value.Color = loadRenderColor(input); return value; };
  const saveLightPoint = (output, value) => { saveRenderColor(output, value.Color); bin.saveF2(output, value.Range); };
  const loadLightPoint = input => { const value = new SLightPoint(); value.Color = loadRenderColor(input); value.Range = bin.loadF2(input); return value; };
  const saveLightSpot = (output, value) => { saveN3(output, value.Direction); saveRenderColor(output, value.Color); bin.saveF2(output, value.SpotPower); bin.saveF2(output, value.Range); };
  const loadLightSpot = input => { const value = new SLightSpot(); value.Direction = loadN3(input); value.Color = loadRenderColor(input); value.SpotPower = bin.loadF2(input); value.Range = bin.loadF2(input); return value; };
  const saveCamera = (output, value) => {
    saveN3(output, value.Position); saveN3(output, value.Target); bin.saveF2(output, value.NearFar.Min); bin.saveF2(output, value.NearFar.Max);
    bin.saveF3(output, value.Angle); bin.saveF3(output, value.Zoom); saveN3(output, value.Front); saveN3(output, value.Up); saveN3(output, value.Right);
  };
  const loadCamera = input => {
    const value = new SCamera(); value.Position = loadN3(input); value.Target = loadN3(input);
    value.NearFar = {Min: bin.loadF2(input), Max: bin.loadF2(input)}; value.Angle = bin.loadF3(input); value.Zoom = bin.loadF3(input);
    value.Front = loadN3(input); value.Up = loadN3(input); value.Right = loadN3(input); return value;
  };

  const saveViewU2 = (output, values) => {
    const bytes = bin.createOutput(values.length * 4); values.forEach(value => bin.saveU2(bytes, value)); return bin.saveView(output, values.length, bin.outputView(bytes));
  };
  const loadViewU2 = input => {
    const view = bin.loadView(input, 4), values = [], cursor = bin.createInput(view.Data);
    Array.from({length: view.ElementCount}).forEach(() => values.push(bin.loadU2(cursor))); return values;
  };

  SVirtualEntityManager.prototype.Save = function(output) {
    const entityBytes = bin.createOutput(this.Entities.length * 12); this.Entities.forEach(value => saveEntity(entityBytes, value)); bin.saveView(output, this.Entities.length, bin.outputView(entityBytes));
    this.Entities.forEach((value, iEntity) => {
      saveViewU2(output, this.Children[iEntity] || []);
      bin.saveLabel(output, this.Names[iEntity] || new Uint8Array());
    });
    return 0;
  };
  SVirtualEntityManager.prototype.Load = function(input) {
    const view = bin.loadView(input, 12), cursor = bin.createInput(view.Data);
    this.Entities = Array.from({length: view.ElementCount}, () => loadEntity(cursor));
    this.Children = new Array(view.ElementCount); this.Names = new Array(view.ElementCount);
    this.Entities.forEach((value, iEntity) => {
      this.Children[iEntity] = loadViewU2(input);
      this.Names[iEntity] = bin.loadLabel(input);
    });
    return 0;
  };

  SRenderNodeManager.prototype.Save = function(output) {
    const nodeBytes = bin.createOutput(this.RenderNodes.length * 16); this.RenderNodes.forEach(value => saveRenderNode(nodeBytes, value)); bin.saveView(output, this.RenderNodes.length, bin.outputView(nodeBytes));
    bin.saveView(output, this.Flags.length, Uint8Array.from(this.Flags, value => value.Packed()));
    const transformBytes = bin.createOutput(this.Transforms.length * 336); this.Transforms.forEach(value => saveRenderNodeConstants(transformBytes, value)); bin.saveView(output, this.Transforms.length, bin.outputView(transformBytes));
    const baseBytes = bin.createOutput(this.BaseTransforms.length * 336); this.BaseTransforms.forEach(value => saveRenderNodeConstants(baseBytes, value)); bin.saveView(output, this.BaseTransforms.length, bin.outputView(baseBytes));
    this.RenderNodes.forEach((value, iNode) => {
      const lightBytes = bin.createOutput((this.Lights[iNode] || []).length * 3); (this.Lights[iNode] || []).forEach(light => saveLight(lightBytes, light)); bin.saveView(output, (this.Lights[iNode] || []).length, bin.outputView(lightBytes));
      const cameraBytes = bin.createOutput((this.Cameras[iNode] || []).length * 84); (this.Cameras[iNode] || []).forEach(camera => saveCamera(cameraBytes, camera)); bin.saveView(output, (this.Cameras[iNode] || []).length, bin.outputView(cameraBytes));
    });
    bin.saveU2(output, this.LightsDirectional.length);
    this.LightsDirectional.forEach(lights => { const bytes = bin.createOutput((lights || []).length * 60); (lights || []).forEach(light => saveLightDirectional(bytes, light)); bin.saveView(output, (lights || []).length, bin.outputView(bytes)); });
    bin.saveU2(output, this.LightsPoint.length);
    this.LightsPoint.forEach(lights => { const bytes = bin.createOutput((lights || []).length * 52); (lights || []).forEach(light => saveLightPoint(bytes, light)); bin.saveView(output, (lights || []).length, bin.outputView(bytes)); });
    bin.saveU2(output, this.LightsSpot.length);
    this.LightsSpot.forEach(lights => { const bytes = bin.createOutput((lights || []).length * 68); (lights || []).forEach(light => saveLightSpot(bytes, light)); bin.saveView(output, (lights || []).length, bin.outputView(bytes)); });
    return 0;
  };
  SRenderNodeManager.prototype.Load = function(input) {
    let view = bin.loadView(input, 16), cursor = bin.createInput(view.Data);
    this.RenderNodes = Array.from({length: view.ElementCount}, () => loadRenderNode(cursor));
    view = bin.loadView(input, 1); this.Flags = Array.from(view.Data, value => SRenderNodeFlags.FromPacked(value));
    view = bin.loadView(input, 336); cursor = bin.createInput(view.Data); this.Transforms = Array.from({length: view.ElementCount}, () => loadRenderNodeConstants(cursor));
    view = bin.loadView(input, 336); cursor = bin.createInput(view.Data); this.BaseTransforms = Array.from({length: view.ElementCount}, () => loadRenderNodeConstants(cursor));
    this.Lights = new Array(this.RenderNodes.length); this.Cameras = new Array(this.RenderNodes.length);
    this.RenderNodes.forEach((value, iNode) => {
      let nested = bin.loadView(input, 3), nestedCursor = bin.createInput(nested.Data);
      this.Lights[iNode] = Array.from({length: nested.ElementCount}, () => loadLight(nestedCursor));
      nested = bin.loadView(input, 84); nestedCursor = bin.createInput(nested.Data);
      this.Cameras[iNode] = Array.from({length: nested.ElementCount}, () => loadCamera(nestedCursor));
    });
    this.LightsDirectional = Array.from({length: bin.loadU2(input)}, () => { const nested = bin.loadView(input, 60), nestedCursor = bin.createInput(nested.Data); return Array.from({length: nested.ElementCount}, () => loadLightDirectional(nestedCursor)); });
    this.LightsPoint = Array.from({length: bin.loadU2(input)}, () => { const nested = bin.loadView(input, 52), nestedCursor = bin.createInput(nested.Data); return Array.from({length: nested.ElementCount}, () => loadLightPoint(nestedCursor)); });
    this.LightsSpot = Array.from({length: bin.loadU2(input)}, () => { const nested = bin.loadView(input, 68), nestedCursor = bin.createInput(nested.Data); return Array.from({length: nested.ElementCount}, () => loadLightSpot(nestedCursor)); });
    return 0;
  };

  const saveRenderBufferDescription = (output, value) => {
    bin.saveU2(output, value.Format.Packed()); bin.saveU0(output, value.Usage); bin.saveU0(output, value.PitchStride);
    bin.saveU1(output, (value.PitchRow & 0x7FFF) | ((value.Frequency & 1) << 15));
  };
  const loadRenderBufferDescription = input => {
    const value = new SRenderBufferDescription(); value.Format = SDataTypeID.FromPacked(bin.loadU2(input)); value.Usage = bin.loadU0(input); value.PitchStride = bin.loadU0(input);
    const rowFrequency = bin.loadU1(input); value.PitchRow = rowFrequency & 0x7FFF; value.Frequency = rowFrequency >>> 15; return value;
  };
  SRenderBuffer.prototype.Save = function(output) { saveRenderBufferDescription(output, this.Desc); bin.saveView(output, this.Data.length, this.Data); return 0; };
  SRenderBuffer.prototype.Load = function(input) { this.Desc = loadRenderBufferDescription(input); this.Data = bin.loadArray(input, 1).Data; return 0; };

  const saveSurfaceDescription = (output, value) => {
    bin.saveU0(output, value.ColorType); bin.saveS0(output, value.BitDepth); bin.saveS0(output, value.MethodCompression);
    bin.saveS0(output, value.MethodFilter); bin.saveS0(output, value.MethodInterlace); bin.saveU1(output, value.Dimensions.x); bin.saveU1(output, value.Dimensions.y);
  };
  const loadSurfaceDescription = input => {
    const value = new SSurfaceDescription(); value.ColorType = bin.loadU0(input); value.BitDepth = bin.loadS0(input); value.MethodCompression = bin.loadS0(input);
    value.MethodFilter = bin.loadS0(input); value.MethodInterlace = bin.loadS0(input); value.Dimensions = {x: bin.loadU1(input), y: bin.loadU1(input)}; return value;
  };
  SSurface.prototype.Save = function(output) { saveSurfaceDescription(output, this.Desc); bin.saveView(output, this.Data.length, this.Data); return 0; };
  SSurface.prototype.Load = function(input) { this.Desc = loadSurfaceDescription(input); this.Data = bin.loadArray(input, 1).Data; return 0; };

  SGeometryMesh.prototype.Save = function(output) {
    bin.saveU0(output, this.Desc.Type); bin.saveU0(output, this.Desc.Mode); bin.saveU0(output, this.Desc.NormalMode);
    saveViewU2(output, this.GeometryBuffers); saveViewU2(output, this.ConstantBuffers);
    const sliceBytes = bin.createOutput(this.GeometrySlices.length * 8); this.GeometrySlices.forEach(slice => { bin.saveU2(sliceBytes, slice.Slice.Offset); bin.saveU2(sliceBytes, slice.Slice.Count); });
    bin.saveView(output, this.GeometrySlices.length, bin.outputView(sliceBytes)); return 0;
  };
  SGeometryMesh.prototype.Load = function(input) {
    this.Desc = new SMeshDescription({Type: bin.loadU0(input), Mode: bin.loadU0(input), NormalMode: bin.loadU0(input)});
    this.GeometryBuffers = loadViewU2(input); this.ConstantBuffers = loadViewU2(input);
    const view = bin.loadView(input, 8), cursor = bin.createInput(view.Data);
    this.GeometrySlices = Array.from({length: view.ElementCount}, () => new SGeometrySlice(bin.loadU2(cursor), bin.loadU2(cursor))); return 0;
  };

  SSkin.prototype.Save = function(output) { saveRenderMaterial(output, this.Material); saveViewU2(output, this.Textures); return 0; };
  SSkin.prototype.Load = function(input) { this.Material = loadRenderMaterial(input); this.Textures = loadViewU2(input); return 0; };

  SLinearMapPobj.prototype.Save = function(output) {
    bin.saveU2(output, this.Elements.length);
    this.Elements.forEach((element, index) => {
      if(!element || typeof element.Save !== "function") throw new TypeError("Current llc_linear_map_pobj::Save requires a non-null serializable element.");
      element.Save(output);
      bin.saveLabel(output, this.Names[index] || new Uint8Array());
    });
    return 0;
  };
  SLinearMapPobj.prototype.Load = function(input) {
    const elementCount = bin.loadU2(input), elements = [], names = [];
    Array.from({length: elementCount}).forEach(() => {
      const element = this.Factory();
      if(!element || typeof element.Load !== "function") throw new TypeError("Current llc_linear_map_pobj::Load requires a serializable factory element.");
      element.Load(input); elements.push(element); names.push(bin.loadLabel(input));
    });
    this.Elements = elements; this.Names = names; return 0;
  };

  SEngineGraphics.prototype.Save = function(output) { this.Buffers.Save(output); this.Surfaces.Save(output); this.Meshes.Save(output); this.Skins.Save(output); return 0; };
  SEngineGraphics.prototype.Load = function(input) { this.Buffers.Load(input); this.Surfaces.Load(input); this.Meshes.Load(input); this.Skins.Load(input); return 0; };
  SEngineScene.prototype.Save = function(output) { (this.Graphics || new SEngineGraphics()).Save(output); this.RenderNodes.Save(output); return 0; };
  SEngineScene.prototype.Load = function(input) { if(!this.Graphics) this.Graphics = new SEngineGraphics(); this.Graphics.Load(input); this.RenderNodes.Load(input); return 0; };

  const saveBodyFrame = (output, value) => { saveM3(output, value.InverseInertiaTensorWorld); saveN3(output, value.LastFrameAcceleration); saveN3(output, value.AccumulatedForce); saveN3(output, value.AccumulatedTorque); };
  const loadBodyFrame = input => { const value = new SBodyFrame(); value.InverseInertiaTensorWorld = loadM3(input); value.LastFrameAcceleration = loadN3(input); value.AccumulatedForce = loadN3(input); value.AccumulatedTorque = loadN3(input); return value; };
  const saveBodyFlags = (output, value) => bin.saveU0(output, (value.BVType & 7) | (value.Collides ? 8 : 0) | (value.Active ? 16 : 0) | (value.Falling ? 32 : 0) | (value.UpdatedTransform ? 64 : 0) | (value.UpdatedTensorWorld ? 128 : 0));
  const loadBodyFlags = input => { const bits = bin.loadU0(input), value = new SBodyFlags(); value.BVType = bits & 7; value.Collides = !!(bits & 8); value.Active = !!(bits & 16); value.Falling = !!(bits & 32); value.UpdatedTransform = !!(bits & 64); value.UpdatedTensorWorld = !!(bits & 128); return value; };
  const saveBodyForces = (output, value) => { saveN3(output, value.Velocity); saveN3(output, value.Acceleration); saveN3(output, value.Rotation); };
  const loadBodyForces = input => { const value = new SBodyForces(); value.Velocity = loadN3(input); value.Acceleration = loadN3(input); value.Rotation = loadN3(input); return value; };
  const saveBodyMass = (output, value) => { bin.saveF2(output, value.LinearDamping); bin.saveF2(output, value.AngularDamping); bin.saveF2(output, value.InverseMass); saveM3(output, value.InverseAngularMassTensor); };
  const loadBodyMass = input => { const value = new SBodyMass(); value.LinearDamping = bin.loadF2(input); value.AngularDamping = bin.loadF2(input); value.InverseMass = bin.loadF2(input); value.InverseAngularMassTensor = loadM3(input); return value; };
  const saveBodyCenter = (output, value) => { saveN3(output, value.Position); saveQuat(output, value.Orientation); };
  const loadBodyCenter = input => { const value = new SBodyCenter(); value.Position = loadN3(input); value.Orientation = loadQuat(input); return value; };
  const saveBodyVolume = (output, value) => saveN3(output, value.HalfSizes);
  const loadBodyVolume = input => ({HalfSizes: loadN3(input)});

  SRigidBodyIntegrator.prototype.Save = function(output) {
    let bytes = bin.createOutput(this.Frames.length * 72); this.Frames.forEach(value => saveBodyFrame(bytes, value)); bin.saveView(output, this.Frames.length, bin.outputView(bytes));
    bytes = bin.createOutput(this.Flags.length); this.Flags.forEach(value => saveBodyFlags(bytes, value)); bin.saveView(output, this.Flags.length, bin.outputView(bytes));
    bytes = bin.createOutput(this.Forces.length * 36); this.Forces.forEach(value => saveBodyForces(bytes, value)); bin.saveView(output, this.Forces.length, bin.outputView(bytes));
    bytes = bin.createOutput(this.Masses.length * 48); this.Masses.forEach(value => saveBodyMass(bytes, value)); bin.saveView(output, this.Masses.length, bin.outputView(bytes));
    bytes = bin.createOutput(this.Centers.length * 28); this.Centers.forEach(value => saveBodyCenter(bytes, value)); bin.saveView(output, this.Centers.length, bin.outputView(bytes));
    bytes = bin.createOutput(this.TransformsLocal.length * 64); this.TransformsLocal.forEach(value => saveM4(bytes, value)); bin.saveView(output, this.TransformsLocal.length, bin.outputView(bytes));
    bytes = bin.createOutput(this.BoundingVolumes.length * 12); this.BoundingVolumes.forEach(value => saveBodyVolume(bytes, value)); bin.saveView(output, this.BoundingVolumes.length, bin.outputView(bytes));
    return 0;
  };
  SRigidBodyIntegrator.prototype.Load = function(input) {
    let view = bin.loadView(input, 72), cursor = bin.createInput(view.Data); this.Frames = Array.from({length: view.ElementCount}, () => loadBodyFrame(cursor));
    view = bin.loadView(input, 1); cursor = bin.createInput(view.Data); this.Flags = Array.from({length: view.ElementCount}, () => loadBodyFlags(cursor));
    view = bin.loadView(input, 36); cursor = bin.createInput(view.Data); this.Forces = Array.from({length: view.ElementCount}, () => loadBodyForces(cursor));
    view = bin.loadView(input, 48); cursor = bin.createInput(view.Data); this.Masses = Array.from({length: view.ElementCount}, () => loadBodyMass(cursor));
    view = bin.loadView(input, 28); cursor = bin.createInput(view.Data); this.Centers = Array.from({length: view.ElementCount}, () => loadBodyCenter(cursor));
    view = bin.loadView(input, 64); cursor = bin.createInput(view.Data); this.TransformsLocal = Array.from({length: view.ElementCount}, () => loadM4(cursor));
    view = bin.loadView(input, 12); cursor = bin.createInput(view.Data); this.BoundingVolumes = Array.from({length: view.ElementCount}, () => loadBodyVolume(cursor));
    return 0;
  };

  SEngine.prototype.Save = function(output) { this.Scene.Save(output); this.Entities.Save(output); this.Integrator.Save(output); return 0; };
  SEngine.prototype.Load = function(input) { this.Scene.Load(input); this.Entities.Load(input); this.Integrator.Load(input); return 0; };

  return Object.freeze({
    EID_INVALID, INDEX_INVALID, BUFFER_USAGE, ELEMENT_FREQUENCY, NORMAL_MODE, MESH_MODE, GEOMETRY_TYPE, LIGHT_TYPE, COLOR_TYPE,
    SDataTypeID, DATA_TYPE_UINT8, DATA_TYPE_UINT16, DATA_TYPE_UINT32, DATA_TYPE_FLOAT32_2, DATA_TYPE_FLOAT32_3,
    SEntity, SVirtualEntityManager, SRenderNodeFlags, SRenderNode, SRenderColor, SRenderMaterial, SRenderNodeConstants,
    SEngineSceneConstants, SRenderLight, SPSIn, SVSCache, SVSOutput, SEngineRenderCache,
    SLightSpot, SLightPoint, SLightDirectional, SLight, SCamera, SRenderNodeManager,
    SRenderBufferDescription, SRenderBuffer, SGeometrySlice, SMeshDescription, SGeometryMesh, SSurfaceDescription, SSurface, SSkin,
    SLinearMapPobj, SLinearMapPod, SEngineGraphics, SRenderNodeList, SEngineScene, SEngine,
    SParamsBox, SParamsSphere, SParamsDisc, SParamsCircle, SParamsRingSide, SParamsTube, SParamsCylinderWall, SParamsGrid, SParamsHelix,
    geometryBuildBox, geometryBuildGrid, geometryBuildSphere, geometryBuildCircleSide, geometryBuildCylinderWall,
    geometryBuildFigure0, geometryBuildHelixHalf, geometryBuildHelix, geometryBuildRingSide, geometryBuildRingFlat,
    geometryBuildDisc, geometryBuildRing, geometryBuildCylinder,
    createBuffers, createManagedBuffers, updateEntityTransforms, lightFilter,
  });
})();
