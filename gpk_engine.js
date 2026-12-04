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
