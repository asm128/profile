(function (llc) {
	"use strict";

	llc.rect2 = class rect2 {
		constructor(offset, size, cast = llc.f3_t) {
			this.cast = cast;
			this.Offset = offset ? new llc.n2(offset.x, offset.y, cast) : new llc.n2(0, 0, cast);
			this.Size = size ? new llc.n2(size.x, size.y, cast) : new llc.n2(0, 0, cast);
		}
		operatorEquals(other) { return this.Offset.operatorEquals(other.Offset) && this.Size.operatorEquals(other.Size); }
		Cast(cast) { return new llc.rect2(this.Offset.Cast(cast), this.Size.Cast(cast), cast); }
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
		Limit() { return this.Offset.operatorAdd(this.Size); }
	};
})(globalThis.llc || (globalThis.llc = {}));
