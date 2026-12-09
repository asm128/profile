(function (llc) {
	"use strict";
	llc.MATCH_TYPE = Object.freeze({Free:0,Survival:1,Campaign:2,Deathmatch:3,Tactical:4});
	llc.MATCH_TYPE_Free = 0; llc.MATCH_TYPE_Survival = 1; llc.MATCH_TYPE_Campaign = 2; llc.MATCH_TYPE_Deathmatch = 3; llc.MATCH_TYPE_Tactical = 4;
	llc.SStageSetup = class SStageSetup { constructor(seed = 0n,players = 0,matchType = 0) { this.Seed = llc.u3_t(seed); this.Players = llc.u1_t(players); this.MatchType = llc.u0_t(matchType); this.Padding1 = 0; this.Padding4 = 0; } };
	llc.SStageTime = class SStageTime { constructor() { this.Started = 0n; this.Loaded = 0n; this.Played = 0; } };
	llc.SRelativeSpeed = class SRelativeSpeed {
		constructor() { this.Current = -50; this.Target = 20; this.Step = 20; this.AccelerationControl = 0; }
		ClampEpsilon(epsilon = .0001) { const diff = llc.f2_t(this.Target - this.Current); if (Math.abs(diff < epsilon ? 1 : 0)) this.Current = this.Target; return diff; }
		Update(seconds) {
			if (this.AccelerationControl !== 0) return this.Current = llc.f2_t(this.Current + llc.f2_t(seconds * this.Step * this.AccelerationControl));
			const slowdown = this.Current > this.Target;
			if (slowdown || this.Current < this.Target) { this.Current = llc.f2_t(this.Current + llc.f2_t(llc.f2_t(seconds * this.Step) * (slowdown ? -1 : 1))); this.ClampEpsilon(); }
			return this.Current;
		}
	};
	llc.SRelativeTime = class SRelativeTime {
		constructor() { this.Scale = 1; this.Step = llc.f2_t(-.35); this.Seconds = 0; }
		Update(realSeconds,fasting) {
			fasting = llc.f2_t(fasting);
			if (this.Step < 0) { this.Scale = llc.f2_t(this.Scale + llc.f2_t(realSeconds * this.Step)); if (this.Scale < .1) this.Step = fasting; }
			else if (this.Scale < .999999) { this.Scale = llc.f2_t(this.Scale + llc.f2_t(realSeconds * this.Step)); if (this.Scale > 1) this.Scale = 1; }
			this.Seconds += realSeconds * this.Scale; return realSeconds * this.Scale;
		}
	};
	llc.SStageState = class SStageState { constructor() { this.Constants = new llc.SStageSetup(); this.Time = new llc.SStageTime(); this.SimulatedTime = new llc.SRelativeTime(); this.BackgroundSpeed = new llc.SRelativeSpeed(); } };
	llc.SIZE_SSTAGESETUP = 16; llc.SIZE_SRELATIVESPEED = 16; llc.SIZE_SRELATIVETIME = 16; llc.SIZE_SSTAGESTATE = 72;
})(globalThis.llc || (globalThis.llc = {}));
