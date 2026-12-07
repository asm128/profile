(function (llc) {
	"use strict";

	llc.SSurfaceDescription = class SSurfaceDescription {
		constructor(other) { this.ColorType = other ? other.ColorType : llc.COLOR_TYPE.GRAYSCALE; this.BitDepth = other ? other.BitDepth : 0; this.MethodCompression = other ? other.MethodCompression : 0; this.MethodFilter = other ? other.MethodFilter : 0; this.MethodInterlace = other ? other.MethodInterlace : 0; this.Dimensions = other ? new llc.n2(other.Dimensions.x, other.Dimensions.y, llc.u1_t) : new llc.n2(0, 0, llc.u1_t); }
	};
	llc.SSurface = class SSurface { constructor(other) { this.Desc = new llc.SSurfaceDescription(other ? other.Desc : undefined); this.Data = other ? other.Data.slice() : []; } };
	llc.SSurfaceManager = class SSurfaceManager extends llc.llc_linear_map_pobj { constructor() { super(llc.SSurface); } };
})(globalThis.llc || (globalThis.llc = {}));
