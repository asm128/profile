(function (llc) {
	"use strict";

	llc.DEFLATE_DEFAULT_CHUNK_SIZE = 1024 * 32;
	llc.INFLATE_DEFAULT_CHUNK_SIZE = 1024 * 32;

	llc.SDeflateSettings = class SDeflateSettings {
		constructor() {
			this.SearchDepth = 256;
			this.WindowBits = 15;
			this.HashBits = 16;
			this.CompressionLevel = 3;
		}
	};

	llc.SZipStream = class SZipStream {
		constructor() {
			this.Window = new Uint8Array(0);
			this.Previous = new Uint8Array(0);
			this.Head = new Uint8Array(0);
			this.Stream = new Uint8Array(0);
			this.Settings = new llc.SDeflateSettings();
			this.Status = llc.LIFECYCLE_STATE.IDLE;
		}
	};

	llc.SDeflateMatch = class SDeflateMatch {
		constructor() {
			this.Match = new llc.range(0, 0, llc.u3_t);
			this.PreviousMatch = new llc.range(0, 0, llc.u3_t);
		}
	};

	const ZLIB_ADLER_MODULUS = 65521;
	const DEFLATE_BLOCK_TYPE = Object.freeze({STORED: 0, FIXED: 1, DYNAMIC: 2, RESERVED: 3});
	const LENGTH_BASE = new Uint16Array([3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258]);
	const LENGTH_EXTRA = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]);
	const DISTANCE_BASE = new Uint16Array([1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577]);
	const DISTANCE_EXTRA = new Uint8Array([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]);

	class SZLibMethod {
		constructor(encoded) { this.Decode(encoded === undefined ? 0 : encoded); }
		Decode(encoded) {
			this.CompressionMethod = llc.u0_t(encoded % 16);
			this.CompressionInfo = llc.u0_t(Math.trunc(encoded / 16) % 16);
			return encoded;
		}
		Encode() { return llc.u0_t(this.CompressionMethod + this.CompressionInfo * 16); }
	}

	class SZLibFlags {
		constructor(encoded) { this.Decode(encoded === undefined ? 0 : encoded); }
		Decode(encoded) {
			this.CheckBits = llc.u0_t(encoded % 32);
			this.PresetDictionary = llc.u0_t(Math.trunc(encoded / 32) % 2);
			this.CompressionLevel = llc.u0_t(Math.trunc(encoded / 64) % 4);
			return encoded;
		}
		Encode() { return llc.u0_t(this.CheckBits + this.PresetDictionary * 32 + this.CompressionLevel * 64); }
	}

	class SZlibHeader {
		constructor() { this.Method = new SZLibMethod(); this.Flags = new SZLibFlags(); }
		CheckValue() { return llc.u1_t(this.Method.Encode() * 256 + this.Flags.Encode()); }
		WindowBits() { return llc.u0_t(this.Method.CompressionInfo + 8); }
		Valid() { return this.Method.CompressionMethod === 8 && this.Method.CompressionInfo <= 7 && this.CheckValue() % 31 === 0 && this.Flags.PresetDictionary === 0; }
	}

	class SBitWindow {
		constructor() { this.Value = 0; this.Width = 0; }
	}

	class SBitReader {
		constructor(stream, offset, count) {
			this.Remaining = {Data: stream, Offset: offset, Count: count};
			this.Pending = new SBitWindow();
		}
	}

	class SHuffmanTable {
		constructor() {
			this.Counts = new Uint16Array(16);
			this.Symbols = new Uint16Array(288);
			this.SymbolCount = 0;
			this.MaxWidth = 0;
		}
	}

	class SAdler32 {
		constructor() { this.A = 1; this.B = 0; }
	}

	const zlibHeaderRead = function zlibHeaderRead(output, input) {
		if (input.length < 2) return -1;
		output.Method.Decode(input[0]);
		output.Flags.Decode(input[1]);
		if (!output.Valid()) return -1;
		return 0;
	};

	const bitsRead = function bitsRead(input, width) {
		while (input.Pending.Width < width) {
			if (input.Remaining.Count === 0) return -1;
			input.Pending.Value += input.Remaining.Data[input.Remaining.Offset++] * Math.pow(2, input.Pending.Width);
			input.Pending.Width += 8;
			--input.Remaining.Count;
		}
		const divisor = Math.pow(2, width);
		const value = input.Pending.Value % divisor;
		input.Pending.Value = Math.trunc(input.Pending.Value / divisor);
		input.Pending.Width -= width;
		return value;
	};

	const bitsAlign = function bitsAlign(input) {
		const discard = input.Pending.Width & 7;
		input.Pending.Value = Math.trunc(input.Pending.Value / Math.pow(2, discard));
		input.Pending.Width -= discard;
	};

	const adlerAdd = function adlerAdd(adler, value) {
		adler.A = (adler.A + value) % ZLIB_ADLER_MODULUS;
		adler.B = (adler.B + adler.A) % ZLIB_ADLER_MODULUS;
	};

	const adlerValue = function adlerValue(adler) { return llc.u2_t(adler.B * 65536 + adler.A); };

	const huffmanBuild = function huffmanBuild(table, widths, maxWidth) {
		table.Counts.fill(0);
		table.Symbols.fill(0);
		table.SymbolCount = 0;
		table.MaxWidth = 0;
		for (let iSymbol = 0; iSymbol < widths.length; ++iSymbol) {
			const width = widths[iSymbol];
			if (width > maxWidth) return -1;
			if (width) {
				++table.Counts[width];
				table.MaxWidth = llc.max(table.MaxWidth, width);
				++table.SymbolCount;
			}
		}
		if (table.SymbolCount === 0) return 0;
		let available = 1;
		for (let width = 1; width <= maxWidth; ++width) {
			available = (available << 1) - table.Counts[width];
			if (available < 0) return -1;
		}
		const offsets = new Uint16Array(16);
		for (let width = 1; width < maxWidth; ++width)
			offsets[width + 1] = offsets[width] + table.Counts[width];
		for (let iSymbol = 0; iSymbol < widths.length; ++iSymbol)
			if (widths[iSymbol])
				table.Symbols[offsets[widths[iSymbol]]++] = iSymbol;
		return 0;
	};

	const huffmanRead = function huffmanRead(input, table) {
		if (table.SymbolCount === 0) return -1;
		let code = 0, first = 0, index = 0;
		for (let width = 1; width <= table.MaxWidth; ++width) {
			const bit = bitsRead(input, 1);
			if (bit < 0) return -1;
			code |= bit;
			const count = table.Counts[width];
			if (code < first + count)
				return table.Symbols[index + code - first];
			index += count;
			first = (first + count) << 1;
			code <<= 1;
		}
		return -1;
	};

	const fixedTables = function fixedTables(literals, distances) {
		const literalWidths = new Uint8Array(288), distanceWidths = new Uint8Array(32);
		for (let i = 0; i <= 143; ++i) literalWidths[i] = 8;
		for (let i = 144; i <= 255; ++i) literalWidths[i] = 9;
		for (let i = 256; i <= 279; ++i) literalWidths[i] = 7;
		for (let i = 280; i <= 287; ++i) literalWidths[i] = 8;
		for (let i = 0; i < distanceWidths.length; ++i) distanceWidths[i] = 5;
		if (huffmanBuild(literals, literalWidths, 15) < 0) return -1;
		return huffmanBuild(distances, distanceWidths, 15);
	};

	const dynamicTables = function dynamicTables(input, literals, distances) {
		const order = new Uint8Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
		let value = bitsRead(input, 5); if (value < 0) return -1; const literalCount = value + 257;
		value = bitsRead(input, 5); if (value < 0) return -1; const distanceCount = value + 1;
		value = bitsRead(input, 4); if (value < 0) return -1; const lengthCount = value + 4;
		if (literalCount > 286 || distanceCount > 32) return -1;
		const codeWidths = new Uint8Array(19);
		for (let i = 0; i < lengthCount; ++i) {
			value = bitsRead(input, 3);
			if (value < 0) return -1;
			codeWidths[order[i]] = value;
		}
		const codeLengths = new SHuffmanTable();
		if (huffmanBuild(codeLengths, codeWidths, 7) < 0) return -1;
		const widths = new Uint8Array(288 + 32);
		const total = literalCount + distanceCount;
		for (let i = 0; i < total;) {
			const symbol = huffmanRead(input, codeLengths);
			if (symbol < 0) return -1;
			if (symbol <= 15) {
				widths[i++] = symbol;
				continue;
			}
			let repeat = 0, repeatedWidth = 0;
			if (symbol === 16) {
				if (i === 0) return -1;
				repeat = bitsRead(input, 2); if (repeat < 0) return -1; repeat += 3;
				repeatedWidth = widths[i - 1];
			}
			else if (symbol === 17) { repeat = bitsRead(input, 3); if (repeat < 0) return -1; repeat += 3; }
			else if (symbol === 18) { repeat = bitsRead(input, 7); if (repeat < 0) return -1; repeat += 11; }
			else return -1;
			if (repeat > total - i) return -1;
			while (repeat--) widths[i++] = repeatedWidth;
		}
		if (widths[256] === 0) return -1;
		if (huffmanBuild(literals, widths.subarray(0, literalCount), 15) < 0) return -1;
		return huffmanBuild(distances, widths.subarray(literalCount, literalCount + distanceCount), 15);
	};

	const inflateByte = function inflateByte(stream, output, produced, adler, value) {
		stream.Window[produced & (stream.Window.length - 1)] = value;
		adlerAdd(adler, value);
		output.push(value);
		return 0;
	};

	const inflateCompressed = function inflateCompressed(stream, input, literals, distances, output, state, adler) {
		while (true) {
			const symbol = huffmanRead(input, literals);
			if (symbol < 0) return -1;
			if (symbol < 256) {
				if (inflateByte(stream, output, state.Produced++, adler, symbol) < 0) return -1;
				continue;
			}
			if (symbol === 256) return 0;
			if (symbol > 285) return -1;
			const lengthCode = symbol - 257;
			let extra = 0;
			if (LENGTH_EXTRA[lengthCode]) { extra = bitsRead(input, LENGTH_EXTRA[lengthCode]); if (extra < 0) return -1; }
			const length = LENGTH_BASE[lengthCode] + extra;
			const distanceCode = huffmanRead(input, distances);
			if (distanceCode < 0 || distanceCode >= DISTANCE_BASE.length) return -1;
			extra = 0;
			if (DISTANCE_EXTRA[distanceCode]) { extra = bitsRead(input, DISTANCE_EXTRA[distanceCode]); if (extra < 0) return -1; }
			const distance = DISTANCE_BASE[distanceCode] + extra;
			if (distance === 0 || distance > state.Produced || distance > stream.Window.length) return -1;
			for (let i = 0; i < length; ++i) {
				const value = stream.Window[(state.Produced - distance) & (stream.Window.length - 1)];
				if (inflateByte(stream, output, state.Produced++, adler, value) < 0) return -1;
			}
		}
	};

	const inflateWrite = function inflateWrite(stream, output) {
		if (stream.Stream.length < 6) return -1;
		const header = new SZlibHeader();
		if (zlibHeaderRead(header, stream.Stream) < 0) return -1;
		const payloadSize = stream.Stream.length - 6;
		const input = new SBitReader(stream.Stream, 2, payloadSize);
		const adler = new SAdler32();
		const state = {Produced: 0};
		let finalBlock = false;
		while (!finalBlock) {
			const value = bitsRead(input, 3);
			if (value < 0) return -1;
			finalBlock = Boolean(value & 1);
			const blockType = Math.trunc(value / 2) & 3;
			if (blockType === DEFLATE_BLOCK_TYPE.STORED) {
				bitsAlign(input);
				const length = bitsRead(input, 16), inverse = bitsRead(input, 16);
				if (length < 0 || inverse < 0 || length !== ((~inverse) & 0xffff)) return -1;
				for (let i = 0; i < length; ++i) {
					const stored = bitsRead(input, 8);
					if (stored < 0 || inflateByte(stream, output, state.Produced++, adler, stored) < 0) return -1;
				}
			}
			else if (blockType === DEFLATE_BLOCK_TYPE.FIXED || blockType === DEFLATE_BLOCK_TYPE.DYNAMIC) {
				const literals = new SHuffmanTable(), distances = new SHuffmanTable();
				if ((blockType === DEFLATE_BLOCK_TYPE.FIXED ? fixedTables(literals, distances) : dynamicTables(input, literals, distances)) < 0) return -1;
				if (inflateCompressed(stream, input, literals, distances, output, state, adler) < 0) return -1;
			}
			else return -1;
		}
		if (input.Remaining.Count) return -1;
		const trailer = stream.Stream.length - 4;
		const expected = llc.u2_t(stream.Stream[trailer] * 0x1000000 + stream.Stream[trailer + 1] * 0x10000 + stream.Stream[trailer + 2] * 0x100 + stream.Stream[trailer + 3]);
		if (expected !== adlerValue(adler)) return -1;
		return 0;
	};

	llc.inflateInit = function inflateInit(output, input) {
		output.Stream = input;
		output.Status = llc.LIFECYCLE_STATE.FAILED;
		const header = new SZlibHeader();
		if (zlibHeaderRead(header, input) < 0) return -1;
		output.Window = new Uint8Array(Math.pow(2, header.WindowBits()));
		output.Previous = new Uint8Array(0);
		output.Head = new Uint8Array(0);
		output.Status = llc.LIFECYCLE_STATE.READY;
		return 0;
	};

	llc.arrayInflate = function arrayInflate(deflated, inflated, chunkSize) {
		void (chunkSize === undefined ? llc.INFLATE_DEFAULT_CHUNK_SIZE : chunkSize);
		const stream = new llc.SZipStream();
		if (llc.inflateInit(stream, deflated) < 0) return -1;
		stream.Status = llc.LIFECYCLE_STATE.BUSY;
		const result = inflateWrite(stream, inflated);
		stream.Status = result < 0 ? llc.LIFECYCLE_STATE.FAILED : llc.LIFECYCLE_STATE.FINISHED;
		if (result < 0) return result;
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
