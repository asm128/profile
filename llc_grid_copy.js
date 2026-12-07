(function (llc) {
	"use strict";

	llc.grid_raster_alpha_bit_ex = function grid_raster_alpha_bit_ex(src, srcMetrics, size, offsetDst, offsetSrc, dstCoords) {
		for (let y = 0; y < size.y; ++y)
			for (let x = 0; x < size.x; ++x)
				if (src.operatorIndex((y + offsetSrc.y) * srcMetrics.x + (x + offsetSrc.x)))
					dstCoords.push(new llc.n2(x + offsetDst.x, y + offsetDst.y, llc.u1_t));
		return llc.max(size.x * size.y, 0);
	};

	llc.grid_raster_alpha_bit = function grid_raster_alpha_bit(dstMetrics, src, srcMetrics, dstRect, srcOffset, dstCoords) {
		const offsetSrc = srcOffset.s2().operatorAdd(new llc.n2(-llc.min(0, dstRect.Offset.x), -llc.min(0, dstRect.Offset.y), llc.s2_t));
		const offsetDst = new llc.n2(llc.max(0, dstRect.Offset.x), llc.max(0, dstRect.Offset.y), llc.s2_t);
		const stopYDst = llc.s2_t(srcMetrics.y + llc.min(0, dstRect.Offset.y) - llc.min(srcOffset.y, 0));
		const stopXDst = llc.s2_t(srcMetrics.x + llc.min(0, dstRect.Offset.x) - llc.min(srcOffset.x, 0));
		const maxY = llc.min(llc.min(stopYDst - srcOffset.y, dstMetrics.y - offsetDst.y), dstRect.Size.y);
		const maxX = llc.min(llc.min(stopXDst - srcOffset.x, dstMetrics.x - offsetDst.x), dstRect.Size.x);
		return maxX > 0
			? llc.grid_raster_alpha_bit_ex(src, srcMetrics, new llc.n2(maxX, maxY, llc.s2_t).Clamp(new llc.n2(0, 0, llc.s2_t), dstMetrics.s2()).u2(), offsetDst, offsetSrc, dstCoords)
			: 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
