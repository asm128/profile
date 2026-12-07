(function (llc) {
	"use strict";

	llc.camelCase = function camelCase(input) {
		let camelCased = "";
		let capsNext = true;
		for (let index = 0; index < input.length; ++index) {
			let current = input[index];
			if (current === "_" || current === "-")
				capsNext = true;
			else {
				if (capsNext) {
					current = current.toUpperCase();
					capsNext = false;
				}
				camelCased += current;
			}
		}
		return camelCased;
	};
})(globalThis.llc || (globalThis.llc = {}));
