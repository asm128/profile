(function (llc) {
	"use strict";

	let randState = 1;

	llc.srand = function srand(seed) {
		randState = seed >>> 0;
	};

	llc.rand = function rand() {
		randState = (Math.imul(randState, 214013) + 2531011) >>> 0;
		return (randState >>> 16) & 0x7fff;
	};
})(globalThis.llc || (globalThis.llc = {}));
