(function (ghg,llc) {
	"use strict";
	const MAX_LIGHT_RANGE = 10;
	ghg.getShipLabelCoords = function getShipLabelCoords(game,iShip,matrixVP,targetMetrics,font,dstCoords) {
		dstCoords.clear();
		const shipCore = game.ShipState.SpaceshipManager.ShipCores[iShip];
		if (iShip >= game.PlayState.Constants.Players || shipCore.Team) return 0;
		const transform = game.ShipState.GetTransform(game.ShipState.ShipCoreEntity[iShip]);
		let position = transform.GetTranslation().operatorAdd(new llc.n3(0,8,0,llc.f2_t)); position = matrixVP.Transform(position);
		position.x = llc.clamped(position.x,20,llc.f2_t(targetMetrics.x-20)); position.y = llc.clamped(position.y,20,llc.f2_t(targetMetrics.y-20));
		const pixel = new llc.n2(position.x,position.y,llc.s2_t), text = game.Pilots[iShip].Name, rectangle = new llc.rect2(new llc.n2(0,0,llc.s1_t),new llc.n2(font.CharSize.x*text.length,font.CharSize.y,llc.s1_t),llc.s1_t);
		rectangle.Offset = pixel.operatorSubtract(new llc.n2(rectangle.Size.x>>1,rectangle.Size.y>>1,llc.s2_t)).s1();
		return llc.textLineRaster(targetMetrics,font.CharSize,rectangle,font.Texture,text,dstCoords);
	};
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
	ghg.psGalaxyHell.GLSLIncludes = ghg.psGalaxyHellFragment.GLSLIncludes = ["ShaderLights.glsl","GalaxyHellShader.glsl","GalaxyHellLighting.glsl","galaxy_hell_draw.glsl"];
	ghg.drawCannonball = function drawCannonball(renderer,shipState,position,prevPosition,_direction,bulletColor,animationTime,matrixVP,drawCache) {
		animationTime = llc.f2_t(animationTime);
		const absanim = Math.abs(llc.f2_t(Math.sin(llc.f2_t(animationTime * 2)))), constants = new llc.SRenderNodeConstants(), graphics = shipState.Engine.Scene.Graphics, shader = graphics.Shaders.Names.indexOf("psGalaxyHell"); if (shader < 0) return -1;
		const matrixTransform = new llc.m4(null,llc.f2_t); matrixTransform.Identity(); matrixTransform.SetTranslation(position,false); constants.Material.Color.Diffuse = new llc.SColorFloat(bulletColor); constants.Material.SpecularPower = llc.f2_t(absanim);
		ghg.getLightArrays(matrixTransform.GetTranslation(),drawCache.LightPointsWorld,drawCache.LightColorsWorld,drawCache.LightPointsModel,drawCache.LightColorsModel); const lights = new llc.array_pod();
		for (let iLight = 0; iLight < drawCache.LightPointsModel.length; ++iLight) { const light = new llc.SRenderLight(); light.Position = drawCache.LightPointsModel[iLight].f2(); light.Color.Diffuse = new llc.SColorFloat(new llc.SColorBGRA(drawCache.LightColorsModel[iLight])); light.Range = 10; lights.push_back(light); }
		const oldMode = renderer.CannonballMode;
		try {
			const sphere = shipState.GetModelMesh(llc.SHIP_GEOMETRY.Sphere), sphereMesh = graphics.Meshes.Elements[sphere]; constants.Model = matrixTransform.GetTranspose(); constants.MVP = matrixTransform.operatorMultiply(renderer.ConstantBufferScene.View).operatorMultiply(renderer.ConstantBufferScene.Perspective).GetTranspose(); renderer.CannonballMode = 1;
			if (renderer.Render(sphere,sphereMesh.GeometrySlices[0].Slice,[],shader,false,constants,lights,1) < 0) return -1;
			const direction = _direction.f2(), blurLength = direction.Length(), mS = new llc.m4(null,llc.f2_t), mRY = new llc.m4(null,llc.f2_t), mRP = new llc.m4(null,llc.f2_t), qry = new llc.quat(0,0,0,1,llc.f2_t), qrz = new llc.quat(0,0,0,1,llc.f2_t); mS.Scale(new llc.n3(1,llc.f2_t(blurLength),1,llc.f2_t),true); direction.Normalize(); const vxz = new llc.n2(_direction.x,_direction.z,llc.f2_t); vxz.InPlaceNormalize(); let angleY = vxz.AngleWith(new llc.n2(1,0,llc.f2_t)); const angleZ = llc.math_pi_2; if (_direction.z >= 0) angleY *= -1;
			qrz.CreateFromAxisAngle(new llc.n3(0,0,1,llc.f2_t),angleZ); qrz.Normalize(); qry.CreateFromAxisAngle(new llc.n3(0,1,0,llc.f2_t),angleY); qry.Normalize(); mRY.SetOrientation(qrz); mRP.SetOrientation(qry); const trail = mS.operatorMultiply(mRY).operatorMultiply(mRP); trail.SetTranslation(position,false); constants.Model = trail.GetTranspose(); constants.MVP = trail.operatorMultiply(renderer.ConstantBufferScene.View).operatorMultiply(renderer.ConstantBufferScene.Perspective).GetTranspose(); drawCache.LightPointsModel.clear(); drawCache.LightColorsModel.clear(); renderer.CannonballMode = 2;
			const cylinder = shipState.GetModelMesh(llc.SHIP_GEOMETRY.Cylinder), cylinderMesh = graphics.Meshes.Elements[cylinder], device = renderer.DeviceResources;
			if (device) {
				const data = graphics.Buffers.Elements[cylinderMesh.GeometryBuffers[1]].Data;
				if (renderer.CannonballBoundsData !== data) { const values = new Float32Array(data.buffer,data.byteOffset,data.byteLength/4), minimum = new llc.n3(values[0],values[1],values[2],llc.f2_t), maximum = minimum.f2(); for (let i = 3; i < values.length; i += 3) { minimum.x = llc.min(minimum.x,values[i]); minimum.y = llc.min(minimum.y,values[i+1]); minimum.z = llc.min(minimum.z,values[i+2]); maximum.x = llc.max(maximum.x,values[i]); maximum.y = llc.max(maximum.y,values[i+1]); maximum.z = llc.max(maximum.z,values[i+2]); } renderer.CannonballBounds = {Min:minimum,Max:maximum}; renderer.CannonballBoundsData = data; }
				const width = device.drawingBufferWidth, height = device.drawingBufferHeight, bounds = renderer.CannonballBounds, projection = trail.operatorMultiply(matrixVP), minimum = new llc.n2(Infinity,Infinity), maximum = new llc.n2(-Infinity,-Infinity); let fullCopy = false;
				for (const x of [bounds.Min.x,bounds.Max.x]) for (const y of [bounds.Min.y,bounds.Max.y]) for (const z of [bounds.Min.z,bounds.Max.z]) { const projected = projection.Transform(new llc.n3(x,y,z,llc.f2_t)); if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y) || projected.z <= 0 || projected.z >= 1) fullCopy = true; minimum.x = llc.min(minimum.x,projected.x); minimum.y = llc.min(minimum.y,projected.y); maximum.x = llc.max(maximum.x,projected.x); maximum.y = llc.max(maximum.y,projected.y); }
				const left = fullCopy ? 0 : llc.clamped(Math.floor(minimum.x)-1,0,width), right = fullCopy ? width : llc.clamped(Math.ceil(maximum.x)+1,0,width), top = fullCopy ? 0 : llc.clamped(Math.floor(minimum.y)-1,0,height), bottom = fullCopy ? height : llc.clamped(Math.ceil(maximum.y)+1,0,height); if (left === right || top === bottom) return 0;
				if (!renderer.CannonballProducts) { const products = new Uint8Array(512*256); for (let alpha = 0; alpha < 256; ++alpha) { const factor = llc.f2_t(alpha / 255); for (let value = 0; value < 256; ++value) { const color = new llc.SColorBGRA(value,value,value); products[alpha*512+value] = color.operatorMultiply(1-factor).r; products[alpha*512+256+value] = color.operatorMultiply(factor).r; } } const texture = device.createTexture(); if (!texture) return -1; device.activeTexture(device.TEXTURE3); device.bindTexture(device.TEXTURE_2D,texture); device.bindSampler(3,null); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MIN_FILTER,device.NEAREST); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MAG_FILTER,device.NEAREST); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MAX_LEVEL,0); device.texImage2D(device.TEXTURE_2D,0,device.R8UI,512,256,0,device.RED_INTEGER,device.UNSIGNED_BYTE,products); renderer.CannonballProducts = texture; renderer.CannonballProductData = products; }
				if (!renderer.CannonballTarget) { renderer.CannonballTarget = device.createTexture(); if (!renderer.CannonballTarget) return -1; }
				device.activeTexture(device.TEXTURE1); device.bindTexture(device.TEXTURE_2D,renderer.CannonballTarget); device.bindSampler(1,null); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MIN_FILTER,device.NEAREST); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MAG_FILTER,device.NEAREST); device.texParameteri(device.TEXTURE_2D,device.TEXTURE_MAX_LEVEL,0); if (renderer.CannonballWidth !== width || renderer.CannonballHeight !== height) { device.texImage2D(device.TEXTURE_2D,0,device.RGBA8,width,height,0,device.RGBA,device.UNSIGNED_BYTE,null); renderer.CannonballWidth = width; renderer.CannonballHeight = height; } device.copyTexSubImage2D(device.TEXTURE_2D,0,left,height-bottom,left,height-bottom,right-left,bottom-top); renderer.CannonballCopiedPixels = (renderer.CannonballCopiedPixels || 0) + (right-left)*(bottom-top);
				device.activeTexture(device.TEXTURE3); device.bindTexture(device.TEXTURE_2D,renderer.CannonballProducts); device.bindSampler(3,null); const program = renderer.LinkedPrograms[shader+renderer.PixelShader.length]; if (program.CannonballProducts === undefined) program.CannonballProducts = device.getUniformLocation(program,"CannonballProducts"); device.uniform1i(program.CannonballProducts,3);
			}
			if (renderer.Render(cylinder,cylinderMesh.GeometrySlices[0].Slice,[],shader,false,constants,[],1) < 0) return -1;
			return 0;
		} finally { renderer.CannonballMode = oldMode; }
	};
	ghg.drawShots = function drawShots(renderer,shipState,shots,matrixVPV,animationTime,shipCore,weapon,drawCache) {
		let colorShot = llc.WHITE, line = true;
		if (weapon.Shot.Type === llc.WEAPON_LOAD.Cannonball) { colorShot = shipCore.Team ? new llc.SColorFloat(1,.25,.75) : llc.TURQUOISE; line = false; }
		else if (weapon.Shot.Type === llc.WEAPON_LOAD.Ray) colorShot = new llc.SColorFloat(1,.1,0);
		else if (weapon.Shot.Type === llc.WEAPON_LOAD.Bullet) colorShot = llc.DARKGRAY;
		else if (weapon.Shot.Type === llc.WEAPON_LOAD.Shot) colorShot = llc.GRAY;
		else if (weapon.Shot.Type === llc.WEAPON_LOAD.Rocket) { colorShot = shipCore.Team ? new llc.SColorFloat(1,.125,.25) : llc.LIGHTORANGE; line = false; }
		else if (weapon.Shot.Type === llc.WEAPON_LOAD.Missile) { colorShot = shipCore.Team ? new llc.SColorFloat(1,.025,.05) : llc.CYAN; line = false; }
		for (let iShot = 0; iShot < shots.Brightness.length; ++iShot) { const previous = shots.PositionDraw[iShot], position = shots.Particles.Position[iShot], projected = matrixVPV.Transform(position), projectedPrevious = matrixVPV.Transform(previous); if (projected.z < 0 || projected.z > 1 || projectedPrevious.z < 0 || projectedPrevious.z > 1) continue; if (!line && ghg.drawCannonball(renderer,shipState,position,previous,shots.Particles.Direction[iShot],colorShot,animationTime,matrixVPV,drawCache) < 0) return -1; }
		return 0;
	};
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
		const modelPosition = first, lightPointsWorld = second, lightColorsWorld = third, lightPointsModel = fourth, lightColorsModel = fifth, offset = new llc.n3(0,0,0,llc.f2_t); lightPointsModel.clear(); lightColorsModel.clear(); for (let iLightPoint = 0; iLightPoint < lightPointsWorld.length; ++iLightPoint) { const lightPoint = lightPointsWorld[iLightPoint]; offset.cast = lightPoint.cast; offset.x = lightPoint.x; offset.y = lightPoint.y; offset.z = lightPoint.z; offset.operatorSubtractAssign(modelPosition); if (offset.LengthSquared() < MAX_LIGHT_RANGE * MAX_LIGHT_RANGE) { lightPointsModel.push_back(lightPoint.f2()); lightColorsModel.push_back(lightColorsWorld[iLightPoint]); } } return 0;
	};
})(globalThis.ghg || (globalThis.ghg = {}),globalThis.llc);
