(function (llc) {
	"use strict";

	llc.PNG_TAG = Object.freeze({tEXt: 0, zTXt: 1, bKGD: 2, cHRM: 3, dSIG: 4, eXIf: 5, gAMA: 6, hIST: 7, iCCP: 8, iTXt: 9, pHYs: 10, sBIT: 11, sPLT: 12, sRGB: 13, sTER: 14, tIME: 15, tRNS: 16, fcTL: 17, fdAT: 18, acTL: 19, COUNT: 20});

	llc.SPNGChunk = class SPNGChunk {
		constructor() {
			this.Type = new Uint8Array(4);
			this.CRC = 0;
			this.Data = new Uint8Array(0);
		}
	};

	llc.SPNGIHDR = class SPNGIHDR {
		constructor() {
			this.Size = new llc.n2(0, 0, llc.u2_t);
			this.BitDepth = 0;
			this.ColorType = llc.COLOR_TYPE.GRAYSCALE;
			this.MethodCompression = 0;
			this.MethodFilter = 0;
			this.MethodInterlace = 0;
		}
	};

	llc.SPNGData = class SPNGData {
		constructor() {
			this.Signature = new Uint8Array(8);
			this.Chunks = [];
			this.Deflated = [];
			this.Inflated = [];
			this.Filters = [];
			this.Scanlines = [];
			this.Palette = [];
			this.Adam7Sizes = Array.from({length: 7}, function () { return new llc.n2(0, 0, llc.u2_t); });
			this.Header = new llc.SPNGIHDR();
			this.Feature = new Int16Array(llc.PNG_TAG.COUNT);
		}
	};

	let crcTable = null;
	const make_crc_table = function make_crc_table() {
		crcTable = new Uint32Array(256);
		for (let n = 0; n < 256; ++n) {
			let c = n;
			for (let k = 0; k < 8; ++k)
				c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) >>> 0 : c >>> 1;
			crcTable[n] = c;
		}
		return 1;
	};

	llc.update_crc = function update_crc(buffer, crc) {
		if (crcTable === null) make_crc_table();
		crc = llc.u2_t(crc);
		for (let iByte = 0; iByte < buffer.length; ++iByte)
			crc = (crcTable[(crc ^ buffer[iByte]) & 0xff] ^ (crc >>> 8)) >>> 0;
		return crc;
	};

	llc.get_crc = function get_crc(buffer) { return (llc.update_crc(buffer, 0xffffffff) ^ 0xffffffff) >>> 0; };

	const readU32BE = function readU32BE(source, offset) {
		return (source[offset] * 0x1000000 + source[offset + 1] * 0x10000 + source[offset + 2] * 0x100 + source[offset + 3]) >>> 0;
	};

	const chunkType = function chunkType(type) { return String.fromCharCode(type[0], type[1], type[2], type[3]); };

	const pngActualFileLoad = function pngActualFileLoad(source, pngData, indicesIDAT) {
		pngData.Feature.fill(0);
		pngData.Signature.fill(0);
		pngData.Deflated.length = 0;
		pngData.Inflated.length = 0;
		pngData.Filters.length = 0;
		pngData.Chunks.length = 0;
		pngData.Palette.length = 0;
		for (let i = 0; i < pngData.Adam7Sizes.length; ++i) pngData.Adam7Sizes[i] = new llc.n2(0, 0, llc.u2_t);
		pngData.Header = new llc.SPNGIHDR();
		indicesIDAT.length = 0;
		if (source.length < 8) return -1;
		const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
		for (let i = 0; i < 8; ++i) {
			pngData.Signature[i] = source[i];
			if (source[i] !== signature[i]) return -1;
		}
		let offset = 8;
		while (offset < source.length) {
			if (source.length - offset < 12) return -1;
			const sizeChunk = readU32BE(source, offset); offset += 4;
			if (sizeChunk > (0x7fffffff >>> 2) || source.length - offset < sizeChunk + 8) return -1;
			const chunkRead = new llc.SPNGChunk();
			chunkRead.Type.set(source.subarray(offset, offset + 4));
			const crcDataOffset = offset;
			offset += 4;
			chunkRead.Data = source.slice(offset, offset + sizeChunk);
			offset += sizeChunk;
			chunkRead.CRC = readU32BE(source, offset);
			offset += 4;
			if (llc.get_crc(source.subarray(crcDataOffset, crcDataOffset + sizeChunk + 4)) !== chunkRead.CRC) return -1;
			pngData.Chunks.push(chunkRead);
			if (chunkType(chunkRead.Type) === "IEND") break;
		}

		const imageHeader = pngData.Header;
		for (let iChunk = 0; iChunk < pngData.Chunks.length; ++iChunk) {
			const current = pngData.Chunks[iChunk], type = chunkType(current.Type);
			if (type === "IDAT") indicesIDAT.push(iChunk);
			else if (type === "IHDR") {
				if (current.Data.length < 13) return -1;
				imageHeader.Size = new llc.n2(readU32BE(current.Data, 0), readU32BE(current.Data, 4), llc.u2_t);
				imageHeader.BitDepth = llc.s0_t(current.Data[8]);
				imageHeader.ColorType = current.Data[9];
				imageHeader.MethodCompression = llc.s0_t(current.Data[10]);
				imageHeader.MethodFilter = llc.s0_t(current.Data[11]);
				imageHeader.MethodInterlace = llc.s0_t(current.Data[12]);
			}
			else if (type === "PLTE") {
				const colorCount = Math.trunc(current.Data.length / 3);
				for (let iColor = 0; iColor < colorCount; ++iColor)
					pngData.Palette.push(new llc.SColorBGR(current.Data[iColor * 3 + 2], current.Data[iColor * 3 + 1], current.Data[iColor * 3]));
			}
		}
		return 0;
	};

	const scanLineSizeFromFormat = function scanLineSizeFromFormat(colorType, bitDepth, imageWidth) {
		let scanLineWidth = imageWidth;
		switch (bitDepth) {
		default: return -1;
		case 1: scanLineWidth = Math.trunc(scanLineWidth / 8); if (colorType === 2) scanLineWidth *= 3; break;
		case 2: scanLineWidth = Math.trunc(scanLineWidth / 4); if (colorType === 2) scanLineWidth *= 3; break;
		case 4: scanLineWidth = Math.trunc(scanLineWidth / 2); if (colorType === 2) scanLineWidth *= 3; break;
		case 8: if (colorType === 2) scanLineWidth *= 3; else if (colorType === 4) scanLineWidth *= 2; else if (colorType === 6) scanLineWidth *= 4; break;
		case 16: scanLineWidth *= 2; if (colorType === 2) scanLineWidth *= 3; else if (colorType === 4) scanLineWidth *= 2; else if (colorType === 6) scanLineWidth *= 4; break;
		}
		if (bitDepth === 1) return scanLineWidth + (imageWidth % 8 ? 1 : 0);
		if (bitDepth === 2) return scanLineWidth + (imageWidth % 4 ? 1 : 0);
		if (bitDepth === 4) return scanLineWidth + (imageWidth % 2 ? 1 : 0);
		return scanLineWidth;
	};

	const pngDefilterSub = function pngDefilterSub(scanline, bpp) {
		for (let iByte = bpp; iByte < scanline.length; ++iByte) scanline[iByte] += scanline[iByte - bpp];
		return 0;
	};
	const pngDefilterUp = function pngDefilterUp(scanline, previous) {
		for (let iByte = 0; iByte < scanline.length; ++iByte) scanline[iByte] += previous[iByte];
		return 0;
	};
	const pngDefilterAverage = function pngDefilterAverage(scanline, previous, bpp) {
		if (previous && previous.length) {
			for (let iByte = 0; iByte < bpp; ++iByte) scanline[iByte] += Math.trunc(previous[iByte] / 2) & 0xff;
			for (let iByte = bpp; iByte < scanline.length; ++iByte) scanline[iByte] += Math.trunc((scanline[iByte - bpp] + previous[iByte]) / 2) & 0xff;
		}
		else for (let iByte = bpp; iByte < scanline.length; ++iByte) scanline[iByte] += Math.trunc(scanline[iByte - bpp] / 2) & 0xff;
		return 0;
	};
	const paethPredictor = function paethPredictor(left, above, upperleft) {
		const p = left + above - upperleft, pa = Math.abs(p - left), pb = Math.abs(p - above), pc = Math.abs(p - upperleft);
		if (pa <= pb && pa <= pc) return left;
		return pb <= pc ? above : upperleft;
	};
	const pngDefilterPaeth = function pngDefilterPaeth(scanline, previous, bpp) {
		if (previous && previous.length) {
			for (let iByte = 0; iByte < bpp; ++iByte) scanline[iByte] += paethPredictor(0, previous[iByte], 0) & 0xff;
			for (let iByte = bpp; iByte < scanline.length; ++iByte) scanline[iByte] += paethPredictor(scanline[iByte - bpp], previous[iByte], previous[iByte - bpp]) & 0xff;
		}
		else for (let iByte = bpp; iByte < scanline.length; ++iByte) scanline[iByte] += paethPredictor(scanline[iByte - bpp], 0, 0) & 0xff;
		return 0;
	};

	const pngScanlineDefilter = function pngScanlineDefilter(filters, imageSize, bytesPerPixel, scanlines) {
		const filtered = new Array(filters.length).fill(false);
		if (filters.length) switch (filters[0]) {
		case 1: pngDefilterSub(scanlines[0], bytesPerPixel); filtered[0] = true; break;
		case 2: filtered[0] = true; break;
		case 3: pngDefilterAverage(scanlines[0], null, bytesPerPixel); filtered[0] = true; break;
		case 4: pngDefilterPaeth(scanlines[0], null, bytesPerPixel); filtered[0] = true; break;
		}
		for (let i = 0; i < filtered.length; ++i) if (filters[i] === 0) filtered[i] = true;
		for (let y = 1; y < imageSize.y; ++y) if (filters[y] === 1) { pngDefilterSub(scanlines[y], bytesPerPixel); filtered[y] = true; }
		let countPasses = 0;
		while (true) {
			let filterPass = false;
			for (let i = 0; i < filtered.length; ++i) if (!filtered[i]) { filterPass = true; break; }
			if (!filterPass) break;
			++countPasses;
			for (let y = 1; y < imageSize.y; ++y) if (!filtered[y] && filtered[y - 1]) {
				if (filters[y] === 2) { pngDefilterUp(scanlines[y], scanlines[y - 1]); filtered[y] = true; }
				else if (filters[y] === 3) { pngDefilterAverage(scanlines[y], scanlines[y - 1], bytesPerPixel); filtered[y] = true; }
				else if (filters[y] === 4) { pngDefilterPaeth(scanlines[y], scanlines[y - 1], bytesPerPixel); filtered[y] = true; }
				else if (filters[y] > 4) return -1;
			}
		}
		if (countPasses > 1) return -1;
		return 0;
	};

	const pngBytesPerPixel = function pngBytesPerPixel(colorType, bitDepth) {
		switch (colorType) {
		default: return -1;
		case 3: return 1;
		case 0: return bitDepth === 16 ? 2 : 1;
		case 2: return bitDepth === 16 ? 6 : 3;
		case 4: return bitDepth === 16 ? 4 : 2;
		case 6: return bitDepth === 16 ? 8 : 4;
		}
	};

	const defilterNonInterlaced = function defilterNonInterlaced(pngData, bytesPerPixel) {
		const header = pngData.Header, width = scanLineSizeFromFormat(header.ColorType, header.BitDepth, header.Size.x);
		if (width < 0) return -1;
		pngData.Filters.length = 0;
		pngData.Scanlines.length = header.Size.y;
		for (let y = 0; y < header.Size.y; ++y) {
			const offset = y * width + y;
			if (offset + width >= pngData.Inflated.length) return -1;
			pngData.Filters.push(pngData.Inflated[offset]);
			pngData.Scanlines[y] = new Uint8Array(pngData.Inflated.slice(offset + 1, offset + 1 + width));
		}
		return pngScanlineDefilter(pngData.Filters, header.Size, bytesPerPixel, pngData.Scanlines);
	};

	llc.pngDecode = function pngDecode(pngData, outData) {
		const header = pngData.Header;
		if (header.MethodInterlace || header.BitDepth !== 8) return -1;
		if (header.ColorType !== 0 && header.ColorType !== 2 && header.ColorType !== 3 && header.ColorType !== 4 && header.ColorType !== 6) return -1;
		const required = header.Size.x * header.Size.y * 4;
		if (Array.isArray(outData)) outData.length = required;
		else if (!(outData instanceof Uint8Array) || outData.length !== required) return -1;
		for (let y = 0; y < header.Size.y; ++y) {
			const scanline = pngData.Scanlines[y];
			for (let x = 0; x < header.Size.x; ++x) {
				const target = (y * header.Size.x + x) * 4;
				if (header.ColorType === 0) {
					const value = scanline[x]; outData[target] = value; outData[target + 1] = value; outData[target + 2] = value; outData[target + 3] = 255;
				}
				else if (header.ColorType === 2) {
					const source = x * 3; outData[target] = scanline[source + 2]; outData[target + 1] = scanline[source + 1]; outData[target + 2] = scanline[source]; outData[target + 3] = 255;
				}
				else if (header.ColorType === 3) {
					const color = pngData.Palette[scanline[x]]; if (!color) return -1; outData[target] = color.b; outData[target + 1] = color.g; outData[target + 2] = color.r; outData[target + 3] = 255;
				}
				else if (header.ColorType === 4) {
					const source = x * 2, value = scanline[source]; outData[target] = value; outData[target + 1] = value; outData[target + 2] = value; outData[target + 3] = scanline[source + 1];
				}
				else {
					const source = x * 4; outData[target] = scanline[source + 2]; outData[target + 1] = scanline[source + 1]; outData[target + 2] = scanline[source]; outData[target + 3] = scanline[source + 3];
				}
			}
		}
		return 0;
	};

	llc.pngFileLoad = function pngFileLoad(pngData, source, outData) {
		if (typeof source === "string") {
			const fileInMemory = [];
			if (!llc.fileToMemory || llc.fileToMemory(source, fileInMemory) < 0) return -1;
			return llc.pngFileLoad(pngData, new Uint8Array(fileInMemory), outData);
		}
		if (!(source instanceof Uint8Array)) return -1;
		const indicesIDAT = [];
		if (pngActualFileLoad(source, pngData, indicesIDAT) < 0) return -1;
		for (let i = 0; i < indicesIDAT.length; ++i) {
			const data = pngData.Chunks[indicesIDAT[i]].Data;
			for (let j = 0; j < data.length; ++j) pngData.Deflated.push(data[j]);
		}
		pngData.Inflated.length = 0;
		if (llc.arrayInflate(new Uint8Array(pngData.Deflated), pngData.Inflated, 1024 * 1024) < 0) return -1;
		const bytesPerPixel = pngBytesPerPixel(pngData.Header.ColorType, pngData.Header.BitDepth);
		if (bytesPerPixel < 0 || pngData.Header.MethodInterlace || defilterNonInterlaced(pngData, bytesPerPixel) < 0) return -1;
		return outData === undefined ? 0 : llc.pngDecode(pngData, outData);
	};
})(globalThis.llc || (globalThis.llc = {}));
