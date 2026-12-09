(function (llc) {
	"use strict";

	llc.SGeometrySlice = class SGeometrySlice { constructor(other) { this.Slice = other ? new llc.range(other.Slice.Offset, other.Slice.Count, llc.u2_t) : new llc.range(0, 0, llc.u2_t); } };
	llc.NORMAL_MODE = Object.freeze({Point: 0, Line: 1, Triangle: 2, Quad: 3});
	llc.MESH_MODE = Object.freeze({List: 0, Strip: 1, Fan: 2});
	llc.GEOMETRY_TYPE = Object.freeze({Point: 0, Line: 1, Triangle: 2, Quad: 3});
	llc.SMeshDescription = class SMeshDescription { constructor(other) { this.Type = other ? other.Type : undefined; this.Mode = other ? other.Mode : undefined; this.NormalMode = other ? other.NormalMode : undefined; } };
	llc.SGeometryMesh = class SGeometryMesh { constructor(other) { this.Desc = new llc.SMeshDescription(other ? other.Desc : undefined); this.GeometryBuffers = other ? other.GeometryBuffers.slice() : []; this.ConstantBuffers = other ? other.ConstantBuffers.slice() : []; this.GeometrySlices = other ? other.GeometrySlices.map(function (slice) { return new llc.SGeometrySlice(slice); }) : []; } };
	llc.SMeshManager = class SMeshManager extends llc.llc_linear_map_pobj { constructor() { super(llc.SGeometryMesh); } };
})(globalThis.llc || (globalThis.llc = {}));
