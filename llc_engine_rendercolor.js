(function (llc) {
	"use strict";

	llc.SRenderColor = class SRenderColor {
		constructor(other) {
			this.Diffuse = new llc.SColorFloat(other ? other.Diffuse : llc.RED);
			this.Ambient = new llc.SColorFloat(other ? other.Ambient : llc.GREEN);
			this.Specular = new llc.SColorFloat(other ? other.Specular : llc.LIGHTGRAY);
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
