(function (llc) {
	"use strict";
	llc.gaugemax = class gaugemax {
		constructor(limit = 0, value = 0, cast = llc.f3_t) { this.cast = cast; this.Limit = cast(limit); this.Value = cast(value); }
		operatorEquals(other) { return this.Limit === other.Limit && this.Value === other.Value; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		Weight() { return 1.0 / Number(this.Limit) * Number(this.Value); }
		WeightClamp() { return 1.0 / Number(this.Limit) * Number(llc.clamped(this.Value, this.cast(0), this.Limit)); }
		SetClamp(value) { return this.Value = this.cast(llc.clamped(this.cast(value), this.cast(0), this.Limit)); }
		SetWeighted(weight) { return this.SetClamp(this.cast(Number(this.Limit) * weight)); }
		Cast(cast) { return new llc.gaugemax(cast(this.Limit),cast(this.Value),cast); }
		uc() { return this.Cast(llc.uc_t); } sc() { return this.Cast(llc.sc_t); }
		u0() { return this.Cast(llc.u0_t); } u1() { return this.Cast(llc.u1_t); } u2() { return this.Cast(llc.u2_t); } u3() { return this.Cast(llc.u3_t); }
		s0() { return this.Cast(llc.s0_t); } s1() { return this.Cast(llc.s1_t); } s2() { return this.Cast(llc.s2_t); } s3() { return this.Cast(llc.s3_t); }
		f2() { return this.Cast(llc.f2_t); } f3() { return this.Cast(llc.f3_t); }
	};
	llc.gaugeminmax = class gaugeminmax {
		constructor(limits = new llc.minmax(), value = 0, cast = llc.f3_t) { this.cast = cast; this.Limits = limits.Cast(cast); this.Value = cast(value); }
		operatorEquals(other) { return this.Limits.operatorEquals(other.Limits) && this.Value === other.Value; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		Middle() { return this.Limits.Middle(); }
		Weight() { return this.Limits.Weight(this.Value); }
		WeightClamp() { return this.Limits.WeightClamp(this.Value); }
		SetClamp(value) { return this.Value = this.Limits.Clamp(this.cast(value)); }
		SetWeighted(weight) { return this.Value = this.Limits.Weighted(weight); }
		Cast(cast) { return new llc.gaugeminmax(this.Limits.Cast(cast),cast(this.Value),cast); }
		uc() { return this.Cast(llc.uc_t); } sc() { return this.Cast(llc.sc_t); }
		u0() { return this.Cast(llc.u0_t); } u1() { return this.Cast(llc.u1_t); } u2() { return this.Cast(llc.u2_t); } u3() { return this.Cast(llc.u3_t); }
		s0() { return this.Cast(llc.s0_t); } s1() { return this.Cast(llc.s1_t); } s2() { return this.Cast(llc.s2_t); } s3() { return this.Cast(llc.s3_t); }
		f2() { return this.Cast(llc.f2_t); } f3() { return this.Cast(llc.f3_t); }
	};
})(globalThis.llc || (globalThis.llc = {}));
