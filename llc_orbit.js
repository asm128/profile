(function (llc) {
	"use strict";

	llc.SOrbit = class SOrbit {
		constructor() {
			this.Radius = 0;
			this.AxialTilt = 0;
			this.RotationPeriod = 0;
			this.RotationUnit = 0;
			this.RotationAxis = llc.AXIS.Y_POSITIVE;
			this.TiltAxis = llc.AXIS.X_POSITIVE;
		}
	};

	llc.SOrbiter = class SOrbiter {
		constructor() {
			this.Body = new llc.SOrbit();
			this.Orbit = new llc.SOrbit();
		}
	};

	llc.degreesToRadians = function degreesToRadians(degrees) {
		return llc.math_2pi / 360.0 * degrees;
	};

	llc.orientationFromEuler = function orientationFromEuler(axis, axialTilt, orientation) {
		const rotationValue = orientation.cast(llc.degreesToRadians(axialTilt));
		switch (axis) {
		case llc.AXIS.X_NEGATIVE: orientation.MakeFromEuler(-rotationValue, 0, 0); break;
		case llc.AXIS.X_POSITIVE: orientation.MakeFromEuler(rotationValue, 0, 0); break;
		case llc.AXIS.Y_NEGATIVE: orientation.MakeFromEuler(0, -rotationValue, 0); break;
		case llc.AXIS.Y_POSITIVE: orientation.MakeFromEuler(0, rotationValue, 0); break;
		case llc.AXIS.Z_NEGATIVE: orientation.MakeFromEuler(0, 0, -rotationValue); break;
		case llc.AXIS.Z_POSITIVE: orientation.MakeFromEuler(0, 0, rotationValue); break;
		}
		orientation.Normalize();
		return 0;
	};

	llc.orbitRotation = function orbitRotation(axis, rotationPeriod, rotationUnit, orientation, rotation) {
		const rotationValue = rotation.cast(llc.math_2pi / rotationPeriod * rotationUnit);
		switch (axis) {
		case llc.AXIS.X_NEGATIVE: rotation.x = rotation.cast(-rotationValue); rotation.y = rotation.cast(0); rotation.z = rotation.cast(0); break;
		case llc.AXIS.X_POSITIVE: rotation.x = rotation.cast(rotationValue); rotation.y = rotation.cast(0); rotation.z = rotation.cast(0); break;
		case llc.AXIS.Y_NEGATIVE: rotation.x = rotation.cast(0); rotation.y = rotation.cast(-rotationValue); rotation.z = rotation.cast(0); break;
		case llc.AXIS.Y_POSITIVE: rotation.x = rotation.cast(0); rotation.y = rotation.cast(rotationValue); rotation.z = rotation.cast(0); break;
		case llc.AXIS.Z_NEGATIVE: rotation.x = rotation.cast(0); rotation.y = rotation.cast(0); rotation.z = rotation.cast(-rotationValue); break;
		case llc.AXIS.Z_POSITIVE: rotation.x = rotation.cast(0); rotation.y = rotation.cast(0); rotation.z = rotation.cast(rotationValue); break;
		}
		const rotated = orientation.RotateVector(rotation);
		rotation.x = rotation.cast(rotated.x); rotation.y = rotation.cast(rotated.y); rotation.z = rotation.cast(rotated.z);
		return 0;
	};

	llc.orbitCenter = function orbitCenter(axis, position, center) {
		const value = center.cast(position);
		switch (axis) {
		case llc.AXIS.X_NEGATIVE: center.x = center.cast(-value); center.y = center.cast(0); center.z = center.cast(0); break;
		case llc.AXIS.X_POSITIVE: center.x = value; center.y = center.cast(0); center.z = center.cast(0); break;
		case llc.AXIS.Y_NEGATIVE: center.x = center.cast(0); center.y = center.cast(-value); center.z = center.cast(0); break;
		case llc.AXIS.Y_POSITIVE: center.x = center.cast(0); center.y = value; center.z = center.cast(0); break;
		case llc.AXIS.Z_NEGATIVE: center.x = center.cast(0); center.y = center.cast(0); center.z = center.cast(-value); break;
		case llc.AXIS.Z_POSITIVE: center.x = center.cast(0); center.y = center.cast(0); center.z = value; break;
		}
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
