(function (llc) {
	"use strict";
	llc.PLAYER_MODE = Object.freeze({AI:0,Human:1});
	llc.PLAYER_MODE_AI = 0; llc.PLAYER_MODE_Human = 1;
	llc.NETWORK_MODE = Object.freeze({Offline:0,LAN:1,Online:2});
	llc.NETWORK_MODE_Offline = 0; llc.NETWORK_MODE_LAN = 1; llc.NETWORK_MODE_Online = 2;
	llc.SPlayerInventory = class SPlayerInventory {};
	llc.SPlayer = class SPlayer { constructor() { this.Name = "Player 1"; this.Color = 0xffff0000; this.Mode = llc.PLAYER_MODE_AI; } };
	llc.SGameSetup = class SGameSetup { constructor(offsetStage = 0,networkMode = llc.NETWORK_MODE_Offline) { this.OffsetStage = llc.u2_t(offsetStage); this.NetworkMode = llc.u0_t(networkMode); } };
	llc.SGameState = class SGameState { constructor() { this.Stage = 0; this.UserTime = new llc.SStageTime(); this.Paused = false; this.CameraSwitchDelay = 0; } };
	llc.SGame = class SGame { constructor() { this.Setup = new llc.SGameSetup(); this.State = new llc.SGameState(); this.Stages = new llc.array_pod(); } };
})(globalThis.llc || (globalThis.llc = {}));
