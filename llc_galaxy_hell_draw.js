(function (ghg,llc) {
	"use strict";
	ghg.DEBRIS_COLORS = [new llc.SColorBGRA(0x80,0xaf,0xff).ToUInt32(),new llc.SColorBGRA(0x40,0x80,0xff).ToUInt32(),new llc.SColorBGRA(0x20,0x80,0xff).ToUInt32(),new llc.SColorBGRA(0,0,0xff).ToUInt32()];
	ghg.SGalaxyHellDrawCache = class SGalaxyHellDrawCache {
		constructor() {
			this.PixelCoords = new llc.array_pod(); this.PixelVertexWeights = new llc.array_pod(); this.ShotPixelCoords = new llc.array_pod(); this.LightPointsWorld = new llc.array_pod(); this.LightColorsWorld = new llc.array_pod(); this.LightPointsModel = new llc.array_pod(); this.LightColorsModel = new llc.array_pod();
			this.RenderTargetMetrics = new llc.n2(1280,720,llc.u1_t); this.RenderTarget = null; this.DrawShips = null; this.ShipNodes = new llc.array_pod(); this.UseGPU = true;
		}
		Clear() { this.PixelCoords.clear(); this.PixelVertexWeights.clear(); this.ShotPixelCoords.clear(); this.LightPointsWorld.clear(); this.LightColorsWorld.clear(); this.LightPointsModel.clear(); this.LightColorsModel.clear(); return 0; }
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
