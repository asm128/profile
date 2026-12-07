(function (llc) {
	"use strict";

	llc.llc_linear_map_pobj = class llc_linear_map_pobj {
		constructor(elementType) { this.ElementType = elementType; this.Elements = []; this.Names = []; }
		operatorIndex(indexOrKey) { return this.Elements[typeof indexOrKey === "number" ? indexOrKey : this.Names.indexOf(indexOrKey)]; }
		get size() { return this.Names.length; }
		find(key, offset) { return this.Names.indexOf(key, offset === undefined ? 0 : offset); }
		push_back(instance, name) {
			this.Names.push(name === undefined ? "" : name);
			this.Elements.push(instance);
			return this.Names.length - 1;
		}
		Create(name) { return this.push_back(this.ElementType ? new this.ElementType() : null, name); }
		Delete(index) {
			if (index >= this.size) return -1;
			const indexLast = this.size - 1;
			this.Names[index] = this.Names[indexLast];
			this.Elements[index] = this.Elements[indexLast];
			this.Names.pop();
			this.Elements.pop();
			return this.Elements.length;
		}
		Clone(index) {
			if (index >= this.size) return -1;
			const indexNew = this.Create(this.Names[index]);
			const source = this.Elements[index];
			if (source) this.Elements[indexNew] = new source.constructor(source);
			return indexNew;
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
