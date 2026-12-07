(function (llc) {
	"use strict";

	llc.ASCII_COLOR_INDEX = Object.freeze({BLACK: 0x000000, DARKBLUE: 0x800000, DARKGREEN: 0x008000, DARKCYAN: 0x808000, DARKRED: 0x000080, DARKMAGENTA: 0x800080, DARKYELLOW: 0x008080, LIGHTGREY: 0xc0c0c0, DARKGREY: 0x808080, BLUE: 0xff0000, GREEN: 0x00ff00, CYAN: 0xffff00, RED: 0x0000ff, MAGENTA: 0xff00ff, YELLOW: 0x00ffff, WHITE: 0xffffff, COUNT: 16});
	llc.ASCII_PALETTE = Object.freeze([
		0xff000000, 0xff800000, 0xff008000, 0xff808000,
		0xff000080, 0xff800080, 0xff008080, 0xffc0c0c0,
		0xff808080, 0xffff0000, 0xff00ff00, 0xffffff00,
		0xff0000ff, 0xffff00ff, 0xff00ffff, 0xffffffff,
	]);
	llc.ASCII_COLOR = Object.freeze({BLACK: 0, DARKBLUE: 1, DARKGREEN: 2, DARKCYAN: 3, DARKRED: 4, DARKMAGENTA: 5, DARKYELLOW: 6, LIGHTGREY: 7, DARKGREY: 8, BLUE: 9, GREEN: 10, CYAN: 11, RED: 12, MAGENTA: 13, YELLOW: 14, WHITE: 15, COUNT: 16});
	llc.ascii_color_invert = function ascii_color_invert(color) { return llc.u1_t(((color & 0xf0) >>> 4) | ((color & 0x0f) << 4)); };
})(globalThis.llc || (globalThis.llc = {}));
