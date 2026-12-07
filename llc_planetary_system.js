(function (llc) {
	"use strict";

	llc.SCelestialBodyMap = class SCelestialBodyMap {
		constructor() { this.Keys = []; this.Values = []; }
		get size() { return this.Keys.length; }
		push_back(key, value) { this.Keys.push(key); this.Values.push(value); return this.Keys.length - 1; }
		find(key) { return this.Keys.indexOf(key); }
	};

	llc.SPlanetarySystem = class SPlanetarySystem {
		constructor() {
			this.Body = new llc.SCelestialBodyMap(); this.Type = []; this.Parent = [];
			this.ImageColor = []; this.ImageLight = []; this.ImageCloudColor = []; this.ImageCloudAlpha = []; this.Shader = [];
		}
	};

	llc.planetarySystemSetup = function planetarySystemSetup(solarSystem, jsonData) {
		const stellarBodyNames = Object.keys(jsonData);
		const bodyParentNames = [];
		let indexFurthest = 0;
		let distanceFurthest = 0;
		for (let indexPlanet = 0; indexPlanet < stellarBodyNames.length; ++indexPlanet) {
			const bodyName = stellarBodyNames[indexPlanet];
			const source = jsonData[bodyName];
			bodyParentNames.push(source.parent === undefined ? "" : String(source.parent));
			const bodyType = llc.bodyTypeFromString(source.type === undefined ? "" : source.type);
			const bodyProperties = new llc.SCelestialBody();
			llc.loadCelestialBody(bodyProperties, bodyType, source);
			if (distanceFurthest < bodyProperties.Orbit.Radius) { distanceFurthest = bodyProperties.Orbit.Radius; indexFurthest = indexPlanet; }
			solarSystem.Type.push(bodyType); solarSystem.Body.push_back(bodyName, bodyProperties);
			solarSystem.ImageColor.push(source.image_color === undefined ? "" : String(source.image_color));
			solarSystem.ImageLight.push(source.image_light === undefined ? "" : String(source.image_light));
			solarSystem.ImageCloudColor.push(source.image_cloud_color === undefined ? "" : String(source.image_cloud_color));
			solarSystem.ImageCloudAlpha.push(source.image_cloud_alpha === undefined ? "" : String(source.image_cloud_alpha));
			solarSystem.Shader.push(source.shader === undefined ? "" : String(source.shader));
		}
		for (let indexPlanet = 0; indexPlanet < solarSystem.Body.Keys.length; ++indexPlanet)
			solarSystem.Parent.push(solarSystem.Body.Keys.indexOf(bodyParentNames[indexPlanet]));
		return indexFurthest;
	};
})(globalThis.llc || (globalThis.llc = {}));
