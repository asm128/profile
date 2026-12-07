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

	llc.loadPlanet = function loadPlanet(body, source) {
		body.Subtype = llc.bodySubtypeFromString(source.subtype === undefined ? "" : source.subtype);
		body.Density = llc.u2_t(source.density); body.Gravity = llc.f2_t(source.gravity); body.Perihelion = llc.f2_t(source.perihelion); body.Aphelion = llc.f2_t(source.aphelion);
		body.MeanTemperature = llc.u2_t(source.mean_temperature); body.SurfacePressure = llc.u2_t(source.surface_pressure); body.NumberOfMoons = llc.u2_t(source.number_of_moons);
		body.RingSystem = Boolean(source.ring_system); body.GlobalMagneticField = Boolean(source.global_magnetic_field); body.LengthOfDay = llc.f2_t(source.length_of_day);
		return 0;
	};

	llc.loadStar = function loadStar(body, source) {
		body.Gm = llc.u2_t(source.gm); body.Volume = llc.u2_t(source.volume); body.VolumetricMeanRadius = llc.u2_t(source.volumetric_mean_radius); body.MeanDensity = llc.u2_t(source.mean_density);
		body.SurfaceGravity = llc.f2_t(source.surface_gravity); body.Ellipticity = llc.f2_t(source.ellipticity); body.MomentOfInertia = llc.f2_t(source.moment_of_inertia);
		body.VisualMagnitude = llc.f2_t(source.visual_magnitude); body.AbsoluteMagnitude = llc.f2_t(source.absolute_magnitude); body.Luminosity = llc.f2_t(source.luminosity);
		body.MassConversionRate = llc.u2_t(source.mass_conversion_rate); body.MeanEnergyProduction = llc.f2_t(source.mean_energy_production); body.SurfaceEmission = llc.f2_t(source.surface_emission);
		body.CentralPressure = llc.f2_t(source.central_pressure); body.CentralTemperature = llc.f2_t(source.central_temperature); body.CentralDensity = llc.f2_t(source.central_density);
		return 0;
	};

	llc.loadCelestialBody = function loadCelestialBody(body, type, source) {
		body.EscapeVelocity = llc.f2_t(source.escape_velocity); body.Mass = llc.f2_t(source.mass); body.Diameter = llc.u2_t(source.diameter); body.Orbit.Radius = llc.f2_t(source.distance_from_sun);
		body.EscapeVelocity = llc.f2_t(source.escape_velocity); body.Body.RotationPeriod = llc.f2_t(source.rotation_period); body.Orbit.RotationPeriod = llc.f2_t(source.orbital_period);
		body.OrbitalVelocity = llc.f2_t(source.orbital_velocity); body.Orbit.AxialTilt = llc.f2_t(source.orbital_inclination); body.OrbitalEccentricity = llc.f2_t(source.orbital_eccentricity); body.Body.AxialTilt = llc.f2_t(source.obliquity_to_orbit);
		body.Body.Radius = llc.f2_t(body.Diameter * Math.fround(.5)); body.Body.TiltAxis = llc.AXIS.X_POSITIVE; body.Orbit.TiltAxis = llc.AXIS.Y_NEGATIVE;
		switch (type) {
		default:
		case llc.CELESTIAL_BODY.Planet: llc.loadPlanet(body.Detail.Planet, source); break;
		case llc.CELESTIAL_BODY.Star: llc.loadStar(body.Detail.Star, source); break;
		}
		return 0;
	};

	llc.printStar = function printStar(body) { console.info(body); return 0; };
	llc.printPlanet = function printPlanet(body) { console.info(body); return 0; };
	llc.printCelestialBody = function printCelestialBody(body, type) { console.info(body); return type === llc.CELESTIAL_BODY.Star ? llc.printStar(body.Detail.Star) : llc.printPlanet(body.Detail.Planet); };
})(globalThis.llc || (globalThis.llc = {}));
