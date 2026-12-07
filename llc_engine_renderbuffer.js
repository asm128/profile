(function (llc) {
	"use strict";

	llc.BUFFER_USAGE = Object.freeze({Position: 0, Index: 1, Color: 2, ColorIndex: 3, Normal: 4, UV: 5, Shadow: 6, Light: 7, BlendIndex: 8, BlendWeight: 9, Palette: 10, RasterSource: 11, RasterDestination: 12, Bitfield: 100});
	llc.ELEMENT_FREQUENCY = Object.freeze({Element: 0, Instance: 1, Bitfield: 2, BitfieldSizeMask: 12});

	llc.SRenderBufferDescription = class SRenderBufferDescription {
		constructor() { this.Format = new llc.SDataTypeID(); this.Usage = llc.BUFFER_USAGE.Position; this.PitchStride = 0; this.PitchRow = 0; this.Frequency = 0; }
	};
	llc.SRenderBuffer = class SRenderBuffer {
		constructor() { this.Desc = new llc.SRenderBufferDescription(); this.Data = []; }
	};
	llc.createBuffers = function createBuffers(vertexCount, pIndicesVertex, pVertices, pNormals, pUV) {
		pVertices.Desc.Format = new llc.SDataTypeID(llc.DATA_TYPE_FLOAT32_3);
		pVertices.Desc.Usage = llc.BUFFER_USAGE.Position;
		pNormals.Desc.Format = new llc.SDataTypeID(llc.DATA_TYPE_FLOAT32_3);
		pNormals.Desc.Usage = llc.BUFFER_USAGE.Normal;
		pUV.Desc.Format = new llc.SDataTypeID(llc.DATA_TYPE_FLOAT32_2);
		pUV.Desc.Usage = llc.BUFFER_USAGE.UV;
		pIndicesVertex.Desc.Usage = llc.BUFFER_USAGE.Index;
		pIndicesVertex.Desc.Format = new llc.SDataTypeID(vertexCount > 0xffff ? llc.DATA_TYPE_UINT32 : vertexCount > 0xff ? llc.DATA_TYPE_UINT16 : llc.DATA_TYPE_UINT8);
		return 0;
	};
	llc.SRenderBufferManager = class SRenderBufferManager extends llc.llc_linear_map_pobj {};
})(globalThis.llc || (globalThis.llc = {}));
