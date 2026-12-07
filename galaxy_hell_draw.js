(function (ghg,llc) {
	"use strict";
	const MAX_LIGHT_RANGE = 10;
	ghg.psGalaxyHellFragment = function psGalaxyHellFragment(constants,input,output) {
		if (input.Surfaces.length === 0 || input.Surfaces[0].Data.length === 0) return -1;
		const image = input.Surfaces[0], metrics = image.Desc.Dimensions, unit = new llc.n2(llc.f2_t(metrics.x - llc.f2_t(.000001)),llc.f2_t(metrics.y - llc.f2_t(.000001)),llc.f2_t);
		const x = llc.u2_t(llc.f2_t(input.WeightedUV.x * unit.x)) % metrics.x, y = llc.u2_t(llc.f2_t(input.WeightedUV.y * unit.y)) % metrics.y, offset = (y * metrics.x + x) * 4;
		const texel = new llc.SColorFloat(new llc.SColorBGRA(image.Data[offset],image.Data[offset+1],image.Data[offset+2],image.Data[offset+3]));
		const ambient = input.Lights.length ? texel.operatorDivideF3(10 * input.Lights.length) : new llc.SColorFloat(), accumulated = new llc.SColorFloat();
		for (const light of input.Lights) { const offset = light.Position.operatorSubtract(input.WeightedPosition), distance = offset.LengthSquared(), rangeSquared = light.Range * Number(light.Range); if (rangeSquared <= 0 || distance > rangeSquared) continue; accumulated.operatorAddAssign(ambient); if (offset.Dot(input.WeightedNormal) <= 0) continue; accumulated.operatorAddAssign(texel.operatorMultiply(light.Color.Diffuse).operatorMultiplyF3(llc.max(0,1-distance/rangeSquared))); }
		const directional = input.WeightedNormal.Dot(constants.LightDirection), shaded = texel.operatorMultiplyF3(.2).operatorAdd(texel.operatorMultiplyF3(directional).Clamp()).operatorAdd(accumulated.Clamp()).Clamp().ToBGRA(); output.b = shaded.b; output.g = shaded.g; output.r = shaded.r; output.a = shaded.a; return 0;
	};
	ghg.psGalaxyHell = function psGalaxyHell(constants,input,output) { const shaded = new llc.SColorBGRA(); if (ghg.psGalaxyHellFragment(constants,input,shaded) < 0) return -1; const emission = input.Material.Emission, color = new llc.SColorFloat(shaded).operatorAdd(new llc.SColorFloat(emission.x,emission.y,emission.z,0)).Clamp().ToBGRA(); output.b = color.b; output.g = color.g; output.r = color.r; output.a = color.a; return 0; };
	ghg.psGalaxyHell.GLSLIncludes = ghg.psGalaxyHellFragment.GLSLIncludes = ["ShaderLights.glsl","GalaxyHellShader.glsl","GalaxyHellLighting.glsl"];
	ghg.getShipRenderNodes = function getShipRenderNodes(game,ship,nodes) { nodes.clear(); const state = game.ShipState; for (const part of state.SpaceshipManager.ShipParts[ship]) { if (state.SpaceshipManager.Orbiters[part].Health.Value <= 0) continue; for (const entity of state.Engine.Entities.GetChildren(state.ShipPartEntity[part])) { if (state.Engine.Entities.Entities[entity].Parent === llc.EID_INVALID) continue; const node = state.Engine.GetRenderNode(entity); if (!state.Engine.Scene.RenderNodes.Flags[node].NoDraw) if (nodes.push_back(node) < 0) return -1; } } return 0; };
	ghg.getLightArraysFromDebris = function getLightArraysFromDebris(decoState,lightPoints,lightColors,debrisColors) { for (let iParticle = 0; iParticle < decoState.Debris.Particles.Position.length; ++iParticle) { lightPoints.push_back(decoState.Debris.Particles.Position[iParticle].f2()); const colorShot = new llc.SColorFloat(new llc.SColorBGRA(debrisColors[iParticle % debrisColors.length])); lightColors.push_back(colorShot.operatorMultiply(decoState.Debris.Brightness[iParticle]).ToBGRA().ToUInt32()); } return 0; };
	ghg.getLightArraysFromShips = function getLightArraysFromShips(shipState,lightPoints,lightColors) {
		const colorLightPlayer = new llc.SColorBGRA(0xff,0x88,0xff).ToUInt32(), colorLightEnemy = new llc.SColorBGRA(0xff,0x88,0x88).ToUInt32();
		for (let iShip = 0; iShip < shipState.SpaceshipManager.ShipCores.length; ++iShip) {
			lightPoints.push_back(shipState.GetShipPosition(iShip).f2()); const ship = shipState.SpaceshipManager.ShipCores[iShip]; lightColors.push_back(ship.Team === 0 ? colorLightPlayer : colorLightEnemy);
			for (let iPart = 0; iPart < shipState.SpaceshipManager.ShipParts[iShip].length; ++iPart) { const shipPart = shipState.SpaceshipManager.Orbiters[shipState.SpaceshipManager.ShipParts[iShip][iPart]], type = shipState.WeaponManager.Weapons[shipPart.Weapon].Shot.Type, colorShot = type === llc.WEAPON_LOAD.Ray ? new llc.SColorFloat(1,.1,0) : type === llc.WEAPON_LOAD.Cannonball ? ship.Team ? new llc.SColorFloat(1,.125,.25) : llc.TURQUOISE : type === llc.WEAPON_LOAD.Bullet ? llc.GRAY : new llc.SColorFloat(new llc.SColorBGRA(0xff,0xff,0xff)); for (let iShot = 0; iShot < shipState.WeaponManager.Shots[shipPart.Weapon].Particles.Position.length; ++iShot) { lightPoints.push_back(shipState.WeaponManager.Shots[shipPart.Weapon].Particles.Position[iShot].f2()); lightColors.push_back(colorShot.ToBGRA().ToUInt32()); } }
		}
		return 0;
	};
	ghg.getLightArrays = function getLightArrays(first,second,third,fourth,fifth) {
		if (first instanceof ghg.SShipManager) { ghg.getLightArraysFromShips(first,third,fourth); ghg.getLightArraysFromDebris(second,third,fourth,fifth); return 0; }
		const modelPosition = first, lightPointsWorld = second, lightColorsWorld = third, lightPointsModel = fourth, lightColorsModel = fifth; lightPointsModel.clear(); lightColorsModel.clear(); for (let iLightPoint = 0; iLightPoint < lightPointsWorld.length; ++iLightPoint) { const lightPoint = lightPointsWorld[iLightPoint]; if (lightPoint.operatorSubtract(modelPosition).LengthSquared() < MAX_LIGHT_RANGE * MAX_LIGHT_RANGE) { lightPointsModel.push_back(lightPoint.f2()); lightColorsModel.push_back(lightColorsWorld[iLightPoint]); } } return 0;
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
