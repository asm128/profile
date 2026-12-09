(function (llc,ghg) {
	"use strict";
	const MAX_SLICE_TRIANGLES = 32;
	ghg.decoExplosionAdd = function decoExplosionAdd(explosions,indexMesh,indexImage,triangleCount,collisionPoint,debrisSpeed) {
		triangleCount = llc.u2_t(triangleCount);
		const explosion = new ghg.SExplosion(); explosion.IndexMesh = llc.s2_t(indexMesh); explosion.IndexImage = llc.s2_t(indexImage);
		for (let iTriangle = 0; iTriangle < triangleCount;) {
			const sliceTriangleCount = llc.min(llc.u2_t(llc.noise1DBase(llc.u2_t(Math.imul(explosions.length,triangleCount) + iTriangle + 1)) % BigInt(MAX_SLICE_TRIANGLES)),llc.u2_t(triangleCount - iTriangle));
			explosion.Slices.push_back(new llc.range(iTriangle,sliceTriangleCount,llc.u1_t)); iTriangle = llc.u2_t(iTriangle + sliceTriangleCount);
			const direction = new llc.n3(0,1,0,llc.f2_t); direction.RotateX(llc.rand() * (llc.math_2pi / 32767)); direction.RotateY(llc.rand() * (llc.math_2pi / 32767)); direction.RotateZ(llc.rand() * (llc.math_2pi / 32767)); direction.Normalize();
			explosion.Particles.Create(collisionPoint,direction,llc.f2_t(debrisSpeed));
		}
		for (let iExplosion = 0; iExplosion < explosions.length; ++iExplosion) if (explosions[iExplosion].Slices.length === 0) { explosions[iExplosion] = explosion; return iExplosion; }
		return explosions.push(explosion) - 1;
	};
	ghg.decoUpdate = function decoUpdate(decoState,secondsLastFrame,relativeSpeed,screenMetrics) {
		decoState.Stars.Update(screenMetrics,llc.f2_t(secondsLastFrame)); decoState.ScoreParticles.Update(llc.f2_t(secondsLastFrame)); decoState.Debris.Update(llc.f2_t(secondsLastFrame));
		const randDebris = llc.rand(); decoState.Debris.Create(new llc.n3(200,(randDebris % 2 ? -1 : 1) * (randDebris % 400),(randDebris % 3 ? -1 : 1) * (randDebris % 400),llc.f2_t),new llc.n3(-1,0,0,llc.f2_t),400,2);
		for (let iParticle = 0; iParticle < decoState.Debris.Particles.Position.length; ++iParticle) { const position = decoState.Debris.Particles.Position[iParticle]; position.x = llc.f2_t(position.x - llc.f2_t(relativeSpeed * secondsLastFrame)); }
		for (let iExplosion = 0; iExplosion < decoState.Explosions.length; ++iExplosion) {
			const explosion = decoState.Explosions[iExplosion]; explosion.Update(llc.f2_t(secondsLastFrame));
			for (let iParticle = 0; iParticle < explosion.Particles.Position.length; ++iParticle) { const position = explosion.Particles.Position[iParticle]; position.x = llc.f2_t(position.x - llc.f2_t(relativeSpeed * secondsLastFrame)); }
		}
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}),globalThis.ghg || (globalThis.ghg = {}));
