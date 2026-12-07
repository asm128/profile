(function (llc) {
	"use strict";
	llc.uint_width_field_size = function uint_width_field_size(integerBytes) { return integerBytes > 4 ? 3 : integerBytes > 2 ? 2 : 1; };
	llc.uint_tail_mask = function uint_tail_mask(integerBytes) { return integerBytes === 1 || integerBytes === 2 ? 0x7fn : integerBytes === 4 ? 0x3fffffn : integerBytes === 8 ? 0x1fffffffffffffn : 0xffffffffffffffn; };
	llc.uint_tail_width = function uint_tail_width(value, integerBytes) {
		value = BigInt.asUintN(integerBytes * 8, BigInt(value));
		const mask = llc.uint_tail_mask(integerBytes);
		if (integerBytes === 1 || integerBytes === 2) return value > mask ? 1 : 0;
		if (integerBytes === 4) return value > mask ? 3 : value > (mask >> 8n) ? 2 : value > (mask >> 16n) ? 1 : 0;
		if (integerBytes === 8) return value > mask ? 7 : value > (mask >> 8n) ? 6 : value > (mask >> 16n) ? 5 : value > (mask >> 24n) ? 4 : value > (mask >> 32n) ? 3 : value > (mask >> 40n) ? 2 : value > (mask >> 48n) ? 1 : 0;
		return integerBytes;
	};
	llc.uint_value_width = function uint_value_width(value, integerBytes) { return llc.uint_tail_width(value, integerBytes) + 1; };
	llc.uint_tail_multiplier = function uint_tail_multiplier(value, integerBytes) {
		value = BigInt.asUintN(integerBytes * 8, BigInt(value));
		const mask = llc.uint_tail_mask(integerBytes);
		if (integerBytes === 1) return value > mask ? llc.byte_at(value, 0) : Number(value);
		if (integerBytes === 2) return value > mask ? llc.byte_at(value, 1) : Number(value);
		if (integerBytes === 4) return value > mask ? llc.byte_at(value, 3) : value > (mask >> 8n) ? llc.byte_at(value, 2) : value > (mask >> 16n) ? llc.byte_at(value, 1) : Number(value);
		if (integerBytes === 8) return value > mask ? llc.byte_at(value, 7) : value > (mask >> 8n) ? llc.byte_at(value, 6) : value > (mask >> 16n) ? llc.byte_at(value, 5) : value > (mask >> 24n) ? llc.byte_at(value, 4) : value > (mask >> 32n) ? llc.byte_at(value, 3) : value > (mask >> 40n) ? llc.byte_at(value, 2) : value > (mask >> 48n) ? llc.byte_at(value, 1) : Number(value);
		return llc.u0_t(value);
	};
	llc.uint_tail_base = function uint_tail_base(value, integerBytes) {
		value = BigInt.asUintN(integerBytes * 8, BigInt(value));
		const mask = llc.uint_tail_mask(integerBytes);
		if (integerBytes === 1 || integerBytes === 2) return Number(value > mask ? value & 0xffn : value);
		if (integerBytes === 4) return Number(value > mask ? value & 0xffffffn : value > (mask >> 8n) ? value & 0xffffn : value > (mask >> 16n) ? value & 0xffn : value);
		if (integerBytes === 8) return value > mask ? value & 0xffffffffffffffn : value > (mask >> 8n) ? value & 0xffffffffffffn : value > (mask >> 16n) ? value & 0xffffffffffn : value > (mask >> 24n) ? value & 0xffffffffn : value > (mask >> 32n) ? value & 0xffffffn : value > (mask >> 40n) ? value & 0xffffn : value > (mask >> 48n) ? value & 0xffn : value;
		return Number(value);
	};
	llc.packed_uint = class packed_uint {
		constructor(value = 0, integerBytes = 4, widthField = llc.uint_width_field_size(integerBytes)) {
			this.IntegerBytes = integerBytes; this.WidthField = widthField;
			if (typeof value === "object") {
				this.TailWidth = llc.u0_t(value.TailWidth) & ((1 << widthField) - 1);
				this.Multiplier = llc.u0_t(value.Multiplier) & ((1 << (8 - widthField)) - 1);
				this.Tail = BigInt.asUintN(llc.max(1, (integerBytes - 1) * 8), BigInt(value.Tail));
			} else {
				value = BigInt.asUintN(integerBytes * 8, BigInt(value));
				this.TailWidth = llc.uint_tail_width(value, integerBytes) & ((1 << widthField) - 1);
				this.Multiplier = llc.uint_tail_multiplier(value, integerBytes) & ((1 << (8 - widthField)) - 1);
				this.Tail = BigInt.asUintN(llc.max(1, (integerBytes - 1) * 8), BigInt(llc.uint_tail_base(value, integerBytes)));
				if (value > (((1n << BigInt(integerBytes * 8)) - 1n) >> BigInt(widthField))) throw new RangeError("packed_uint<> value exceeds its representable range.");
			}
		}
		cu8() {
			const bytes = new Uint8Array(this.ValueWidth());
			bytes[0] = this.TailWidth | (this.Multiplier << this.WidthField);
			for (let iByte = 1; iByte < bytes.length; ++iByte) bytes[iByte] = llc.byte_at(this.Tail, iByte - 1);
			return bytes;
		}
		ValueWidth() { return llc.u0_t(1 + this.TailWidth); }
		Value() {
			if (this.TailWidth === 0) return this.IntegerBytes === 8 ? BigInt(this.Multiplier) : this.Multiplier;
			const tail = BigInt.asUintN(this.TailWidth * 8, this.Tail);
			const value = BigInt.asUintN(this.IntegerBytes * 8, (BigInt(this.Multiplier) << BigInt(this.TailWidth * 8)) + tail);
			return this.IntegerBytes === 8 ? value : Number(value);
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
