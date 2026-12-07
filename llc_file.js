(function (llc) {
	"use strict";

	llc.fileToMemory = function fileToMemory(fileName, fileInMemory, maxSize, offset) {
		if (typeof fileName !== "string" || !Array.isArray(fileInMemory)) return -1;
		maxSize = maxSize === undefined ? 0xffffffff : llc.u2_t(maxSize);
		offset = offset === undefined ? 0 : Number(offset);
		if (!Number.isSafeInteger(offset) || offset < 0) return -1;
		const request = new XMLHttpRequest();
		try {
			request.open("GET", fileName, false);
			request.overrideMimeType("text/plain; charset=x-user-defined");
			request.send(null);
		}
		catch (error) { return -1; }
		if (request.status !== 0 && (request.status < 200 || request.status >= 300)) return -1;
		const source = request.responseText;
		if (offset >= source.length) return -1;
		const maxRead = Math.min(maxSize, source.length - offset);
		fileInMemory.length = maxRead;
		for (let iByte = 0; iByte < maxRead; ++iByte) fileInMemory[iByte] = source.charCodeAt(offset + iByte) & 0xff;
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
