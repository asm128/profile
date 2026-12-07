(function (ghg,llc) {
	"use strict";
	ghg.MAX_PLAYERS = 4; ghg.MAX_ORBITER_COUNT = 6;
	ghg.PLAYER_COLORS = [0xff00ff00,llc.PURPLE.ToBGRA().ToUInt32(),0xff0000ff,0xffffff00,0xffff00ff,0xff00ffff,0xffff0000,0,0,0,0,0,0,0,0,0];
	ghg.PLAY_TYPE = Object.freeze({FreeRoam:0,Campaign:1,Deathmatch:2,CTF:3,Speedrun:4,Ambush:5,Circuit:6,Defense:7,Capture:8,Assassination:9,Worldscape:10,Skyscape:11,Seascape:12,Orbitscape:13,Systemscape:14,Tactical:15,Interception:16,Excavation:17,Rescue:18,Sabotage:19,Spy:20,Extermination:21,Assault:22,Duel:23,Hive:24,Disruption:25,Survival:26,Escort:27});
	ghg.PLAY_MODE = Object.freeze({Arcade:0,VR:1}); ghg.PLAY_MODE_Arcade = 0; ghg.PLAY_MODE_VR = 1;
	ghg.SPlayState = class SPlayState {
		static Slowing = llc.f2_t(-.35); static Fasting = llc.f2_t(.45);
		constructor() { this.PlaySetup = new llc.SGameSetup(2); this.PlayMode = ghg.PLAY_MODE_VR; this.TimeStage = 0; this.TimeRealStage = 0; this.GlobalState = new llc.SGameState(); this.Constants = new llc.SStageSetup(1n,1); this.BackgroundSpeed = new llc.SRelativeSpeed(); this.SimulatedTime = new llc.SRelativeTime(); }
	};
	ghg.SShipController = class SShipController { constructor() { this.Forward = 0; this.Back = 0; this.Left = 0; this.Right = 0; this.Turbo = 0; } };
	ghg.SShipPilot = class SShipPilot extends llc.SPlayer {};
	ghg.SGalaxyHell = class SGalaxyHell {
		constructor() { this.ShipState = new ghg.SShipManager(); this.DecoState = new ghg.SDecoState(); this.PlayState = new ghg.SPlayState(); this.CustomTimeScale = 1; this.Pilots = new llc.array_pod(); this.ShipControllers = new llc.array_pod(); this.DrawCache = new ghg.SGalaxyHellDrawCache(); }
		PilotCreate(shipPilot) { const pilot = Object.assign(new ghg.SShipPilot(),shipPilot); const result = this.Pilots.push_back(pilot); if (result < 0) return result; return this.ShipControllers.push_back(new ghg.SShipController()); }
		PilotsReset() {
			while (this.Pilots.length < this.PlayState.Constants.Players) { const pilot = new ghg.SShipPilot(); pilot.Name = "Player " + (this.Pilots.length + 1); pilot.Color = ghg.PLAYER_COLORS[this.Pilots.length % ghg.PLAYER_COLORS.length]; const result = this.Pilots.push_back(pilot); if (result < 0) return result; }
			return this.ShipControllers.resize(this.PlayState.Constants.Players,new ghg.SShipController());
		}
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
