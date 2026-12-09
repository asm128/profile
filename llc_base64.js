(function (llc) {
	"use strict";

	llc.b64Symbols = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
	llc.b64SymbolsFS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

	llc.SBase64SymbolMap = class SBase64SymbolMap {
		constructor(symbols, pad) {
			this.Symbols = symbols === undefined ? "" : symbols;
			this.Pad = pad === undefined ? "=" : pad;
			this.Decode = new Uint8Array(256);
			this.Error = 0;
			this.ErrorIndex = 0;
		}
	};

	llc.base64SymbolMap = function base64SymbolMap(symbols, pad) {
		const result = new llc.SBase64SymbolMap(symbols, pad);
		result.Decode.fill(0xff);
		if (symbols.length !== 64) {
			result.Error = -1;
			return result;
		}
		for (let iSymbol = 0; iSymbol < symbols.length; ++iSymbol) {
			const symbol = symbols.charCodeAt(iSymbol) & 0xff;
			if (symbol === result.Pad.charCodeAt(0)) {
				result.Error = -2;
				result.ErrorIndex = iSymbol;
				return result;
			}
			if (result.Decode[symbol] !== 0xff) {
				result.Error = -3;
				result.ErrorIndex = iSymbol;
				return result;
			}
			result.Decode[symbol] = iSymbol;
		}
		result.Decode[result.Pad.charCodeAt(0) & 0xff] = 0;
		return result;
	};

	llc.B64_SYMBOL_MAP = llc.base64SymbolMap(llc.b64Symbols, "=");
	llc.B64_SYMBOL_MAP_FS = llc.base64SymbolMap(llc.b64SymbolsFS, "=");

	const base64SymbolMapValidate = function base64SymbolMapValidate(symbolMap) {
		return symbolMap.Error === 0 ? 0 : -1;
	};

	const base64EncodeTriplet = function base64EncodeTriplet(base64Symbols, inputTriplet, outBase64, offsetOutput) {
		for (let iSingleIn = 0; iSingleIn < 3; ++iSingleIn)
			llc.reverse_bits(new llc.view_bit(inputTriplet.subarray(iSingleIn, iSingleIn + 1), 8));
		const inputBits = new llc.view_bit(inputTriplet, 24);
		let iBitIn = 0;
		const outputQuad = new Uint8Array(4);
		for (let iSingleOut = 0; iSingleOut < outputQuad.length; ++iSingleOut) {
			const outputBits = new llc.view_bit(outputQuad.subarray(iSingleOut, iSingleOut + 1), 6);
			for (let iBitOut = 0; iBitOut < 6; ++iBitOut)
				outputBits.operatorSet(iBitOut, inputBits.operatorIndex(iBitIn++));
			llc.reverse_bits(outputBits);
		}
		for (let iSingleOut = 0; iSingleOut < outputQuad.length; ++iSingleOut)
			outBase64[offsetOutput + iSingleOut] = outputQuad[iSingleOut] >= base64Symbols.length ? 0xff : base64Symbols.charCodeAt(outputQuad[iSingleOut]);
		return 0;
	};

	llc.base64Encode = function base64Encode() {
		let symbolMap, inputBytes, outBase64;
		if (arguments[0] instanceof llc.SBase64SymbolMap) {
			symbolMap = arguments[0]; inputBytes = arguments[1]; outBase64 = arguments[2];
		}
		else if (typeof arguments[0] === "string") {
			symbolMap = llc.base64SymbolMap(arguments[0], arguments[1]); inputBytes = arguments[2]; outBase64 = arguments[3];
		}
		else {
			symbolMap = llc.B64_SYMBOL_MAP; inputBytes = arguments[0]; outBase64 = arguments[1];
		}
		if (base64SymbolMapValidate(symbolMap) < 0) return -1;
		if (inputBytes.length === 0) return 0;
		const packsNeeded = Math.trunc(inputBytes.length / 3) + llc.one_if(inputBytes.length % 3);
		let iOutput64 = outBase64.length;
		outBase64.length += packsNeeded * 4;
		for (let iInputByte = 0, inputByteCount = inputBytes.length; iInputByte < inputByteCount; iInputByte += 3) {
			const use1 = iInputByte < inputByteCount - 1;
			const use2 = iInputByte < inputByteCount - 2;
			const inputTriplet = new Uint8Array([inputBytes[iInputByte] & 0xff, use1 ? inputBytes[iInputByte + 1] & 0xff : 0, use2 ? inputBytes[iInputByte + 2] & 0xff : 0]);
			base64EncodeTriplet(symbolMap.Symbols, inputTriplet, outBase64, iOutput64);
			iOutput64 += 4;
		}
		const modTriplet = inputBytes.length % 3;
		if (modTriplet !== 0) {
			outBase64[outBase64.length - 1] = symbolMap.Pad.charCodeAt(0);
			if (modTriplet === 1) outBase64[outBase64.length - 2] = symbolMap.Pad.charCodeAt(0);
		}
		outBase64.push(0);
		outBase64.length = outBase64.length - 1;
		return 0;
	};

	const base64DecodeQuad = function base64DecodeQuad(inputQuad, outputBytes, offsetOutput) {
		for (let iSingleIn = 0; iSingleIn < 4; ++iSingleIn)
			llc.reverse_bits(new llc.view_bit(inputQuad.subarray(iSingleIn, iSingleIn + 1), 6));
		const inputBits = new llc.view_bit(inputQuad, inputQuad.length * 8);
		const outputTriplet = new Uint8Array(3);
		let iBitIn = 0;
		for (let iSingleOut = 0; iSingleOut < 3; ++iSingleOut) {
			const outputBits = new llc.view_bit(outputTriplet.subarray(iSingleOut, iSingleOut + 1), 8);
			for (let iBitOut = 0; iBitOut < 8; ++iBitOut) {
				outputBits.operatorSet(iBitOut, inputBits.operatorIndex(iBitIn + Math.trunc(iBitIn / 6) * 2));
				++iBitIn;
			}
			llc.reverse_bits(outputBits);
			outputBytes[offsetOutput + iSingleOut] = outputTriplet[iSingleOut];
		}
		return 0;
	};

	llc.base64Decode = function base64Decode() {
		let symbolMap, inputBase64, outputBytes;
		if (arguments[0] instanceof llc.SBase64SymbolMap) {
			symbolMap = arguments[0]; inputBase64 = arguments[1]; outputBytes = arguments[2];
		}
		else if (arguments.length === 4) {
			symbolMap = llc.base64SymbolMap(arguments[0], arguments[1]); inputBase64 = arguments[2]; outputBytes = arguments[3];
		}
		else {
			symbolMap = llc.B64_SYMBOL_MAP; inputBase64 = arguments[0]; outputBytes = arguments[1];
		}
		if (base64SymbolMapValidate(symbolMap) < 0) return -1;
		if (inputBase64.length === 0) return 0;
		const inputIsString = typeof inputBase64 === "string";
		let lengthInput = inputBase64.length;
		const byteAt = function byteAt(index) { return inputIsString ? inputBase64.charCodeAt(index) & 0xff : inputBase64[index] & 0xff; };
		const remainder = lengthInput % 4;
		if (remainder) {
			if (remainder !== 1 || byteAt(lengthInput - 1) !== 0) return -1;
			--lengthInput;
		}
		if (lengthInput === 0) return -1;
		let padding = 0;
		const pad = symbolMap.Pad.charCodeAt(0) & 0xff;
		for (let iSymbol = 0; iSymbol < lengthInput; ++iSymbol) {
			const symbol = byteAt(iSymbol);
			if (symbol === pad) {
				if (iSymbol < lengthInput - 2) return -1;
				++padding;
			}
			else {
				if (padding || symbolMap.Decode[symbol] === 0xff) return -1;
			}
		}
		if (padding > 2) return -1;
		if (padding === 2) {
			if (symbolMap.Decode[byteAt(lengthInput - 3)] & 0x0f) return -1;
		}
		else if (padding === 1) {
			if (symbolMap.Decode[byteAt(lengthInput - 2)] & 0x03) return -1;
		}
		const packsNeeded = Math.trunc(lengthInput / 4);
		let iOutputByte = outputBytes.length;
		outputBytes.length += packsNeeded * 3;
		for (let iInput64 = 0; iInput64 < lengthInput; iInput64 += 4) {
			const inputQuad = new Uint8Array([
				symbolMap.Decode[byteAt(iInput64 + 0)], symbolMap.Decode[byteAt(iInput64 + 1)],
				symbolMap.Decode[byteAt(iInput64 + 2)], symbolMap.Decode[byteAt(iInput64 + 3)],
			]);
			base64DecodeQuad(inputQuad, outputBytes, iOutputByte);
			iOutputByte += 3;
		}
		if (padding) outputBytes.length -= padding;
		return 0;
	};

	llc.base64EncodeFS = function base64EncodeFS(inputBytes, outputBytes) { return llc.base64Encode(llc.B64_SYMBOL_MAP_FS, inputBytes, outputBytes); };
	llc.base64DecodeFS = function base64DecodeFS(inputBase64, outputBytes) { return llc.base64Decode(llc.B64_SYMBOL_MAP_FS, inputBase64, outputBytes); };
})(globalThis.llc || (globalThis.llc = {}));
