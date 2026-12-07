(function (llc) {
	"use strict";
	llc.loadPOD = function loadPOD(input, output) {
		if (input.byte_count() < output.byteLength) return -1;
		new Uint8Array(output.buffer, output.byteOffset, output.byteLength).set(input.begin().subarray(0, output.byteLength));
		if (input.slice(input, output.byteLength) < 0) return -1;
		return output.byteLength;
	};
	llc.loadPacked = function loadPacked(input, output, widthField = llc.uint_width_field_size(output.BYTES_PER_ELEMENT)) {
		if (input.size() === 0) return -1;
		const first = input.operatorIndex(0), tailWidth = first & ((1 << widthField) - 1), valueWidth = llc.u0_t(1 + tailWidth);
		const packedInput = new llc.packed_uint(0, output.BYTES_PER_ELEMENT, widthField);
		packedInput.TailWidth = tailWidth; packedInput.Multiplier = first >> widthField;
		if (valueWidth > input.size()) return -1;
		for (let iByte = 0; iByte < tailWidth; ++iByte) packedInput.Tail |= BigInt(input.operatorIndex(iByte + 1)) << BigInt(iByte * 8);
		if (input.slice(input, valueWidth) < 0) return -1;
		output[0] = packedInput.Value();
		return valueWidth;
	};
	llc.loadUInt = function loadUInt(input, output) { return llc.loadPacked(input, output); };
	llc.viewRead = function viewRead(headerToRead, input) {
		if (input.size() === 0) return -1;
		const byteInput = input.cu8(), count = new Uint32Array(1);
		const counterWidth = llc.loadPacked(byteInput, count);
		if (counterWidth < 0) return -1;
		const elementCount = count[0];
		if (elementCount > byteInput.size()) return -1;
		const dataSize = elementCount;
		if (dataSize > byteInput.size()) return -1;
		headerToRead.Data = elementCount ? byteInput.begin() : null; headerToRead.Offset = 0; headerToRead.Count = elementCount;
		return counterWidth + dataSize;
	};
	llc.loadView = function loadView(input, output) {
		const bytesRead = llc.viewRead(output, input);
		if (bytesRead < 0) return -1;
		if (input.slice(input, bytesRead) < 0) return -1;
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
