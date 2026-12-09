(function (llc) {
	"use strict";

	llc.EID_INVALID = 0xffffffff;
	llc.SEntity = class SEntity {
		constructor() { this.RenderNode = 0xffffffff; this.RigidBody = 0xffffffff; this.Parent = llc.EID_INVALID; }
	};
	llc.SVirtualEntityManager = class SVirtualEntityManager {
		constructor() { this.Entities = []; this.Names = []; this.Children = []; }
		get size() { return this.Names.length; }
		clear() { this.Entities.length = this.Names.length = this.Children.length = 0; return 0; }
		Create() { this.Children.push([]); this.Names.push(""); this.Entities.push(new llc.SEntity()); return this.Entities.length - 1; }
		Delete(id) {
			const last = this.Entities.length - 1;
			this.Children[id] = this.Children[last]; this.Names[id] = this.Names[last]; this.Entities[id] = this.Entities[last];
			this.Children.pop(); this.Names.pop(); this.Entities.pop();
			return this.Entities.length;
		}
		GetIndexParent(id) { return this.Entities[id].Parent; }
		GetIndexChild(id, indexChild) { return this.Children[id][indexChild]; }
		GetParent(id) { return this.Entities[this.GetIndexParent(id)]; }
		GetChild(id, indexChild) { return this.Entities[this.GetIndexChild(id, indexChild)]; }
		GetChildCount(indexEntity) { return this.Children[indexEntity] ? this.Children[indexEntity].length : 0; }
		GetChildren(indexEntity) { return this.Children[indexEntity] || []; }
		SetParent(id, idParent) {
			if (idParent !== llc.EID_INVALID && idParent >= this.Entities.length) return -1;
			const oldParent = this.Entities[id].Parent;
			if (oldParent < this.Entities.length && this.Children[oldParent]) {
				const oldIndex = this.Children[oldParent].indexOf(id);
				if (oldIndex >= 0) this.Children[oldParent].splice(oldIndex, 1);
			}
			this.Entities[id].Parent = idParent;
			if (llc.s2_t(idParent) < 0) return 0;
			this.Children[idParent].push(id);
			return this.Children[idParent].length - 1;
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
