(function (llc) {
	"use strict";
	llc.DIGITS_HEX = "0123456789abcdef";
	llc.DIGITS_DECIMAL = "0123456789";
	llc.isSpaceCharacter = function isSpaceCharacter(character) { return character === " " || character === "\t" || character === "\r" || character === "\n" || character === "\f" || character === "\b"; };
	llc.skipToNextCharacter = function skipToNextCharacter(indexCurrentChar, expression) {
		while (indexCurrentChar.Value < expression.length) {
			if (llc.isSpaceCharacter(expression[indexCurrentChar.Value])) ++indexCurrentChar.Value;
			else break;
		}
		return 0;
	};
	llc.parseArbitraryBaseInteger = function parseArbitraryBaseInteger(base, symbolList, sourceChars, number) {
		let totalCharsProcessed = 0;
		const stringToParse = [];
		for (let iChar = 0; iChar < sourceChars.length && sourceChars[iChar] !== "\0";) {
			const sourceChar = sourceChars[iChar].toLowerCase();
			let symbolProcessed = false;
			for (let iSymbol = 0; iSymbol < base; ++iSymbol) {
				if (symbolList[iSymbol] === sourceChar) { symbolProcessed = true; stringToParse.push(sourceChar); ++iChar; ++totalCharsProcessed; break; }
			}
			if (!symbolProcessed) break;
		}
		stringToParse.reverse();
		let value = 0n;
		totalCharsProcessed = 0;
		for (let iChar = 0; iChar < stringToParse.length && stringToParse[iChar] !== "\0";) {
			let symbolProcessed = false;
			for (let iSymbol = 0; iSymbol < base; ++iSymbol) {
				if (symbolList[iSymbol] === stringToParse[iChar]) {
					value = llc.u3_t(value + BigInt(iSymbol) * llc.powui(base, totalCharsProcessed));
					symbolProcessed = true; ++iChar; ++totalCharsProcessed; break;
				}
			}
			if (!symbolProcessed) break;
		}
		if (number) number.Value = value;
		return totalCharsProcessed;
	};
	llc.parseIntegerDecimal = function parseIntegerDecimal(sourceChars, number, cast) {
		const parsed = {Value: 0n};
		const countDigits = llc.parseArbitraryBaseInteger(10, llc.DIGITS_DECIMAL, sourceChars, parsed);
		if (countDigits < 0) return -1;
		number.Value = cast ? cast(parsed.Value) : parsed.Value;
		return countDigits;
	};
	llc.parseIntegerHexadecimal = function parseIntegerHexadecimal(sourceChars, number, cast) {
		const parsed = {Value: 0n};
		const countDigits = llc.parseArbitraryBaseInteger(16, llc.DIGITS_HEX, sourceChars, parsed);
		if (countDigits < 0) return -1;
		number.Value = cast ? cast(parsed.Value) : parsed.Value;
		return countDigits;
	};
})(globalThis.llc || (globalThis.llc = {}));
