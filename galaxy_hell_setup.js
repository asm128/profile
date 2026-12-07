"use strict";

// Direct JavaScript translation of the current Galaxy Hell state constructors,
// shipCreate() and the fallback path of stageSetup() in galaxy_hell_setup.cpp.
const galaxyHellSetup = (() => {
  const {
    f32, math_pi, math_pi_2, math_2pi, n3f32, random, noiseNormal1D, timeCurrent,
    SShots, SWeapon, SWeaponManager,
    SSpaceshipOrbiter, SSpaceshipScore, SSpaceshipCore, SSpaceshipManager,
    SRelativeSpeed, SRelativeTime,
    WEAPON_LOAD, DAMAGE_TYPE, WEAPON_TYPE, SHIP_PART_TYPE, SHIP_ACTION,
  } = galaxyHellState;
  const {quatf32, m4f32, AXIS, createOrbiter} = galaxyHellPhysics;
  const {EID_INVALID, INDEX_INVALID, SEngine, SEngineGraphics, SLinearMapPod, SGeometrySlice, SRenderNodeManager} = llcEngineDirect;
  const {SDecoState} = galaxyHellDeco;
  const {SGeometryQuads, geometryBuildCube, geometryBuildGrid, geometryBuildFigure0, geometryBuildHelix, geometryBuildSphere, geometryBuildCylinder, geometryBuildTender} = galaxyHellGeometryLH;

  const MAX_ORBITER_COUNT = 6;
  const PLAYER_COLORS = Object.freeze([0xFF00FF00, 0xFF7F19FF, 0xFF0000FF, 0xFFFFFF00, 0xFFFF00FF, 0xFF00FFFF, 0xFFFF0000, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const SHIP_GEOMETRY = Object.freeze({Line: 0, Triangle: 1, Rectangle: 2, Circle: 3, Frame: 4, Ring: 5, Cube: 6, Sphere: 7, Cylinder: 8, Engine: 100, Gun: 101, Wafer: 102, Cannon: 103, Shotgun: 104, WaferShotgun: 105, Cannonball: 106, Rocket: 107, Missile: 108, Bullet: 109, Shred: 110, Nitro: 111});

  class SShipSceneGlobal {
    constructor() {
      this.MatrixProjection = new m4f32();
      this.LightVector = new n3f32(0, -12, 0);
      this.CameraMode = 1;
      this.Camera = [];
      for(let iCamera = 0; iCamera < 6; ++iCamera)
        this.Camera.push({Position: new n3f32(), Target: new n3f32()});
      this.CameraReset();
    }
    CameraReset() {
      this.Camera[0].Target = new n3f32();
      this.Camera[0].Position = new n3f32(-.000001, 250, 0);
      this.Camera[2].Target = new n3f32();
      this.Camera[2].Position = new n3f32(-.000001, 2500, 0);
      this.Camera[1].Target = new n3f32();
      this.Camera[1].Position = new n3f32(-.000001, 220, 0);
      this.Camera[1].Position.RotateZ(math_pi * .325);
      return 0;
    }
  }

  class SShipScene {
    constructor() {
      this.Global = new SShipSceneGlobal();
    }
  }

  class SShipManager {
    constructor() {
      this.SpaceshipManager = new SSpaceshipManager();
      this.WeaponManager = new SWeaponManager();
      this.ShipCoreEntity = [];
      this.ShipPartEntity = [];
      this.Engine = new SEngine();
      this.Engine.Scene.Graphics = new SEngineGraphics();
      this.ModelNodes = new SLinearMapPod();
      this.Scene = new SShipScene();
    }
    Clear() {
      this.SpaceshipManager.Clear();
      this.WeaponManager.Clear();
      this.ShipCoreEntity.length = 0;
      this.ShipPartEntity.length = 0;
      this.Engine.Integrator.Clear();
      this.Engine.Entities.clear();
      return this.ResetModelNodes();
    }
    ResetModelNodes() {
      const nodes = new SRenderNodeManager();
      for(let iModel = 0; iModel < this.ModelNodes.size(); ++iModel) {
        const mesh = this.Engine.Scene.RenderNodes.RenderNodes[this.ModelNodes.Values[iModel]].Mesh;
        this.ModelNodes.Values[iModel] = nodes.Create();
        const node = nodes.RenderNodes[this.ModelNodes.Values[iModel]];
        node.Mesh = mesh;
        node.Slice = 0;
        nodes.Flags[this.ModelNodes.Values[iModel]].NoDraw = true;
      }
      this.Engine.Scene.RenderNodes = nodes;
      return 0;
    }
    GetShipPivot(indexShip) { return this.Engine.GetBodyCenter(this.ShipCoreEntity[indexShip]); }
    GetShipPosition(indexShip) { return this.GetShipPivot(indexShip).Position; }
    GetShipPartEntity(indexPart) { return this.Engine.GetChildren(this.ShipPartEntity[indexPart])[0]; }
    GetOrbiterTransform(indexPart) { return this.Engine.GetBodyCenter(this.GetShipPartEntity(indexPart)); }
    GetShipOrbiterForces(indexPart) { return this.Engine.GetBodyForces(this.GetShipPartEntity(indexPart)); }
    GetNode(indexEntity) { return this.Engine.Scene.RenderNodes.RenderNodes[this.Engine.GetRenderNode(indexEntity)]; }
    GetTransform(indexEntity) { return this.Engine.Scene.RenderNodes.Transforms[this.Engine.GetRenderNode(indexEntity)].Model; }
    GetModelMesh(model) {
      const index = this.ModelNodes.FindKey(model);
      return index < 0 ? INDEX_INVALID : this.Engine.Scene.RenderNodes.RenderNodes[this.ModelNodes.Values[index]].Mesh;
    }
    GetGeometry(iMesh) {
      const graphics = this.Engine.Scene.Graphics;
      const mesh = graphics.Meshes.Elements[iMesh];
      const positions = new Float32Array(graphics.Buffers.Elements[mesh.GeometryBuffers[1]].Data.buffer,
        graphics.Buffers.Elements[mesh.GeometryBuffers[1]].Data.byteOffset,
        graphics.Buffers.Elements[mesh.GeometryBuffers[1]].Data.byteLength / 4);
      const normals = new Float32Array(graphics.Buffers.Elements[mesh.GeometryBuffers[2]].Data.buffer,
        graphics.Buffers.Elements[mesh.GeometryBuffers[2]].Data.byteOffset,
        graphics.Buffers.Elements[mesh.GeometryBuffers[2]].Data.byteLength / 4);
      const uv = new Float32Array(graphics.Buffers.Elements[mesh.GeometryBuffers[3]].Data.buffer,
        graphics.Buffers.Elements[mesh.GeometryBuffers[3]].Data.byteOffset,
        graphics.Buffers.Elements[mesh.GeometryBuffers[3]].Data.byteLength / 4);
      const geometry = {Triangles: [], Normals: [], TextureCoords: []};
      for(let i = 0; i < positions.length; i += 9)
        geometry.Triangles.push({A: new n3f32(positions[i], positions[i + 1], positions[i + 2]), B: new n3f32(positions[i + 3], positions[i + 4], positions[i + 5]), C: new n3f32(positions[i + 6], positions[i + 7], positions[i + 8])});
      for(let i = 0; i < normals.length; i += 3)
        geometry.Normals.push(new n3f32(normals[i], normals[i + 1], normals[i + 2]));
      for(let i = 0; i < uv.length; i += 6)
        geometry.TextureCoords.push({A: {x: uv[i], y: uv[i + 1]}, B: {x: uv[i + 2], y: uv[i + 3]}, C: {x: uv[i + 4], y: uv[i + 5]}});
      return geometry;
    }
    GetImage(iSurface) {
      const surface = this.Engine.Scene.Graphics.Surfaces.Elements[iSurface];
      const image = {Metrics: {x: surface.Desc.Dimensions.x, y: surface.Desc.Dimensions.y}, Texels: []};
      for(let i = 0; i < surface.Data.length; i += 4)
        image.Texels.push(new galaxyHellRasterLH.SColorBGRA(surface.Data[i], surface.Data[i + 1], surface.Data[i + 2], surface.Data[i + 3]));
      return image;
    }
    BindShaders() {
      const shaders = this.Engine.Scene.Graphics.Shaders;
      shaders.Elements.length = 0;
      shaders.Names.length = 0;
      shaders.push_back(galaxyHellDrawDirect.psGalaxyHell, Uint8Array.of(0x70,0x73,0x47,0x61,0x6C,0x61,0x78,0x79,0x48,0x65,0x6C,0x6C));
      shaders.push_back(galaxyHellDrawDirect.psGalaxyHellFragment, Uint8Array.of(0x70,0x73,0x47,0x61,0x6C,0x61,0x78,0x79,0x48,0x65,0x6C,0x6C,0x46,0x72,0x61,0x67,0x6D,0x65,0x6E,0x74));
      return 0;
    }
  }

  class SPlayState {
    constructor() {
      this.PlaySetup = {OffsetStage: 2, NetworkMode: 0};
      this.PlayMode = 1;
      this.TimeStage = 0;
      this.TimeRealStage = 0;
      this.GlobalState = {Stage: 0, UserTime: {Started: 0, Loaded: 0, Played: 0}, Paused: false, CameraSwitchDelay: 0};
      this.Constants = {Seed: 1n, Players: 1, MatchType: 0, Padding1: 0, Padding4: 0};
      this.BackgroundSpeed = new SRelativeSpeed();
      this.SimulatedTime = new SRelativeTime();
      this.Slowing = f32(-.35);
      this.Fasting = f32(.45);
    }
  }

  class SGalaxyHell {
    constructor() {
      this.ShipState = new SShipManager();
      this.DecoState = new SDecoState();
      this.PlayState = new SPlayState();
      this.CustomTimeScale = 1;
      this.Pilots = [];
      this.ShipControllers = [];
      this.DrawCache = {RenderTargetMetrics: {x: 1920, y: 1080}};
    }
    PilotsReset() {
      while(this.Pilots.length < this.PlayState.Constants.Players)
        this.Pilots.push({Name: `Player ${this.Pilots.length + 1}`, Color: PLAYER_COLORS[this.Pilots.length % PLAYER_COLORS.length], Mode: 0});
      while(this.ShipControllers.length < this.PlayState.Constants.Players)
        this.ShipControllers.push({Forward: false, Back: false, Left: false, Right: false, Turbo: false});
      this.ShipControllers.length = this.PlayState.Constants.Players;
      return 0;
    }
  }

  const shipGeometryBuildEngine = geometry => {
    geometryBuildHelix(geometry, 8, 8, .15, new n3f32(0, 1.1, 0), new n3f32(1, 1, 1));
    geometryBuildCylinder(geometry, 1, 8, .35, .25, new n3f32(0, 1, 0), new n3f32(1, 1, 1));
    geometryBuildCylinder(geometry, 1, 8, .35, .25, new n3f32(0, 1, 0), new n3f32(-1, 1, 1));
    return 0;
  };
  const shipGeometryBuildWafer = geometry => {
    shipGeometryBuildEngine(geometry);
    geometryBuildCube(geometry, new n3f32(1.2, .5, 1.2));
    geometryBuildGrid(geometry, {x: 1, y: 1}, {x: .75, y: .75}, new n3f32(1.5, 1, 1.5));
    geometryBuildGrid(geometry, {x: 1, y: 1}, {x: -.75, y: .75}, new n3f32(-1.5, 1, 1.5));
    return 0;
  };
  const shipGeometryBuildWaferShotgun = geometry => {
    shipGeometryBuildEngine(geometry);
    geometryBuildCube(geometry, new n3f32(.3, 1.5, .3), new n3f32(-.25, 0, -.25));
    geometryBuildCube(geometry, new n3f32(.3, 1.5, .3), new n3f32(-.25, 0, .25));
    geometryBuildCube(geometry, new n3f32(.3, 1.5, .3), new n3f32(.25, 0, -.25));
    geometryBuildCube(geometry, new n3f32(.3, 1.5, .3), new n3f32(.25, 0, .25));
    geometryBuildGrid(geometry, {x: 1, y: 1}, {x: .75, y: .75}, new n3f32(1.5, 1, 1.5));
    geometryBuildGrid(geometry, {x: 1, y: 1}, {x: -.75, y: .75}, new n3f32(-1.5, 1, 1.5));
    return 0;
  };
  const shipGeometryBuildGun = geometry => {
    shipGeometryBuildEngine(geometry);
    geometryBuildSphere(geometry, 8, 5, .7, new n3f32());
    geometryBuildFigure0(geometry, 2, 8, 1, new n3f32());
    geometryBuildCylinder(geometry, 2, 8, .125, .1, new n3f32(), new n3f32(1, 1, 1));
    geometryBuildCylinder(geometry, 2, 8, .125, .1, new n3f32(), new n3f32(-1, 1, 1));
    return 0;
  };
  const shipGeometryBuildShotgun = geometry => {
    shipGeometryBuildEngine(geometry);
    geometryBuildSphere(geometry, 8, 5, .35, new n3f32());
    geometryBuildFigure0(geometry, 2, 8, 1, new n3f32());
    geometryBuildCylinder(geometry, 2, 8, .25, .125, new n3f32(0, 0, .25), new n3f32(1, 1, 1));
    geometryBuildCylinder(geometry, 2, 8, .25, .125, new n3f32(0, 0, .25), new n3f32(-1, 1, 1));
    geometryBuildCylinder(geometry, 2, 8, .25, .125, new n3f32(0, 0, -.25), new n3f32(1, 1, 1));
    geometryBuildCylinder(geometry, 2, 8, .25, .125, new n3f32(0, 0, -.25), new n3f32(-1, 1, 1));
    return 0;
  };
  const shipGeometryBuildCannon = geometry => {
    shipGeometryBuildEngine(geometry);
    geometryBuildSphere(geometry, 8, 5, .8, new n3f32());
    geometryBuildTender(geometry, 8, 8, .75, new n3f32(0, -.5, 0), new n3f32(.25, .8, .25));
    geometryBuildTender(geometry, 8, 8, .75, new n3f32(0, -.5, 0), new n3f32(-.25, .8, .25));
    return 0;
  };
  const shipGeometryBuildCannonball = geometry => geometryBuildSphere(geometry, 6, 4, .5, new n3f32());
  const shipGeometryBuildRocket = geometry => {
    geometryBuildCylinder(geometry, 2, 8, .125, .125, new n3f32(), new n3f32(1, 1, 1));
    geometryBuildCylinder(geometry, 2, 8, .125, .125, new n3f32(), new n3f32(-1, 1, 1));
    return 0;
  };
  const shipGeometryBuildMissile = geometry => shipGeometryBuildRocket(geometry);
  const shipGeometryBuildBullet = geometry => {
    geometryBuildCylinder(geometry, 2, 8, .125, .125, new n3f32(), new n3f32(1, 1, 1));
    geometryBuildCylinder(geometry, 2, 8, .125, .001, new n3f32(), new n3f32(-1, 1, 1));
    return 0;
  };
  const shipGeometryBuildShred = geometry => shipGeometryBuildBullet(geometry);

  const modelsSetup = shipState => {
    if(shipState.ModelNodes.size())
      return 0;
    const engine = shipState.Engine;
    const graphics = engine.Scene.Graphics;
    const geometryQuads = Array.from({length: SHIP_GEOMETRY.Nitro + 1}, () => new SGeometryQuads());
    shipGeometryBuildEngine(geometryQuads[SHIP_GEOMETRY.Engine]);
    shipGeometryBuildGun(geometryQuads[SHIP_GEOMETRY.Gun]);
    shipGeometryBuildWafer(geometryQuads[SHIP_GEOMETRY.Wafer]);
    shipGeometryBuildCannon(geometryQuads[SHIP_GEOMETRY.Cannon]);
    shipGeometryBuildShotgun(geometryQuads[SHIP_GEOMETRY.Shotgun]);
    shipGeometryBuildWaferShotgun(geometryQuads[SHIP_GEOMETRY.WaferShotgun]);
    shipGeometryBuildCannonball(geometryQuads[SHIP_GEOMETRY.Cannonball]);
    shipGeometryBuildRocket(geometryQuads[SHIP_GEOMETRY.Rocket]);
    shipGeometryBuildMissile(geometryQuads[SHIP_GEOMETRY.Missile]);
    shipGeometryBuildBullet(geometryQuads[SHIP_GEOMETRY.Bullet]);
    shipGeometryBuildShred(geometryQuads[SHIP_GEOMETRY.Shred]);
    geometryBuildCube(geometryQuads[SHIP_GEOMETRY.Cube], new n3f32(1, 1, 1));
    geometryBuildSphere(geometryQuads[SHIP_GEOMETRY.Sphere], 16, 16, .5, new n3f32());
    geometryBuildCylinder(geometryQuads[SHIP_GEOMETRY.Cylinder], 1, 32, .5, .5, new n3f32(), new n3f32(1, 1, 1));
    for(let iModel = 0; iModel < geometryQuads.length; ++iModel) {
      const source = geometryQuads[iModel];
      if(!source.Triangles.length)
        continue;
      const entity = engine.CreateEntityFromGeometry(new Uint8Array(), new n3f32(.5, .5, .5), false, iModel, shipState.ModelNodes, geometry => {
        for(let iTriangle = 0; iTriangle < source.Triangles.length; ++iTriangle) {
          const triangle = source.Triangles[iTriangle];
          const uv = source.TextureCoords[iTriangle];
          const normal = source.Normals[Math.trunc(iTriangle / 2)];
          const first = geometry.Positions.length;
          geometry.Positions.push(n3f32.copy(triangle.A), n3f32.copy(triangle.B), n3f32.copy(triangle.C));
          geometry.TextureCoords.push({x: f32(uv.A.x), y: f32(uv.A.y)}, {x: f32(uv.B.x), y: f32(uv.B.y)}, {x: f32(uv.C.x), y: f32(uv.C.y)});
          geometry.Normals.push(n3f32.copy(normal), n3f32.copy(normal), n3f32.copy(normal));
          geometry.PositionIndices.push(first, first + 1, first + 2);
        }
        return 0;
      });
      const node = shipState.GetNode(entity);
      graphics.Meshes.Elements[node.Mesh].GeometrySlices.push(new SGeometrySlice(0, source.Triangles.length * 3));
      node.Slice = 0;
      engine.SetHidden(entity, true);
    }
    engine.Entities.clear();
    engine.Integrator.Clear();
    shipState.BindShaders();
    const baseColors = [];
    for(let i = 0; i < 4096; ++i)
      baseColors.push({r: f32(noiseNormal1D(random.Rand())), g: f32(noiseNormal1D(random.Rand())), b: f32(noiseNormal1D(random.Rand())), a: f32(1)});
    while(graphics.Surfaces.size() < 256) {
      graphics.Surfaces.Create();
      graphics.Skins.Create();
    }
    for(let iImage = 0; iImage < graphics.Surfaces.size(); ++iImage) {
      const surface = graphics.Surfaces.At(iImage);
      const skin = graphics.Skins.At(iImage);
      skin.Material.Color.Diffuse = {r: 1, g: 1, b: 1, a: 1};
      skin.Material.Color.Ambient = {r: .1, g: .1, b: .1, a: 1};
      skin.Textures.push(iImage);
      surface.Desc.ColorType = llcEngineDirect.COLOR_TYPE.BGRA;
      surface.Desc.BitDepth = 8;
      surface.Desc.Dimensions = {x: 32, y: 5};
      surface.Data = new Uint8Array(32 * 5 * 4);
      for(let y = 0; y < surface.Desc.Dimensions.y; ++y) {
        const xAffect = 0 !== (y % 2);
        const lineColor = baseColors[(iImage + (random.Rand() % 4)) % (baseColors.length - 4)];
        for(let x = 0; x < surface.Desc.Dimensions.x; ++x) {
          const scalar = xAffect ? Math.max(.25, Math.sin(x * (1 / surface.Desc.Dimensions.x * math_pi))) : 1;
          const r = Math.max(0, Math.min(1, f32(lineColor.r * scalar)));
          const g = Math.max(0, Math.min(1, f32(lineColor.g * scalar)));
          const b = Math.max(0, Math.min(1, f32(lineColor.b * scalar)));
          const pixel = (y * surface.Desc.Dimensions.x + x) * 4;
          surface.Data[pixel] = Math.trunc(b * 255) & 0xFF;
          surface.Data[pixel + 1] = Math.trunc(g * 255) & 0xFF;
          surface.Data[pixel + 2] = Math.trunc(r * 255) & 0xFF;
          surface.Data[pixel + 3] = 255;
        }
      }
    }
    return 0;
  };

  const shipCreate = (shipState, teamId, iGeometry, iImage) => {
    const engine = shipState.Engine;
    const countParts = 6;
    const ship = new SSpaceshipCore();
    const iEntityMain = engine.Entities.Create();
    engine.Entities.Entities[iEntityMain].RenderNode = engine.Scene.RenderNodes.Create();
    engine.Entities.Entities[iEntityMain].RigidBody = engine.Integrator.Create();
    engine.SetHidden(iEntityMain, true);
    shipState.ShipCoreEntity.push(iEntityMain);
    ship.Team = teamId;
    const indexShip = shipState.SpaceshipManager.ShipCores.push(ship) - 1;
    shipState.SpaceshipManager.ShipParts.push([]);
    shipState.SpaceshipManager.ShipScores.push(new SSpaceshipScore());
    for(let iPart = 0; iPart < countParts; ++iPart) {
      const iEntityOrbit = engine.Entities.Create();
      engine.Entities.Entities[iEntityOrbit].RenderNode = engine.Scene.RenderNodes.Create();
      engine.Entities.Entities[iEntityOrbit].RigidBody = createOrbiter(engine.Integrator, AXIS.X_POSITIVE, AXIS.Y_NEGATIVE, 0, 6, 1, 0, 2.5, 1, 1, 2);
      engine.SetHidden(iEntityOrbit, true);
      engine.GetBodyCenter(iEntityOrbit).Orientation.MakeFromEuler(0, f32(math_2pi / countParts * iPart), 0);
      engine.SetPhysicsActive(iEntityOrbit, true);
      const model = iGeometry <= 0 ? SHIP_GEOMETRY.Engine : iGeometry;
      const indexEntityPart = engine.CreateEntityFromGeometry(Uint8Array.of(0x53,0x68,0x69,0x70,0x20,0x6D,0x6F,0x64,0x75,0x6C,0x65), new n3f32(.5, .5, .5), false, model, shipState.ModelNodes, () => -1);
      engine.SetParent(indexEntityPart, iEntityOrbit);
      engine.SetPhysicsActive(indexEntityPart, true);
      engine.SetHidden(indexEntityPart, iGeometry <= 0);
      const node = shipState.GetNode(indexEntityPart);
      node.Skin = iImage % engine.Scene.Graphics.Skins.size();
      node.Shader = 0;
      const shipPart = new SSpaceshipOrbiter();
      shipState.ShipPartEntity.push(iEntityOrbit);
      const indexOrbiter = shipState.SpaceshipManager.Orbiters.push(shipPart) - 1;
      shipState.SpaceshipManager.ShipParts[indexShip].push(indexOrbiter & 0xFFFF);
      shipState.SpaceshipManager.ShipOrbiterActionQueue.push([]);
      engine.SetParent(iEntityOrbit, iEntityMain);
    }
    return indexShip;
  };

  const weaponDefinitions = Object.freeze([
    {Type: SHIP_PART_TYPE.Gun, MaxHealth: 128, Weapon: WEAPON_TYPE.Gun, MaxDelay: .08, Stability: .975, Munition: WEAPON_LOAD.Bullet, Speed: 256, Damage: 20, ParticleCount: 1, Cooldown: 0, OverheatPerShot: 0, ShotLifetime: 1.5, DamageType: DAMAGE_TYPE.Pierce},
    {Type: SHIP_PART_TYPE.Shotgun, MaxHealth: 128, Weapon: WEAPON_TYPE.Shotgun, MaxDelay: .16, Stability: .925, Munition: WEAPON_LOAD.Bullet, Speed: 160, Damage: 10, ParticleCount: 6, Cooldown: 0, OverheatPerShot: 0, ShotLifetime: 1.5, DamageType: DAMAGE_TYPE.Impact},
    {Type: SHIP_PART_TYPE.Wafer, MaxHealth: 128, Weapon: WEAPON_TYPE.Gun, MaxDelay: .24, Stability: .99, Munition: WEAPON_LOAD.Ray, Speed: 480, Damage: 30, ParticleCount: 1, Cooldown: 1, OverheatPerShot: .5, ShotLifetime: 1, DamageType: DAMAGE_TYPE.Pierce | DAMAGE_TYPE.Burn},
    {Type: SHIP_PART_TYPE.ShotgunWafer, MaxHealth: 128, Weapon: WEAPON_TYPE.Shotgun, MaxDelay: .32, Stability: .98, Munition: WEAPON_LOAD.Ray, Speed: 640, Damage: 15, ParticleCount: 6, Cooldown: 1, OverheatPerShot: .5, ShotLifetime: .6, DamageType: DAMAGE_TYPE.Pierce | DAMAGE_TYPE.Burn},
    {Type: SHIP_PART_TYPE.Cannon, MaxHealth: 160, Weapon: WEAPON_TYPE.Cannon, MaxDelay: 2, Stability: 1, Munition: WEAPON_LOAD.Cannonball, Speed: 48, Damage: 156, ParticleCount: 1, Cooldown: 0, OverheatPerShot: 0, ShotLifetime: 10, DamageType: DAMAGE_TYPE.Impact},
    {Type: SHIP_PART_TYPE.Cannon, MaxHealth: 128, Weapon: WEAPON_TYPE.Cannon, MaxDelay: 2, Stability: .9, Munition: WEAPON_LOAD.Rocket, Speed: 64, Damage: 80, ParticleCount: 1, Cooldown: 0, OverheatPerShot: 0, ShotLifetime: 5, DamageType: DAMAGE_TYPE.Impact | DAMAGE_TYPE.Burn | DAMAGE_TYPE.Wave},
    {Type: SHIP_PART_TYPE.Cannon, MaxHealth: 128, Weapon: WEAPON_TYPE.Cannon, MaxDelay: 2.5, Stability: .8, Munition: WEAPON_LOAD.Missile, Speed: 72, Damage: 112, ParticleCount: 1, Cooldown: 0, OverheatPerShot: 0, ShotLifetime: 5, DamageType: DAMAGE_TYPE.Burn | DAMAGE_TYPE.Wave},
    {Type: SHIP_PART_TYPE.Shotgun, MaxHealth: 160, Weapon: WEAPON_TYPE.Shotgun, MaxDelay: 3, Stability: .95, Munition: WEAPON_LOAD.Cannonball, Speed: 72, Damage: 112, ParticleCount: 7, Cooldown: 0, OverheatPerShot: 0, ShotLifetime: 5, DamageType: DAMAGE_TYPE.Impact},
    {Type: SHIP_PART_TYPE.Shotgun, MaxHealth: 128, Weapon: WEAPON_TYPE.Shotgun, MaxDelay: 3, Stability: .75, Munition: WEAPON_LOAD.Rocket, Speed: 80, Damage: 80, ParticleCount: 6, Cooldown: 0, OverheatPerShot: 0, ShotLifetime: 5, DamageType: DAMAGE_TYPE.Pierce | DAMAGE_TYPE.Burn | DAMAGE_TYPE.Wave},
    {Type: SHIP_PART_TYPE.Shotgun, MaxHealth: 128, Weapon: WEAPON_TYPE.Shotgun, MaxDelay: 3.5, Stability: .5, Munition: WEAPON_LOAD.Missile, Speed: 88, Damage: 128, ParticleCount: 5, Cooldown: 0, OverheatPerShot: 0, ShotLifetime: 7.5, DamageType: DAMAGE_TYPE.Burn | DAMAGE_TYPE.Wave},
    {Type: SHIP_PART_TYPE.Gun, MaxHealth: 128, Weapon: WEAPON_TYPE.Gun, MaxDelay: .12, Stability: .98, Munition: WEAPON_LOAD.Cannonball, Speed: 160, Damage: 128, ParticleCount: 1, Cooldown: 1, OverheatPerShot: .25, ShotLifetime: 5, DamageType: DAMAGE_TYPE.Impact},
    {Type: SHIP_PART_TYPE.Gun, MaxHealth: 128, Weapon: WEAPON_TYPE.Gun, MaxDelay: .12, Stability: .75, Munition: WEAPON_LOAD.Rocket, Speed: 160, Damage: 80, ParticleCount: 1, Cooldown: 1, OverheatPerShot: .25, ShotLifetime: 5, DamageType: DAMAGE_TYPE.Pierce | DAMAGE_TYPE.Burn | DAMAGE_TYPE.Wave},
    {Type: SHIP_PART_TYPE.Gun, MaxHealth: 128, Weapon: WEAPON_TYPE.Gun, MaxDelay: .12, Stability: .5, Munition: WEAPON_LOAD.Missile, Speed: 160, Damage: 112, ParticleCount: 1, Cooldown: 1, OverheatPerShot: .25, ShotLifetime: 5, DamageType: DAMAGE_TYPE.Burn | DAMAGE_TYPE.Wave},
  ]);

  const stageSetup = solarSystem => {
    solarSystem.PlayState.TimeStage = 0;
    solarSystem.PlayState.TimeRealStage = 0;
    if(0 === solarSystem.PlayState.GlobalState.Stage) {
      solarSystem.DecoState.Stars.Reset(solarSystem.DrawCache.RenderTargetMetrics);
      const timeStarted = timeCurrent();
      solarSystem.PlayState.GlobalState.UserTime = {Started: timeStarted, Loaded: timeStarted, Played: 0};
      for(let iScore = 0; iScore < solarSystem.ShipState.SpaceshipManager.ShipScores.length; ++iScore)
        solarSystem.ShipState.SpaceshipManager.ShipScores[iScore] = new SSpaceshipScore();
      solarSystem.PilotsReset();
    }
    if(0 === solarSystem.PlayState.GlobalState.Stage) {
      solarSystem.ShipState.ShipCoreEntity.length = 0;
      solarSystem.ShipState.ShipPartEntity.length = 0;
      solarSystem.PlayState.SimulatedTime = new SRelativeTime();
      solarSystem.PlayState.TimeStage = 0;
      solarSystem.PlayState.TimeRealStage = 0;
      solarSystem.ShipState.Clear();
    }
    solarSystem.ShipState.WeaponManager.Weapons.length = 0;
    solarSystem.ShipState.WeaponManager.Shots.length = 0;
    if(0 === solarSystem.ShipState.SpaceshipManager.ShipCores.length) {
      solarSystem.PlayState.GlobalState.CameraSwitchDelay = 0;
      solarSystem.ShipState.Scene.Global.CameraReset();
      for(let iPlayer = 0; iPlayer < solarSystem.PlayState.Constants.Players; ++iPlayer) {
        const indexShip = shipCreate(solarSystem.ShipState, 0, 0, iPlayer);
        const shipPivot = solarSystem.ShipState.GetShipPivot(indexShip);
        shipPivot.Orientation.MakeFromEuler(0, 0, f32(-math_pi_2));
        shipPivot.Position = n3f32.from(-30);
        shipPivot.Position.z = f32(solarSystem.PlayState.Constants.Players * 30) / 2 - iPlayer * 30;
      }
    }
    while((solarSystem.ShipState.SpaceshipManager.ShipCores.length - solarSystem.PlayState.Constants.Players - 1) < (solarSystem.PlayState.GlobalState.Stage + solarSystem.PlayState.PlaySetup.OffsetStage)) {
      const indexShip = shipCreate(solarSystem.ShipState, 1, -1, solarSystem.PlayState.GlobalState.Stage + solarSystem.ShipState.SpaceshipManager.ShipCores.length);
      const shipPivot = solarSystem.ShipState.GetShipPivot(indexShip);
      shipPivot.Orientation.MakeFromEuler(0, 0, f32(math_pi_2));
      shipPivot.Position = n3f32.from(5 + 5 * solarSystem.ShipState.SpaceshipManager.ShipCores.length);
      const enemyShipOrbiters = solarSystem.ShipState.SpaceshipManager.ShipParts[indexShip];
      for(let iPart = 0; iPart < enemyShipOrbiters.length; ++iPart) {
        const force = solarSystem.ShipState.Engine.GetBodyForces(solarSystem.ShipState.ShipPartEntity[enemyShipOrbiters[iPart]]);
        force.Rotation.y = f32(force.Rotation.y * f32(1 + indexShip * .35));
      }
    }
    const DEFAULT_NITRO = 1;
    for(let iShip = 0; iShip < solarSystem.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
      const ship = solarSystem.ShipState.SpaceshipManager.ShipCores[iShip];
      const shipParts = solarSystem.ShipState.SpaceshipManager.ShipParts[iShip];
      ship.Health = 0;
      ship.Nitro = {Value: f32(DEFAULT_NITRO), Limit: f32(DEFAULT_NITRO)};
      for(let iPart = 0; iPart < shipParts.length; ++iPart) {
        const shipPart = solarSystem.ShipState.SpaceshipManager.Orbiters[shipParts[iPart]];
        let weapon = 0;
        if(0 === ship.Team) {
          const minWeapon = Math.trunc(solarSystem.PlayState.GlobalState.Stage / 4);
          const maxWeapon = Math.min(solarSystem.PlayState.GlobalState.Stage, weaponDefinitions.length - 1);
          weapon = Math.max(minWeapon, Math.min(minWeapon + iPart, maxWeapon));
          solarSystem.ShipState.SpaceshipManager.ShipOrbiterActionQueue[shipParts[0]].push(SHIP_ACTION.Spawn);
        }
        else {
          if(iShip < 4 || 0 !== ((iShip - 1 - solarSystem.PlayState.Constants.Players - solarSystem.PlayState.PlaySetup.OffsetStage) % 3) || 0 !== iPart)
            weapon = 4;
          else
            weapon = Math.trunc((iShip - 5) / 3);
          weapon %= weaponDefinitions.length >> 1;
        }
        const partCreationData = weaponDefinitions[weapon];
        const newWeapon = new SWeapon();
        shipPart.Health.Limit = partCreationData.MaxHealth;
        shipPart.Health.Value = shipPart.Health.Limit;
        shipPart.Type = partCreationData.Type;
        newWeapon.Trigger.Delay.Limit = f32(partCreationData.MaxDelay);
        if(0 !== ship.Team)
          newWeapon.Trigger.Delay.Limit = f32(newWeapon.Trigger.Delay.Limit * (1 + 2 * iPart));
        newWeapon.Type = partCreationData.Weapon;
        newWeapon.Trigger.Delay.Value = f32(f32(newWeapon.Trigger.Delay.Limit / shipParts.length) * iPart);
        newWeapon.Trigger.Overheat.Limit = f32(partCreationData.Cooldown);
        newWeapon.Trigger.OverheatPerShot = f32(partCreationData.OverheatPerShot);
        newWeapon.Shot.Type = partCreationData.Munition;
        newWeapon.Shot.Damage = partCreationData.Damage;
        newWeapon.Shot.Speed = f32(partCreationData.Speed);
        newWeapon.Shot.Stability = f32(partCreationData.Stability);
        newWeapon.Shot.ParticleCount = partCreationData.ParticleCount;
        newWeapon.Shot.Lifetime = f32(partCreationData.ShotLifetime);
        shipPart.Weapon = solarSystem.ShipState.WeaponManager.Weapons.push(newWeapon) - 1;
        solarSystem.ShipState.WeaponManager.Shots.push(new SShots());
        solarSystem.ShipState.WeaponManager.WeaponTargets.push([]);
        const moduleEntity = solarSystem.ShipState.GetShipPartEntity(shipParts[iPart]);
        const moduleNode = solarSystem.ShipState.GetNode(moduleEntity);
        if(shipPart.Type === SHIP_PART_TYPE.Gun) moduleNode.Mesh = solarSystem.ShipState.GetModelMesh(SHIP_GEOMETRY.Gun);
        else if(shipPart.Type === SHIP_PART_TYPE.Wafer) moduleNode.Mesh = solarSystem.ShipState.GetModelMesh(SHIP_GEOMETRY.Wafer);
        else if(shipPart.Type === SHIP_PART_TYPE.Shotgun) moduleNode.Mesh = solarSystem.ShipState.GetModelMesh(SHIP_GEOMETRY.Shotgun);
        else if(shipPart.Type === SHIP_PART_TYPE.Cannon) moduleNode.Mesh = solarSystem.ShipState.GetModelMesh(SHIP_GEOMETRY.Cannon);
        else if(shipPart.Type === SHIP_PART_TYPE.ShotgunWafer) moduleNode.Mesh = solarSystem.ShipState.GetModelMesh(SHIP_GEOMETRY.WaferShotgun);
        solarSystem.ShipState.Engine.SetHidden(moduleEntity, false);
        ship.Health += shipPart.Health.Value;
        const width = 24, height = 9, depth = 10;
        moduleNode.Skin = (iShip * width * height * depth + shipPart.Type * width * height + newWeapon.Type * width + newWeapon.Shot.Type) % solarSystem.ShipState.Engine.Scene.Graphics.Skins.size();
        solarSystem.ShipState.Engine.GetBodyCenter(moduleEntity).Orientation = new quatf32(0, 0, 0, 1);
      }
    }
    ++solarSystem.PlayState.GlobalState.Stage;
    solarSystem.PlayState.SimulatedTime.Step = solarSystem.PlayState.Slowing;
    return 0;
  };

  const solarSystemReset = solarSystem => {
    solarSystem.ShipControllers.length = 0;
    solarSystem.ShipState.Clear();
    solarSystem.DecoState = new SDecoState();
    solarSystem.PlayState = new SPlayState();
    solarSystem.DecoState.FontManager.Fonts = gpk.rasterFontDefaults();
    solarSystem.PilotsReset();
    return 0;
  };

  const solarSystemSetup = (solarSystem, windowSize) => {
    modelsSetup(solarSystem.ShipState);
    solarSystem.DecoState.FontManager.Fonts.length = 0;
    solarSystem.DecoState.FontManager.Fonts = gpk.rasterFontDefaults();
    stageSetup(solarSystem);
    const matrixProjection = solarSystem.ShipState.Scene.Global.MatrixProjection;
    matrixProjection.FieldOfView(math_pi * .25, windowSize.x / windowSize.y, .01, 500);
    const matrixViewport = new m4f32();
    matrixViewport.ViewportLH(windowSize);
    matrixProjection.MultiplyInPlace(matrixViewport);
    return 0;
  };

  return {MAX_ORBITER_COUNT, SHIP_GEOMETRY, SShipSceneGlobal, SShipScene, SShipManager, SPlayState, SGalaxyHell, weaponDefinitions, shipCreate, stageSetup, modelsSetup, solarSystemReset, solarSystemSetup};
})();
