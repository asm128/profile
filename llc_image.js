(function (llc) {
	"use strict";

	llc.img = class img {
		constructor(arrayType, other) {
			this.ArrayType = arrayType;
			this.Texels = other ? new arrayType(other.Texels || other.Data) : new arrayType(0);
			const metrics = other ? (typeof other.metrics === "function" ? other.metrics() : other.View.metrics()) : new llc.n2(0, 0, llc.u2_t);
			this.View = new llc.grid(this.Texels, metrics);
		}
		operatorAssign(other) {
			this.Texels = new this.ArrayType(other.Texels || other.Data);
			const metrics = typeof other.metrics === "function" ? other.metrics() : other.View.metrics();
			this.View = new llc.grid(this.Texels, metrics);
			return this;
		}
		operatorIndex(row) { return this.View.operatorIndex(row); }
		begin() { return this.View.begin(); }
		end() { return this.View.end(); }
		metrics() { return this.View.metrics(); }
		size() { return this.Texels.length; }
		area() { return this.View.area(); }
		byte_count() { return this.Texels.byteLength; }
		resize(newSize, value) {
			const count = llc.u2_t(newSize.x * newSize.y);
			if (this.Texels.length !== count) {
				const texels = new this.ArrayType(count);
				texels.set(this.Texels.subarray(0, llc.min(this.Texels.length, texels.length)));
				this.Texels = texels;
			}
			this.View = new llc.grid(this.Texels, newSize.x, newSize.y);
			if (arguments.length > 1) {
				if (this.View.fill(value) < 0) return -1;
				return this.Texels.length;
			}
			return 0;
		}
	};

	llc.imgmono = class imgmono {
		constructor(arrayType, other) {
			this.ArrayType = arrayType;
			this.Texels = other ? new arrayType(other.Texels) : new arrayType(0);
			this.View = new llc.view_bit(this.Texels, other ? other.View.size() : 0);
			this.Pitch = other ? other.Pitch : 0;
		}
		operatorAssign(other) {
			this.Texels = new this.ArrayType(other.Texels);
			this.View = new llc.view_bit(this.Texels, other.View.size());
			this.Pitch = other.Pitch;
			return this;
		}
		metrics() { return new llc.n2(this.Pitch, this.Pitch ? Math.trunc(this.View.size() / this.Pitch) : 0, llc.u2_t); }
		size() { return this.View.size(); }
		byte_count() { return this.Texels.byteLength; }
		resize(newSizeX, newSizeY) {
			if (newSizeX instanceof llc.n2) { newSizeY = newSizeX.y; newSizeX = newSizeX.x; }
			const bitCount = BigInt(llc.u2_t(newSizeX)) * BigInt(llc.u2_t(newSizeY));
			if (bitCount > 0xffffffffn) return -1;
			const elementBits = BigInt(this.ArrayType.BYTES_PER_ELEMENT * llc.BYTE_SIZE);
			const cellCount = Number(bitCount / elementBits + BigInt(llc.one_if(bitCount % elementBits)));
			if (this.Texels.length !== cellCount) {
				const texels = new this.ArrayType(cellCount);
				texels.set(this.Texels.subarray(0, llc.min(this.Texels.length, texels.length)));
				this.Texels = texels;
			}
			this.View = new llc.view_bit(this.Texels, Number(bitCount));
			this.Pitch = llc.u2_t(newSizeX);
			return 0;
		}
	};

	llc.rt = class rt {
		constructor(colorImageType, depthImageType) {
			this.Color = new colorImageType();
			this.DepthStencil = new depthImageType();
		}
		operatorIndex(row) { return this.Color.operatorIndex(row); }
		begin() { return this.Color.begin(); }
		end() { return this.Color.end(); }
		metrics() { return this.Color.metrics(); }
		size() { return this.Color.size(); }
		area() { return this.Color.area(); }
		resize(newSize, color, depth) {
			if (arguments.length > 1) {
				if (this.Color.resize(newSize, color) < 0) return -1;
				if (this.DepthStencil.resize(newSize, depth) < 0) return -1;
			}
			else {
				if (this.Color.resize(newSize) < 0) return -1;
				if (this.DepthStencil.resize(newSize) < 0) return -1;
			}
			return 0;
		}
	};

	llc.imgu0_t = class imgu0_t extends llc.img { constructor(other) { super(Uint8Array, other); } };
	llc.imgu1_t = class imgu1_t extends llc.img { constructor(other) { super(Uint16Array, other); } };
	llc.imgu2_t = class imgu2_t extends llc.img { constructor(other) { super(Uint32Array, other); } };
	llc.imgu3_t = class imgu3_t extends llc.img { constructor(other) { super(BigUint64Array, other); } };
	llc.imgs0_t = class imgs0_t extends llc.img { constructor(other) { super(Int8Array, other); } };
	llc.imgs1_t = class imgs1_t extends llc.img { constructor(other) { super(Int16Array, other); } };
	llc.imgs2_t = class imgs2_t extends llc.img { constructor(other) { super(Int32Array, other); } };
	llc.imgs3_t = class imgs3_t extends llc.img { constructor(other) { super(BigInt64Array, other); } };
	llc.imgf2_t = class imgf2_t extends llc.img { constructor(other) { super(Float32Array, other); } };
	llc.imgf3_t = class imgf3_t extends llc.img { constructor(other) { super(Float64Array, other); } };
	llc.imgmonou3_t = class imgmonou3_t extends llc.imgmono { constructor(other) { super(BigUint64Array, other); } };
})(globalThis.llc || (globalThis.llc = {}));
