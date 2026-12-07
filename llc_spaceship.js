(function (llc) {
	"use strict";
	llc.SHIP_GEOMETRY = Object.freeze({Line:0,Triangle:1,Rectangle:2,Circle:3,Frame:4,Ring:5,Cube:6,Sphere:7,Cylinder:8,Engine:100,Gun:101,Wafer:102,Cannon:103,Shotgun:104,WaferShotgun:105,Cannonball:106,Rocket:107,Missile:108,Bullet:109,Shred:110,Nitro:111});
	llc.SHIP_PART_TYPE = Object.freeze({Cargo:0,Cannon:1,Wafer:2,Gun:3,ShotgunWafer:4,Shotgun:5,Coil:6,Shield:7,Silo:8,Tractor:9});
	llc.SHIP_ACTION = Object.freeze({Spawn:0,MoveLeft:1,MoveRight:2,MoveUp:3,MoveDown:4,RotateXUp:5,RotateXDown:6,RotateZFront:7,RotateZBack:8,RotateYLeft:9,RotateYRight:10,Turbo:11,Bomb:12,Lock:13,Unlock:14,Dash:15,Vanish:16,Explode:17,Hit:18});
	llc.SSpaceshipOrbiter = class SSpaceshipOrbiter { constructor() { this.Type = llc.SHIP_PART_TYPE.Cargo; this.Health = new llc.gaugemax(0,0,llc.s2_t); this.Weapon = 0xffffffff; this.ActiveAction = 0xffffffff; } };
	llc.SSpaceshipScore = class SSpaceshipScore { constructor() { this.Score = 0n; this.Hits = 0n; this.Shots = 0n; this.Bullets = 0n; this.DamageDone = 0n; this.DamageReceived = 0n; this.HitsSurvived = 0n; this.OrbitersLost = 0; this.KilledShips = 0; this.KilledOrbiters = 0; } };
	llc.SSpaceshipCore = class SSpaceshipCore { constructor() { this.Team = 0; this.Nitro = new llc.gaugemax(0,0,llc.f2_t); this.Health = 0; this.AvailableNitros = 0; this.TimePlayed = 0; } };
	llc.SSpaceshipManager = class SSpaceshipManager {
		constructor() { this.ShipScores = new llc.array_pod(); this.ShipCores = new llc.array_pod(); this.ShipParts = new llc.array_pod(); this.Orbiters = new llc.array_pod(); this.ShipOrbiterActionQueue = new llc.array_pod(); }
		Clear() { this.ShipScores.clear(); this.ShipCores.clear(); this.ShipParts.clear(); this.Orbiters.clear(); this.ShipOrbiterActionQueue.clear(); return 0; }
		GetShipHealth(iShipCore) {
			let totalHealth = 0;
			const shipCoreParts = this.ShipParts[iShipCore];
			for (let iShipCorePart = 0,countParts = shipCoreParts.length; iShipCorePart < countParts; ++iShipCorePart) totalHealth = llc.s2_t(totalHealth + this.Orbiters[shipCoreParts[iShipCorePart]].Health.Value);
			return totalHealth;
		}
		GetTeamHealth(teamId) {
			let totalHealth = 0;
			for (let iShipCore = 0,countShips = this.ShipCores.length; iShipCore < countShips; ++iShipCore) {
				if (this.ShipCores[iShipCore].Team !== teamId) continue;
				const shipCoreParts = this.ShipParts[iShipCore];
				for (let iShipCorePart = 0,countParts = shipCoreParts.length; iShipCorePart < countParts; ++iShipCorePart) totalHealth = llc.s2_t(totalHealth + this.Orbiters[shipCoreParts[iShipCorePart]].Health.Value);
			}
			return totalHealth;
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
