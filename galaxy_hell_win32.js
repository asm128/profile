(function (ghg,llc) {
	"use strict";
	ghg.drawShipsGPU = function drawShipsGPU(renderer,game,cache,matrixVP,metrics) {
		const scene = game.ShipState.Engine.Scene, graphics = scene.Graphics, device = renderer.DeviceResources;
		if (renderer.VertexBuffer.length !== graphics.Meshes.size || renderer.ShaderResourceView.length !== graphics.Surfaces.size || renderer.PixelShader.length !== graphics.Shaders.size) {
			for (const buffer of renderer.IndexBuffer) device.deleteBuffer(buffer); for (const buffer of renderer.VertexBuffer) device.deleteBuffer(buffer); for (const texture of renderer.ShaderResourceView) device.deleteTexture(texture); for (const shader of renderer.PixelShader) device.deleteShader(shader); for (const program of renderer.LinkedPrograms) if (program) device.deleteProgram(program);
			renderer.IndexBuffer.length = renderer.VertexBuffer.length = renderer.ShaderResourceView.length = renderer.PixelShader.length = renderer.LinkedPrograms.length = 0;
			if (llc.d3dCreateBuffersFromEngineMeshes(device,graphics.Meshes,graphics.Buffers,renderer.IndexBuffer,renderer.VertexBuffer) < 0 || llc.d3dCreateTexturesFromEngineSurfaces(device,graphics.Surfaces,renderer.ShaderResourceView) < 0 || llc.d3dCreatePixelShadersFromEngineShaders(device,graphics.Shaders,renderer.PixelShader) < 0) return -1;
		}
		if (renderer.VertexShader.length === 1) if (renderer.CreateVertexShader("vsGalaxyHell") < 0) return -1;
		const constants = renderer.ConstantBufferScene = new llc.SEngineSceneConstants(); constants.View.Identity(); constants.Screen.ViewportLH(metrics.u1()); constants.Perspective = matrixVP.operatorMultiply(constants.Screen.GetInverse()); constants.LightDirection = game.ShipState.Scene.Global.LightVector.f2(); constants.Time = llc.f2_t(game.DecoState.AnimationTime);
		if (scene.BuildLightList(renderer.RenderCache.LightsWorld) < 0) return -1;
		for (let iLight = 0; iLight < cache.LightPointsWorld.length; ++iLight) { const light = new llc.SRenderLight(); light.Position = cache.LightPointsWorld[iLight].f2(); light.Color.Diffuse = new llc.SColorFloat(new llc.SColorBGRA(cache.LightColorsWorld[iLight])); light.Range = 10; if (renderer.RenderCache.LightsWorld.push_back(light) < 0) return -1; }
		const pulse = Math.abs(llc.f2_t(Math.sin(llc.f2_t(llc.f2_t(game.DecoState.AnimationTime) * 3)))); let drawn = 0;
		for (let iShip = 0; iShip < game.ShipState.SpaceshipManager.ShipCores.length; ++iShip) {
			const ship = game.ShipState.SpaceshipManager.ShipCores[iShip]; if (ship.Health <= 0 && ship.Team) continue; const color = new llc.SColorFloat(iShip < game.PlayState.Constants.Players ? new llc.SColorBGRA(game.Pilots[iShip].Color) : llc.RED), emission = pulse < .5 ? new llc.SColorFloat() : color.operatorMultiplyF3(pulse * .5);
			if (ghg.getShipRenderNodes(game,iShip,cache.ShipNodes) < 0) return -1;
			for (const node of cache.ShipNodes) { const material = new llc.SRenderMaterial(graphics.Skins.Elements[scene.RenderNodes.RenderNodes[node].Skin].Material); material.Emission = new llc.n3(emission.r,emission.g,emission.b,llc.f2_t); if (llc.d3dDrawEngineNode(renderer,scene,node,renderer.RenderCache.LightsWorld,material,1) < 0) return -1; ++drawn; }
		}
		renderer.DrawnNodes = drawn; return 0;
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
