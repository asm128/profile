(function (llc) {
	"use strict";

	const LIGHT_FACTOR_AMBIENT = llc.f2_t(.025);
	const LIGHT_FACTOR_SPECULAR_POWER = llc.f2_t(30.0);
	const PIXEL_BLACK_NUMBER = new llc.SColorBGRA(0, 0, 0, 255);

	const shaderRand = function shaderRand(uv) {
		const value = Math.sin(uv.Dot(new llc.n2(llc.f2_t(12.9898), llc.f2_t(78.233), llc.f2_t))) * 43758.5453123;
		return llc.f2_t(value - Math.floor(value));
	};

	const shaderSampleNearest = function shaderSampleNearest(surface, uv) {
		const metrics = surface.Desc.Dimensions;
		if (metrics.x === 0 || metrics.y === 0) return new llc.SColorFloat();
		const wrap = function wrap(coord, size) { const wrapped = coord % size; return wrapped < 0 ? wrapped + size : wrapped; };
		const x = wrap(Math.trunc(uv.x * metrics.x), metrics.x), y = wrap(Math.trunc(uv.y * metrics.y), metrics.y);
		const offset = (y * metrics.x + x) * 4;
		return new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset + 0], surface.Data[offset + 1], surface.Data[offset + 2], surface.Data[offset + 3]));
	};

	const shaderSample = function shaderSample(surface, uv) {
		const metrics = surface.Desc.Dimensions;
		if (metrics.x === 0 || metrics.y === 0) return new llc.SColorFloat();
		const texel = new llc.n2(llc.f2_t(uv.x * metrics.x - .5), llc.f2_t(uv.y * metrics.y - .5), llc.f2_t);
		const x0 = Math.floor(texel.x), y0 = Math.floor(texel.y);
		const factorX = llc.f2_t(texel.x - x0), factorY = llc.f2_t(texel.y - y0);
		const wrap = function wrap(coord, size) { const wrapped = coord % size; return wrapped < 0 ? wrapped + size : wrapped; };
		const x = [wrap(x0, metrics.x), wrap(x0 + 1, metrics.x)];
		const y = [wrap(y0, metrics.y), wrap(y0 + 1, metrics.y)];
		const offset00 = (y[0] * metrics.x + x[0]) * 4, offset01 = (y[0] * metrics.x + x[1]) * 4;
		const offset10 = (y[1] * metrics.x + x[0]) * 4, offset11 = (y[1] * metrics.x + x[1]) * 4;
		const row = [
			llc.interpolate_linear(new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset00 + 0], surface.Data[offset00 + 1], surface.Data[offset00 + 2], surface.Data[offset00 + 3])), new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset01 + 0], surface.Data[offset01 + 1], surface.Data[offset01 + 2], surface.Data[offset01 + 3])), factorX),
			llc.interpolate_linear(new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset10 + 0], surface.Data[offset10 + 1], surface.Data[offset10 + 2], surface.Data[offset10 + 3])), new llc.SColorFloat(new llc.SColorBGRA(surface.Data[offset11 + 0], surface.Data[offset11 + 1], surface.Data[offset11 + 2], surface.Data[offset11 + 3])), factorX),
		];
		return llc.interpolate_linear(row[0], row[1], factorY);
	};

	const shaderSamplePS = function shaderSamplePS(inPS, surfaceIndex, uv) {
		return surfaceIndex < inPS.Surfaces.length ? shaderSample(inPS.Surfaces[surfaceIndex], uv) : new llc.SColorFloat(llc.WHITE);
	};

	const shaderSampleNearestPS = function shaderSampleNearestPS(inPS, surfaceIndex, uv) {
		return surfaceIndex < inPS.Surfaces.length ? shaderSampleNearest(inPS.Surfaces[surfaceIndex], uv) : new llc.SColorFloat(llc.WHITE);
	};

	const shaderPlanet = function shaderPlanet(constants, inPS) {
		const relativeToCenter = inPS.WeightedUV.operatorSubtract(new llc.n2(.5, .5, llc.f2_t));
		relativeToCenter.x = llc.f2_t(relativeToCenter.x * 2);
		let materialColor = shaderSamplePS(inPS, 0, inPS.WeightedUV);
		let shade = false;
		let ambientFactor = LIGHT_FACTOR_AMBIENT;
		const lightVecW = constants.LightPosition.operatorSubtract(inPS.WeightedPosition).Normalize();
		const normal = inPS.WeightedNormal.Normalized();
		const diffuseFactor = llc.f2_t(normal.Dot(lightVecW));
		if (relativeToCenter.LengthSquared() >= llc.f2_t(.030625)) {
			shade = true;
			ambientFactor = llc.f2_t(.35);
		}
		else {
			const surfaceColor = shaderSamplePS(inPS, 0, new llc.n2(llc.f2_t(relativeToCenter.x * 2 + .5), llc.f2_t(relativeToCenter.y * 2 + .5), llc.f2_t));
			if (surfaceColor.r + surfaceColor.g + surfaceColor.b !== 0) {
				shade = llc.u2_t(shaderRand(inPS.WeightedUV.operatorMultiply(diffuseFactor)) * 10) % 2 !== 0;
				ambientFactor = llc.f2_t(.35);
			}
			else {
				materialColor = new llc.SColorFloat(llc.BLACK);
				shade = true;
			}
		}
		if (shade) {
			if (diffuseFactor < 0) {
				ambientFactor = llc.f2_t(ambientFactor + shaderRand(inPS.WeightedUV.operatorMultiply(diffuseFactor)) * diffuseFactor * -.25);
				materialColor = materialColor.operatorMultiply(ambientFactor).Clamp();
			}
			else {
				const specular = llc.lightCalcSpecular(constants.CameraPosition, LIGHT_FACTOR_SPECULAR_POWER, llc.WHITE, llc.WHITE, inPS.WeightedPosition, normal, lightVecW);
				const diffuse = materialColor.operatorMultiply(llc.max(0.0, diffuseFactor));
				const ambient = materialColor.operatorMultiply(ambientFactor);
				materialColor = ambient.operatorAdd(diffuse).operatorAdd(specular).Clamp();
			}
		}
		materialColor.a = inPS.Material.Color.Diffuse.a;
		return materialColor;
	};

	llc.psSolid = function psSolid(constants, inPS, outputPixel) {
		const vDiffuse = shaderSamplePS(inPS, 0, inPS.WeightedUV);
		const lighting = llc.clamped(constants.LightDirection.Normalized().Dot(inPS.WeightedNormal.Normalized()), .1, .5);
		const result = vDiffuse.operatorMultiply(lighting);
		result.a = llc.f2_t(inPS.Material.Color.Diffuse.a * vDiffuse.a);
		const converted = result.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.lightCalcSpecular = function lightCalcSpecular(gEyePosW, specularPower, specularLight, specularMaterial, posW, normalW, lightVecW) {
		const pointToEye = gEyePosW.operatorSubtract(posW).Normalize();
		const reflected = normalW.Reflect(lightVecW.operatorNegative());
		const reflectedFactor = llc.max(reflected.Dot(pointToEye), 0.0);
		if (reflectedFactor === 0) return new llc.SColorFloat(llc.BLACK);
		const factor = Math.pow(reflectedFactor, specularPower);
		const result = new llc.SColorFloat(specularMaterial).operatorMultiply(specularLight).operatorMultiply(factor);
		result.a = specularMaterial.a;
		return result;
	};

	llc.lightCalcDiffuse = function lightCalcDiffuse(diffuseMaterial, normalW, lightVecW) {
		const lightFactor = llc.max(0.0, normalW.Dot(lightVecW));
		return lightFactor ? new llc.SColorFloat(diffuseMaterial).operatorMultiply(lightFactor) : new llc.SColorFloat(llc.BLACK);
	};

	llc.psHidden = function psHidden(constants, inPS, outputPixel) {
		const vDiffuse = shaderSamplePS(inPS, 0, inPS.WeightedUV);
		const lighting = llc.max(new llc.n3(-.5, -1, 0, llc.f2_t).Normalized().Dot(inPS.WeightedNormal), .1);
		const converted = vDiffuse.operatorMultiply(lighting).Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psGrid = function psGrid(constants, inPS, outputPixel) {
		const lightVecW = constants.LightPosition.operatorSubtract(inPS.WeightedPosition).Normalize();
		const diffuseFactor = llc.f2_t(llc.max(lightVecW.Dot(inPS.WeightedNormal.Normalized()), 0.0));
		const materialColor = inPS.WeightedUV.x > llc.f2_t(.2485) && inPS.WeightedUV.x < llc.f2_t(.2515) ? new llc.SColorFloat(llc.WHITE.rgb(), inPS.Material.Color.Diffuse.a) : new llc.SColorFloat(inPS.Material.Color.Diffuse);
		const diffuse = diffuseFactor ? materialColor.operatorMultiply(diffuseFactor).operatorMultiply(llc.max(.65, shaderRand(inPS.WeightedUV))) : new llc.SColorFloat(0, 0, 0, materialColor.a);
		diffuse.a = materialColor.a;
		const scaledUV = new llc.n2(llc.f2_t(inPS.WeightedUV.x * 2), inPS.WeightedUV.y, llc.f2_t);
		if (llc.f2_t(.0025) > scaledUV.LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(1, 1, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(1, 0, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(2, 1, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(2, 0, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(0, 1, llc.f2_t)).LengthSquared()) return 0;
		const converted = diffuse.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psGridRuler = function psGridRuler(constants, inPS, outputPixel) {
		const scaledUV = new llc.n2(llc.f2_t(inPS.WeightedUV.x * inPS.NodeConstants.NodeSize.x), llc.f2_t(inPS.WeightedUV.y * inPS.NodeConstants.NodeSize.z), llc.f2_t);
		if (llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(0, 0, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(inPS.NodeConstants.NodeSize.x, 0, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(0, inPS.NodeConstants.NodeSize.z, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(inPS.NodeConstants.NodeSize.x, inPS.NodeConstants.NodeSize.z, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(inPS.NodeConstants.NodeSize.x * .5, inPS.NodeConstants.NodeSize.z, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(inPS.NodeConstants.NodeSize.x * .5, 0, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(inPS.NodeConstants.NodeSize.x, inPS.NodeConstants.NodeSize.z * .5, llc.f2_t)).LengthSquared()
		 || llc.f2_t(.0025) > scaledUV.operatorSubtract(new llc.n2(0, inPS.NodeConstants.NodeSize.z * .5, llc.f2_t)).LengthSquared()) return 0;
		const lightVecW = constants.LightPosition.operatorSubtract(inPS.WeightedPosition).Normalize();
		const diffuseFactor = llc.max(lightVecW.Dot(inPS.WeightedNormal.Normalized()), 0.0);
		const materialColor = scaledUV.x > inPS.NodeConstants.NodeSize.x * .5 - .005 && scaledUV.x < inPS.NodeConstants.NodeSize.x * .5 + .005 || scaledUV.y > inPS.NodeConstants.NodeSize.z * .5 - .005 && scaledUV.y < inPS.NodeConstants.NodeSize.z * .5 + .005 ? new llc.SColorFloat(llc.WHITE.rgb(), inPS.Material.Color.Diffuse.a) : new llc.SColorFloat(inPS.Material.Color.Diffuse);
		const diffuse = diffuseFactor ? materialColor.operatorMultiply(diffuseFactor).operatorMultiply(llc.max(.65, shaderRand(inPS.WeightedUV))) : new llc.SColorFloat(0, 0, 0, materialColor.a);
		diffuse.a = materialColor.a;
		const converted = diffuse.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return (outputPixel.a << 24) | (outputPixel.r << 16) | (outputPixel.g << 8) | outputPixel.b;
	};

	llc.psCylinderIn = function psCylinderIn(constants, inPS, outputPixel) {
		const lightVecW = constants.LightPosition.operatorSubtract(inPS.WeightedPosition).Normalize();
		const diffuseFactor = llc.f2_t(llc.max(lightVecW.Dot(inPS.WeightedNormal.Normalized()), 0.0));
		const diffuse = diffuseFactor ? inPS.Material.Color.Diffuse.operatorMultiply(diffuseFactor).operatorMultiply(llc.max(.65, shaderRand(inPS.WeightedUV))) : new llc.SColorFloat(0, 0, 0, 1);
		diffuse.a = diffuseFactor ? inPS.Material.Color.Diffuse.a : 1;
		const converted = diffuse.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psCylinder = function psCylinder(constants, inPS, outputPixel) {
		const materialColor = llc.BROWN.operatorAdd(llc.ORANGE.operatorMultiply(.5));
		const lightVecW = constants.LightPosition.operatorSubtract(inPS.WeightedPosition).Normalize();
		const diffuse = llc.lightCalcDiffuse(materialColor, inPS.WeightedNormal, lightVecW);
		const ambient = materialColor.operatorMultiply(LIGHT_FACTOR_AMBIENT);
		const converted = ambient.operatorAdd(diffuse).Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psSphereAxis = function psSphereAxis(constants, inPS, outputPixel) {
		const relativeToCenter = new llc.n2(inPS.WeightedUV.x, inPS.WeightedUV.y, llc.f2_t).operatorSubtract(new llc.n2(.5, .5, llc.f2_t));
		relativeToCenter.x = llc.f2_t(relativeToCenter.x * 2);
		const surfaceColor = new llc.n2(0, 0, llc.f2_t).operatorSubtract(relativeToCenter).LengthSquared() < llc.f2_t(.0025)
			|| new llc.n2(1, 0, llc.f2_t).operatorSubtract(relativeToCenter).LengthSquared() < llc.f2_t(.0025)
			|| new llc.n2(-1, 0, llc.f2_t).operatorSubtract(relativeToCenter).LengthSquared() < llc.f2_t(.0025)
			|| new llc.n2(.5, 0, llc.f2_t).operatorSubtract(relativeToCenter).LengthSquared() < llc.f2_t(.0025)
			|| new llc.n2(-.5, 0, llc.f2_t).operatorSubtract(relativeToCenter).LengthSquared() < llc.f2_t(.0025)
			|| .5 - relativeToCenter.y < .05 || -.5 - relativeToCenter.y > -.05 ? llc.RED : llc.WHITE;
		const materialColor = new llc.SColorFloat(surfaceColor);
		const lightVecW = constants.LightPosition.operatorSubtract(inPS.WeightedPosition).Normalize();
		const specular = llc.lightCalcSpecular(constants.CameraPosition, LIGHT_FACTOR_SPECULAR_POWER, llc.WHITE, llc.WHITE, inPS.WeightedPosition, inPS.WeightedNormal, lightVecW);
		const diffuse = llc.lightCalcDiffuse(materialColor, inPS.WeightedNormal, lightVecW);
		const ambient = materialColor.operatorMultiply(LIGHT_FACTOR_AMBIENT);
		const result = surfaceColor.g === 0 ? new llc.SColorFloat(llc.RED) : ambient.operatorAdd(diffuse).operatorAdd(specular).Clamp();
		const converted = result.ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psSphereSolid = function psSphereSolid(constants, inPS, outputPixel) {
		const converted = shaderPlanet(constants, inPS).ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psSphereMeridian = function psSphereMeridian(constants, inPS, outputPixel) {
		const relativeToCenter = new llc.n2(inPS.WeightedUV.x, inPS.WeightedUV.y, llc.f2_t).operatorSubtract(new llc.n2(.5, .5, llc.f2_t));
		relativeToCenter.x = llc.f2_t(relativeToCenter.x * 2);
		let materialColor = new llc.SColorFloat(inPS.Material.Color.Diffuse);
		let shade = false, ambientFactor = LIGHT_FACTOR_AMBIENT;
		const lightVecW = constants.LightPosition.operatorSubtract(inPS.WeightedPosition).Normalize();
		const normal = inPS.WeightedNormal.Normalized();
		const diffuseFactor = llc.f2_t(normal.Dot(lightVecW));
		if (relativeToCenter.LengthSquared() >= llc.f2_t(.030625)) {
			materialColor = relativeToCenter.y > .20 || relativeToCenter.y < -.20 ? new llc.SColorFloat(llc.WHITE) : new llc.SColorFloat(inPS.Material.Color.Diffuse);
			shade = true;
		}
		else {
			const surfaceColor = shaderSamplePS(inPS, 0, new llc.n2(llc.f2_t(relativeToCenter.x * 2 + .5), llc.f2_t(relativeToCenter.y * 2 + .5), llc.f2_t));
			if (surfaceColor.r + surfaceColor.g + surfaceColor.b !== 0) {
				materialColor = new llc.SColorFloat(llc.WHITE);
				shade = llc.u2_t(shaderRand(inPS.WeightedUV.operatorMultiply(diffuseFactor)) * 10) % 2 !== 0;
				ambientFactor = llc.f2_t(.35);
			}
			else { materialColor = new llc.SColorFloat(llc.BLACK); shade = true; }
		}
		if (shade) {
			if (diffuseFactor < 0) {
				ambientFactor = llc.f2_t(ambientFactor + shaderRand(inPS.WeightedUV.operatorMultiply(diffuseFactor)) * diffuseFactor * -.25);
				materialColor = materialColor.operatorMultiply(ambientFactor).Clamp();
			}
			else {
				const specular = llc.lightCalcSpecular(constants.CameraPosition, LIGHT_FACTOR_SPECULAR_POWER, llc.WHITE, llc.WHITE, inPS.WeightedPosition, normal, lightVecW);
				const diffuse = materialColor.operatorMultiply(llc.max(0.0, diffuseFactor));
				const ambient = materialColor.operatorMultiply(ambientFactor);
				materialColor = ambient.operatorAdd(diffuse).operatorAdd(specular).Clamp();
			}
		}
		materialColor.a = inPS.Material.Color.Diffuse.a;
		const converted = materialColor.ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psOrbit = function psOrbit(constants, inPS, outputPixel) {
		const margin = llc.f2_t(.00025), u = inPS.WeightedUV.x;
		const markCenter = u > 0 && u < margin || Math.abs(u - .25) < margin || Math.abs(u - .5) < margin || Math.abs(u - .75) < margin || u > 1 - margin && u < 1;
		const diffuseFactor = llc.f2_t(llc.max(0.0, Math.sin(inPS.WeightedPosition.Length() * 1200 + constants.Time * 10)));
		const scaledUV = new llc.n2(llc.f2_t(u * inPS.NodeConstants.NodeSize.x), llc.f2_t(inPS.WeightedUV.y * inPS.NodeConstants.NodeSize.z), llc.f2_t);
		const nodeZ = inPS.NodeConstants.NodeSize.z ? inPS.NodeConstants.NodeSize.z : 1;
		const randFactor = llc.f2_t(llc.max(0.0, Math.sin((scaledUV.operatorSubtract(new llc.n2(inPS.NodeConstants.NodeSize.x * .5, nodeZ * .5, llc.f2_t)).Length() - constants.Time * (.005 / nodeZ)) * llc.math_pi * 100)));
		const diffuse = inPS.Material.Color.Diffuse;
		let materialColor = diffuse.operatorMultiply(2.0);
		if (markCenter) materialColor = new llc.SColorFloat(materialColor.r + llc.max(0.0, diffuse.b * diffuseFactor * 2) + llc.max(0.0, diffuse.g * randFactor), materialColor.g + llc.max(0.0, diffuse.r * diffuseFactor * 2) + llc.max(0.0, diffuse.b * randFactor), materialColor.b + llc.max(0.0, diffuse.g * diffuseFactor * 2) + llc.max(0.0, diffuse.r * randFactor), llc.max(diffuse.a * diffuseFactor * 4, .25));
		else materialColor.a = llc.f2_t(diffuse.a * diffuseFactor * (1.0 - Math.abs(inPS.WeightedUV.y - .5) * 2));
		materialColor.operatorAddAssign(materialColor.operatorMultiply(randFactor));
		const converted = materialColor.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psSunfire = function psSunfire(constants, inPS, outputPixel) {
		const scaledUV = new llc.n2(llc.f2_t(inPS.WeightedUV.x * inPS.NodeConstants.NodeSize.x), llc.f2_t(inPS.WeightedUV.y * inPS.NodeConstants.NodeSize.z), llc.f2_t);
		const diffuseFactor = llc.f2_t(llc.max(0.0, Math.sin(new llc.n2(llc.f2_t(inPS.WeightedPosition.x * 10), llc.f2_t(inPS.WeightedPosition.z * 10), llc.f2_t).Length() * 1200 + constants.Time * 20)));
		const fromCenter = inPS.WeightedPosition.operatorMultiply(10).operatorSubtract(inPS.NodeConstants.NodeSize.operatorMultiply(.5));
		const nodeZ = inPS.NodeConstants.NodeSize.z ? inPS.NodeConstants.NodeSize.z : 1;
		const randFactor = llc.f2_t(llc.max(0.0, Math.sin((fromCenter.Length() * 1000 - constants.Time * (.005 / nodeZ)) * llc.math_pi * 1000)));
		const diffuse = inPS.Material.Color.Diffuse;
		const doubled = diffuse.operatorMultiply(2.0);
		const materialColor = new llc.SColorFloat(doubled.r + llc.max(0.0, diffuse.b * diffuseFactor * 2) + llc.max(0.0, diffuse.g * randFactor), doubled.g + llc.max(0.0, diffuse.r * diffuseFactor * 2) + llc.max(0.0, diffuse.b * randFactor), doubled.b + llc.max(0.0, diffuse.g * diffuseFactor * .1), llc.max(diffuse.a * diffuseFactor * 2, .125));
		materialColor.operatorAddAssign(materialColor.operatorMultiply(randFactor));
		const converted = materialColor.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		void scaledUV;
		return 0;
	};

	llc.psGravityCenter = function psGravityCenter(constants, inPS, outputPixel) {
		const margin = llc.f2_t(.00025), u = inPS.WeightedUV.x;
		const markCenter = u > 0 && u < margin || Math.abs(u - .25) < margin || Math.abs(u - .5) < margin || Math.abs(u - .75) < margin || u > 1 - margin && u < 1;
		let diffuseFactor = llc.f2_t(llc.max(0.0, Math.sin(new llc.n2(inPS.WeightedPosition.x, inPS.WeightedPosition.z, llc.f2_t).Length() * 1200 + constants.Time * 10)));
		diffuseFactor = llc.f2_t(diffuseFactor * llc.max(0.0, Math.sin(new llc.n2(inPS.WeightedPosition.x, inPS.WeightedPosition.y, llc.f2_t).Length() * 1200 + constants.Time * 10)));
		const nodeZ = inPS.NodeConstants.NodeSize.z ? inPS.NodeConstants.NodeSize.z : 1;
		const randFactor = llc.f2_t(llc.max(0.0, Math.sin((inPS.WeightedPosition.operatorSubtract(inPS.NodeConstants.NodeSize.operatorMultiply(.5)).Length() - constants.Time * (.005 / nodeZ)) * llc.math_pi * 100)));
		const diffuse = inPS.Material.Color.Diffuse;
		let materialColor = diffuse.operatorMultiply(2.0);
		if (markCenter) materialColor = new llc.SColorFloat(materialColor.r + llc.max(0.0, diffuse.b * diffuseFactor * 2) + llc.max(0.0, diffuse.g * randFactor), materialColor.g + llc.max(0.0, diffuse.r * diffuseFactor * 2) + llc.max(0.0, diffuse.b * randFactor), materialColor.b + llc.max(0.0, diffuse.g * diffuseFactor * 2) + llc.max(0.0, diffuse.r * randFactor), llc.max(diffuse.a * diffuseFactor * 4, .25));
		else materialColor.a = llc.f2_t(diffuse.a * diffuseFactor * (1.0 - Math.abs(inPS.WeightedUV.y - .5) * 2));
		materialColor.operatorAddAssign(materialColor.operatorMultiply(randFactor));
		const converted = materialColor.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psSun = function psSun(constants, inPS, outputPixel) {
		const relativeToCenter = inPS.WeightedUV.operatorSubtract(new llc.n2(.5, .5, llc.f2_t));
		relativeToCenter.x = llc.f2_t(relativeToCenter.x * 2);
		const sinTime = llc.f2_t(Math.sin(constants.Time));
		const weightUV = llc.f2_t(Math.abs(shaderRand(inPS.WeightedUV) * .75) + Math.abs(sinTime * .25));
		const weightCenter = llc.f2_t(Math.abs(shaderRand(relativeToCenter) * .75) + Math.abs(sinTime * .25));
		const colorFactor = llc.f2_t(Math.abs(shaderRand(inPS.WeightedUV.operatorMultiply(llc.f2_t(Math.sin(constants.Time * 2))))) + .5);
		const sampleColor = shaderSamplePS(inPS, 0, inPS.WeightedUV.operatorMultiply(weightUV));
		const randColor = new llc.SColorFloat(1, llc.f2_t(.5 * weightCenter + .5), llc.f2_t(.15 * weightCenter), 1);
		const colorBody = new llc.SColorFloat(llc.f2_t(sampleColor.r * .25 + sampleColor.r * Math.abs(sinTime) + randColor.r), llc.f2_t(sampleColor.g * .25 + sampleColor.g * .25 * Math.abs(sinTime) + randColor.g), llc.f2_t(sampleColor.b * .25 + randColor.b), inPS.Material.Color.Diffuse.a);
		const randWeight = llc.f2_t(weightCenter * .25), markerRadius = llc.f2_t(.05);
		const markY = markerRadius >= .5 - relativeToCenter.y || markerRadius <= -.5 - relativeToCenter.y;
		const markX = relativeToCenter.LengthSquared() <= markerRadius * markerRadius || relativeToCenter.operatorSubtract(new llc.n2(1, 0, llc.f2_t)).LengthSquared() <= markerRadius * markerRadius || relativeToCenter.operatorSubtract(new llc.n2(-1, 0, llc.f2_t)).LengthSquared() <= markerRadius * markerRadius;
		const markZ = relativeToCenter.operatorSubtract(new llc.n2(.5, 0, llc.f2_t)).LengthSquared() <= markerRadius * markerRadius || relativeToCenter.operatorSubtract(new llc.n2(-.5, 0, llc.f2_t)).LengthSquared() <= markerRadius * markerRadius;
		const surfaceColor = markX ? new llc.SColorFloat(1, randWeight, randWeight, colorBody.a) : markY ? new llc.SColorFloat(randWeight, 1, randWeight, colorBody.a) : markZ ? new llc.SColorFloat(randWeight, randWeight, 1, colorBody.a) : colorBody;
		surfaceColor.operatorMultiplyAssign(colorFactor);
		surfaceColor.a = inPS.Material.Color.Diffuse.a;
		const converted = surfaceColor.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psTerrestrial = function psTerrestrial(constants, inPS, outputPixel) {
		const converted = shaderPlanet(constants, inPS).ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psEarth = function psEarth(constants, inPS, outputPixel) {
		const lightVecW = constants.LightPosition.operatorSubtract(inPS.WeightedPosition).Normalize();
		const lightFactor = llc.f2_t(inPS.WeightedNormal.Normalized().Dot(lightVecW));
		const dayTexture = shaderSampleNearestPS(inPS, 0, inPS.WeightedUV);
		const nightTexture = shaderSampleNearestPS(inPS, 1, inPS.WeightedUV);
		const dayColor = dayTexture.operatorMultiply(llc.max(lightFactor, 0.0));
		const nightFactor = llc.f2_t(llc.max(-lightFactor, 0.0));
		const finalColor = llc.interpolate_linear(dayColor, nightTexture, nightFactor);
		finalColor.a = inPS.Material.Color.Diffuse.a;
		const converted = finalColor.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psGasGiant = function psGasGiant(constants, inPS, outputPixel) {
		const converted = shaderPlanet(constants, inPS).ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};
	llc.psIceGiant = function psIceGiant(constants, inPS, outputPixel) {
		const converted = shaderPlanet(constants, inPS).ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};
	llc.psDwarf = function psDwarf(constants, inPS, outputPixel) {
		const converted = shaderPlanet(constants, inPS).ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};
	llc.psMassiveSolid = function psMassiveSolid(constants, inPS, outputPixel) {
		const converted = shaderPlanet(constants, inPS).ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psCloud = function psCloud(constants, inPS, outputPixel) {
		const cloudColor = shaderSampleNearestPS(inPS, 0, inPS.WeightedUV);
		const cloudMask = shaderSampleNearestPS(inPS, 1, inPS.WeightedUV);
		const lightDelta = constants.LightPosition.operatorSubtract(inPS.WeightedPosition);
		const lightDistance = lightDelta.Length();
		const lightVecW = lightDelta.Normalized();
		const diffuseFactor = llc.f2_t(llc.max(0.0, inPS.WeightedNormal.Normalized().Dot(lightVecW)));
		const attenuation = 1.0 + .001 * lightDistance + .001 * lightDistance * lightDistance;
		const ambientLight = new llc.SColorFloat(.05, .05, .07, 1);
		const finalColor = cloudColor.operatorMultiply(ambientLight.operatorAdd(new llc.SColorFloat(1, 1, 1, 1).operatorMultiply(diffuseFactor / attenuation)));
		finalColor.a = llc.f2_t((1.0 - cloudMask.r) * inPS.Material.Color.Diffuse.a);
		const converted = finalColor.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};

	llc.psClouds = function psClouds(constants, inPS, outputPixel) { return llc.psCloud(constants, inPS, outputPixel); };

	llc.psBackgroundMilkyWay = function psBackgroundMilkyWay(constants, inPS, outputPixel) {
		const materialColor = shaderSamplePS(inPS, 0, inPS.WeightedUV);
		const cubicColor = materialColor.operatorMultiply(materialColor).operatorMultiply(materialColor).operatorMultiply(materialColor);
		const randWeight = llc.f2_t(.5 + .5 * shaderRand(inPS.WeightedUV));
		const sinTime = llc.f2_t(Math.sin(constants.Time));
		const randWaveR = llc.f2_t(.5 + .5 * shaderRand(inPS.WeightedUV.operatorMultiply(sinTime)));
		const randWaveG = llc.f2_t(.5 + .5 * shaderRand(inPS.WeightedUV.operatorMultiply(sinTime).operatorMultiply(2)));
		const randWaveB = llc.f2_t(.5 + .5 * shaderRand(inPS.WeightedUV.operatorMultiply(sinTime).operatorMultiply(3)));
		const colorFactor = llc.f2_t(Math.abs(randWaveR - randWeight));
		if (colorFactor > llc.f2_t(.2)) return 0;
		const nodeZ = inPS.NodeConstants.NodeSize.z ? inPS.NodeConstants.NodeSize.z : 1;
		const scaledUV = new llc.n2(llc.f2_t(inPS.WeightedUV.x * inPS.NodeConstants.NodeSize.x), llc.f2_t(inPS.WeightedUV.y * nodeZ), llc.f2_t);
		const randFactor = llc.f2_t(.25 + llc.max(0.0, Math.sin((scaledUV.operatorSubtract(new llc.n2(inPS.NodeConstants.NodeSize.x * .5, nodeZ * .5, llc.f2_t)).Length() - constants.Time * (.005 / nodeZ)) * llc.math_pi * 100)));
		const randWaveColor = new llc.SColorFloat(llc.max(0.0, randWaveR * .95), llc.max(0.0, randWaveG * .50), llc.max(0.0, randWaveB * .125), 1);
		const finalColor = cubicColor.operatorMultiply(cubicColor).operatorMultiply(randWaveColor).operatorMultiply(randFactor).operatorMultiply(4.0).operatorAdd(cubicColor.operatorMultiply(colorFactor));
		finalColor.a = llc.f2_t(llc.max(finalColor.r, llc.max(finalColor.g, finalColor.b)) * inPS.Material.Color.Diffuse.a);
		const converted = finalColor.Clamp().ToBGRA();
		outputPixel.b = converted.b; outputPixel.g = converted.g; outputPixel.r = converted.r; outputPixel.a = converted.a;
		return 0;
	};
	void PIXEL_BLACK_NUMBER;
})(globalThis.llc || (globalThis.llc = {}));
