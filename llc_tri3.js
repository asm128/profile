(function (llc) {
	"use strict";
	llc.tri3 = class tri3 {
		constructor(a = new llc.n3(),b = new llc.n3(),c = new llc.n3(),cast = llc.f3_t) { if (a instanceof llc.tri3) { cast = a.A.cast; c = a.C; b = a.B; a = a.A; } this.A = a.Cast(cast); this.B = b.Cast(cast); this.C = c.Cast(cast); }
		operatorEquals(other) { return this.A.operatorEquals(other.A) && this.B.operatorEquals(other.B) && this.C.operatorEquals(other.C); }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		Cast(cast) { return new llc.tri3(this.A.Cast(cast),this.B.Cast(cast),this.C.Cast(cast),cast); }
		uc() { return this.Cast(llc.uc_t); } sc() { return this.Cast(llc.sc_t); }
		u0() { return this.Cast(llc.u0_t); } u1() { return this.Cast(llc.u1_t); } u2() { return this.Cast(llc.u2_t); } u3() { return this.Cast(llc.u3_t); }
		s0() { return this.Cast(llc.s0_t); } s1() { return this.Cast(llc.s1_t); } s2() { return this.Cast(llc.s2_t); } s3() { return this.Cast(llc.s3_t); }
		f2() { return this.Cast(llc.f2_t); } f3() { return this.Cast(llc.f3_t); }
		CulledX(limits) { return this.A.x < limits.Min && this.B.x < limits.Min && this.C.x < limits.Min || this.A.x >= limits.Max && this.B.x >= limits.Max && this.C.x >= limits.Max; }
		CulledY(limits) { return this.A.y < limits.Min && this.B.y < limits.Min && this.C.y < limits.Min || this.A.y >= limits.Max && this.B.y >= limits.Max && this.C.y >= limits.Max; }
		CulledZ(limits) { return this.A.z < limits.Min && this.B.z < limits.Min && this.C.z < limits.Min || this.A.z >= limits.Max && this.B.z >= limits.Max && this.C.z >= limits.Max; }
		CulledZSpecial(limits) { return this.A.z <= limits.Min || this.B.z <= limits.Min || this.C.z <= limits.Min || this.A.z >= limits.Max && this.B.z >= limits.Max && this.C.z >= limits.Max; }
		ClipZ() { return this.A.z < 0 || this.A.z >= 1 || this.B.z < 0 || this.B.z >= 1 || this.C.z < 0 || this.C.z >= 1; }
		Scale(scale) { this.A.Scale(scale); this.B.Scale(scale); this.C.Scale(scale); return this; }
		Translate(translation) { this.A.operatorAddAssign(translation); this.B.operatorAddAssign(translation); this.C.operatorAddAssign(translation); return this; }
	};
})(globalThis.llc || (globalThis.llc = {}));
