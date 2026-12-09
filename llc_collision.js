(function (llc) {
	"use strict";
	llc.collisionCoordinateCast = function collisionCoordinateCast(value,output) {
		let lowest,max,isInteger = true;
		if (output instanceof Float32Array) { lowest = -3.4028234663852886e38; max = 3.4028234663852886e38; isInteger = false; }
		else if (output instanceof Float64Array) { lowest = -Number.MAX_VALUE; max = Number.MAX_VALUE; isInteger = false; }
		else if (output instanceof Int8Array) { lowest = -128; max = 127; }
		else if (output instanceof Uint8Array) { lowest = 0; max = 255; }
		else if (output instanceof Int16Array) { lowest = -32768; max = 32767; }
		else if (output instanceof Uint16Array) { lowest = 0; max = 65535; }
		else if (output instanceof Int32Array) { lowest = -2147483648; max = 2147483647; }
		else if (output instanceof Uint32Array) { lowest = 0; max = 4294967295; }
		else if (output instanceof BigInt64Array) { lowest = Number(-0x8000000000000000n); max = Number(0x7fffffffffffffffn); }
		else if (output instanceof BigUint64Array) { lowest = 0; max = Number(0xffffffffffffffffn); }
		else throw new TypeError("A typed scalar reference is required.");
		if (!Number.isFinite(value) || value < lowest || value > max) return false;
		if (isInteger) { const nearest = value < 0 ? Math.ceil(value - .5) : Math.floor(value + .5); if (Math.abs(value - nearest) > llc.math_epsilon) return false; value = nearest; }
		output[0] = output instanceof BigInt64Array || output instanceof BigUint64Array ? BigInt(value) : value; return true;
	};
	llc.intersectRaySphere = function intersectRaySphere(position,direction,sphereToIntersect,t,intersection) {
		if (sphereToIntersect.Radius < 0) return -1;
		const positionF3 = position.f3(), directionF3 = direction.f3(), distance = positionF3.operatorSubtract(sphereToIntersect.Center.f3());
		const directionLengthSquared = directionF3.Dot(directionF3), projection = distance.Dot(directionF3), distanceFromSurface = distance.Dot(distance) - sphereToIntersect.Radius * sphereToIntersect.Radius;
		if (distanceFromSurface > 0 && projection >= 0) return 0;
		let parameter = 0;
		if (distanceFromSurface > 0) { if (directionLengthSquared === 0) return 0; const discriminant = projection * projection - directionLengthSquared * distanceFromSurface; if (discriminant < 0) return 0; parameter = (-projection - Math.sqrt(discriminant)) / directionLengthSquared; if (parameter < 0) return 0; }
		if (!Number.isFinite(parameter) || parameter > 3.4028234663852886e38) return -1;
		const point = positionF3.operatorAdd(directionF3.operatorMultiply(parameter)), scalarType = position.cast === llc.f2_t ? Float32Array : position.cast === llc.f3_t ? Float64Array : position.cast === llc.s0_t ? Int8Array : position.cast === llc.u0_t ? Uint8Array : position.cast === llc.s1_t ? Int16Array : position.cast === llc.u1_t ? Uint16Array : position.cast === llc.s2_t ? Int32Array : position.cast === llc.u2_t ? Uint32Array : position.cast === llc.s3_t ? BigInt64Array : BigUint64Array;
		const x = new scalarType(1), y = new scalarType(1), z = new scalarType(1);
		if (!llc.collisionCoordinateCast(point.x,x) || !llc.collisionCoordinateCast(point.y,y) || !llc.collisionCoordinateCast(point.z,z)) return -1;
		t[0] = llc.f2_t(parameter); intersection.x = x[0]; intersection.y = y[0]; intersection.z = z[0]; return 1;
	};
})(globalThis.llc || (globalThis.llc = {}));
