(function (llc) {
	"use strict";

	llc.fileToMemory = function fileToMemory(fileName, fileInMemory, maxSize, offset) {
		if (typeof fileName !== "string" || !Array.isArray(fileInMemory)) return -1;
		maxSize = maxSize === undefined ? 0xffffffff : llc.u2_t(maxSize);
		offset = offset === undefined ? 0 : Number(offset);
		if (!Number.isSafeInteger(offset) || offset < 0) return -1;
		const resource = Array.from(document.querySelectorAll("script[data-llc-file]")).find(function (entry) { return new URL(entry.dataset.llcFile, document.baseURI).href === new URL(fileName, llc.FileBaseURI || document.baseURI).href; });
		if (!resource) return -1;
		if (!resource.LLCBytes) resource.LLCBytes = Uint8Array.from(atob(resource.textContent), function (value) { return value.charCodeAt(0); });
		const source = resource.LLCBytes;
		if (offset >= source.length) return -1;
		const maxRead = Math.min(maxSize, source.length - offset);
		fileInMemory.length = maxRead;
		for (let iByte = 0; iByte < maxRead; ++iByte) fileInMemory[iByte] = source[offset + iByte];
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
