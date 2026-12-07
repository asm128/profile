(function (llc) {
	"use strict";
	llc.SParticles3 = class SParticles3 {
		constructor() { this.OldPosition = new llc.array_pod(); this.Position = new llc.array_pod(); this.Direction = new llc.array_pod(); this.Speed = new llc.array_pod(); }
		IntegrateSpeed(secondsLastFrame) {
			for (let iShot = 0; iShot < this.Position.length; ++iShot) this.Position[iShot].operatorAddAssign(this.Direction[iShot].operatorMultiply(this.Speed[iShot]).operatorMultiply(secondsLastFrame));
			return 0;
		}
		Remove(iParticle) { this.Position.remove_unordered(iParticle); this.Direction.remove_unordered(iParticle); return this.Speed.remove_unordered(iParticle); }
		Create(position, direction, speed) {
			this.Position.push_back(new llc.n3(position.x,position.y,position.z,llc.f2_t));
			this.Direction.push_back(new llc.n3(direction.x,direction.y,direction.z,llc.f2_t));
			return this.Speed.push_back(llc.f2_t(speed));
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
