(function (llc) {
	"use strict";

	llc.SSurfaceDescription = class SSurfaceDescription {
		constructor() { this.ColorType = llc.COLOR_TYPE.GRAYSCALE; this.BitDepth = 0; this.MethodCompression = 0; this.MethodFilter = 0; this.MethodInterlace = 0; this.Dimensions = new llc.n2(0, 0, llc.u1_t); }
	};
	llc.SSurface = class SSurface { constructor() { this.Desc = new llc.SSurfaceDescription(); this.Data = []; } };
	llc.SSurfaceManager = class SSurfaceManager extends llc.llc_linear_map_pobj {};
})(globalThis.llc || (globalThis.llc = {}));
