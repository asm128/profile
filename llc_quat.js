(function (llc) {
	"use strict";

	llc.quat = class quat {
		constructor(x = 0, y = 0, z = 0, w = 0, cast = llc.f3_t) {
			this.cast = cast;
			this.x = cast(x);
			this.y = cast(y);
			this.z = cast(z);
			this.w = cast(w);
		}

		operatorEquals(other) { return this.x === other.x && this.y === other.y && this.z === other.z && this.w === other.w; }
		operatorNegative() { const negativeOne = typeof this.x === "bigint" ? -1n : -1; return new llc.quat(this.cast(this.x * negativeOne), this.cast(this.y * negativeOne), this.cast(this.z * negativeOne), this.cast(this.w * negativeOne), this.cast); }
		operatorConjugate() { const negativeOne = typeof this.x === "bigint" ? -1n : -1; return new llc.quat(this.cast(this.x * negativeOne), this.cast(this.y * negativeOne), this.cast(this.z * negativeOne), this.w, this.cast); }
		operatorAdd(other) { return new llc.quat(this.cast(this.x + other.x), this.cast(this.y + other.y), this.cast(this.z + other.z), this.cast(this.w + other.w), this.cast); }
		operatorSubtract(other) { return new llc.quat(this.cast(this.x - other.x), this.cast(this.y - other.y), this.cast(this.z - other.z), this.cast(this.w - other.w), this.cast); }
		operatorMultiply(value) {
			if (value instanceof llc.quat) {
				const x = this.cast(this.cast(this.cast(this.cast(this.w * value.x) + this.cast(this.x * value.w)) + this.cast(this.y * value.z)) - this.cast(this.z * value.y));
				const y = this.cast(this.cast(this.cast(this.cast(this.w * value.y) + this.cast(this.y * value.w)) + this.cast(this.z * value.x)) - this.cast(this.x * value.z));
				const z = this.cast(this.cast(this.cast(this.cast(this.w * value.z) + this.cast(this.z * value.w)) + this.cast(this.x * value.y)) - this.cast(this.y * value.x));
				const w = this.cast(this.cast(this.cast(this.cast(this.w * value.w) - this.cast(this.x * value.x)) - this.cast(this.y * value.y)) - this.cast(this.z * value.z));
				return new llc.quat(x, y, z, w, this.cast);
			}
			if (value instanceof llc.n3) {
				const x = this.cast(this.cast(this.cast(this.w * value.x) + this.cast(this.y * value.z)) - this.cast(this.z * value.y));
				const y = this.cast(this.cast(this.cast(this.w * value.y) + this.cast(this.z * value.x)) - this.cast(this.x * value.z));
				const z = this.cast(this.cast(this.cast(this.w * value.z) + this.cast(this.x * value.y)) - this.cast(this.y * value.x));
				const w = this.cast(-Number(this.cast(this.cast(this.cast(this.x * value.x) + this.cast(this.y * value.y)) + this.cast(this.z * value.z))));
				return new llc.quat(x, y, z, w, this.cast);
			}
			return new llc.quat(this.cast(Number(this.x) * value), this.cast(Number(this.y) * value), this.cast(Number(this.z) * value), this.cast(Number(this.w) * value), this.cast);
		}
		operatorDivide(scalar) { return new llc.quat(this.cast(Number(this.x) / scalar), this.cast(Number(this.y) / scalar), this.cast(Number(this.z) / scalar), this.cast(Number(this.w) / scalar), this.cast); }
		operatorMultiplyAssign(value) { const result = this.operatorMultiply(value); return this.Assign(result); }
		operatorAddAssign(other) { this.x = this.cast(this.x + other.x); this.y = this.cast(this.y + other.y); this.z = this.cast(this.z + other.z); this.w = this.cast(this.w + other.w); return this; }
		operatorSubtractAssign(other) { this.x = this.cast(this.x - other.x); this.y = this.cast(this.y - other.y); this.z = this.cast(this.z - other.z); this.w = this.cast(this.w - other.w); return this; }
		operatorDivideAssign(scalar) { const result = this.operatorDivide(scalar); return this.Assign(result); }
		Assign(other) { this.x = other.x; this.y = other.y; this.z = other.z; this.w = other.w; return this; }

		Cast(cast) { return new llc.quat(cast(this.x), cast(this.y), cast(this.z), cast(this.w), cast); }
		LengthSquared() {
			const x = this.cast(this.x * this.x), y = this.cast(this.y * this.y), z = this.cast(this.z * this.z), w = this.cast(this.w * this.w);
			return this.cast(this.cast(this.cast(x + y) + z) + w);
		}
		Length() { const square = this.LengthSquared(); return square ? Math.sqrt(Number(square)) : 0; }
		Dot(other) {
			const x = this.cast(this.x * other.x), y = this.cast(this.y * other.y), z = this.cast(this.z * other.z), w = this.cast(this.w * other.w);
			return Number(this.cast(this.cast(this.cast(x + y) + z) + w));
		}
		Identity() { this.x = this.y = this.z = this.cast(0); this.w = this.cast(1); return this; }
		Normalize() { const square = this.LengthSquared(); return square ? this.operatorDivideAssign(Math.sqrt(Number(square))) : this; }
		Normalized() { const square = this.LengthSquared(); return square ? this.operatorDivide(Math.sqrt(Number(square))) : new llc.quat(this.x, this.y, this.z, this.w, this.cast); }
		LinearInterpolate(p, q, time) { return this.Assign(q.operatorSubtract(p).operatorMultiply(time).operatorAdd(p)); }
		SetRotation(q, p) { return this.Assign(q.operatorMultiply(p).operatorMultiply(q.operatorConjugate())); }
		MakeFromEuler(valueOrPitch, yaw, roll) {
			if (valueOrPitch instanceof llc.n3)
				return this.MakeFromEuler(valueOrPitch.x, valueOrPitch.y, valueOrPitch.z);
			const xPair = llc.getSinCos(valueOrPitch * .5);
			const yPair = llc.getSinCos(yaw * .5);
			const zPair = llc.getSinCos(roll * .5);
			const yCosZCos = yPair.Cos * zPair.Cos;
			const ySinZSin = yPair.Sin * zPair.Sin;
			const yCosZSin = yPair.Cos * zPair.Sin;
			const ySinZCos = yPair.Sin * zPair.Cos;
			this.w = this.cast(xPair.Cos * yCosZCos + xPair.Sin * ySinZSin);
			this.x = this.cast(xPair.Sin * yCosZCos - xPair.Cos * ySinZSin);
			this.y = this.cast(xPair.Cos * ySinZCos + xPair.Sin * yCosZSin);
			this.z = this.cast(xPair.Cos * yCosZSin - xPair.Sin * ySinZCos);
			return this.Normalize();
		}
		AddScaled(vector, scale) {
			const scaled = new llc.quat(this.cast(vector.x * scale), this.cast(vector.y * scale), this.cast(vector.z * scale), this.cast(0), this.cast).operatorMultiply(this);
			this.w = this.cast(this.w + this.cast(scaled.w * .5));
			this.x = this.cast(this.x + this.cast(scaled.x * .5));
			this.y = this.cast(this.y + this.cast(scaled.y * .5));
			this.z = this.cast(this.z + this.cast(scaled.z * .5));
			return this;
		}
		RotateVector(value) {
			const result = this.operatorMultiply(value).operatorMultiply(this.operatorConjugate());
			return new llc.n3(result.x, result.y, result.z, this.cast);
		}
		CreateFromAxisAngle(axis, angle) {
			const halfAngle = angle * .5;
			const sine = Math.sin(halfAngle);
			this.x = this.cast(axis.x * sine);
			this.y = this.cast(axis.y * sine);
			this.z = this.cast(axis.z * sine);
			this.w = this.cast(Math.cos(halfAngle));
			return this;
		}
		LookAt(sourcePoint, destinationPoint, up = new llc.n3(0, 1, 0, llc.f2_t), front = new llc.n3(1, 0, 0, llc.f2_t)) {
			const forward = destinationPoint.operatorSubtract(sourcePoint).Normalize();
			const dot = front.Dot(forward);
			if (Math.abs(dot + 1.0) < 0.000001)
				return this.Assign(new llc.quat(up.x, up.y, up.z, -this.cast(llc.math_pi), this.cast).Normalize());
			if (Math.abs(dot - 1.0) < 0.000001)
				return this.Identity();
			const axis = front.Cross(forward).Normalize();
			return this.CreateFromAxisAngle(axis, Math.acos(dot));
		}
		SLERP(p, q, time) {
			let dot = p.Dot(q);
			let target = new llc.quat(q.x, q.y, q.z, q.w, q.cast);
			if (dot < 0) {
				target = q.operatorNegative();
				dot = -dot;
			}
			if (dot < 1.00001 && dot > 0.99999)
				return this.LinearInterpolate(p, target, time);
			const theta = Math.acos(dot);
			return this.Assign(p.operatorMultiply(Math.sin(theta * (1 - time))).operatorAdd(target.operatorMultiply(Math.sin(theta * time))).operatorDivide(Math.sin(theta)));
		}
		GetEulersTaitBryan() {
			const q00 = this.w * this.w;
			const q11 = this.x * this.x;
			const q22 = this.y * this.y;
			const q33 = this.z * this.z;
			const r11 = q00 + q11 - q22 - q33;
			const r21 = 2 * (this.x * this.y + this.w * this.z);
			const r31 = 2 * (this.x * this.z - this.w * this.y);
			const r32 = 2 * (this.y * this.z + this.w * this.x);
			const r33 = q00 - q11 - q22 + q33;
			const absoluteR31 = Math.abs(r31);
			if (absoluteR31 > 0.999999) {
				const r12 = 2 * (this.x * this.y - this.w * this.z);
				const r13 = 2 * (this.x * this.z + this.w * this.y);
				return {pitch: 0, yaw: -(llc.math_pi_2 * r31 / absoluteR31), roll: Math.atan2(-r12, -r31 * r13)};
			}
			return {pitch: Math.atan2(r32, r33), yaw: Math.asin(-r31), roll: Math.atan2(r21, r11)};
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
