(function (llc, ssg) {
	"use strict";
	ssg.handleACTION_CHAR = function handleACTION_CHAR(world, gameEvent, outputEvents) {
		ssg.printArgsEvent(new ssg.SArgsEvent(gameEvent.Data));
		switch (gameEvent.Type) {
		case ssg.ACTION_CHAR_Walk: case ssg.ACTION_CHAR_Turn: case ssg.ACTION_CHAR_Rush: case ssg.ACTION_CHAR_Hide:
		case ssg.ACTION_CHAR_Dash: case ssg.ACTION_CHAR_Jump: case ssg.ACTION_CHAR_Duck: case ssg.ACTION_CHAR_Warp:
		case ssg.ACTION_CHAR_Pick: case ssg.ACTION_CHAR_Grab: case ssg.ACTION_CHAR_Wear: case ssg.ACTION_CHAR_Use:
		case ssg.ACTION_CHAR_Spawn: case ssg.ACTION_CHAR_Shoot: case ssg.ACTION_CHAR_Throw: case ssg.ACTION_CHAR_Sleep:
			console.warn("Implement for ACTION_CHAR", gameEvent.Type); break;
		default: console.warn("Unhandled ACTION_CHAR", gameEvent.Type); break;
		}
		return 0;
	};
	ssg.handleWORLD_ADMIN = function handleWORLD_ADMIN(world, gameEvent, outputEvents) {
		ssg.printArgsEvent(new ssg.SArgsEvent(gameEvent.Data));
		switch (gameEvent.Type) {
		case ssg.WORLD_ADMIN_Create: case ssg.WORLD_ADMIN_Rename: case ssg.WORLD_ADMIN_Delete: case ssg.WORLD_ADMIN_Locate:
		case ssg.WORLD_ADMIN_Rotate: case ssg.WORLD_ADMIN_Resize: case ssg.WORLD_ADMIN_Reskin: case ssg.WORLD_ADMIN_Relocate:
		case ssg.WORLD_ADMIN_Generate: case ssg.WORLD_ADMIN_Reset: console.warn("Implement for WORLD_ADMIN", gameEvent.Type); break;
		case ssg.WORLD_ADMIN_Initialize: if (ssg.ssiegeGameSetup(world) < 0) return -1; break;
		default: console.warn("Unhandled WORLD_ADMIN", gameEvent.Type); break;
		}
		return 0;
	};
	ssg.handleWORLD_EVENT = function handleWORLD_EVENT(world, gameEvent, outputEvents) {
		ssg.printArgsEvent(new ssg.SArgsEvent(gameEvent.Data));
		switch (gameEvent.Type) {
		case ssg.WORLD_EVENT_Tick: break;
		case ssg.WORLD_EVENT_Rain: case ssg.WORLD_EVENT_Thunderstorm: case ssg.WORLD_EVENT_Earthquake: case ssg.WORLD_EVENT_Tornado:
		case ssg.WORLD_EVENT_Wave: case ssg.WORLD_EVENT_Lightning: case ssg.WORLD_EVENT_Wildfire: case ssg.WORLD_EVENT_Flood:
			console.warn("Implement for WORLD_EVENT", gameEvent.Type); break;
		default: console.warn("Unhandled WORLD_EVENT", gameEvent.Type); break;
		}
		return 0;
	};
	ssg.handleCLIENT_ASKS = function handleCLIENT_ASKS(world, gameEvent, outputEvents) {
		switch (gameEvent.Type) {
		case ssg.CLIENT_ASKS_Join: case ssg.CLIENT_ASKS_Quit: console.warn("Implement for CLIENT_ASKS", gameEvent.Type); break;
		default: console.warn("Unhandled CLIENT_ASKS", gameEvent.Type); break;
		}
		return 0;
	};
	ssg.handleWORLD_SETUP = function handleWORLD_SETUP(world, gameEvent, outputEvents) {
		switch (gameEvent.Type) {
		case ssg.WORLD_SETUP_Seed: case ssg.WORLD_SETUP_MaxPlayers: case ssg.WORLD_SETUP_BlockSize: console.warn("Implement for WORLD_SETUP", gameEvent.Type); break;
		default: console.warn("Unhandled WORLD_SETUP", gameEvent.Type); break;
		}
		return 0;
	};
	ssg.handleWORLD_VALUE = function handleWORLD_VALUE(world, gameEvent, outputEvents) {
		switch (gameEvent.Type) {
		case ssg.WORLD_VALUE_TimeCreated: case ssg.WORLD_VALUE_TimeOffset: case ssg.WORLD_VALUE_DaylightOffsetMinutes:
		case ssg.WORLD_VALUE_DaylightRatioExtra: case ssg.WORLD_VALUE_TimeLastSaved: case ssg.WORLD_VALUE_WorldSize: case ssg.WORLD_VALUE_TimeScale:
			console.warn("Implement for WORLD_VALUE", gameEvent.Type); break;
		default: console.warn("Unhandled WORLD_VALUE", gameEvent.Type); break;
		}
		return 0;
	};
	ssg.handleACT_SAILING = function handleACT_SAILING(world, gameEvent, outputEvents) { return 0; };
	ssg.handleACT_ENGINES = function handleACT_ENGINES(world, gameEvent, outputEvents) { return 0; };
	ssg.handleACT_AIRSHIP = function handleACT_AIRSHIP(world, gameEvent, outputEvents) { return 0; };
	ssg.handleACT_WHEELED = function handleACT_WHEELED(world, gameEvent, outputEvents) { return 0; };
})(globalThis.llc || (globalThis.llc = {}), globalThis.ssg || (globalThis.ssg = {}));
