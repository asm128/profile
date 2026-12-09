(function (llc,ghg) {
	"use strict";
	ghg.SStars = class SStars {
		constructor() { this.Position = []; this.Speed = []; this.Brightness = []; }
		Reset(targetSize,starCount = 128) {
			starCount = llc.u1_t(starCount);
			if (targetSize.y === 0 || targetSize.x === 0) return 0;
			this.Speed.length = starCount; this.Brightness.length = starCount; this.Position.length = starCount;
			for (let iStar = 0; iStar < this.Brightness.length; ++iStar) {
				this.Speed[iStar] = llc.f2_t(16 + llc.rand() % 64); this.Brightness[iStar] = llc.f2_t(1.0 / 32767 * llc.rand());
				const position = this.Position[iStar] || new llc.n2(0,0,llc.f2_t);
				position.y = llc.f2_t(llc.rand() % targetSize.y); position.x = llc.f2_t(llc.rand() % targetSize.x); this.Position[iStar] = position;
			}
			return 0;
		}
		Update(targetSize,secondsLastFrame) {
			secondsLastFrame = llc.f2_t(secondsLastFrame); const randUnit = 1.0 / 32767;
			for (let iStar = 0; iStar < this.Brightness.length; ++iStar) {
				const position = this.Position[iStar]; position.y = llc.f2_t(position.y + llc.f2_t(this.Speed[iStar] * secondsLastFrame)); this.Brightness[iStar] = llc.f2_t(randUnit * llc.rand());
				if (position.y >= targetSize.y) { this.Speed[iStar] = llc.f2_t(llc.f2_t(16 + llc.rand() % 64) * llc.f2_t(.1)); position.y = 0; }
				if (position.x >= targetSize.x) { this.Speed[iStar] = llc.f2_t(llc.f2_t(16 + llc.rand() % 64) * llc.f2_t(.1)); position.y = 0; }
			}
			return 0;
		}
	};
	ghg.SDebris = class SDebris {
		constructor() { this.Brightness = new llc.array_pod(); this.Particles = new llc.SParticles3(); }
		Remove(index) { this.Brightness.remove_unordered(index); return this.Particles.Remove(index); }
		Create(position,direction,speed,brightness) { this.Particles.Create(position,direction,speed); return this.Brightness.push_back(llc.f2_t(brightness)); }
		SpawnSpherical(countDebris,position,speedDebris,brightness) {
			countDebris = llc.u2_t(countDebris); const randUnit = llc.math_2pi / 32767;
			for (let iDebris = 0; iDebris < countDebris; ++iDebris) { const direction = new llc.n3(0,1,0,llc.f2_t); direction.RotateX(llc.rand() * randUnit); direction.RotateY(llc.rand() * randUnit); direction.Normalize(); this.Create(position,direction,speedDebris,brightness); }
			return 0;
		}
		SpawnDirected(countDebris,noiseFactor,direction,position,speedDebris,brightness) {
			countDebris = llc.u2_t(countDebris); const randUnit = llc.math_2pi / 32767;
			for (let iDebris = 0; iDebris < countDebris; ++iDebris) { const finalDirection = new llc.n3(0,1,0,llc.f2_t); finalDirection.RotateX(llc.rand() * randUnit); finalDirection.RotateY(llc.rand() * randUnit); finalDirection.Normalize(); this.Create(position,llc.interpolate_linear(direction,finalDirection,noiseFactor),speedDebris,brightness); }
			return 0;
		}
		Update(secondsLastFrame) {
			secondsLastFrame = llc.f2_t(secondsLastFrame); this.Particles.IntegrateSpeed(secondsLastFrame);
			for (let iShot = 0; iShot < this.Particles.Position.length; ++iShot) {
				this.Brightness[iShot] = llc.f2_t(this.Brightness[iShot] - secondsLastFrame);
				if (this.Brightness[iShot] < 0) this.Remove(iShot);
				else this.Particles.Speed[iShot] = llc.f2_t(this.Particles.Speed[iShot] - llc.f2_t(secondsLastFrame * (this.Particles.Speed[iShot] < 0 ? (llc.rand() % 16) * 5 : llc.rand() % 16)));
			}
			return 0;
		}
	};
	ghg.STriColor = class STriColor { constructor(minimum = 0,middle = 0,maximum = 0) { this.Min = llc.u2_t(minimum); this.Mid = llc.u2_t(middle); this.Max = llc.u2_t(maximum); } };
	ghg.SScoreParticle = class SScoreParticle { constructor(score = 0,brightness = 0,indexColor = 0) { this.Score = llc.s2_t(score); this.Brightness = llc.f2_t(brightness); this.IndexColor = llc.u0_t(indexColor); } };
	ghg.SScoreParticles = class SScoreParticles {
		constructor() { this.Scores = new llc.array_pod(); this.Particles = new llc.SParticles3(); this.Palette = Array.from({length:256},function () { return new ghg.STriColor(); }); this.Palette[0] = new ghg.STriColor(0xff00ff00,0xffffee11,0xffff0000); }
		Remove(index) { this.Scores.remove_unordered(index); return this.Particles.Remove(index); }
		Create(position,direction,speed,score) { this.Particles.Create(position,direction.operatorAdd(direction.operatorMultiply(score.Score * .0001)),speed); return this.Scores.push_back(new ghg.SScoreParticle(score.Score,score.Brightness,score.IndexColor)); }
		Update(secondsLastFrame) {
			secondsLastFrame = llc.f2_t(secondsLastFrame); this.Particles.IntegrateSpeed(secondsLastFrame);
			for (let iShot = 0; iShot < this.Particles.Position.length; ++iShot) {
				const particle = this.Scores[iShot]; particle.Brightness = llc.f2_t(particle.Brightness - secondsLastFrame);
				if (particle.Brightness <= 0) this.Remove(iShot);
				else if (this.Particles.Speed[iShot] > 0) this.Particles.Speed[iShot] = llc.f2_t(this.Particles.Speed[iShot] - secondsLastFrame);
				else this.Remove(iShot);
			}
			return 0;
		}
	};
	ghg.SExplosion = class SExplosion {
		constructor() { this.IndexMesh = 0; this.IndexImage = 0; this.Slices = new llc.array_pod(); this.Particles = new llc.SParticles3(); }
		Remove(index) { this.Particles.Remove(index); return this.Slices.remove_unordered(index); }
		Update(secondsLastFrame) {
			secondsLastFrame = llc.f2_t(secondsLastFrame); this.Particles.IntegrateSpeed(secondsLastFrame);
			for (let iSlice = 0; iSlice < this.Particles.Speed.length; ++iSlice) {
				this.Particles.Speed[iSlice] = llc.f2_t(this.Particles.Speed[iSlice] - llc.f2_t(secondsLastFrame * (this.Particles.Speed[iSlice] < 0 ? (llc.rand() % 16) * 5 : llc.rand() % 16)));
				if (this.Particles.Speed[iSlice] < -30) this.Remove(iSlice--);
			}
			return 0;
		}
	};
	ghg.SDecoState = class SDecoState { constructor() { this.Stars = new ghg.SStars(); this.Debris = new ghg.SDebris(); this.ScoreParticles = new ghg.SScoreParticles(); this.Explosions = new llc.array_pod(); this.AnimationTime = 0; this.FontManager = new llc.SRasterFontManager(); } };
})(globalThis.llc || (globalThis.llc = {}),globalThis.ghg || (globalThis.ghg = {}));
