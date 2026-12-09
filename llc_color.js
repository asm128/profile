(function (llc) {
	"use strict";

	llc.BYTE_SCALE = llc.f2_t(1 / 255);

	llc.SColorRGBA = class SColorRGBA {
		constructor(r = 0, g = 0, b = 0, a = 0) {
			if (arguments.length === 1) { const value = llc.u2_t(r); this.r = llc.u0_t(value); this.g = llc.u0_t(value >>> 8); this.b = llc.u0_t(value >>> 16); this.a = llc.u0_t(value >>> 24); }
			else { this.r = llc.u0_t(r); this.g = llc.u0_t(g); this.b = llc.u0_t(b); this.a = llc.u0_t(arguments.length === 0 ? 0 : arguments.length < 4 ? 0xff : a); }
		}
		operatorEquals(other) { return typeof other === "number" ? this.ToUInt32() === llc.u2_t(other) : this.b === other.b && this.g === other.g && this.r === other.r && this.a === other.a; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		ToUInt32() { return llc.u2_t((this.a << 24) | (this.b << 16) | (this.g << 8) | this.r); }
		operatorMultiply(value) { return value instanceof llc.SColorRGBA ? new llc.SColorRGBA(llc.clamped(this.r * value.r, 0, 255), llc.clamped(this.g * value.g, 0, 255), llc.clamped(this.b * value.b, 0, 255), this.a) : new llc.SColorRGBA(llc.clamped(this.r * value, 0, 255), llc.clamped(this.g * value, 0, 255), llc.clamped(this.b * value, 0, 255), this.a); }
		operatorAdd(color) { return new llc.SColorRGBA(llc.clamped(this.r + color.r, 0, 255), llc.clamped(this.g + color.g, 0, 255), llc.clamped(this.b + color.b, 0, 255), this.a); }
		operatorDivide(scalar) { return new llc.SColorRGBA(llc.clamped(this.r / scalar, 0, 255), llc.clamped(this.g / scalar, 0, 255), llc.clamped(this.b / scalar, 0, 255), this.a); }
	};

	llc.SColorBGRA = class SColorBGRA {
		constructor(b = 0, g = 0, r = 0, a = 0) {
			if (b instanceof llc.SColorRGBA) { this.b = b.b; this.g = b.g; this.r = b.r; this.a = b.a; }
			else if (arguments.length === 1) { const value = llc.u2_t(b); this.b = llc.u0_t(value); this.g = llc.u0_t(value >>> 8); this.r = llc.u0_t(value >>> 16); this.a = llc.u0_t(value >>> 24); }
			else { this.b = llc.u0_t(b); this.g = llc.u0_t(g); this.r = llc.u0_t(r); this.a = llc.u0_t(arguments.length === 0 ? 0 : arguments.length < 4 ? 0xff : a); }
		}
		operatorEquals(other) { return typeof other === "number" ? this.ToUInt32() === llc.u2_t(other) : this.b === other.b && this.g === other.g && this.r === other.r && this.a === other.a; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		ToRGBA() { return new llc.SColorRGBA(this.r, this.g, this.b, this.a); }
		ToUInt32() { return llc.u2_t((this.a << 24) | (this.r << 16) | (this.g << 8) | this.b); }
		operatorMultiply(value) { return value instanceof llc.SColorBGRA ? new llc.SColorBGRA(llc.min(this.b * value.b, 255), llc.min(this.g * value.g, 255), llc.min(this.r * value.r, 255), this.a) : new llc.SColorBGRA(llc.clamped(this.b * value, 0, 255), llc.clamped(this.g * value, 0, 255), llc.clamped(this.r * value, 0, 255), this.a); }
		operatorAdd(color) { return new llc.SColorBGRA(llc.min(this.b + color.b, 255), llc.min(this.g + color.g, 255), llc.min(this.r + color.r, 255), this.a); }
		operatorSubtract(color) { return new llc.SColorBGRA(llc.clamped(this.b - color.b, 0, 255), llc.clamped(this.g - color.g, 0, 255), llc.clamped(this.r - color.r, 0, 255), this.a); }
		operatorDivide(scalar) { return new llc.SColorBGRA(llc.clamped(this.b / scalar, 0, 255), llc.clamped(this.g / scalar, 0, 255), llc.clamped(this.r / scalar, 0, 255), this.a); }
		operatorMultiplyAssign(scalar) { const result = this.operatorMultiply(scalar); this.b = result.b; this.g = result.g; this.r = result.r; return this; }
		operatorDivideAssign(scalar) { const result = this.operatorDivide(scalar); this.b = result.b; this.g = result.g; this.r = result.r; return this; }
		FromBGR16(other) { this.b = llc.u0_t((other & 0x1f) / llc.f2_t(0x1f) * 255); this.g = llc.u0_t(((other & 0x07e0) >>> 5) / llc.f2_t(0x3f) * 255); this.r = llc.u0_t(((other & 0xf800) >>> 11) / llc.f2_t(0x1f) * 255); return this; }
		FromRGB16(other) { this.r = llc.u0_t((other & 0x1f) / llc.f2_t(0x1f) * 255); this.g = llc.u0_t(((other & 0x07e0) >>> 5) / llc.f2_t(0x3f) * 255); this.b = llc.u0_t(((other & 0xf800) >>> 11) / llc.f2_t(0x1f) * 255); return this; }
	};

	llc.SColorRGB = class SColorRGB {
		constructor(r = 0, g = 0, b = 0) { if (arguments.length === 1) { const value = llc.u2_t(r); this.r = llc.u0_t(value); this.g = llc.u0_t(value >>> 8); this.b = llc.u0_t(value >>> 16); } else { this.r = llc.u0_t(r); this.g = llc.u0_t(g); this.b = llc.u0_t(b); } }
		operatorEquals(other) { if (other instanceof llc.SColorRGBA) return this.r === other.r && this.g === other.g && this.b === other.b; return typeof other === "number" ? this.ToRGB16() === other : this.r === other.r && this.g === other.g && this.b === other.b; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		ToUInt32() { return llc.u2_t(0xff000000 | (this.b << 16) | (this.g << 8) | this.r); }
		ToRGBA() { return new llc.SColorRGBA(this.ToUInt32()); }
		ToRGB16() { return llc.u1_t((llc.u1_t(this.r * llc.BYTE_SCALE * 0x1f) << 0) | (llc.u1_t(this.g * llc.BYTE_SCALE * 0x3f) << 5) | (llc.u1_t(this.b * llc.BYTE_SCALE * 0x1f) << 11)); }
		operatorMultiply(value) { if (value instanceof llc.SColorRGBA) return new llc.SColorRGBA(llc.clamped(this.r * value.r, 0, 255), llc.clamped(this.g * value.g, 0, 255), llc.clamped(this.b * value.b, 0, 255), value.a); if (value instanceof llc.SColorRGB) return new llc.SColorRGB(llc.clamped(this.r * value.r, 0, 255), llc.clamped(this.g * value.g, 0, 255), llc.clamped(this.b * value.b, 0, 255)); return new llc.SColorRGB(llc.clamped(this.r * value, 0, 255), llc.clamped(this.g * value, 0, 255), llc.clamped(this.b * value, 0, 255)); }
		operatorAdd(color) { if (color instanceof llc.SColorRGBA) return new llc.SColorRGBA(llc.clamped(this.r + color.r, 0, 255), llc.clamped(this.g + color.g, 0, 255), llc.clamped(this.b + color.b, 0, 255), color.a); return new llc.SColorRGB(llc.clamped(this.r + color.r, 0, 255), llc.clamped(this.g + color.g, 0, 255), llc.clamped(this.b + color.b, 0, 255)); }
		operatorDivide(scalar) { return new llc.SColorRGB(llc.clamped(this.r / scalar, 0, 255), llc.clamped(this.g / scalar, 0, 255), llc.clamped(this.b / scalar, 0, 255)); }
	};

	llc.SColorBGR = class SColorBGR {
		constructor(b = 0, g = 0, r = 0) { if (arguments.length === 1) { const value = llc.u2_t(b); this.b = llc.u0_t(value); this.g = llc.u0_t(value >>> 8); this.r = llc.u0_t(value >>> 16); } else { this.b = llc.u0_t(b); this.g = llc.u0_t(g); this.r = llc.u0_t(r); } }
		operatorEquals(other) { if (other instanceof llc.SColorBGRA) return this.r === other.r && this.g === other.g && this.b === other.b; return typeof other === "number" ? this.ToBGR16() === other : this.r === other.r && this.g === other.g && this.b === other.b; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		ToUInt32() { return llc.u2_t(0xff000000 | (this.r << 16) | (this.g << 8) | this.b); }
		ToBGRA() { return new llc.SColorBGRA(this.b, this.g, this.r, 0xff); }
		ToBGR16() { return llc.u1_t((llc.u1_t(this.b * llc.BYTE_SCALE * 0x1f) << 0) | (llc.u1_t(this.g * llc.BYTE_SCALE * 0x3f) << 5) | (llc.u1_t(this.r * llc.BYTE_SCALE * 0x1f) << 11)); }
		operatorMultiply(value) { if (value instanceof llc.SColorBGRA) return new llc.SColorBGRA(llc.clamped(this.b * value.b, 0, 255), llc.clamped(this.g * value.g, 0, 255), llc.clamped(this.r * value.r, 0, 255), value.a); if (value instanceof llc.SColorBGR) return new llc.SColorBGR(llc.clamped(this.b * value.b, 0, 255), llc.clamped(this.g * value.g, 0, 255), llc.clamped(this.r * value.r, 0, 255)); return new llc.SColorBGR(llc.clamped(this.b * value, 0, 255), llc.clamped(this.g * value, 0, 255), llc.clamped(this.r * value, 0, 255)); }
		operatorAdd(color) { if (color instanceof llc.SColorBGRA) return new llc.SColorBGRA(llc.clamped(this.b + color.b, 0, 255), llc.clamped(this.g + color.g, 0, 255), llc.clamped(this.r + color.r, 0, 255), color.a); return new llc.SColorBGR(llc.clamped(this.b + color.b, 0, 255), llc.clamped(this.g + color.g, 0, 255), llc.clamped(this.r + color.r, 0, 255)); }
		operatorDivide(scalar) { return new llc.SColorBGR(llc.clamped(this.b / scalar, 0, 255), llc.clamped(this.g / scalar, 0, 255), llc.clamped(this.r / scalar, 0, 255)); }
		FromBGR16(other) { this.b = llc.u0_t((other & 0x1f) / llc.f2_t(0x1f) * 255); this.g = llc.u0_t(((other & 0x07e0) >>> 5) / llc.f2_t(0x3f) * 255); this.r = llc.u0_t(((other & 0xf800) >>> 11) / llc.f2_t(0x1f) * 255); return this; }
		FromRGB16(other) { this.r = llc.u0_t((other & 0x1f) / llc.f2_t(0x1f) * 255); this.g = llc.u0_t(((other & 0x07e0) >>> 5) / llc.f2_t(0x3f) * 255); this.b = llc.u0_t(((other & 0xf800) >>> 11) / llc.f2_t(0x1f) * 255); return this; }
	};

	llc.SColorFloat = class SColorFloat {
		constructor(r = 0, g = 0, b = 0, a = 0) {
			if (r instanceof llc.SColorFloat) { this.r = r.r; this.g = r.g; this.b = r.b; this.a = r.a; }
			else if (r instanceof llc.SColorBGRA) { this.r = llc.f2_t(r.r * llc.BYTE_SCALE); this.g = llc.f2_t(r.g * llc.BYTE_SCALE); this.b = llc.f2_t(r.b * llc.BYTE_SCALE); this.a = llc.f2_t(r.a * llc.BYTE_SCALE); }
			else if (r instanceof llc.SColorBGR) { this.r = llc.f2_t(r.r * llc.BYTE_SCALE); this.g = llc.f2_t(r.g * llc.BYTE_SCALE); this.b = llc.f2_t(r.b * llc.BYTE_SCALE); this.a = llc.f2_t(g * llc.BYTE_SCALE); }
			else if (Array.isArray(r) || ArrayBuffer.isView(r)) { this.r = llc.f2_t(r[0]); this.g = llc.f2_t(r[1]); this.b = llc.f2_t(r[2]); this.a = llc.f2_t(r[3]); }
			else if (r && typeof r === "object") { this.r = llc.f2_t(r.r); this.g = llc.f2_t(r.g); this.b = llc.f2_t(r.b); this.a = llc.f2_t(r.a); }
			else { this.r = llc.f2_t(r); this.g = llc.f2_t(g); this.b = llc.f2_t(b); this.a = llc.f2_t(arguments.length === 3 ? 1 : a); }
		}
		operatorEquals(other) { return this.b === other.b && this.g === other.g && this.r === other.r && this.a === other.a; }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		ToBGRA() { return new llc.SColorBGRA(llc.u0_t(this.b * 255), llc.u0_t(this.g * 255), llc.u0_t(this.r * 255), llc.u0_t(this.a * 255)); }
		operatorAddAssign(color) { const byteColor = color instanceof llc.SColorBGRA || color instanceof llc.SColorBGR; const scale = byteColor ? llc.BYTE_SCALE : 1; this.r = llc.f2_t(this.r + color.r * scale); this.g = llc.f2_t(this.g + color.g * scale); this.b = llc.f2_t(this.b + color.b * scale); return this; }
		operatorMultiplyAssign(value) { if (typeof value === "number") { this.r = llc.f2_t(this.r * value); this.g = llc.f2_t(this.g * value); this.b = llc.f2_t(this.b * value); } else { const byteColor = value instanceof llc.SColorBGRA || value instanceof llc.SColorBGR; const scale = byteColor ? llc.BYTE_SCALE : 1; this.r = llc.f2_t(this.r * value.r * scale); this.g = llc.f2_t(this.g * value.g * scale); this.b = llc.f2_t(this.b * value.b * scale); } return this; }
		operatorDivideAssign(scalar) { this.r = llc.f2_t(this.r / scalar); this.g = llc.f2_t(this.g / scalar); this.b = llc.f2_t(this.b / scalar); return this; }
		operatorMultiply(value) { if (typeof value === "number") return new llc.SColorFloat(llc.f2_t(this.r * value), llc.f2_t(this.g * value), llc.f2_t(this.b * value)); const byteColor = value instanceof llc.SColorBGRA || value instanceof llc.SColorBGR; const scale = byteColor ? llc.BYTE_SCALE : 1; return new llc.SColorFloat(llc.f2_t(this.r * value.r * scale), llc.f2_t(this.g * value.g * scale), llc.f2_t(this.b * value.b * scale), this.a); }
		operatorMultiplyF3(scalar) { return new llc.SColorFloat(llc.f2_t(this.r * scalar), llc.f2_t(this.g * scalar), llc.f2_t(this.b * scalar), this.a); }
		operatorAdd(value) { const byteColor = value instanceof llc.SColorBGRA || value instanceof llc.SColorBGR; const scale = byteColor ? llc.BYTE_SCALE : 1; return new llc.SColorFloat(llc.f2_t(this.r + value.r * scale), llc.f2_t(this.g + value.g * scale), llc.f2_t(this.b + value.b * scale), this.a); }
		operatorSubtract(color) { return new llc.SColorFloat(llc.f2_t(this.r - color.r), llc.f2_t(this.g - color.g), llc.f2_t(this.b - color.b), this.a); }
		operatorDivide(scalar) { return new llc.SColorFloat(llc.f2_t(this.r / scalar), llc.f2_t(this.g / scalar), llc.f2_t(this.b / scalar)); }
		operatorDivideF3(scalar) { return new llc.SColorFloat(llc.f2_t(this.r / scalar), llc.f2_t(this.g / scalar), llc.f2_t(this.b / scalar), this.a); }
		Clamp() { this.r = llc.f2_t(llc.clamped(this.r, 0, 1)); this.g = llc.f2_t(llc.clamped(this.g, 0, 1)); this.b = llc.f2_t(llc.clamped(this.b, 0, 1)); return this; }
		rgb() { return {r: this.r, g: this.g, b: this.b}; }
	};

	llc.BLACK = Object.freeze(new llc.SColorFloat(0, 0, 0, 1)); llc.WHITE = Object.freeze(new llc.SColorFloat(1, 1, 1, 1)); llc.RED = Object.freeze(new llc.SColorFloat(1, 0, 0, 1)); llc.GREEN = Object.freeze(new llc.SColorFloat(0, 1, 0, 1)); llc.BLUE = Object.freeze(new llc.SColorFloat(0, 0, 1, 1));
	llc.YELLOW = Object.freeze(new llc.SColorFloat(1, 1, 0, 1)); llc.MAGENTA = Object.freeze(new llc.SColorFloat(1, 0, 1, 1)); llc.CYAN = Object.freeze(new llc.SColorFloat(0, 1, 1, 1)); llc.ORANGE = Object.freeze(new llc.SColorFloat(1, .647, 0, 1)); llc.PANOCHE = Object.freeze(new llc.SColorFloat(.25, .5, 1, 1));
	llc.PURPLE = Object.freeze(new llc.SColorFloat(.5, .1, 1, 1)); llc.TURQUOISE = Object.freeze(new llc.SColorFloat(.2, 1, .65, 1)); llc.BROWN = Object.freeze(new llc.SColorFloat(.4, .223, 0, 1)); llc.GRAY = Object.freeze(new llc.SColorFloat(.5, .5, .5, 1)); llc.LIGHTGRAY = Object.freeze(new llc.SColorFloat(.75, .75, .75, 1));
	llc.LIGHTRED = Object.freeze(new llc.SColorFloat(1, .25, .25, 1)); llc.LIGHTGREEN = Object.freeze(new llc.SColorFloat(.5, 1, .5, 1)); llc.LIGHTBLUE = Object.freeze(new llc.SColorFloat(.25, .25, 1, 1)); llc.LIGHTYELLOW = Object.freeze(new llc.SColorFloat(1, 1, .25, 1)); llc.LIGHTMAGENTA = Object.freeze(new llc.SColorFloat(1, .25, 1, 1));
	llc.LIGHTCYAN = Object.freeze(new llc.SColorFloat(.25, 1, 1, 1)); llc.LIGHTORANGE = Object.freeze(new llc.SColorFloat(1, .780, .25, 1)); llc.DARKGRAY = Object.freeze(new llc.SColorFloat(.25, .25, .25, 1)); llc.DARKRED = Object.freeze(new llc.SColorFloat(.5, 0, 0, 1)); llc.DARKGREEN = Object.freeze(new llc.SColorFloat(0, .5, 0, 1));
	llc.DARKBLUE = Object.freeze(new llc.SColorFloat(0, 0, .5, 1)); llc.DARKYELLOW = Object.freeze(new llc.SColorFloat(.5, .5, 0, 1)); llc.DARKMAGENTA = Object.freeze(new llc.SColorFloat(.5, 0, .5, 1)); llc.DARKCYAN = Object.freeze(new llc.SColorFloat(0, .5, .5, 1)); llc.DARKORANGE = Object.freeze(new llc.SColorFloat(1, .5490196078431373, 0, 1));
})(globalThis.llc || (globalThis.llc = {}));
