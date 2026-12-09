(function (llc) {
	"use strict";

	llc.range = class range {
		constructor(offset, count, cast) {
			this.CastType = cast || Number;
			this.Offset = this.CastType(offset === undefined ? 0 : offset);
			this.Count = this.CastType(count === undefined ? 0 : count);
		}
		operatorEquals(other) { return this.Offset === other.Offset && this.Count === other.Count; }
		Cast(cast) { return new llc.range(this.Offset, this.Count, cast); }
		uc() { return this.Cast(llc.uc_t); }
		sc() { return this.Cast(llc.sc_t); }
		u0() { return this.Cast(llc.u0_t); }
		u1() { return this.Cast(llc.u1_t); }
		u2() { return this.Cast(llc.u2_t); }
		u3() { return this.Cast(llc.u3_t); }
		s0() { return this.Cast(llc.s0_t); }
		s1() { return this.Cast(llc.s1_t); }
		s2() { return this.Cast(llc.s2_t); }
		s3() { return this.Cast(llc.s3_t); }
		f2() { return this.Cast(llc.f2_t); }
		f3() { return this.Cast(llc.f3_t); }
	};
})(globalThis.llc || (globalThis.llc = {}));
