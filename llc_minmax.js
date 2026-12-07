(function (llc) {
	"use strict";

	llc.minmax = class minmax {
		constructor(minimum = 0, maximum = 0, cast = llc.f3_t) { this.cast = cast; this.Min = cast(minimum); this.Max = cast(maximum); }
		operatorEquals(other) { return this.Max === other.Max && this.Min === other.Min; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		Length() { return this.cast(this.Max - this.Min); }
		Middle() { return this.cast(this.Min + this.Length() / 2); }
		Clamp(value) { return this.cast(llc.clamped(value, this.Min, this.Max)); }
		Weighted(weight) { return this.cast(this.Min + this.Length() * weight); }
		Weight(value) { return 1.0 / this.Length() * (value - this.Min); }
		WeightClamp(value) { return this.Weight(this.Clamp(value)); }
		Cast(cast) { return new llc.minmax(cast(this.Min), cast(this.Max), cast); }
		uc() { return this.Cast(llc.uc_t); } sc() { return this.Cast(llc.sc_t); }
		u0() { return this.Cast(llc.u0_t); } u1() { return this.Cast(llc.u1_t); } u2() { return this.Cast(llc.u2_t); } u3() { return this.Cast(llc.u3_t); }
		s0() { return this.Cast(llc.s0_t); } s1() { return this.Cast(llc.s1_t); } s2() { return this.Cast(llc.s2_t); } s3() { return this.Cast(llc.s3_t); }
		f2() { return this.Cast(llc.f2_t); } f3() { return this.Cast(llc.f3_t); }
		Set(value) { this.Min = this.Max = this.cast(value); return this; }
		From(value) { this.Min = this.Max = this.cast(value); return this; }
		static from(value, cast = llc.f3_t) { return new llc.minmax(value, value, cast); }
	};
})(globalThis.llc || (globalThis.llc = {}));
