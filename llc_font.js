(function (llc) {
	"use strict";

	llc.SRasterFont = class SRasterFont {
		constructor() {
			this.CharSize = new llc.n2(0, 0, llc.u0_t);
			this.Texture = new llc.imgmonou3_t();
		}
	};

	llc.SRasterFontBase64 = class SRasterFontBase64 {
		constructor(charSize, base64String) {
			this.CharSize = charSize ? new llc.n2(charSize.x, charSize.y, llc.u0_t) : new llc.n2(0, 0, llc.u0_t);
			this.Base64String = base64String === undefined ? "" : base64String;
		}
	};

	llc.SRasterFontManager = class SRasterFontManager {
		constructor() { this.Fonts = []; }
	};

	llc.rasterFontLoad = function rasterFontLoad(image, charSize, decoded) {
		const imageHeight = llc.u2_t(charSize.y * 256);
		if (image.resize(charSize.x, imageHeight) < 0) return -1;
		const imageBytes = new Uint8Array(image.Texels.buffer, image.Texels.byteOffset, image.Texels.byteLength);
		const byteCount = llc.min(imageBytes.length, decoded.length);
		imageBytes.set(Uint8Array.from(decoded).subarray(0, byteCount));
		return 0;
	};

	llc.rasterFontLoadB64 = function rasterFontLoadB64(image, charSize, base64String) {
		const decoded = [];
		if (llc.base64Decode(base64String, decoded) < 0) return -1;
		return llc.rasterFontLoad(image, charSize, decoded);
	};

	llc.rasterFontDefaults = function rasterFontDefaults(manager) {
		for (let iFont = 0; iFont < llc.RASTER_FONT_DEFAULTS.length; ++iFont) {
			const loadedFont = new llc.SRasterFont();
			manager.Fonts.push(loadedFont);
			loadedFont.CharSize = new llc.n2(llc.RASTER_FONT_DEFAULTS[iFont].CharSize.x, llc.RASTER_FONT_DEFAULTS[iFont].CharSize.y, llc.u0_t);
			if (llc.rasterFontLoadB64(loadedFont.Texture, loadedFont.CharSize, llc.RASTER_FONT_DEFAULTS[iFont].Base64String) < 0) return -1;
		}
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
