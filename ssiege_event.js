(function (llc, ssg) {
	"use strict";
	ssg.SSG_EVENT = Object.freeze({WORLD_EVENT:0, WORLD_ADMIN:1, ACTION_CHAR:2, ACT_WHEELED:3, ACT_AIRSHIP:4, ACT_SAILING:5, ACT_ENGINES:6, CLIENT_ASKS:7, WORLD_SETUP:8, WORLD_VALUE:9});
	ssg.SSG_EVENT_WORLD_EVENT = 0;
	ssg.SSG_EVENT_WORLD_ADMIN = 1;
	ssg.SSG_EVENT_ACTION_CHAR = 2;
	ssg.SSG_EVENT_ACT_WHEELED = 3;
	ssg.SSG_EVENT_ACT_AIRSHIP = 4;
	ssg.SSG_EVENT_ACT_SAILING = 5;
	ssg.SSG_EVENT_ACT_ENGINES = 6;
	ssg.SSG_EVENT_CLIENT_ASKS = 7;
	ssg.SSG_EVENT_WORLD_SETUP = 8;
	ssg.SSG_EVENT_WORLD_VALUE = 9;
	ssg.EventSSiege = llc.SEvent;
	ssg.EViewSSiege = llc.SEventView;
	ssg.eventExtractAndHandle = function eventExtractAndHandle(parentEvent, handleChild) { return llc.eventExtractAndHandle(parentEvent, handleChild); };
})(globalThis.llc || (globalThis.llc = {}), globalThis.ssg || (globalThis.ssg = {}));
