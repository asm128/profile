(function (llc) {
	"use strict";

	const integerNumber = function integerNumber(value) {
		return typeof value === "bigint" ? Number(BigInt.asIntN(32, value)) : Math.trunc(value);
	};
	const integerBigInt = function integerBigInt(value) {
		return typeof value === "bigint" ? value : BigInt(Math.trunc(value));
	};

	llc.b8_t = Boolean;
	llc.uc_t = llc.c0u_t = llc.u0_t = llc.i0u_t = function u0_t(value) { return integerNumber(value) & 0xff; };
	llc.sc_t = llc.c0s_t = llc.s0_t = llc.i0s_t = function s0_t(value) { return integerNumber(value) << 24 >> 24; };
	llc.u1_t = llc.i1u_t = function u1_t(value) { return integerNumber(value) & 0xffff; };
	llc.s1_t = llc.i1s_t = function s1_t(value) { return integerNumber(value) << 16 >> 16; };
	llc.u2_t = llc.i2u_t = function u2_t(value) { return integerNumber(value) >>> 0; };
	llc.s2_t = llc.i2s_t = function s2_t(value) { return integerNumber(value) | 0; };
	llc.u3_t = llc.i3u_t = function u3_t(value) { return BigInt.asUintN(64, integerBigInt(value)); };
	llc.s3_t = llc.i3s_t = function s3_t(value) { return BigInt.asIntN(64, integerBigInt(value)); };
	llc.f2_t = llc.f2s_t = Math.fround;
	llc.f3_t = llc.f3s_t = Number;
	llc.uP_t = llc.iPu_t = function uP_t(value) { return BigInt.asUintN(64, integerBigInt(value)); };
	llc.sP_t = llc.iPs_t = function sP_t(value) { return BigInt.asIntN(64, integerBigInt(value)); };

	llc.printf_arg = function printf_arg(value) {
		return value;
	};

	llc.test_endianness = function test_endianness() {
		const test = new Uint16Array([0xff00]);
		return new Uint8Array(test.buffer)[0] === 0xff ? 1 : 0;
	};

	llc.flse = false;
	llc.BYTE_SIZE = 8;

	llc.truncate = function truncate(value, outputCast) {
		return outputCast(llc.u3_t(value));
	};

	llc.byte_at = function byte_at(value, index) {
		const shift = BigInt(8 * llc.u0_t(index));
		return llc.u0_t((integerBigInt(value) & (0xffn << shift)) >> shift);
	};

	llc.byte_to = function byte_to(byte, index, outputCast) {
		const value = BigInt(llc.u0_t(byte)) << BigInt(8 * llc.u2_t(index));
		return outputCast ? outputCast(value) : value;
	};
})(globalThis.llc || (globalThis.llc = {}));
