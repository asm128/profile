(function (llc) {
	"use strict";
	llc.NOISE_SEED = 16381n;
	llc.noise1DBu2 = function noise1DBu2(x,seed = llc.NOISE_SEED) { x = llc.u2_t(x); seed = llc.u2_t(seed); return llc.u2_t(Math.imul(x,llc.u2_t(Math.imul(Math.imul(x,x),seed) + 715827883)) + 1500450271); };
	llc.noise1DBu3 = function noise1DBu3(x,seed = llc.NOISE_SEED) { x = llc.u3_t(x); seed = llc.u3_t(seed); return llc.u3_t(x * (x * x * seed + 715827883n) + 10657331232548839n); };
	llc.noise1DBase32 = function noise1DBase32(x,seed = llc.NOISE_SEED) { x = llc.u2_t(x); return llc.noise1DBu2(llc.u2_t((x << 13) ^ x),seed); };
	llc.noise1DBase = function noise1DBase(x,seed = llc.NOISE_SEED) { x = llc.u3_t(x); return llc.noise1DBu3(llc.u3_t((x << 13n) ^ x),seed); };
	llc.noise1D = function noise1D(x,seed = llc.NOISE_SEED) { return 1.0 - Number(llc.noise1DBase(x,seed) & 0x7fffffffffffffffn) / 4611686018427387904.0; };
	llc.noiseNormal1D = function noiseNormal1D(x,seed = llc.NOISE_SEED) { return llc.noise1D(x,seed) * .5 + .5; };
	llc.noise2D = function noise2D(x,y,width,seed = llc.NOISE_SEED) { return llc.noise1D(llc.u2_t(llc.u2_t(x) + Math.imul(llc.u2_t(y),llc.u2_t(width))),seed); };
	llc.noiseNormal2D = function noiseNormal2D(x,y,width,seed = llc.NOISE_SEED) { return llc.noiseNormal1D(llc.u2_t(llc.u2_t(x) + Math.imul(llc.u2_t(y),llc.u2_t(width))),seed); };
	llc.noise3D = function noise3D(x,y,z,width,height,seed = llc.NOISE_SEED) { return llc.noise1D(llc.u2_t(llc.u2_t(x) + Math.imul(llc.u2_t(y),llc.u2_t(width)) + Math.imul(Math.imul(llc.u2_t(z),llc.u2_t(height)),llc.u2_t(width))),seed); };
	llc.noiseNormal3D = function noiseNormal3D(x,y,z,width,height,seed = llc.NOISE_SEED) { return llc.noiseNormal1D(llc.u2_t(llc.u2_t(x) + Math.imul(llc.u2_t(y),llc.u2_t(width)) + Math.imul(Math.imul(llc.u2_t(z),llc.u2_t(height)),llc.u2_t(width))),seed); };
	llc.SPRNG = class SPRNG {
		constructor(seed = llc.NOISE_SEED) { this.Seed = llc.u3_t(seed); this.Position = 0n; this.Value = 0n; }
		Next() {
			this.Position = llc.u3_t(this.Position + 1n);
			let next = llc.u3_t(this.Seed + this.Position * 0x9e3779b97f4a7c15n);
			next = llc.u3_t((next ^ (next >> 30n)) * 0xbf58476d1ce4e5b9n);
			next = llc.u3_t((next ^ (next >> 27n)) * 0x94d049bb133111ebn);
			return this.Value = llc.u3_t(next ^ (next >> 31n));
		}
		Reset(seed = this.Seed) { this.Seed = llc.u3_t(seed); this.Position = 0n; this.Value = 0n; }
	};
})(globalThis.llc || (globalThis.llc = {}));
