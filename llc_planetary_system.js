(function (llc) {
	"use strict";

	llc.SPlanetarySystem = class SPlanetarySystem {
		constructor() {
			this.Body = new llc.linear_map_pod(); this.Type = []; this.Parent = [];
			this.ImageColor = []; this.ImageLight = []; this.ImageCloudColor = []; this.ImageCloudAlpha = []; this.Shader = [];
		}
	};

	llc.planetarySystemSetup = function planetarySystemSetup(solarSystem, jsonData) {
		if (typeof jsonData === "string") {
			const file = new llc.SJSONFile();
			if (llc.jsonFileRead(file, jsonData) < 0) return -1;
			return llc.planetarySystemSetup(solarSystem, file.Reader);
		}
		const stellarBodyNames = [], stellarBodyIndices = [];
		if (llc.jsonObjectKeyList(jsonData, 0, stellarBodyIndices, stellarBodyNames) < 0) return -1;
		const bodyParentNames = [];
		let indexFurthest = 0;
		let distanceFurthest = 0;
		for (let indexPlanet = 0; indexPlanet < stellarBodyIndices.length; ++indexPlanet) {
			const bodyName = stellarBodyNames[indexPlanet];
			const bodyIndex = stellarBodyIndices[indexPlanet] + 2;
			const parentIndex = llc.jsonObjectValueGet(jsonData, bodyIndex, "parent");
			bodyParentNames.push(parentIndex < 0 ? "" : jsonData.View[parentIndex]);
			const typeIndex = llc.jsonObjectValueGet(jsonData, bodyIndex, "type");
			if (typeIndex < 0) continue;
			const bodyType = llc.bodyTypeFromString(jsonData.View[typeIndex]);
			const bodyProperties = new llc.SCelestialBody();
			if (llc.loadCelestialBody(bodyProperties, bodyType, jsonData, bodyIndex) < 0) continue;
			if (distanceFurthest < bodyProperties.Orbit.Radius) { distanceFurthest = bodyProperties.Orbit.Radius; indexFurthest = indexPlanet; }
			solarSystem.Type.push(bodyType); solarSystem.Body.push_back(bodyName, bodyProperties);
			const loadStringProperty = function loadStringProperty(values, propertyName) { const index = llc.jsonObjectValueGet(jsonData, bodyIndex, propertyName); return values.push(index < 0 ? "" : jsonData.View[index]) - 1; };
			if (loadStringProperty(solarSystem.ImageColor, "image_color") < 0) return -1;
			if (loadStringProperty(solarSystem.ImageLight, "image_light") < 0) return -1;
			if (loadStringProperty(solarSystem.ImageCloudColor, "image_cloud_color") < 0) return -1;
			if (loadStringProperty(solarSystem.ImageCloudAlpha, "image_cloud_alpha") < 0) return -1;
			if (loadStringProperty(solarSystem.Shader, "shader") < 0) return -1;
		}
		for (let indexPlanet = 0; indexPlanet < solarSystem.Body.Keys.length; ++indexPlanet)
			solarSystem.Parent.push(solarSystem.Body.find(bodyParentNames[indexPlanet]));
		return indexFurthest;
	};
})(globalThis.llc || (globalThis.llc = {}));
