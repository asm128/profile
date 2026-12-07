(function (llc) {
	"use strict";

	llc.min = function min(a, b) {
		return a < b ? a : b;
	};

	llc.max = function max(a, b) {
		return a > b ? a : b;
	};

	llc.clamped = function clamped(value, minimum, maximum) {
		return llc.min(maximum, llc.max(minimum, value));
	};

	llc.in_range = function in_range(valueToTest, rangeStart, rangeStop) {
		if (rangeStop === undefined)
			return llc.in_range(valueToTest.x, rangeStart.Offset.x, rangeStart.Offset.x + rangeStart.Size.x)
				&& llc.in_range(valueToTest.y, rangeStart.Offset.y, rangeStart.Offset.y + rangeStart.Size.y);
		return valueToTest >= rangeStart && valueToTest < rangeStop;
	};

	llc.equal = function equal(other, local, count) {
		if (ArrayBuffer.isView(other) && ArrayBuffer.isView(local) && other.constructor === local.constructor) {
			const byteCount = other.BYTES_PER_ELEMENT * count;
			const otherBytes = new Uint8Array(other.buffer, other.byteOffset, byteCount);
			const localBytes = new Uint8Array(local.buffer, local.byteOffset, byteCount);
			for (let indexByte = 0; indexByte < byteCount; ++indexByte)
				if (otherBytes[indexByte] !== localBytes[indexByte])
					return false;
			return true;
		}

		for (let indexElement = 0; indexElement < count; ++indexElement)
			if (other[indexElement] !== local[indexElement])
				return false;
		return true;
	};

	llc.truif_true_e = function truif_true_e(expression) {
		return expression ? true : false;
	};

	llc.falsif_true_e = function falsif_true_e(expression) {
		return expression ? false : true;
	};

	llc.one_if = function one_if(expression) {
		return expression ? 1 : 0;
	};

	llc.zero_if = function zero_if(expression) {
		return expression ? 0 : 1;
	};

	llc.is_one = function is_one(value) {
		return value === 1;
	};

	llc.is_zero = function is_zero(value) {
		return value === 0;
	};

	llc.onif_true_e_false = function onif_true_e_false(expression) {
		return llc.one_if(expression === false);
	};

	llc.round_up = function round_up(count, denominator) {
		if (typeof count === "bigint" && typeof denominator === "bigint")
			return (count + denominator - 1n) / denominator;
		const result = (count + denominator - 1) / denominator;
		return Number.isInteger(count) && Number.isInteger(denominator) ? Math.trunc(result) : result;
	};
})(globalThis.llc || (globalThis.llc = {}));
