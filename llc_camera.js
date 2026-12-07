(function (llc) {
	"use strict";

	llc.SCameraPoints = class SCameraPoints {
		constructor() { this.Position = new llc.n3(-.45, .05, -.125, llc.f2_t); this.Target = new llc.n3(0, 0, 0, llc.f2_t); }
	};
	llc.SCameraVectors = class SCameraVectors {
		constructor() { this.Front = new llc.n3(1, 0, 0, llc.f2_t); this.Up = new llc.n3(0, 1, 0, llc.f2_t); this.Right = new llc.n3(0, 0, 1, llc.f2_t); }
	};
	llc.SCameraRange = class SCameraRange {
		constructor() { this.NearFar = new llc.minmax(.0001, 100, llc.f2_t); this.Angle = llc.math_pi * .25; this.Zoom = 1; }
	};
})(globalThis.llc || (globalThis.llc = {}));
