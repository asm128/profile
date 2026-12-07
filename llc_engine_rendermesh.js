(function (llc) {
	"use strict";

	llc.SGeometrySlice = class SGeometrySlice { constructor() { this.Slice = new llc.range(0, 0, llc.u2_t); } };
	llc.NORMAL_MODE = Object.freeze({Point: 0, Line: 1, Triangle: 2, Quad: 3});
	llc.MESH_MODE = Object.freeze({List: 0, Strip: 1, Fan: 2});
	llc.GEOMETRY_TYPE = Object.freeze({Point: 0, Line: 1, Triangle: 2, Quad: 3});
	llc.SMeshDescription = class SMeshDescription { constructor() { this.Type = undefined; this.Mode = undefined; this.NormalMode = undefined; } };
	llc.SGeometryMesh = class SGeometryMesh { constructor() { this.Desc = new llc.SMeshDescription(); this.GeometryBuffers = []; this.ConstantBuffers = []; this.GeometrySlices = []; } };
	llc.SMeshManager = class SMeshManager extends llc.llc_linear_map_pobj {};
})(globalThis.llc || (globalThis.llc = {}));
