(function (llc) {
	"use strict";

	llc.textLineCalcWidth = function textLineCalcWidth(sizeCharCell, text) { return llc.s2_t(sizeCharCell.x * text.length); };

	llc.textLineRaster = function textLineRaster(targetMetrics, fontCharSize, targetRect, fontTexture, textToRaster, dstCoords) {
		const charsPerRow = llc.s2_t(fontTexture.Pitch / fontCharSize.x);
		for (let iChar = 0, countChars = textToRaster.length; iChar < countChars; ++iChar) {
			const charToDraw = llc.uc_t(textToRaster.charCodeAt(iChar));
			const coordTableX = llc.s2_t(charToDraw % charsPerRow);
			const coordTableY = llc.s2_t(charToDraw / charsPerRow);
			const coordCharTable = new llc.n2(coordTableX * fontCharSize.x, coordTableY * fontCharSize.y, llc.s2_t);
			const srcRect = new llc.rect2(coordCharTable, fontCharSize.s2(), llc.s2_t);
			const dstRect = new llc.rect2(new llc.n2(targetRect.Offset.x + fontCharSize.x * iChar, targetRect.Offset.y, llc.s2_t), fontCharSize.s2(), llc.s2_t);
			dstRect.Size.y = llc.s2_t(dstRect.Size.y + llc.min(0, targetRect.Offset.y));
			if (llc.grid_raster_alpha_bit(targetMetrics, fontTexture.View, new llc.n2(charsPerRow * fontCharSize.x, 256 * fontCharSize.y, llc.u2_t), dstRect, srcRect.Offset, dstCoords) < 0) return -1;
		}
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
