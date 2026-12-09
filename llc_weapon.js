(function (llc) {
	"use strict";
	llc.WEAPON_LOAD = Object.freeze({None:0, Arrow:0x1, Bullet:0x2, Grenade:0x4, Rocket:0x8, Ray:0x10, Dart:0x20, Flame:0x40, Fluid:0x80, Shot:0x100, Knife:0x200, Rock:0x400, Shrapnel:0x800, Boomerang:0x1000, Lightning:0x2000, Hook:0x4000, Wave:0x8000, Missile:0x10000, Blast:0x20000, Cannonball:0x40000, Flare:0x80000, Singularity:0x100000, Temporized:0x10000000, Detonable:0x20000000});
	llc.WEAPON_LOAD_None = 0;
	llc.WEAPON_LOAD_Arrow = 0x1;
	llc.WEAPON_LOAD_Bullet = 0x2;
	llc.WEAPON_LOAD_Grenade = 0x4;
	llc.WEAPON_LOAD_Rocket = 0x8;
	llc.WEAPON_LOAD_Ray = 0x10;
	llc.WEAPON_LOAD_Dart = 0x20;
	llc.WEAPON_LOAD_Flame = 0x40;
	llc.WEAPON_LOAD_Fluid = 0x80;
	llc.WEAPON_LOAD_Shot = 0x100;
	llc.WEAPON_LOAD_Knife = 0x200;
	llc.WEAPON_LOAD_Rock = 0x400;
	llc.WEAPON_LOAD_Shrapnel = 0x800;
	llc.WEAPON_LOAD_Boomerang = 0x1000;
	llc.WEAPON_LOAD_Lightning = 0x2000;
	llc.WEAPON_LOAD_Hook = 0x4000;
	llc.WEAPON_LOAD_Wave = 0x8000;
	llc.WEAPON_LOAD_Missile = 0x10000;
	llc.WEAPON_LOAD_Blast = 0x20000;
	llc.WEAPON_LOAD_Cannonball = 0x40000;
	llc.WEAPON_LOAD_Flare = 0x80000;
	llc.WEAPON_LOAD_Singularity = 0x100000;
	llc.WEAPON_LOAD_Temporized = 0x10000000;
	llc.WEAPON_LOAD_Detonable = 0x20000000;
	llc.WEAPON_ACTION = Object.freeze({Shoot:0x0, Cooldown:0x1, Target:0x2});
	llc.WEAPON_ACTION_Shoot = 0x0;
	llc.WEAPON_ACTION_Cooldown = 0x1;
	llc.WEAPON_ACTION_Target = 0x2;
	llc.DAMAGE_TYPE = Object.freeze({Pierce:0x0, Impact:0x1, Wave:0x2, Burn:0x4, Shock:0x8, Magnetic:0x10, Radiation:0x20, Poison:0x40, Plasma:0x80, Light:0x100, Sound:0x200, EMP:0x400, Gravity:0x800});
	llc.DAMAGE_TYPE_Pierce = 0x0;
	llc.DAMAGE_TYPE_Impact = 0x1;
	llc.DAMAGE_TYPE_Wave = 0x2;
	llc.DAMAGE_TYPE_Burn = 0x4;
	llc.DAMAGE_TYPE_Shock = 0x8;
	llc.DAMAGE_TYPE_Magnetic = 0x10;
	llc.DAMAGE_TYPE_Radiation = 0x20;
	llc.DAMAGE_TYPE_Poison = 0x40;
	llc.DAMAGE_TYPE_Plasma = 0x80;
	llc.DAMAGE_TYPE_Light = 0x100;
	llc.DAMAGE_TYPE_Sound = 0x200;
	llc.DAMAGE_TYPE_EMP = 0x400;
	llc.DAMAGE_TYPE_Gravity = 0x800;
	llc.WEAPON_TYPE = Object.freeze({Gun:0, Cannon:1, Rocket:2, Missile:3, Torpedo:4, Shotgun:5, Battery:6, Mothership:7, Shield:8});
	llc.WEAPON_TYPE_Gun = 0;
	llc.WEAPON_TYPE_Cannon = 1;
	llc.WEAPON_TYPE_Rocket = 2;
	llc.WEAPON_TYPE_Missile = 3;
	llc.WEAPON_TYPE_Torpedo = 4;
	llc.WEAPON_TYPE_Shotgun = 5;
	llc.WEAPON_TYPE_Battery = 6;
	llc.WEAPON_TYPE_Mothership = 7;
	llc.WEAPON_TYPE_Shield = 8;
	llc.SShots = class SShots {
		constructor() { this.DistanceToTargets = new llc.array_pod(); this.Lifetime = new llc.array_pod(); this.Brightness = new llc.array_pod(); this.PositionDraw = new llc.array_pod(); this.PositionPrev = new llc.array_pod(); this.Particles = new llc.SParticles3(); }
		Remove(iShot) {
			this.Particles.Remove(iShot); this.DistanceToTargets.remove_unordered(iShot); this.Lifetime.remove_unordered(iShot); this.Brightness.remove_unordered(iShot); this.PositionPrev.remove_unordered(iShot); return this.PositionDraw.remove_unordered(iShot);
		}
		SpawnForced(position,direction,speed,brightness,lifetime) {
			this.PositionDraw.push_back(new llc.n3(position.x,position.y,position.z,llc.f2_t)); this.PositionPrev.push_back(new llc.n3(position.x,position.y,position.z,llc.f2_t));
			this.Brightness.push_back(llc.f2_t(brightness)); this.Lifetime.push_back(llc.f2_t(lifetime));
			const targets = new llc.array_pod(); targets.push_back(new llc.n3(direction.x,direction.y,direction.z,llc.f2_t)); this.DistanceToTargets.push_back(targets);
			return this.Particles.Create(position,direction,speed);
		}
		SpawnForcedDirected(stabilityFactor,position,direction,speed,brightness,lifetime) {
			const randUnit = llc.math_2pi / 32767, finalDirection = new llc.n3(0,1,0,llc.f2_t);
			finalDirection.RotateX(llc.rand() * randUnit); finalDirection.RotateY(llc.rand() * randUnit); finalDirection.Normalize();
			return this.SpawnForced(position,llc.interpolate_linear(finalDirection,direction,stabilityFactor),speed,brightness,lifetime);
		}
		Update(secondsLastFrame) {
			secondsLastFrame = llc.f2_t(secondsLastFrame);
			for (let iShot = 0; iShot < this.Particles.Position.length; ++iShot) { const position = this.Particles.Position[iShot]; this.PositionPrev[iShot] = new llc.n3(position.x,position.y,position.z,llc.f2_t); }
			this.Particles.IntegrateSpeed(secondsLastFrame);
			for (let iShot = 0; iShot < this.Particles.Position.length; ++iShot) {
				this.Lifetime[iShot] = llc.f2_t(this.Lifetime[iShot] - secondsLastFrame);
				if (this.Lifetime[iShot] <= 0) this.Remove(iShot--);
			}
			return 0;
		}
	};
	llc.SWeaponTrigger = class SWeaponTrigger {
		constructor() { this.Delay = new llc.gaugemax(0,0,llc.f2_t); this.Overheat = new llc.gaugemax(0,0,llc.f2_t); this.OverheatPerShot = 0; this.CoolingDown = false; }
		Busy() { return this.CoolingDown ? llc.max(llc.f2_t(this.Delay.Limit - this.Delay.Value),this.Overheat.Value) : this.Delay.Value < this.Delay.Limit ? llc.f2_t(this.Delay.Limit - this.Delay.Value) : 0; }
		Pull() {
			const busy = this.Busy(); if (busy !== 0) return busy;
			this.Delay.Value = 0; this.Overheat.Value = llc.f2_t(this.Overheat.Value + this.OverheatPerShot);
			if (this.Overheat.Value >= this.Overheat.Limit) this.CoolingDown = true;
			return 0;
		}
		Update(seconds) {
			this.Delay.Value = llc.f2_t(this.Delay.Value + llc.f2_t(seconds));
			if (this.Overheat.Value <= 0 && this.CoolingDown) { this.Overheat.Value = 0; this.CoolingDown = false; }
			else this.Overheat.Value = llc.f2_t(this.Overheat.Value - llc.f2_t(seconds));
			return this.Busy();
		}
	};
	llc.SWeaponShot = class SWeaponShot {
		constructor() { this.Type = 0; this.DamageType = 0; this.ParticleCount = 1; this.Damage = 1; this.Stability = 1; this.Lifetime = .5; this.Speed = 0; }
	};
	llc.SWeapon = class SWeapon {
		constructor() { this.Type = 0; this.Trigger = new llc.SWeaponTrigger(); this.Shot = new llc.SWeaponShot(); }
		Shoot(shots,position,direction,brightness) {
			if (this.Trigger.Pull() !== 0) return 0;
			if (this.Shot.ParticleCount === 0) return shots.SpawnForcedDirected(this.Shot.Stability,position,direction,this.Shot.Speed,brightness,this.Shot.Lifetime);
			const indexFirst = shots.SpawnForcedDirected(this.Shot.Stability,position,direction,this.Shot.Speed,brightness,this.Shot.Lifetime), stop = llc.u2_t(this.Shot.ParticleCount - 1);
			for (let iDebris = 0; iDebris < stop; ++iDebris) shots.SpawnForcedDirected(this.Shot.Stability,position,direction,this.Shot.Speed,brightness,this.Shot.Lifetime);
			return indexFirst;
		}
	};
	llc.SWeaponScore = class SWeaponScore {
		constructor() { this.ImpactTime=0n; this.BulletsHit=0n; this.BulletsUsed=0n; this.BulletsLoaded=0n; this.ShotsUsed=0n; this.ShotsLoaded=0n; this.ReloadCount=0n; this.ReloadTime=0n; this.OverheatCount=0n; this.OverheatTime=0n; }
	};
	llc.SWeaponManager = class SWeaponManager {
		constructor() { this.Weapons = new llc.array_pod(); this.Shots = new llc.array_pod(); this.WeaponTargets = new llc.array_pod(); }
		Clear() { this.Weapons.clear(); this.Shots.clear(); this.WeaponTargets.clear(); return 0; }
	};
})(globalThis.llc || (globalThis.llc = {}));
