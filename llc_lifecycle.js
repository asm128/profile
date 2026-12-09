(function (llc) {
	"use strict";

	llc.LIFECYCLE_STATE = Object.freeze({IDLE: 0, READY: 1, BUSY: 2, PAUSED: 3, FINISHED: 4, FAILED: 5});
	llc.LIFECYCLE_COMMAND = Object.freeze({CREATE: 0, DESTROY: 1, LAUNCH: 2, STOP: 3, PAUSE: 4, RESUME: 5, UPDATE: 6});
})(globalThis.llc || (globalThis.llc = {}));
