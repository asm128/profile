(function (ghg,llc) {
	"use strict";
	ghg.GH_SAVE_ENABLED = 0;
	ghg.CAMERA_MODE_SKY = 0; ghg.CAMERA_MODE_PERSPECTIVE = 1; ghg.CAMERA_MODE_MAP = 2; ghg.CAMERA_MODE_FOLLOW = 3; ghg.CAMERA_MODE_FRONT = 4; ghg.CAMERA_MODE_REAR = 5; ghg.CAMERA_MODE_COUNT = 6;
	ghg.SShipSceneGlobal = class SShipSceneGlobal {
		constructor() { this.MatrixProjection = new llc.m4(null,llc.f2_t); this.LightVector = new llc.n3(0,-12,0,llc.f2_t); this.CameraMode = ghg.CAMERA_MODE_PERSPECTIVE; this.Camera = Array.from({length:ghg.CAMERA_MODE_COUNT},function () { return new llc.SCameraPoints(); }); }
		CameraReset() {
			this.Camera[ghg.CAMERA_MODE_SKY].Target = new llc.n3(0,0,0,llc.f2_t); this.Camera[ghg.CAMERA_MODE_SKY].Position = new llc.n3(-.000001,250,0,llc.f2_t);
			this.Camera[ghg.CAMERA_MODE_MAP].Target = new llc.n3(0,0,0,llc.f2_t); this.Camera[ghg.CAMERA_MODE_MAP].Position = new llc.n3(-.000001,2500,0,llc.f2_t);
			this.Camera[ghg.CAMERA_MODE_PERSPECTIVE].Target = new llc.n3(0,0,0,llc.f2_t); this.Camera[ghg.CAMERA_MODE_PERSPECTIVE].Position = new llc.n3(-.000001,220,0,llc.f2_t);
			this.Camera[ghg.CAMERA_MODE_PERSPECTIVE].Position.RotateZ(llc.math_pi * .325); return 0;
		}
	};
	ghg.SShipScene = class SShipScene { constructor() { this.Global = new ghg.SShipSceneGlobal(); } };
	ghg.SShipManager = class SShipManager {
		constructor() { this.SpaceshipManager = new llc.SSpaceshipManager(); this.WeaponManager = new llc.SWeaponManager(); this.ShipCoreEntity = new llc.array_pod(); this.ShipPartEntity = new llc.array_pod(); this.Engine = new llc.SEngine(); this.ModelNodes = new llc.linear_map_pod(); this.Scene = new ghg.SShipScene(); }
		ResetModelNodes() {
			const nodes = new llc.SRenderNodeManager();
			for (let iModel = 0; iModel < this.ModelNodes.size; ++iModel) {
				const mesh = this.Engine.Scene.RenderNodes.RenderNodes[this.ModelNodes.Values[iModel]].Mesh;
				this.ModelNodes.Values[iModel] = nodes.Create(); if (this.ModelNodes.Values[iModel] < 0) return this.ModelNodes.Values[iModel];
				const node = nodes.RenderNodes[this.ModelNodes.Values[iModel]]; node.Mesh = mesh; node.Slice = 0; nodes.Flags[this.ModelNodes.Values[iModel]].NoDraw = true;
			}
			this.Engine.Scene.RenderNodes = nodes; return 0;
		}
		Clear() { this.SpaceshipManager.Clear(); this.WeaponManager.Clear(); this.ShipCoreEntity.clear(); this.ShipPartEntity.clear(); this.Engine.Integrator.Clear(); this.Engine.Entities.clear(); return this.ResetModelNodes(); }
		GetNode(entity) { return this.Engine.Scene.RenderNodes.RenderNodes[this.Engine.GetRenderNode(entity)]; }
		GetTransform(entity) { return this.Engine.Scene.RenderNodes.Transforms[this.Engine.GetRenderNode(entity)].Model; }
		GetModelMesh(model) { return this.Engine.Scene.RenderNodes.RenderNodes[this.ModelNodes.Values[this.ModelNodes.Keys.indexOf(model)]].Mesh; }
		GetImage(iSurface,image) { const surface = this.Engine.Scene.Graphics.Surfaces.Elements[iSurface]; image.Data = new Uint32Array(surface.Data.buffer,surface.Data.byteOffset,surface.Data.byteLength / 4); image.Size = surface.Desc.Dimensions.u2(); return 0; }
		BindShaders() { const shaders = this.Engine.Scene.Graphics.Shaders = new llc.SShaderManager(); let result = shaders.Create(); if (result < 0) return result; shaders.Elements[0] = ghg.psGalaxyHell; if (!shaders.Elements[0]) return -1; shaders.Names[0] = "psGalaxyHell"; result = shaders.Create(); if (result < 0) return result; shaders.Elements[1] = ghg.psGalaxyHellFragment; if (!shaders.Elements[1]) return -1; shaders.Names[1] = "psGalaxyHellFragment"; return 0; }
		GetShipPivot(indexShip) { return this.Engine.GetBodyCenter(this.ShipCoreEntity[indexShip]); }
		GetShipPosition(indexShip,output) { const position = this.GetShipPivot(indexShip).Position; if (output === undefined) return position; output.x = position.x; output.y = position.y; output.z = position.z; return 0; }
		GetShipPartEntity(iPart) { return this.Engine.Entities.GetIndexChild(this.ShipPartEntity[iPart],0); }
		GetOrbiterTransform(iPart) { return this.Engine.GetBodyCenter(this.GetShipPartEntity(iPart)); }
		GetShipOrbiterForces(iPart) { return this.Engine.GetBodyForces(this.GetShipPartEntity(iPart)); }
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
