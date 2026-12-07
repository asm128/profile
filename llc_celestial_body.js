(function (llc) {
	"use strict";

	llc.CELESTIAL_BODY = Object.freeze({System: 0, Orbit: 1, Star: 2, Planet: 3, Moon: 4});
	llc.PLANET_TYPE = Object.freeze({Dwarf: 0, Terrestrial: 1, GasGiant: 2, IceGiant: 3, MassiveSolid: 4});

	llc.SDetailStar = class SDetailStar {
		constructor() {
			this.SurfaceGravity = 0; this.CentralPressure = 0; this.CentralDensity = 0; this.Luminosity = 0; this.SurfaceEmission = 0;
			this.MeanDensity = 0; this.Gm = 0; this.Volume = 0; this.VolumetricMeanRadius = 0;
			this.Ellipticity = 0; this.MomentOfInertia = 0; this.VisualMagnitude = 0; this.AbsoluteMagnitude = 0;
			this.MassConversionRate = 0; this.MeanEnergyProduction = 0; this.CentralTemperature = 0;
		}
	};

	llc.SDetailPlanet = class SDetailPlanet {
		constructor() {
			this.Gravity = 0; this.SurfacePressure = 0; this.Density = 0; this.MeanTemperature = 0; this.NumberOfMoons = 0;
			this.RadiusPolar = 0; this.RadiusEquatorial = 0; this.Perihelion = 0; this.Aphelion = 0; this.LengthOfDay = 0;
			this.RingSystem = false; this.GlobalMagneticField = false; this.Subtype = 0;
		}
	};

	llc.SCelestialBody = class SCelestialBody extends llc.SOrbiter {
		constructor() {
			super();
			this.Mass = 0; this.Diameter = 0; this.OrbitalVelocity = 0; this.OrbitalEccentricity = 0; this.EscapeVelocity = 0;
			this.Detail = {Planet: new llc.SDetailPlanet(), Star: new llc.SDetailStar()};
		}
	};

	llc.bodyTypeFromString = function bodyTypeFromString(bodyType) {
		if (String(bodyType).length < 2) return 255;
		return llc.get_value_camelcased(llc.CELESTIAL_BODY, String(bodyType), 255);
	};
	llc.bodySubtypeFromString = function bodySubtypeFromString(bodyType) {
		if (String(bodyType).length < 2) return 255;
		return llc.get_value_camelcased(llc.PLANET_TYPE, String(bodyType), 255);
	};

	llc.loadPlanet = function loadPlanet(body, reader, index) {
		const value = {Value: ""};
		llc.jsonObjectGetAsString(reader, index, "subtype", value); body.Subtype = llc.bodySubtypeFromString(value.Value);
		if (llc.jsonObjectGetAsInteger(reader, index, "density", value, llc.u2_t) >= 0) body.Density = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "gravity", value, llc.f2_t) >= 0) body.Gravity = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "perihelion", value, llc.f2_t) >= 0) body.Perihelion = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "aphelion", value, llc.f2_t) >= 0) body.Aphelion = value.Value;
		if (llc.jsonObjectGetAsInteger(reader, index, "mean_temperature", value, llc.u2_t) >= 0) body.MeanTemperature = value.Value;
		if (llc.jsonObjectGetAsInteger(reader, index, "surface_pressure", value, llc.u2_t) >= 0) body.SurfacePressure = value.Value;
		if (llc.jsonObjectGetAsInteger(reader, index, "number_of_moons", value, llc.u2_t) >= 0) body.NumberOfMoons = value.Value;
		if (llc.jsonObjectGetAsBoolean(reader, index, "ring_system", value) >= 0) body.RingSystem = value.Value;
		if (llc.jsonObjectGetAsBoolean(reader, index, "global_magnetic_field", value) >= 0) body.GlobalMagneticField = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "length_of_day", value, llc.f2_t) >= 0) body.LengthOfDay = value.Value;
		return 0;
	};

	llc.loadStar = function loadStar(body, reader, index) {
		const value = {Value: 0};
		if (llc.jsonObjectGetAsInteger(reader, index, "gm", value, llc.u2_t) >= 0) body.Gm = value.Value;
		if (llc.jsonObjectGetAsInteger(reader, index, "volume", value, llc.u2_t) >= 0) body.Volume = value.Value;
		if (llc.jsonObjectGetAsInteger(reader, index, "volumetric_mean_radius", value, llc.u2_t) >= 0) body.VolumetricMeanRadius = value.Value;
		if (llc.jsonObjectGetAsInteger(reader, index, "mean_density", value, llc.u2_t) >= 0) body.MeanDensity = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "surface_gravity", value, llc.f2_t) >= 0) body.SurfaceGravity = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "ellipticity", value, llc.f2_t) >= 0) body.Ellipticity = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "moment_of_inertia", value, llc.f2_t) >= 0) body.MomentOfInertia = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "visual_magnitude", value, llc.f2_t) >= 0) body.VisualMagnitude = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "absolute_magnitude", value, llc.f2_t) >= 0) body.AbsoluteMagnitude = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "luminosity", value, llc.f2_t) >= 0) body.Luminosity = value.Value;
		if (llc.jsonObjectGetAsInteger(reader, index, "mass_conversion_rate", value, llc.u2_t) >= 0) body.MassConversionRate = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "mean_energy_production", value, llc.f2_t) >= 0) body.MeanEnergyProduction = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "surface_emission", value, llc.f2_t) >= 0) body.SurfaceEmission = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "central_pressure", value, llc.f2_t) >= 0) body.CentralPressure = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "central_temperature", value, llc.f2_t) >= 0) body.CentralTemperature = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "central_density", value, llc.f2_t) >= 0) body.CentralDensity = value.Value;
		return 0;
	};

	llc.loadCelestialBody = function loadCelestialBody(body, type, reader, index) {
		const value = {Value: 0};
		if (llc.jsonObjectGetAsDecimal(reader, index, "escape_velocity", value, llc.f2_t) >= 0) body.EscapeVelocity = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "mass", value, llc.f2_t) >= 0) body.Mass = value.Value;
		if (llc.jsonObjectGetAsInteger(reader, index, "diameter", value, llc.u2_t) >= 0) body.Diameter = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "distance_from_sun", value, llc.f2_t) >= 0) body.Orbit.Radius = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "escape_velocity", value, llc.f2_t) >= 0) body.EscapeVelocity = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "rotation_period", value, llc.f2_t) >= 0) body.Body.RotationPeriod = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "orbital_period", value, llc.f2_t) >= 0) body.Orbit.RotationPeriod = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "orbital_velocity", value, llc.f2_t) >= 0) body.OrbitalVelocity = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "orbital_inclination", value, llc.f2_t) >= 0) body.Orbit.AxialTilt = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "orbital_eccentricity", value, llc.f2_t) >= 0) body.OrbitalEccentricity = value.Value;
		if (llc.jsonObjectGetAsDecimal(reader, index, "obliquity_to_orbit", value, llc.f2_t) >= 0) body.Body.AxialTilt = value.Value;
		body.Body.Radius = llc.f2_t(body.Diameter * Math.fround(.5)); body.Body.TiltAxis = llc.AXIS.X_POSITIVE; body.Orbit.TiltAxis = llc.AXIS.Y_NEGATIVE;
		switch (type) {
		default:
		case llc.CELESTIAL_BODY.Planet: llc.loadPlanet(body.Detail.Planet, reader, index); break;
		case llc.CELESTIAL_BODY.Star: llc.loadStar(body.Detail.Star, reader, index); break;
		}
		return 0;
	};

	llc.printStar = function printStar(body) { console.info(body); return 0; };
	llc.printPlanet = function printPlanet(body) { console.info(body); return 0; };
	llc.printCelestialBody = function printCelestialBody(body, type) { console.info(body); return type === llc.CELESTIAL_BODY.Star ? llc.printStar(body.Detail.Star) : llc.printPlanet(body.Detail.Planet); };
})(globalThis.llc || (globalThis.llc = {}));
