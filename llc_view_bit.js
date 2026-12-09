(function (llc) {
	"use strict";

	llc.bit_proxy = class bit_proxy {
		constructor(data, indexElement, offset) {
			this.Data = data;
			this.IndexElement = indexElement;
			this.Offset = llc.u0_t(offset);
		}
		operatorBool() {
			const element = this.Data[this.IndexElement];
			return typeof element === "bigint" ? Boolean(element & (1n << BigInt(this.Offset))) : Boolean(element & (1 << this.Offset));
		}
		operatorAssign(value) {
			const element = this.Data[this.IndexElement];
			if (typeof element === "bigint") {
				const mask = 1n << BigInt(this.Offset);
				this.Data[this.IndexElement] = value ? element | mask : element & ~mask;
			}
			else {
				const mask = 1 << this.Offset;
				this.Data[this.IndexElement] = value ? element | mask : element & ~mask;
			}
			return this;
		}
	};

	llc.bit_iterator = class bit_iterator {
		constructor(data, count, index) {
			this.Data = data || null;
			this.Count = count === undefined ? 0 : llc.u2_t(count);
			this.ElementBits = data && data.BYTES_PER_ELEMENT ? data.BYTES_PER_ELEMENT * llc.BYTE_SIZE : llc.BYTE_SIZE;
			this.Position = index === undefined ? 0 : llc.u2_t(index);
		}
		Limit() { return this.Data ? this.Count : 0; }
		Index() { return this.Data ? this.Position : 0; }
		operatorBool() {
			if (this.Index() >= this.Limit()) throw new RangeError("Invalid bit iterator index.");
			const indexElement = Math.trunc(this.Position / this.ElementBits), offset = this.Position % this.ElementBits;
			const element = this.Data[indexElement];
			return typeof element === "bigint" ? Boolean(element & (1n << BigInt(offset))) : Boolean(element & (1 << offset));
		}
		operatorEquals(other) { return this.Data === other.Data && this.Position === other.Position; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		operatorIncrement() {
			if (this.Index() >= this.Limit()) throw new RangeError("Invalid bit iterator index.");
			++this.Position;
			return this;
		}
		operatorDecrement() {
			if (this.Index() === 0) throw new RangeError("Invalid bit iterator index.");
			--this.Position;
			return this;
		}
		operatorAssign(value) {
			if (this.Index() >= this.Limit()) throw new RangeError("Invalid bit iterator index.");
			new llc.bit_proxy(this.Data, Math.trunc(this.Position / this.ElementBits), this.Position % this.ElementBits).operatorAssign(value);
			return this;
		}
	};

	llc.view_bit = class view_bit {
		constructor(data, bitCount) {
			this.Data = data || null;
			this.Count = bitCount === undefined ? (data ? data.length * (data.BYTES_PER_ELEMENT ? data.BYTES_PER_ELEMENT : 1) * llc.BYTE_SIZE : 0) : llc.u2_t(bitCount);
			this.ELEMENT_BITS = data && data.BYTES_PER_ELEMENT ? data.BYTES_PER_ELEMENT * llc.BYTE_SIZE : llc.BYTE_SIZE;
			if (this.Count && !this.Data) throw new TypeError("A non-empty bit view requires data.");
		}
		operatorIndex(index) {
			index = llc.u2_t(index);
			if (index >= this.Count) throw new RangeError("Invalid bit view index.");
			const offsetRow = Math.trunc(index / this.ELEMENT_BITS), offsetBit = index % this.ELEMENT_BITS;
			const element = this.Data[offsetRow];
			return typeof element === "bigint" ? Boolean(element & (1n << BigInt(offsetBit))) : Boolean(element & (1 << offsetBit));
		}
		operatorSet(index, value) {
			index = llc.u2_t(index);
			if (index >= this.Count) throw new RangeError("Invalid bit view index.");
			return new llc.bit_proxy(this.Data, Math.trunc(index / this.ELEMENT_BITS), index % this.ELEMENT_BITS).operatorAssign(value);
		}
		begin() { return this.Count ? new llc.bit_iterator(this.Data, this.Count, 0) : new llc.bit_iterator(); }
		end() { return this.Count ? new llc.bit_iterator(this.Data, this.Count, this.Count) : new llc.bit_iterator(); }
		size() { return this.Count; }
	};

	llc.reverse_bits = function reverse_bits(toReverse) {
		const countBits = Math.trunc(toReverse.size() / 2);
		const lastBitIndex = toReverse.size() - 1;
		for (let iBit = 0; iBit < countBits; ++iBit) {
			const iRev = lastBitIndex - iBit;
			const current = toReverse.operatorIndex(iBit);
			toReverse.operatorSet(iBit, toReverse.operatorIndex(iRev));
			toReverse.operatorSet(iRev, current);
		}
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
