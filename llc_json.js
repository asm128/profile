(function (llc) {
	"use strict";
	llc.JSON_TYPE = Object.freeze({NULL: 0, INTEGER: 1, DECIMAL: 2, BOOLEAN: 3, STRING: 4, KEY: 5, VALUE: 6, OBJECT: 7, ARRAY: 8, CODEPOINT: 9, COUNT: 10, UNKNOWN: -1});
	llc.JSON_PARSE_OPTION = Object.freeze({NONE: 0, BUILD_TREE: 1, BUILD_VIEWS: 2, FINAL_INPUT: 4, ALLOW_LINE_COMMENTS: 8, ALLOW_TRAILING_COMMAS: 16, ALLOW_LEADING_PLUS: 32, ALLOW_LEADING_DECIMAL_POINT: 64, ALLOW_TRAILING_DECIMAL_POINT: 128, ALLOW_LEADING_ZEROES: 256, ALLOW_TRAILING_CONTENT: 512, ALLOW_UNESCAPED_CONTROLS: 1024, CONTAINER_ROOT_ONLY: 2048});
	llc.JSON_PARSE_STRICT = 7; llc.JSON_PARSE_LEGACY_ROOT = 2055; llc.JSON_PARSE_LLC = 2047;
	llc.SJSONToken = class SJSONToken {
		constructor(parentIndex, type, begin, end, value) { this.ParentIndex = parentIndex === undefined ? 0 : parentIndex; this.Type = type === undefined ? 0 : type; this.Span = {Begin: begin || 0, End: end || 0}; this.Value = value === undefined ? 0n : llc.u3_t(value); }
	};
	llc.SJSONNode = class SJSONNode { constructor() { this.Token = null; this.Parent = null; this.Children = []; this.ObjectIndex = -1; } };
	llc.SJSONReaderState = class SJSONReaderState {
		constructor() { this.IndexCurrentChar = 0; this.IndexCurrentElement = -1; this.CurrentElement = null; this.NestLevel = 0; this.CharCurrent = "\0"; this.Escaping = false; this.InsideString = false; this.ExpectingSeparator = false; this.DoneReading = false; }
	};
	llc.SJSONReader = class SJSONReader {
		constructor() { this.Token = []; this.View = []; this.Tree = []; this.StateRead = new llc.SJSONReaderState(); }
		Reset() { this.Token.length = 0; this.View.length = 0; this.StateRead = new llc.SJSONReaderState(); return 0; }
	};
	llc.SJSONFile = class SJSONFile { constructor() { this.Bytes = []; this.Reader = new llc.SJSONReader(); } };
	llc.SJSONFieldBinding = class SJSONFieldBinding { constructor() { this.Field = ""; this.Type = 0; } };
	const jsonCloseElement = function jsonCloseElement(state, tokens, indexChar, type) {
		if (type !== undefined && state.CurrentElement.Type !== type) return -1;
		if (tokens.length <= llc.u2_t(state.IndexCurrentElement)) return -1;
		const closing = state.CurrentElement;
		closing.Span.End = llc.u2_t(indexChar + 1);
		state.IndexCurrentElement = closing.ParentIndex;
		state.NestLevel = llc.s1_t(state.NestLevel - 1);
		state.CurrentElement = tokens[llc.u2_t(state.IndexCurrentElement)] || null;
		if (state.NestLevel === 0) state.DoneReading = true;
		return 0;
	};
	const jsonTestAndCloseValue = function jsonTestAndCloseValue(state, tokens) {
		if (!state.CurrentElement) return -1;
		if (state.CurrentElement.Type !== llc.JSON_TYPE.VALUE) return 1;
		const result = jsonCloseElement(state, tokens, state.IndexCurrentChar);
		state.ExpectingSeparator = true;
		if (state.CurrentElement && (state.CurrentElement.Type === llc.JSON_TYPE.ARRAY || state.CurrentElement.Type === llc.JSON_TYPE.OBJECT)) state.CurrentElement.Value = llc.u3_t(state.CurrentElement.Value + 1n);
		return result;
	};
	const jsonTestAndCloseKey = function jsonTestAndCloseKey(state, tokens) {
		if (!state.CurrentElement) return -1;
		if (state.CurrentElement.Type !== llc.JSON_TYPE.KEY) return 1;
		state.ExpectingSeparator = true;
		return jsonCloseElement(state, tokens, state.IndexCurrentChar);
	};
	const jsonCloseOrDiscardEmptyKOrV = function jsonCloseOrDiscardEmptyKOrV(state, tokens, type) {
		if (tokens[tokens.length - 1].Type === type) {
			state.IndexCurrentElement = tokens[tokens.length - 1].ParentIndex;
			tokens.pop(); state.NestLevel = llc.s1_t(state.NestLevel - 1);
			if (llc.u2_t(state.IndexCurrentElement) < tokens.length) state.CurrentElement = tokens[state.IndexCurrentElement];
			return 0;
		}
		return type === llc.JSON_TYPE.VALUE ? jsonTestAndCloseValue(state, tokens) : type === llc.JSON_TYPE.KEY ? jsonTestAndCloseKey(state, tokens) : 0;
	};
	const jsonParseStringCharacter = function jsonParseStringCharacter(state, tokens, source) {
		let result = 0;
		switch (state.CharCurrent) {
		default:
			if (state.CharCurrent.charCodeAt(0) < 0x20 || state.CharCurrent.charCodeAt(0) > 0xfe || state.Escaping) result = -1;
			break;
		case " ": case "\t": case "\r": case "\n": case "\f": case "\b": {
			const index = {Value: state.IndexCurrentChar}; llc.skipToNextCharacter(index, source); state.IndexCurrentChar = index.Value - 1; break;
		}
		case "b": case "f": case "n": case "r": case "t": break;
		case "u":
			if (!state.Escaping) break;
			++state.IndexCurrentChar;
			if (source.length - state.IndexCurrentChar < 4) { result = -1; break; }
			tokens.push(new llc.SJSONToken(state.IndexCurrentElement, llc.JSON_TYPE.CODEPOINT, state.IndexCurrentChar, state.IndexCurrentChar + 4));
			state.CurrentElement = tokens[state.IndexCurrentElement]; state.IndexCurrentChar += 3; break;
		case "\\":
			if (!state.Escaping) { state.Escaping = true; return 0; } break;
		case '"':
			if (!state.Escaping) {
				if (jsonCloseElement(state, tokens, state.IndexCurrentChar - 1, llc.JSON_TYPE.STRING) < 0) result = -1;
				state.InsideString = false; jsonTestAndCloseValue(state, tokens); state.ExpectingSeparator = true;
			}
		}
		state.Escaping = false;
		return result;
	};
	const jsonParseKeyword = function jsonParseKeyword(word, type, state, tokens, source) {
		if (word.length > source.length - state.IndexCurrentChar || source.slice(state.IndexCurrentChar, state.IndexCurrentChar + word.length) !== word) return -1;
		tokens.push(new llc.SJSONToken(state.IndexCurrentElement, type, state.IndexCurrentChar, state.IndexCurrentChar + word.length, word === "true" ? 1n : 0n));
		state.IndexCurrentChar += word.length - 1; state.CurrentElement = tokens[state.IndexCurrentElement]; return 0;
	};
	const lengthJsonNumber = function lengthJsonNumber(index, source) {
		const offset = index;
		while (index < source.length && ((source[index] >= "0" && source[index] <= "9") || source[index] === ".")) ++index;
		return index - offset;
	};
	const parseSign = function parseSign(source, negative, floating) {
		let index = 0;
		if (index < source.length && source[index] === "+") ++index;
		negative.Value = index < source.length && source[index] === "-"; if (negative.Value) ++index;
		if (index < source.length && source[index] === "+") ++index;
		floating.Value = index < source.length && source[index] === "."; if (floating.Value) ++index;
		return index;
	};
	const parseJsonNumber = function parseJsonNumber(state, tokens, source) {
		const offset = state.IndexCurrentChar, negative = {Value: false}, floating = {Value: false};
		const signLength = parseSign(source.slice(offset), negative, floating), index = offset + signLength;
		if (index < source.length && (source[index] < "0" || source[index] > "9")) return -1;
		const sizeNum = lengthJsonNumber(index, source);
		const element = new llc.SJSONToken(state.IndexCurrentElement, floating.Value ? llc.JSON_TYPE.DECIMAL : llc.JSON_TYPE.INTEGER, offset, offset + signLength + sizeNum);
		const integer = {Value: 0n};
		let intCount = llc.parseIntegerDecimal(source.slice(index, index + sizeNum), integer);
		element.Value = integer.Value;
		if (floating.Value) {
			let value = Number(element.Value) / Number(llc.powui(10, sizeNum)); if (negative.Value) value *= -1;
			const bytes = new DataView(new ArrayBuffer(8)); bytes.setFloat64(0, value, true); element.Value = bytes.getBigUint64(0, true);
		}
		else if (intCount >= sizeNum) { if (negative.Value) element.Value = llc.u3_t(0n - element.Value); }
		else {
			element.Type = llc.JSON_TYPE.DECIMAL;
			let value = Number(element.Value); ++intCount;
			const lenDec = sizeNum - intCount;
			if (lenDec > 0) {
				const offsetStart = element.Span.Begin + sizeNum - (sizeNum - intCount), decimal = {Value: 0};
				const decCount = llc.parseIntegerDecimal(source.slice(offsetStart, offsetStart + lenDec), decimal, llc.f3_t);
				if (decCount < 0) return -1;
				value += decimal.Value / Number(llc.powui(10, decCount));
			}
			if (negative.Value) value *= -1;
			const bytes = new DataView(new ArrayBuffer(8)); bytes.setFloat64(0, value, true); element.Value = bytes.getBigUint64(0, true);
		}
		tokens.push(element); state.CurrentElement = tokens[state.IndexCurrentElement]; state.IndexCurrentChar += sizeNum + (index - offset) - 1;
		if (state.IndexCurrentChar + 1 < source.length - 1 && " \t\n\r]},".indexOf(source[state.IndexCurrentChar + 1]) === -1) return -1;
		return 0;
	};
	const jsonCloseContainer = function jsonCloseContainer(state, tokens, type) {
		if (jsonCloseOrDiscardEmptyKOrV(state, tokens, type === llc.JSON_TYPE.ARRAY ? llc.JSON_TYPE.VALUE : llc.JSON_TYPE.KEY) < 0) return -1;
		jsonCloseElement(state, tokens, state.IndexCurrentChar, type); state.ExpectingSeparator = false;
		return state.NestLevel > 0 ? jsonTestAndCloseValue(state, tokens) : 0;
	};
	const jsonOpenElement = function jsonOpenElement(state, tokens, type, indexChar) {
		tokens.push(new llc.SJSONToken(state.IndexCurrentElement, type, indexChar, indexChar));
		state.IndexCurrentElement = tokens.length - 1; state.CurrentElement = tokens[state.IndexCurrentElement]; state.NestLevel = llc.s1_t(state.NestLevel + 1); return 0;
	};
	const jsonParseDocumentCharacter = function jsonParseDocumentCharacter(state, tokens, source) {
		let result = 0;
		switch (state.CharCurrent) {
		case " ": case "\t": case "\r": case "\n": case "\f": case "\b": break;
		default: result = -1; break;
		case "/": {
			if (state.IndexCurrentChar >= source.length || source[state.IndexCurrentChar + 1] !== "/") { result = -1; break; }
			const next = source.indexOf("\n", state.IndexCurrentChar); state.IndexCurrentChar = next !== -1 ? next - 1 : source.length - 1; break;
		}
		case "f": case "t": case "n": {
			if (state.ExpectingSeparator) { result = -1; break; }
			if (state.IndexCurrentElement === -1) jsonOpenElement(state, tokens, llc.JSON_TYPE.VALUE, state.IndexCurrentChar);
			const word = state.CharCurrent === "f" ? "false" : state.CharCurrent === "t" ? "true" : "null";
			result = jsonParseKeyword(word, state.CharCurrent === "n" ? llc.JSON_TYPE.NULL : llc.JSON_TYPE.BOOLEAN, state, tokens, source); jsonTestAndCloseValue(state, tokens); break;
		}
		case "0": case "1": case "2": case "3": case "4": case "5": case "6": case "7": case "8": case "9": case ".": case "-": case "+":
			if (state.ExpectingSeparator) { result = -1; break; }
			if (state.IndexCurrentElement === -1) jsonOpenElement(state, tokens, llc.JSON_TYPE.VALUE, state.IndexCurrentChar);
			if (state.Escaping || state.CurrentElement.Type !== llc.JSON_TYPE.VALUE || parseJsonNumber(state, tokens, source) < 0) { result = -1; break; }
			jsonTestAndCloseValue(state, tokens); break;
		case ",":
			if (!state.ExpectingSeparator) { result = -1; break; }
			if (state.CurrentElement.Type === llc.JSON_TYPE.OBJECT) result = jsonOpenElement(state, tokens, llc.JSON_TYPE.KEY, state.IndexCurrentChar + 1);
			else if (state.CurrentElement.Type === llc.JSON_TYPE.ARRAY) result = jsonOpenElement(state, tokens, llc.JSON_TYPE.VALUE, state.IndexCurrentChar + 1);
			state.ExpectingSeparator = false; break;
		case ":":
			if (!state.ExpectingSeparator && state.CurrentElement.Type !== llc.JSON_TYPE.KEY) { result = -1; break; }
			state.ExpectingSeparator = false;
			if (jsonCloseElement(state, tokens, state.IndexCurrentChar - 1, llc.JSON_TYPE.KEY) < 0) { result = -1; break; }
			result = jsonOpenElement(state, tokens, llc.JSON_TYPE.VALUE, state.IndexCurrentChar + 1); break;
		case "]": result = jsonCloseContainer(state, tokens, llc.JSON_TYPE.ARRAY); break;
		case "}":
			if (state.CurrentElement.Type === llc.JSON_TYPE.KEY && tokens.length - 1 !== llc.u2_t(state.IndexCurrentElement)) { result = -1; break; }
			result = jsonCloseContainer(state, tokens, llc.JSON_TYPE.OBJECT); break;
		case "{": case "[":
			if (state.ExpectingSeparator) { result = -1; break; }
			result = jsonOpenElement(state, tokens, state.CharCurrent === "{" ? llc.JSON_TYPE.OBJECT : llc.JSON_TYPE.ARRAY, state.IndexCurrentChar);
			if (result >= 0) result = jsonOpenElement(state, tokens, state.CharCurrent === "{" ? llc.JSON_TYPE.KEY : llc.JSON_TYPE.VALUE, state.IndexCurrentChar + 1); break;
		case '"':
			if (state.ExpectingSeparator) { result = -1; break; }
			result = jsonOpenElement(state, tokens, llc.JSON_TYPE.STRING, state.IndexCurrentChar + 1); state.InsideString = true; break;
		}
		state.Escaping = false; return result;
	};
	llc.jsonParseStep = function jsonParseStep(reader, source, options) {
		reader.StateRead.CharCurrent = source[reader.StateRead.IndexCurrentChar];
		if (reader.StateRead.InsideString) jsonParseStringCharacter(reader.StateRead, reader.Token, source);
		else jsonParseDocumentCharacter(reader.StateRead, reader.Token, source);
		return 0;
	};
	llc.jsonTreeRebuild = function jsonTreeRebuild(tokens, tree) {
		tree.length = tokens.length;
		for (let i = 0; i < tree.length; ++i) {
			const node = tree[i] || (tree[i] = new llc.SJSONNode()); node.Token = tokens[i]; node.Parent = llc.u2_t(node.Token.ParentIndex) < tree.length ? tree[node.Token.ParentIndex] : null; node.ObjectIndex = i; node.Children.length = 0;
			if (node.Parent) node.Parent.Children.push(node);
		}
		for (let i = 0; i < tree.length; ++i) {
			const node = tree[i]; if (!node) return -1;
			if (node.Token.Type !== llc.JSON_TYPE.ARRAY && node.Token.Type !== llc.JSON_TYPE.OBJECT) continue;
			const children = new Array(node.Children.length);
			for (let j = 0; j < children.length; ++j) children[j] = node.Children[j].Children[0];
			node.Children = children;
		}
		return 0;
	};
	llc.jsonTreeInvalidate = function jsonTreeInvalidate(reader) { if (!reader.Tree.length || !reader.Tree[0]) return -1; reader.Tree[0].Token = null; return 0; };
	llc.jsonTreeEnsure = function jsonTreeEnsure(reader) { if (!reader.Token.length || !reader.Tree.length || !reader.Tree[0]) return -1; return reader.Tree[0].Token ? 0 : llc.jsonTreeRebuild(reader.Token, reader.Tree); };
	llc.jsonParse = function jsonParse(reader, source, options, buildViews) {
		if (typeof options === "boolean") options = (llc.JSON_PARSE_LLC & ~3) | (options ? 1 : 0) | (buildViews === false ? 0 : 2);
		if (options === undefined) options = llc.JSON_PARSE_LLC;
		const state = reader.StateRead;
		for (state.IndexCurrentChar = 0; state.IndexCurrentChar < source.length; ++state.IndexCurrentChar) { if (llc.jsonParseStep(reader, source, options) < 0) return -1; if (state.DoneReading) break; }
		if (state.NestLevel) return -1;
		if (!(options & llc.JSON_PARSE_OPTION.BUILD_VIEWS)) { reader.View.length = 1; reader.View[0] = source; }
		else {
			reader.View.length = reader.Token.length;
			for (let i = 0; i < reader.View.length; ++i) { const span = reader.Token[i].Span; if (span.Begin > source.length || span.End < span.Begin || span.End > source.length) return -1; reader.View[i] = source.slice(span.Begin, span.End); }
		}
		return options & llc.JSON_PARSE_OPTION.BUILD_TREE ? llc.jsonTreeRebuild(reader.Token, reader.Tree) : 0;
	};
	llc.jsonFileRead = function jsonFileRead(file, filename) { if (llc.fileToMemory(filename, file.Bytes) < 0) return -1; return llc.jsonParse(file.Reader, file.Bytes.map(function (value) { return String.fromCharCode(value); }).join("")); };
	llc.jsonObjectKeyCount = function jsonObjectKeyCount(reader, index) { const node = index === undefined ? reader : reader.Tree[index]; return node ? Math.trunc(node.Children.length / 2) : -1; };
	llc.jsonArraySize = function jsonArraySize(reader, index) { const node = index === undefined ? reader : reader.Tree[index]; return node ? node.Children.length : -1; };
	llc.jsonArrayValueGet = function jsonArrayValueGet(reader, index, valueIndex) {
		const node = valueIndex === undefined ? reader : reader.Tree[index], value = valueIndex === undefined ? index : valueIndex;
		if (!node || node.Token.Type !== llc.JSON_TYPE.ARRAY || value >= node.Children.length || !node.Children[value]) return -1; return node.Children[value].ObjectIndex;
	};
	llc.jsonObjectValueGet = function jsonObjectValueGet(reader, index, key) {
		const node = reader.Tree[index]; if (!node || node.Token.Type !== llc.JSON_TYPE.OBJECT) return -1;
		for (let i = 0; i < node.Children.length; i += 2) { const child = node.Children[i]; if (child.Token.Type !== llc.JSON_TYPE.STRING) return -1; if (key === reader.View[child.ObjectIndex]) return child.ObjectIndex + 2; }
		return -1;
	};
	llc.jsonObjectKeyList = function jsonObjectKeyList(reader, index, indices, keys) {
		const node = reader.Tree[index]; if (!node || node.Token.Type !== llc.JSON_TYPE.OBJECT) return -1;
		for (let i = 0; i < node.Children.length; i += 2) { const child = node.Children[i]; if (child.Token.Type !== llc.JSON_TYPE.STRING) return -1; if (indices) indices.push(child.ObjectIndex); if (keys) keys.push(reader.View[child.ObjectIndex]); }
		return indices ? indices.length : keys.length;
	};
	llc.jsonObjectGetCString = function jsonObjectGetCString(reader, index, output) { output.Value = reader.View[index]; return index; };
	llc.jsonObjectGetString = function jsonObjectGetString(reader, index, output) { return llc.jsonObjectGetCString(reader, index, output); };
	llc.jsonObjectGetInteger = function jsonObjectGetInteger(reader, index, output, cast) { output.Value = (cast || llc.s3_t)(reader.Token[index].Value); return index; };
	llc.jsonObjectGetBoolean = function jsonObjectGetBoolean(reader, index, output) { return llc.jsonObjectGetInteger(reader, index, output, llc.b8_t); };
	llc.jsonObjectGetDecimal = function jsonObjectGetDecimal(reader, index, output, cast) { const bytes = new DataView(new ArrayBuffer(8)); bytes.setBigUint64(0, reader.Tree[index].Token.Value, true); output.Value = (cast || llc.f3_t)(bytes.getFloat64(0, true)); return index; };
	llc.jsonObjectGetAsString = function jsonObjectGetAsString(reader, index, key, output) { const value = llc.jsonObjectValueGet(reader, index, key); return value < 0 ? -1 : llc.jsonObjectGetString(reader, value, output); };
	llc.jsonObjectGetAsInteger = function jsonObjectGetAsInteger(reader, index, key, output, cast) { const value = llc.jsonObjectValueGet(reader, index, key); return value < 0 ? -1 : llc.jsonObjectGetInteger(reader, value, output, cast); };
	llc.jsonObjectGetAsBoolean = function jsonObjectGetAsBoolean(reader, index, key, output) { const value = llc.jsonObjectValueGet(reader, index, key); return value < 0 ? -1 : llc.jsonObjectGetBoolean(reader, value, output); };
	llc.jsonObjectGetAsDecimal = function jsonObjectGetAsDecimal(reader, index, key, output, cast) { const value = llc.jsonObjectValueGet(reader, index, key); return value < 0 ? -1 : llc.jsonObjectGetDecimal(reader, value, output, cast); };
})(globalThis.llc || (globalThis.llc = {}));
