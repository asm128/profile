(function (llc) {
	"use strict";

	llc.initOrbitRotation = function initOrbitRotation(orbitForces, rotationAxis, orbitOrientation, rotationPeriod, rotationUnit) {
		orbitForces.Velocity = new llc.n3(0, 0, 0, llc.f2_t);
		orbitForces.Acceleration = new llc.n3(0, 0, 0, llc.f2_t);
		orbitForces.Rotation = new llc.n3(0, 0, 0, llc.f2_t);
		llc.orbitRotation(rotationAxis, rotationPeriod, rotationUnit, orbitOrientation, orbitForces.Rotation);
		return 0;
	};

	llc.initOrbitCenter = function initOrbitCenter(orbitCenter, rotationAxis, orbitalInclination, orbitRadius) {
		orbitCenter.Position = new llc.n3(0, 0, 0, llc.f2_t);
		orbitCenter.Orientation = new llc.quat(0, 0, 0, 1, llc.f2_t);
		llc.orientationFromEuler(rotationAxis, orbitalInclination, orbitCenter.Orientation);
		switch (rotationAxis) {
		case llc.AXIS.X_NEGATIVE:
		case llc.AXIS.X_POSITIVE: orbitCenter.Position.x = llc.f2_t(orbitRadius); break;
		case llc.AXIS.Y_NEGATIVE:
		case llc.AXIS.Y_POSITIVE: orbitCenter.Position.y = llc.f2_t(orbitRadius); break;
		case llc.AXIS.Z_NEGATIVE:
		case llc.AXIS.Z_POSITIVE: orbitCenter.Position.z = llc.f2_t(orbitRadius); break;
		}
		return 0;
	};

	llc.initOrbit = function initOrbit(orbitCenter, orbitForces, orbit) {
		llc.initOrbitCenter(orbitCenter, orbit.RotationAxis, orbit.AxialTilt, orbit.Radius);
		return llc.initOrbitRotation(orbitForces, orbit.RotationAxis, orbitCenter.Orientation, orbit.RotationPeriod, orbit.RotationUnit);
	};

	llc.initOrbiterOrbit = function initOrbiterOrbit(first, second, third, fourth, fifth) {
		if (first instanceof llc.SOrbiter) {
			if (second instanceof llc.SRigidBodyIntegrator)
				return llc.initOrbiterOrbit(second.Centers[third], second.Forces[third], first.Orbit.AxialTilt, first.Orbit.RotationPeriod, fourth);
			return llc.initOrbiterOrbit(second, third, first.Orbit.AxialTilt, first.Orbit.RotationPeriod, fourth);
		}
		const orbitCenter = first, orbitForces = second, orbitalInclination = third, rotationPeriod = fourth, rotationUnit = fifth;
		orbitCenter.Position = new llc.n3(0, 0, 0, llc.f2_t); orbitCenter.Orientation = new llc.quat(0, 0, 0, 1, llc.f2_t);
		orbitForces.Velocity = new llc.n3(0, 0, 0, llc.f2_t); orbitForces.Acceleration = new llc.n3(0, 0, 0, llc.f2_t); orbitForces.Rotation = new llc.n3(0, 0, 0, llc.f2_t);
		llc.orientationFromEuler(llc.AXIS.X_POSITIVE, orbitalInclination, orbitCenter.Orientation);
		llc.orbitRotation(llc.AXIS.Y_NEGATIVE, rotationPeriod, rotationUnit, orbitCenter.Orientation, orbitForces.Rotation);
		return 0;
	};

	llc.initOrbiterCenter = function initOrbiterCenter(first, second, third, fourth) {
		if (first instanceof llc.SOrbiter) {
			if (second instanceof llc.SRigidBodyIntegrator)
				return llc.initOrbiterCenter(second.Centers[third], first.Orbit.AxialTilt, first.Orbit.Radius, fourth);
			return llc.initOrbiterCenter(second, first.Orbit.AxialTilt, first.Orbit.Radius, third);
		}
		const planetCenter = first, orbitalInclination = second, orbitRadius = third, radiusScale = fourth;
		llc.initOrbitCenter(planetCenter, llc.AXIS.X_POSITIVE, orbitalInclination, orbitRadius * radiusScale);
		planetCenter.Position = new llc.n3(0, 0, 0, llc.f2_t);
		planetCenter.Orientation = new llc.quat(0, 0, 0, 1, llc.f2_t);
		planetCenter.Position.x = llc.f2_t(radiusScale * orbitRadius);
		return 0;
	};

	llc.initOrbiterBody = function initOrbiterBody(first, second, third, fourth, fifth) {
		if (first instanceof llc.SOrbiter) {
			if (second instanceof llc.SRigidBodyIntegrator)
				return llc.initOrbiterOrbit(second.Centers[third], second.Forces[third], first.Body.AxialTilt, first.Body.RotationPeriod, fourth);
			return llc.initOrbiterBody(second, third, first.Body.AxialTilt, first.Body.RotationPeriod, fourth);
		}
		return llc.initOrbiterOrbit(first, second, third, fourth, fifth);
	};

	const initOrbiterBodyWithGravityCenter = function initOrbiterBodyWithGravityCenter(planetCenter, planetForces, orbitAxis, rotationAxis, axialTilt, distance, distanceScale, rotationPeriod, rotationUnit) {
		llc.initOrbitCenter(planetCenter, orbitAxis, axialTilt, distance * distanceScale);
		llc.orbitRotation(rotationAxis, rotationPeriod, rotationUnit, planetCenter.Orientation, planetForces.Rotation);
		return 0;
	};

	llc.createOrbiter = function createOrbiter(bodies, orbitalInclinationAxis, obliquityToOrbitAxis, orbitalInclination, orbitalPeriod, orbitalUnit, axialTilt, distance, distanceScale, rotationPeriod, rotationUnit) {
		const indexFirstBody = bodies.Create(2);
		llc.initOrbiterOrbit(bodies.Centers[indexFirstBody], bodies.Forces[indexFirstBody], orbitalInclination, orbitalPeriod, orbitalUnit);
		initOrbiterBodyWithGravityCenter(bodies.Centers[indexFirstBody + 1], bodies.Forces[indexFirstBody + 1], orbitalInclinationAxis, obliquityToOrbitAxis, axialTilt, distance, distanceScale, rotationPeriod, rotationUnit);
		return indexFirstBody;
	};
})(globalThis.llc || (globalThis.llc = {}));
