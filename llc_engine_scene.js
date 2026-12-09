(function (llc) {
	"use strict";

	const createBufferDescriptions = llc.createBuffers;
	llc.createBuffers = function createBuffers(source, pIndicesVertex, pVertices, pNormals, pUV) {
		if (typeof source === "number") return createBufferDescriptions(source, pIndicesVertex, pVertices, pNormals, pUV);
		if (source instanceof llc.SRenderBufferManager) {
			const buffers = llc.createBuffers(pIndicesVertex);
			return {
				Result: 0,
				IndicesVertex: source.push_back(buffers.IndicesVertex),
				Vertices: source.push_back(buffers.Vertices),
				Normals: source.push_back(buffers.Normals),
				UV: source.push_back(buffers.UV),
			};
		}
		const geometry = source;
		const indicesVertex = new llc.SRenderBuffer(), vertices = new llc.SRenderBuffer(), normals = new llc.SRenderBuffer(), uv = new llc.SRenderBuffer();
		createBufferDescriptions(geometry.Positions.length, indicesVertex, vertices, normals, uv);
		const vertexValues = new Float32Array(geometry.Positions.length * 3);
		for (let index = 0; index < geometry.Positions.length; ++index) {
			vertexValues[index * 3 + 0] = geometry.Positions[index].x;
			vertexValues[index * 3 + 1] = geometry.Positions[index].y;
			vertexValues[index * 3 + 2] = geometry.Positions[index].z;
		}
		vertices.Data = new Uint8Array(vertexValues.buffer);
		const normalValues = new Float32Array(geometry.Normals.length * 3);
		for (let index = 0; index < geometry.Normals.length; ++index) {
			normalValues[index * 3 + 0] = geometry.Normals[index]?.x;
			normalValues[index * 3 + 1] = geometry.Normals[index]?.y;
			normalValues[index * 3 + 2] = geometry.Normals[index]?.z;
		}
		normals.Data = new Uint8Array(normalValues.buffer);
		const uvValues = new Float32Array(geometry.TextureCoords.length * 2);
		for (let index = 0; index < geometry.TextureCoords.length; ++index) {
			uvValues[index * 2 + 0] = geometry.TextureCoords[index].x;
			uvValues[index * 2 + 1] = geometry.TextureCoords[index].y;
		}
		uv.Data = new Uint8Array(uvValues.buffer);
		const indexValues = geometry.Positions.length > 0xffff ? new Uint32Array(geometry.PositionIndices.length) : geometry.Positions.length > 0xff ? new Uint16Array(geometry.PositionIndices.length) : new Uint8Array(geometry.PositionIndices.length);
		for (let index = 0; index < geometry.PositionIndices.length; ++index) indexValues[index] = geometry.PositionIndices[index];
		indicesVertex.Data = new Uint8Array(indexValues.buffer);
		return {Result: 0, IndicesVertex: indicesVertex, Vertices: vertices, Normals: normals, UV: uv};
	};

	llc.SEngineSceneConstants = class SEngineSceneConstants {
		constructor() {
			this.View = new llc.m4(null, llc.f2_t); this.Perspective = new llc.m4(null, llc.f2_t); this.Screen = new llc.m4(null, llc.f2_t); this.VP = new llc.m4(null, llc.f2_t); this.VPS = new llc.m4(null, llc.f2_t);
			this.CameraPosition = new llc.n3(0, 0, 0, llc.f2_t); this.CameraAngle = 0; this.CameraFront = new llc.n3(0, 0, 0, llc.f2_t); this.Time = 0;
			this.LightDirection = new llc.n3(0, 0, 0, llc.f2_t); this.LightSpotPower = 0; this.LightPosition = new llc.n3(0, 0, 0, llc.f2_t); this.PaddingB = 0;
		}
	};
	llc.SRenderLight = class SRenderLight { constructor(other) { this.Color = new llc.SRenderColor(other ? other.Color : undefined); this.Position = other ? other.Position.f2() : new llc.n3(0,0,0,llc.f2_t); this.Range = other ? other.Range : 0; this.Direction = other ? other.Direction.f2() : new llc.n3(0,0,0,llc.f2_t); this.SpotPower = other ? other.SpotPower : 0; this.Type = other ? other.Type : llc.LIGHT_TYPE.Point; this.Padding = other ? other.Padding.slice() : [0,0,0]; } };
	llc.lightFilter = function lightFilter(position,lights,selected) { selected.clear(); const offset = new llc.n3(0,0,0,llc.f2_t); for (const light of lights) { let selectedLight = light.Type === llc.LIGHT_TYPE.Directional; if (!selectedLight && light.Range > 0) { offset.cast = light.Position.cast; offset.x = light.Position.x; offset.y = light.Position.y; offset.z = light.Position.z; offset.operatorSubtractAssign(position); selectedLight = offset.LengthSquared() < llc.f2_t(light.Range * light.Range); } if (selectedLight) if (selected.push_back(new llc.SRenderLight(light)) < 0) return -1; } return 0; };
	llc.SPSIn = class SPSIn {
		constructor(nodeConstants) { this.NodeConstants = nodeConstants; this.WeightedPosition = new llc.n3(0, 0, 0, llc.f2_t); this.WeightedNormal = new llc.n3(0, 0, 0, llc.f2_t); this.WeightedUV = new llc.n2(0, 0, llc.f2_t); this.Material = new llc.SRenderMaterial(); this.Surfaces = []; this.Lights = []; }
	};
	llc.SVSCache = class SVSCache { constructor() { this.TriangleWeights = []; this.SolidPixelCoords = []; this.WireframePixelCoords = []; } };
	llc.SVSOutput = class SVSOutput { constructor() { this.PositionsWorld = []; this.PositionsScreen = []; this.Normals = []; this.NormalsScreen = []; this.UVs = []; } };
	llc.SEngineRenderCache = class SEngineRenderCache { constructor() { this.VertexShaderOutput = new llc.SVSOutput(); this.VertexShaderCache = new llc.SVSCache(); this.LightsWorld = new llc.array_pod(); this.LightsNode = new llc.array_pod(); } };
	llc.SSkin = class SSkin { constructor(other) { this.Material = new llc.SRenderMaterial(other ? other.Material : undefined); this.Textures = other ? other.Textures.slice() : []; } };
	llc.SSkinManager = class SSkinManager extends llc.llc_linear_map_pobj { constructor() { super(llc.SSkin); } };
	llc.SShaderManager = class SShaderManager extends llc.llc_linear_map_pobj {
		constructor() { super(); }
		Clone(index) { if (index >= this.size) return -1; return this.push_back(this.Elements[index], this.Names[index]); }
	};
	llc.SEngineGraphics = class SEngineGraphics {
		constructor() { this.Buffers = new llc.SRenderBufferManager(); this.Surfaces = new llc.SSurfaceManager(); this.Meshes = new llc.SMeshManager(); this.Skins = new llc.SSkinManager(); this.Shaders = new llc.SShaderManager(); this.Fonts = new llc.SRasterFontManager(); }
	};
	llc.SRenderNodeList = class SRenderNodeList { constructor() { this.Solid = []; this.Alpha = []; } };
	llc.SEngineScene = class SEngineScene {
		constructor() { this.Graphics = new llc.SEngineGraphics(); this.RenderNodes = new llc.SRenderNodeManager(); this.RenderCache = new llc.SEngineRenderCache(); }
		BuildLightList(lights) {
			lights.clear();
			for (let iNode = 0; iNode < this.RenderNodes.size; ++iNode) {
				if (!this.RenderNodes.Lights[iNode]) continue; const model = this.RenderNodes.BaseTransforms[iNode].Model.operatorMultiply(this.RenderNodes.Transforms[iNode].Model);
				for (const reference of this.RenderNodes.Lights[iNode]) {
					const append = function (source) { const light = new llc.SRenderLight(); light.Type = reference.Type; light.Color = new llc.SRenderColor(source.Color); light.Position = model.GetTranslation(); if ("Direction" in source) light.Direction = model.TransformDirection(source.Direction).Normalize(); if ("Range" in source) light.Range = source.Range; if ("SpotPower" in source) light.SpotPower = source.SpotPower; return lights.push_back(light); };
					const appendGroup = function (groups) { if (reference.Index >= groups.length) return -1; if (groups[reference.Index]) for (const light of groups[reference.Index]) if (append(light) < 0) return -1; return 0; };
					switch (reference.Type) { case llc.LIGHT_TYPE.Directional: if (appendGroup(this.RenderNodes.LightsDirectional) < 0) return -1; break; case llc.LIGHT_TYPE.Point: if (appendGroup(this.RenderNodes.LightsPoint) < 0) return -1; break; case llc.LIGHT_TYPE.Spot: if (appendGroup(this.RenderNodes.LightsSpot) < 0) return -1; break; default: return -9; }
				}
			}
			return 0;
		}
		CreateRenderNode(geometry, name, createSkin) {
			const bufferIDs = llc.createBuffers(this.Graphics.Buffers, geometry);
			const iMesh = this.Graphics.Meshes.Create();
			const mesh = this.Graphics.Meshes.Elements[iMesh];
			this.Graphics.Meshes.Names[iMesh] = name;
			mesh.GeometryBuffers.push(bufferIDs.IndicesVertex, bufferIDs.Vertices, bufferIDs.Normals, bufferIDs.UV);
			mesh.Desc.Mode = llc.MESH_MODE.List;
			mesh.Desc.Type = llc.GEOMETRY_TYPE.Triangle;
			mesh.Desc.NormalMode = llc.NORMAL_MODE.Point;

			const iRenderNode = this.RenderNodes.Create();
			const renderNode = this.RenderNodes.RenderNodes[iRenderNode];
			renderNode.Mesh = iMesh;
			if (createSkin) {
				const iSkin = this.Graphics.Skins.Create();
				const skin = this.Graphics.Skins.Elements[iSkin];
				skin.Material.Color.Ambient = new llc.SColorFloat(new llc.SColorBGRA(llc.ASCII_PALETTE[3]).operatorMultiply(.1));
				skin.Material.Color.Diffuse = new llc.SColorFloat(new llc.SColorBGRA(llc.ASCII_PALETTE[3]));
				skin.Material.Color.Specular = new llc.SColorFloat(llc.WHITE);
				skin.Material.SpecularPower = llc.f2_t(.5);

				const iSurface = this.Graphics.Surfaces.Create();
				skin.Textures.push(iSurface);
				skin.Material.Color.Ambient.operatorMultiplyAssign(.1);

				const surface = this.Graphics.Surfaces.Elements[iSurface];
				surface.Desc.ColorType = llc.COLOR_TYPE.BGRA;
				surface.Desc.MethodCompression = 0;
				surface.Desc.MethodFilter = 0;
				surface.Desc.MethodInterlace = 0;
				surface.Desc.Dimensions = new llc.n2(32, 32, llc.u1_t);
				surface.Data = new Uint8Array(surface.Desc.Dimensions.Area() * 4);
				surface.Data.fill(0xff);
				const color = new llc.SColorBGRA(new llc.SColorRGBA(llc.ASCII_PALETTE[llc.rand() % 16]));
				for (let y = Math.floor(surface.Desc.Dimensions.y / 3); y < Math.floor(surface.Desc.Dimensions.y / 3) * 2; ++y)
				for (let x = 0; x < surface.Desc.Dimensions.x; ++x) {
					const offset = (y * surface.Desc.Dimensions.x + x) * 4;
					surface.Data[offset + 0] = color.b; surface.Data[offset + 1] = color.g; surface.Data[offset + 2] = color.r; surface.Data[offset + 3] = color.a;
				}

				mesh.GeometrySlices.length = 1;
				mesh.GeometrySlices[0] = new llc.SGeometrySlice();
				mesh.GeometrySlices[0].Slice = new llc.range(0, geometry.PositionIndices.length, llc.u2_t);
				renderNode.Skin = iSkin;
				renderNode.Slice = 0;
				renderNode.Shader = this.Graphics.Shaders.push_back(llc.psSolid);
				this.Graphics.Shaders.Names[renderNode.Shader] = "psSolid";
			}
			return iRenderNode;
		}
		BuildRenderList(cameraPosition, cameraFront, renderList, includeIntersectingBounds = false, visibility = null) {
			renderList.Solid.length = 0; renderList.Alpha.length = 0;
			const depths=renderList.Depths||(renderList.Depths=[]);
			for (const iNode of (visibility?.Nodes||this.RenderNodes.RenderNodes.keys())) {
				if (this.RenderNodes.Flags[iNode].NoDraw) continue;
				const node = this.RenderNodes.RenderNodes[iNode];
				if (node.Mesh >= this.Graphics.Meshes.size || node.Skin >= this.Graphics.Skins.size || !this.Graphics.Skins.Elements[node.Skin]) continue;
				const model = this.RenderNodes.BaseTransforms[iNode].Model.operatorMultiply(this.RenderNodes.Transforms[iNode].Model);
				const bounds=visibility?.Bounds?.[node.Mesh];
				if(bounds&&visibility.View&&visibility.Perspective){
					const viewModel=model.operatorMultiply(visibility.View),position=viewModel.Transform(bounds.Center),m=viewModel.Value,projection=visibility.Perspective.Value;
					// A conservative transformed sphere; nonuniform parent scales stay inside this bound.
					const radius=bounds.Radius*Math.hypot(m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10]);
					if(position.z+radius<(visibility.NearFar?.Min||0)||position.z-radius>(visibility.NearFar?.Max??Infinity)||Math.abs(position.x)*projection[0]>position.z+radius*Math.hypot(projection[0],1)||Math.abs(position.y)*projection[5]>position.z+radius*Math.hypot(projection[5],1))continue;
					// The live scene's projected-detail test applies only to hull meshes; lights keep their own bounds.
					if(visibility.PixelHeight&&(!visibility.DetailNodes||visibility.DetailNodes.has(iNode))&&radius*projection[5]*visibility.PixelHeight*.5<position.z-radius)continue;
				}else{
					const offset=model.GetTranslation().operatorSubtract(cameraPosition);
					if (includeIntersectingBounds ? offset.Dot(cameraFront) <= -this.RenderNodes.BaseTransforms[iNode].NodeSize.Length()*.5 : offset.Normalize().Dot(cameraFront) <= 0) continue;
				}
				const skin = this.Graphics.Skins.Elements[node.Skin];
				(skin.Material.Color.Diffuse.a < 1 ? renderList.Alpha : renderList.Solid).push(iNode);
				depths[iNode]=cameraFront.Dot(model.GetTranslation());
			}
			renderList.Solid.sort(function (a, b) { return depths[a] - depths[b]; });
			renderList.Alpha.sort(function (a, b) { return depths[b] - depths[a]; });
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
