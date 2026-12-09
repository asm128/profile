(function (llc, ssg) {
	"use strict";
	ssg.CLIENT_ASKS = Object.freeze({Join:0, Quit:1});
	ssg.CLIENT_ASKS_Join = 0;
	ssg.CLIENT_ASKS_Quit = 1;
	ssg.EventClient = llc.SEvent;
	ssg.EViewClient = llc.SEventView;
})(globalThis.llc || (globalThis.llc = {}), globalThis.ssg || (globalThis.ssg = {}));
