(function (llc) {
	"use strict";

	llc.VOXEL_FACE_VERTICES = Object.freeze([
		new llc.n3(0, 1, 0, llc.f2_t), new llc.n3(1, 1, 0, llc.f2_t), new llc.n3(0, 1, 1, llc.f2_t), new llc.n3(1, 1, 1, llc.f2_t),
		new llc.n3(1, 0, 0, llc.f2_t), new llc.n3(1, 1, 0, llc.f2_t), new llc.n3(1, 0, 1, llc.f2_t), new llc.n3(1, 1, 1, llc.f2_t),
		new llc.n3(0, 0, 1, llc.f2_t), new llc.n3(1, 0, 1, llc.f2_t), new llc.n3(0, 1, 1, llc.f2_t), new llc.n3(1, 1, 1, llc.f2_t),
		new llc.n3(0, 0, 0, llc.f2_t), new llc.n3(1, 0, 0, llc.f2_t), new llc.n3(0, 0, 1, llc.f2_t), new llc.n3(1, 0, 1, llc.f2_t),
		new llc.n3(0, 0, 0, llc.f2_t), new llc.n3(0, 1, 0, llc.f2_t), new llc.n3(0, 0, 1, llc.f2_t), new llc.n3(0, 1, 1, llc.f2_t),
		new llc.n3(0, 0, 0, llc.f2_t), new llc.n3(1, 0, 0, llc.f2_t), new llc.n3(0, 1, 0, llc.f2_t), new llc.n3(1, 1, 0, llc.f2_t),
	]);

	llc.VOXEL_FACE_UV = Object.freeze([
		new llc.n2(0, 0, llc.f2_t), new llc.n2(1, 0, llc.f2_t), new llc.n2(0, 1, llc.f2_t), new llc.n2(1, 1, llc.f2_t),
		new llc.n2(0, 0, llc.f2_t), new llc.n2(1, 0, llc.f2_t), new llc.n2(0, 1, llc.f2_t), new llc.n2(1, 1, llc.f2_t),
		new llc.n2(0, 0, llc.f2_t), new llc.n2(1, 0, llc.f2_t), new llc.n2(0, 1, llc.f2_t), new llc.n2(1, 1, llc.f2_t),
		new llc.n2(0, 0, llc.f2_t), new llc.n2(1, 0, llc.f2_t), new llc.n2(0, 1, llc.f2_t), new llc.n2(1, 1, llc.f2_t),
		new llc.n2(0, 0, llc.f2_t), new llc.n2(1, 0, llc.f2_t), new llc.n2(0, 1, llc.f2_t), new llc.n2(1, 1, llc.f2_t),
		new llc.n2(0, 0, llc.f2_t), new llc.n2(1, 0, llc.f2_t), new llc.n2(0, 1, llc.f2_t), new llc.n2(1, 1, llc.f2_t),
	]);

	llc.VOXEL_FACE_NORMALS = Object.freeze([
		new llc.n3(0, 1, 0, llc.f2_t), new llc.n3(0, 1, 0, llc.f2_t), new llc.n3(0, 1, 0, llc.f2_t), new llc.n3(0, 1, 0, llc.f2_t),
		new llc.n3(1, 0, 0, llc.f2_t), new llc.n3(1, 0, 0, llc.f2_t), new llc.n3(1, 0, 0, llc.f2_t), new llc.n3(1, 0, 0, llc.f2_t),
		new llc.n3(0, 0, 1, llc.f2_t), new llc.n3(0, 0, 1, llc.f2_t), new llc.n3(0, 0, 1, llc.f2_t), new llc.n3(0, 0, 1, llc.f2_t),
		new llc.n3(0, -1, 0, llc.f2_t), new llc.n3(0, -1, 0, llc.f2_t), new llc.n3(0, -1, 0, llc.f2_t), new llc.n3(0, -1, 0, llc.f2_t),
		new llc.n3(-1, 0, 0, llc.f2_t), new llc.n3(-1, 0, 0, llc.f2_t), new llc.n3(-1, 0, 0, llc.f2_t), new llc.n3(-1, 0, 0, llc.f2_t),
		new llc.n3(0, 0, -1, llc.f2_t), new llc.n3(0, 0, -1, llc.f2_t), new llc.n3(0, 0, -1, llc.f2_t), new llc.n3(0, 0, -1, llc.f2_t),
	]);

	llc.VOXEL_FACE_INDICES_16 = Object.freeze([
		12, 13, 14, 13, 15, 14,
		16, 18, 17, 17, 18, 19,
		20, 22, 21, 21, 22, 23,
		0, 2, 1, 1, 2, 3,
		4, 5, 6, 5, 7, 6,
		8, 9, 10, 9, 11, 10,
	]);
})(globalThis.llc || (globalThis.llc = {}));
