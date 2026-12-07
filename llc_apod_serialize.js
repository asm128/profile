(function (llc) {
	"use strict";
	llc.savePacked = function savePacked(output, packedInput) {
		const offset = output.length, bytes = packedInput.cu8(); output.length = offset + packedInput.ValueWidth();
		for (let iByte = 0; iByte < bytes.length; ++iByte) output[offset + iByte] = bytes[iByte];
		return packedInput.ValueWidth();
	};
	llc.saveView = function saveView(output, viewToSerialize) {
		const input = viewToSerialize instanceof llc.view ? viewToSerialize : new llc.view(viewToSerialize);
		const counterValue = new llc.packed_uint(input.size());
		if (llc.savePacked(output, counterValue) < 0) return -1;
		const bytes = input.cu8();
		if (bytes.for_each(function (value) { output.push(value); return 0; }) < 0) return -1;
		return counterValue.ValueWidth() + input.byte_count();
	};
	llc.savePOD = function savePOD(output, input) {
		const bytes = new llc.view(new Uint8Array(input.buffer, input.byteOffset, input.byteLength));
		if (bytes.for_each(function (value) { output.push(value); return 0; }) < 0) return -1;
		return input.byteLength;
	};
	llc.saveUInt = function saveUInt(output, input) { return llc.savePacked(output, new llc.packed_uint(input[0], input.BYTES_PER_ELEMENT)); };
})(globalThis.llc || (globalThis.llc = {}));
