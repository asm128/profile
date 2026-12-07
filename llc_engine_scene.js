(function (llc) {
	"use strict";

	llc.SEngineSceneConstants = class SEngineSceneConstants {
		constructor() {
			this.View = new llc.m4(null, llc.f2_t); this.Perspective = new llc.m4(null, llc.f2_t); this.Screen = new llc.m4(null, llc.f2_t); this.VP = new llc.m4(null, llc.f2_t); this.VPS = new llc.m4(null, llc.f2_t);
			this.CameraPosition = new llc.n3(0, 0, 0, llc.f2_t); this.CameraAngle = 0; this.CameraFront = new llc.n3(0, 0, 0, llc.f2_t); this.Time = 0;
			this.LightDirection = new llc.n3(0, 0, 0, llc.f2_t); this.LightSpotPower = 0; this.LightPosition = new llc.n3(0, 0, 0, llc.f2_t); this.PaddingB = 0;
		}
	};
	llc.SPSIn = class SPSIn {
		constructor(nodeConstants) { this.NodeConstants = nodeConstants; this.WeightedPosition = new llc.n3(0, 0, 0, llc.f2_t); this.WeightedNormal = new llc.n3(0, 0, 0, llc.f2_t); this.WeightedUV = new llc.n2(0, 0, llc.f2_t); this.Material = new llc.SRenderMaterial(); this.Surfaces = []; }
	};
	llc.SVSCache = class SVSCache { constructor() { this.TriangleWeights = []; this.SolidPixelCoords = []; this.WireframePixelCoords = []; } };
	llc.SVSOutput = class SVSOutput { constructor() { this.PositionsWorld = []; this.PositionsScreen = []; this.Normals = []; this.NormalsScreen = []; this.UVs = []; } };
	llc.SEngineRenderCache = class SEngineRenderCache { constructor() { this.VertexShaderOutput = new llc.SVSOutput(); this.VertexShaderCache = new llc.SVSCache(); } };
	llc.SSkin = class SSkin { constructor(other) { this.Material = new llc.SRenderMaterial(other ? other.Material : undefined); this.Textures = other ? other.Textures.slice() : []; } };
	llc.SSkinManager = class SSkinManager extends llc.llc_linear_map_pobj { constructor() { super(llc.SSkin); } };
	llc.SShaderManager = class SShaderManager extends llc.llc_linear_map_pobj {
		constructor() { super(); }
		Clone(index) { if (index >= this.size) return -1; return this.push_back(this.Elements[index], this.Names[index]); }
	};
	llc.SEngineGraphics = class SEngineGraphics {
		constructor() { this.Buffers = new llc.SRenderBufferManager(); this.Surfaces = new llc.SSurfaceManager(); this.Meshes = new llc.SMeshManager(); this.Skins = new llc.SSkinManager(); this.Shaders = new llc.SShaderManager(); this.Fonts = new llc.llc_linear_map_pobj(); }
	};
	llc.SRenderNodeList = class SRenderNodeList { constructor() { this.Solid = []; this.Alpha = []; } };
	llc.SEngineScene = class SEngineScene {
		constructor() { this.Graphics = new llc.SEngineGraphics(); this.RenderNodes = new llc.SRenderNodeManager(); this.RenderCache = new llc.SEngineRenderCache(); }
		BuildRenderList(cameraPosition, cameraFront, renderList) {
			renderList.Solid.length = 0; renderList.Alpha.length = 0;
			for (let iNode = 0; iNode < this.RenderNodes.size; ++iNode) {
				if (this.RenderNodes.Flags[iNode].NoDraw) continue;
				const node = this.RenderNodes.RenderNodes[iNode];
				if (node.Mesh >= this.Graphics.Meshes.size || node.Skin >= this.Graphics.Skins.size || !this.Graphics.Skins.Elements[node.Skin]) continue;
				const model = this.RenderNodes.BaseTransforms[iNode].Model.operatorMultiply(this.RenderNodes.Transforms[iNode].Model);
				if (model.GetTranslation().operatorSubtract(cameraPosition).Normalize().Dot(cameraFront) <= 0) continue;
				const skin = this.Graphics.Skins.Elements[node.Skin];
				(skin.Material.Color.Diffuse.a < 1 ? renderList.Alpha : renderList.Solid).push(iNode);
			}
			const nodeDepth = (iNode) => cameraFront.Dot(this.RenderNodes.BaseTransforms[iNode].Model.operatorMultiply(this.RenderNodes.Transforms[iNode].Model).GetTranslation());
			renderList.Solid.sort(function (a, b) { return nodeDepth(a) - nodeDepth(b); });
			renderList.Alpha.sort(function (a, b) { return nodeDepth(b) - nodeDepth(a); });
			return 0;
		}
		Clone(iRenderNode, cloneSkin, cloneSurfaces, cloneShaders) {
			const iNewNode = this.RenderNodes.Clone(iRenderNode);
			const idShaderSource = this.RenderNodes.RenderNodes[iRenderNode].Shader;
			if (cloneShaders && idShaderSource < this.Graphics.Shaders.size) this.RenderNodes.RenderNodes[iNewNode].Shader = this.Graphics.Shaders.Clone(idShaderSource);
			const idSkinSource = this.RenderNodes.RenderNodes[iNewNode].Skin;
			if (cloneSkin && idSkinSource < this.Graphics.Skins.size) {
				const idSkin = this.Graphics.Skins.Clone(idSkinSource);
				this.RenderNodes.RenderNodes[iNewNode].Skin = idSkin;
				if (cloneSurfaces && this.Graphics.Skins.Elements[idSkin]) {
					const newSkin = this.Graphics.Skins.Elements[idSkin];
					for (let iTexture = 0; iTexture < newSkin.Textures.length; ++iTexture) newSkin.Textures[iTexture] = this.Graphics.Surfaces.Clone(newSkin.Textures[iTexture]);
				}
			}
			return iNewNode;
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
