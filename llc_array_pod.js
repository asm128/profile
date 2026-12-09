(function (llc) {
	"use strict";
	llc.array_pod = class array_pod extends Array {
		static get [Symbol.species]() { return Array; }
		constructor(elements) { super(); if (elements) this.push(...elements); }
		size() { return this.length; }
		clear() { this.length = 0; return 0; }
		resize(newCount,newValue) {
			newCount = llc.u2_t(newCount);
			if (arguments.length > 1) for (; this.length < newCount;) this.push(typeof newValue === "object" && newValue !== null ? Object.assign(Object.create(Object.getPrototypeOf(newValue)),newValue) : newValue);
			this.length = newCount; return newCount;
		}
		push_back(value) { return this.push(value) - 1; }
		pop_back() { if (this.length === 0) return -1; this.pop(); return this.length; }
		remove_unordered(index) {
			index = llc.u2_t(index);
			if (index >= this.length) return -1;
			this[index] = this[this.length - 1]; this.pop(); return this.length;
		}
		remove(index) {
			index = llc.u2_t(index);
			if (index >= this.length) return -1;
			for (const last = this.length - 1; index < last; ++index) this[index] = this[index + 1];
			this.pop(); return this.length;
		}
	};
	llc.apod = llc.ap = llc.array_pod;
})(globalThis.llc || (globalThis.llc = {}));
