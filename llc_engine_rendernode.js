(function (llc) {
	"use strict";
	llc.CULL_MODE = Object.freeze({CCW:0,CW:1,NONE:2});

	llc.SRenderNodeFlags = class SRenderNodeFlags { constructor() { this.NoAmbient = false; this.NoDiffuse = false; this.NoSpecular = false; this.NoAlphaTest = false; this.NoAlphaBlend = false; this.NoDraw = false; } };
	llc.SRenderNode = class SRenderNode { constructor() { this.Mesh = 0xffffffff; this.Slice = 0xffffffff; this.Shader = 0xffffffff; this.Skin = 0xffffffff; } };
	llc.SRenderMaterial = class SRenderMaterial {
		constructor(other) {
			this.Color = new llc.SRenderColor(other ? other.Color : undefined);
			this.Emission = other ? new llc.n3(other.Emission.x, other.Emission.y, other.Emission.z, llc.f2_t) : new llc.n3(0, 0, 0, llc.f2_t);
			this.SpecularPower = llc.f2_t(other ? other.SpecularPower : 0);
		}
	};
	llc.SRenderNodeConstants = class SRenderNodeConstants {
		constructor(other) {
			this.Material = new llc.SRenderMaterial(other ? other.Material : undefined);
			this.MVP = new llc.m4([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], llc.f2_t);
			this.Model = new llc.m4([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], llc.f2_t);
			this.ModelInverse = new llc.m4([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], llc.f2_t);
			this.ModelInverseTranspose = new llc.m4([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], llc.f2_t);
			this.NodeSize = other ? new llc.n3(other.NodeSize.x, other.NodeSize.y, other.NodeSize.z, llc.f2_t) : new llc.n3(0, 0, 0, llc.f2_t); this.PaddingC = llc.f2_t(other ? other.PaddingC : 0);
			if (other) { this.MVP.Assign(other.MVP); this.Model.Assign(other.Model); this.ModelInverse.Assign(other.ModelInverse); this.ModelInverseTranspose.Assign(other.ModelInverseTranspose); }
		}
	};
	llc.LIGHT_TYPE = Object.freeze({Directional: 0, Point: 1, Spot: 2});
	llc.SLightSpot = class SLightSpot { constructor() { this.Direction = new llc.n3(0, 0, 0, llc.f2_t); this.Color = new llc.SRenderColor(); this.SpotPower = llc.f2_t(0); this.Range = llc.f2_t(0); } };
	llc.SLightPoint = class SLightPoint { constructor() { this.Color = new llc.SRenderColor(); this.Range = llc.f2_t(0); } };
	llc.SLightDirectional = class SLightDirectional { constructor() { this.Direction = new llc.n3(0, 0, 0, llc.f2_t); this.Color = new llc.SRenderColor(); } };
	llc.SLight = class SLight { constructor() { this.Type = 0; this.Index = 0; } };
	llc.SCamera = class SCamera extends llc.SCameraPoints { constructor() { super(); Object.assign(this, new llc.SCameraRange(), new llc.SCameraVectors()); } };

	llc.SRenderNodeManager = class SRenderNodeManager {
		constructor() { this.RenderNodes = []; this.Flags = []; this.Transforms = []; this.BaseTransforms = []; this.Lights = []; this.Cameras = []; this.LightsDirectional = []; this.LightsPoint = []; this.LightsSpot = []; }
		get size() { return this.RenderNodes.length; }
		Create() { this.Transforms.push(new llc.SRenderNodeConstants()); this.BaseTransforms.push(new llc.SRenderNodeConstants()); this.Lights.push(null); this.Cameras.push(null); this.Flags.push(new llc.SRenderNodeFlags()); this.RenderNodes.push(new llc.SRenderNode()); return this.RenderNodes.length - 1; }
		Clone(indexNode) {
			const transform = new llc.SRenderNodeConstants(this.Transforms[indexNode]), base = new llc.SRenderNodeConstants(this.BaseTransforms[indexNode]);
			const flags = new llc.SRenderNodeFlags(); Object.assign(flags, this.Flags[indexNode]); const node = new llc.SRenderNode(); Object.assign(node, this.RenderNodes[indexNode]);
			this.Transforms.push(transform); this.BaseTransforms.push(base); this.Lights.push(this.Lights[indexNode]); this.Cameras.push(this.Cameras[indexNode]); this.Flags.push(flags); this.RenderNodes.push(node);
			return this.RenderNodes.length - 1;
		}
		Delete(indexNode) {
			const last = this.RenderNodes.length - 1;
			this.Transforms[indexNode] = this.Transforms[last]; this.BaseTransforms[indexNode] = this.BaseTransforms[last]; this.Lights[indexNode] = this.Lights[last]; this.Cameras[indexNode] = this.Cameras[last]; this.Flags[indexNode] = this.Flags[last]; this.RenderNodes[indexNode] = this.RenderNodes[last];
			this.Transforms.pop(); this.BaseTransforms.pop(); this.Lights.pop(); this.Cameras.pop(); this.Flags.pop(); this.RenderNodes.pop(); return this.RenderNodes.length;
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
