(function (llc) {
	"use strict";
	llc.timeCurrent = function timeCurrent() { return llc.s3_t(Math.trunc(Date.now() / 1000)); };
})(globalThis.llc || (globalThis.llc = {}));
