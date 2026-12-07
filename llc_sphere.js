(function (llc) {
	"use strict";
	llc.sphere = class sphere {
		constructor(radius = 0,center = new llc.n3(),cast = center.cast) { this.Radius = Number(radius); this.Center = center.Cast(cast); }
		operatorEquals(other) { return this.Center.operatorEquals(other.Center) && this.Radius === other.Radius; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
	};
	llc.sphereSize = function sphereSize(value) { return 1.3333333333333333 * llc.math_pi * value.Radius * value.Radius * value.Radius; };
	llc.sphereOverlaps = function sphereOverlaps(a,b) { const distanceSquared = a.Center.operatorSubtract(b.Center).LengthSquared(), radiiSum = a.Radius + b.Radius; return distanceSquared < radiiSum * radiiSum; };
})(globalThis.llc || (globalThis.llc = {}));
