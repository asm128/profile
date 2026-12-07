(function (llc) {
	"use strict";

	const shaderSample = function shaderSample(surface, uv) {
		const metrics = surface.Desc.Dimensions;
		if (metrics.x === 0 || metrics.y === 0) return new llc.SColorFloat();
		const texel = new llc.n2(llc.f2_t(uv.x * metrics.x - .5), llc.f2_t(uv.y * metrics.y - .5), llc.f2_t);
		const x0 = Math.floor(texel.x), y0 = Math.floor(texel.y);
		const factorX = llc.f2_t(texel.x - x0), factorY = llc.f2_t(texel.y - y0);
		const wrap = function wrap(coord, size) { const wrapped = coord % size; return wrapped < 0 ? wrapped + size : wrapped; };
		const x = [wrap(x0, metrics.x), wrap(x0 + 1, metrics.x)];
		const y = [wrap(y0, metrics.y), wrap(y0 + 1, metrics.y)];
		const offset00 = (y[0] * metrics.x + x[0]) * 4, offset01 = (y[0] * metrics.x + x[1]) * 4;
		const offset10 = (y[1] * metrics.x + x[0]) * 4, offset11 = (y[1] * metrics.x + x[1]) * 4;
		const row = [
			llc.interpolate_linear(new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset00 + 0], surface.Data[offset00 + 1], surface.Data[offset00 + 2], surface.Data[offset00 + 3])), new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset01 + 0], surface.Data[offset01 + 1], surface.Data[offset01 + 2], surface.Data[offset01 + 3])), factorX),
			llc.interpolate_linear(new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset10 + 0], surface.Data[offset10 + 1], surface.Data[offset10 + 2], surface.Data[offset10 + 3])), new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset11 + 0], surface.Data[offset11 + 1], surface.Data[offset11 + 2], surface.Data[offset11 + 3])), factorX),
		];
		return llc.interpolate_linear(row[0], row[1], factorY);
	};

	const shaderSamplePS = function shaderSamplePS(inPS, surfaceIndex, uv) {
		return surfaceIndex < inPS.Surfaces.length ? shaderSample(inPS.Surfaces[surfaceIndex], uv) : new llc.SColorFloat(llc.WHITE);
	};

	llc.psSolid = function psSolid(constants, inPS, outputPixel) {
		const vDiffuse = shaderSamplePS(inPS, 0, inPS.WeightedUV);
		const lighting = llc.clamped(constants.LightDirection.Normalized().Dot(inPS.WeightedNormal.Normalized()), .1, .5);
		const result = vDiffuse.operatorMultiply(lighting);
		result.a = llc.f2_t(inPS.Material.Color.Diffuse.a * vDiffuse.a);
		const converted = result.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
