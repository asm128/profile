(function (llc) {
	"use strict";

	llc.linear_map_pod = class linear_map_pod {
		constructor() { this.Values = []; this.Keys = []; }
		operatorIndex(key) { return this.Values[this.Keys.indexOf(key)]; }
		get size() { return this.Keys.length; }
		find(key, offset) { const start = offset === undefined ? 0 : offset; return typeof key === "function" ? this.Keys.findIndex(function (value, index) { return index >= start && key(value); }) : this.Keys.indexOf(key, start); }
		push_back(key, instance) {
			if (0 <= this.Keys.indexOf(key)) return -1;
			this.Keys.push(key);
			this.Values.push(instance);
			return this.Keys.length - 1;
		}
		Create(key) { return this.push_back(key, {}); }
		Delete(key) {
			const index = this.Keys.indexOf(key);
			if (index < 0) return index;
			const indexLast = this.Keys.length - 1;
			this.Keys[index] = this.Keys[indexLast];
			this.Values[index] = this.Values[indexLast];
			this.Keys.pop();
			this.Values.pop();
			return this.Values.length;
		}
		Clone(key, index) {
			if (index >= this.Values.length) return -1;
			return this.push_back(key, structuredClone(this.Values[index]));
		}
	};
	llc.lmpod = llc.linear_map_pod;
})(globalThis.llc || (globalThis.llc = {}));
