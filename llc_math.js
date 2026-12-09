(function (llc) {
	"use strict";

	llc.math_pi = 3.1415926535897932384626433832795;
	llc.math_pi_2 = 1.5707963267948966192313216916398;
	llc.math_2pi = 6.2831853071795864769252867665590;
	llc.math_pi_180 = llc.math_pi / 180.0;
	llc.math_epsilon = 0.00001;

	llc.powui = function powui(base, exponent) {
		const unsignedBase = BigInt(base >>> 0);
		let result = 1n;
		for (let index = 0; index < (exponent >>> 0); ++index)
			result = BigInt.asUintN(64, result * unsignedBase);
		return result;
	};

	llc.sqrt_safe = function sqrt_safe(valueSquared) {
		return valueSquared ? Math.sqrt(valueSquared) : 0;
	};

	llc.interpolate_linear = function interpolate_linear(a, b, factor, cast) {
		const scaledA = a && typeof a.operatorMultiply === "function" ? (a.operatorMultiplyF3 ? a.operatorMultiplyF3(1.0 - factor) : a.operatorMultiply(1.0 - factor)) : a * (1.0 - factor);
		const scaledB = b && typeof b.operatorMultiply === "function" ? (b.operatorMultiplyF3 ? b.operatorMultiplyF3(factor) : b.operatorMultiply(factor)) : b * factor;
		const value = scaledA && typeof scaledA.operatorAdd === "function" ? scaledA.operatorAdd(scaledB) : scaledA + scaledB;
		return cast ? cast(value) : value;
	};

	llc.SSinCos = class SSinCos {
		constructor(Sin = 0, Cos = 0) {
			this.Sin = Sin;
			this.Cos = Cos;
		}
	};

	llc.getSinCos = function getSinCos(theta) {
		return new llc.SSinCos(Math.sin(theta), Math.cos(theta));
	};

	llc.determinant = function determinant(a, b, c, d) {
		return a * d - b * c;
	};

	llc.abs = Math.abs;
	llc.fabs = Math.abs;
	llc.atan = Math.atan;
	llc.cos = Math.cos;
	llc.acos = Math.acos;
	llc.sin = Math.sin;
	llc.asin = Math.asin;
	llc.sqrt = Math.sqrt;
})(globalThis.llc || (globalThis.llc = {}));
