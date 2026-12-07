(function (llc) {
	"use strict";

	llc.SGeometryBuffers = class SGeometryBuffers {
		constructor() {
			this.Positions = [];
			this.Normals = [];
			this.TextureCoords = [];
			this.Colors = [];
			this.PositionIndices = [];
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
