(function (llc) {
	"use strict";

	llc.grid = class grid {
		constructor(data, metrics, height) {
			this.Data = data || null;
			this.Size = metrics instanceof llc.n2 ? new llc.n2(metrics.x, metrics.y, llc.u2_t) : new llc.n2(metrics === undefined ? 0 : metrics, height === undefined ? 0 : height, llc.u2_t);
			if (!this.Data && this.Size.x && this.Size.y) throw new TypeError("A non-empty grid requires data.");
		}
		begin() { return this.Data; }
		end() { return this.Data ? this.Data.subarray ? this.Data.subarray(this.size()) : this.Data.slice(this.size()) : null; }
		metrics() { return this.Size; }
		metrics16() { return new llc.n2(this.Size.x, this.Size.y, llc.u1_t); }
		size() { return this.area(); }
		byte_count() { return this.area() * (this.Data && this.Data.BYTES_PER_ELEMENT ? this.Data.BYTES_PER_ELEMENT : 1); }
		area() { return llc.u2_t(this.Size.x * this.Size.y); }
		fill(value, offset, count) {
			offset = offset === undefined ? 0 : llc.u2_t(offset);
			count = count === undefined ? 0xffffffff : llc.u2_t(count);
			if (count > this.size() && count !== 0xffffffff) return -1;
			for (let index = offset, stop = llc.min(this.size(), count); index < stop; ++index) this.Data[index] = value;
			return 0;
		}
		operatorIndex(index) {
			if (!this.Data) throw new TypeError("Null grid data.");
			if (index instanceof llc.n2) {
				if (index.y >= this.Size.y || index.x >= this.Size.x) throw new RangeError("Invalid grid cell.");
				return this.Data[index.y * this.Size.x + index.x];
			}
			index = llc.u2_t(index);
			if (index >= this.Size.y) throw new RangeError("Invalid grid row.");
			const offset = index * this.Size.x;
			return this.Data.subarray ? this.Data.subarray(offset, offset + this.Size.x) : this.Data.slice(offset, offset + this.Size.x);
		}
		operatorSet(cell, value) {
			if (!this.Data) throw new TypeError("Null grid data.");
			if (cell.y >= this.Size.y || cell.x >= this.Size.x) throw new RangeError("Invalid grid cell.");
			this.Data[cell.y * this.Size.x + cell.x] = value;
			return this;
		}
	};

	llc.GRID_ROTATION = Object.freeze({DEFAULT: 0, _0: 0x1, _90: 0x2, _180: 0x4, _270: 0x8});
})(globalThis.llc || (globalThis.llc = {}));
