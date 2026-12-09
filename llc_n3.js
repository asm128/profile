(function (llc) {
	"use strict";

	llc.n3 = class n3 {
		constructor(x = 0, y = 0, z = 0, cast = llc.f3_t) {
			this.cast = cast;
			this.x = cast(x);
			this.y = cast(y);
			this.z = cast(z);
		}

		static from(value, cast = llc.f3_t) { return new llc.n3(value, value, value, cast); }
		operatorEquals(other) { return this.x === other.x && this.y === other.y && this.z === other.z; }
		operatorAdd(other) { return new llc.n3(this.cast(this.x + other.x), this.cast(this.y + other.y), this.cast(this.z + other.z), this.cast); }
		operatorSubtract(other) { return new llc.n3(this.cast(this.x - other.x), this.cast(this.y - other.y), this.cast(this.z - other.z), this.cast); }
		operatorMultiply(scalar) {
			const x = typeof this.x === "bigint" && typeof scalar === "bigint" ? this.x * scalar : Number(this.x) * Number(scalar);
			const y = typeof this.y === "bigint" && typeof scalar === "bigint" ? this.y * scalar : Number(this.y) * Number(scalar);
			const z = typeof this.z === "bigint" && typeof scalar === "bigint" ? this.z * scalar : Number(this.z) * Number(scalar);
			return new llc.n3(this.cast(x), this.cast(y), this.cast(z), this.cast);
		}
		operatorDivide(scalar) {
			const x = typeof this.x === "bigint" && typeof scalar === "bigint" ? this.x / scalar : Number(this.x) / Number(scalar);
			const y = typeof this.y === "bigint" && typeof scalar === "bigint" ? this.y / scalar : Number(this.y) / Number(scalar);
			const z = typeof this.z === "bigint" && typeof scalar === "bigint" ? this.z / scalar : Number(this.z) / Number(scalar);
			return new llc.n3(this.cast(x), this.cast(y), this.cast(z), this.cast);
		}
		operatorAddAssign(other) { this.x = this.cast(this.x + other.x); this.y = this.cast(this.y + other.y); this.z = this.cast(this.z + other.z); return this; }
		operatorSubtractAssign(other) { this.x = this.cast(this.x - other.x); this.y = this.cast(this.y - other.y); this.z = this.cast(this.z - other.z); return this; }
		operatorMultiplyAssign(scalar) { const result = this.operatorMultiply(scalar); this.x = result.x; this.y = result.y; this.z = result.z; return this; }
		operatorDivideAssign(scalar) { const result = this.operatorDivide(scalar); this.x = result.x; this.y = result.y; this.z = result.z; return this; }
		operatorNegative() { const negativeOne = typeof this.x === "bigint" ? -1n : -1; return new llc.n3(this.cast(this.x * negativeOne), this.cast(this.y * negativeOne), this.cast(this.z * negativeOne), this.cast); }

		xx() { return new llc.n2(this.x, this.x, this.cast); }
		xy() { return new llc.n2(this.x, this.y, this.cast); }
		xz() { return new llc.n2(this.x, this.z, this.cast); }
		yx() { return new llc.n2(this.y, this.x, this.cast); }
		yy() { return new llc.n2(this.y, this.y, this.cast); }
		yz() { return new llc.n2(this.y, this.z, this.cast); }
		zx() { return new llc.n2(this.z, this.x, this.cast); }
		zy() { return new llc.n2(this.z, this.y, this.cast); }
		zz() { return new llc.n2(this.z, this.z, this.cast); }

		xxx() { return new llc.n3(this.x, this.x, this.x, this.cast); }
		xxy() { return new llc.n3(this.x, this.x, this.y, this.cast); }
		xxz() { return new llc.n3(this.x, this.x, this.z, this.cast); }
		xyx() { return new llc.n3(this.x, this.y, this.x, this.cast); }
		xyy() { return new llc.n3(this.x, this.y, this.y, this.cast); }
		xyz() { return new llc.n3(this.x, this.y, this.z, this.cast); }
		xzx() { return new llc.n3(this.x, this.z, this.x, this.cast); }
		xzy() { return new llc.n3(this.x, this.z, this.y, this.cast); }
		xzz() { return new llc.n3(this.x, this.z, this.z, this.cast); }
		yxx() { return new llc.n3(this.y, this.x, this.x, this.cast); }
		yxy() { return new llc.n3(this.y, this.x, this.y, this.cast); }
		yxz() { return new llc.n3(this.y, this.x, this.z, this.cast); }
		yyx() { return new llc.n3(this.y, this.y, this.x, this.cast); }
		yyy() { return new llc.n3(this.y, this.y, this.y, this.cast); }
		yyz() { return new llc.n3(this.y, this.y, this.z, this.cast); }
		yzx() { return new llc.n3(this.y, this.z, this.x, this.cast); }
		yzy() { return new llc.n3(this.y, this.z, this.y, this.cast); }
		yzz() { return new llc.n3(this.y, this.z, this.z, this.cast); }
		zxx() { return new llc.n3(this.z, this.x, this.x, this.cast); }
		zxy() { return new llc.n3(this.z, this.x, this.y, this.cast); }
		zxz() { return new llc.n3(this.z, this.x, this.z, this.cast); }
		zyx() { return new llc.n3(this.z, this.y, this.x, this.cast); }
		zyy() { return new llc.n3(this.z, this.y, this.y, this.cast); }
		zyz() { return new llc.n3(this.z, this.y, this.z, this.cast); }
		zzx() { return new llc.n3(this.z, this.z, this.x, this.cast); }
		zzy() { return new llc.n3(this.z, this.z, this.y, this.cast); }
		zzz() { return new llc.n3(this.z, this.z, this.z, this.cast); }

		Cast(cast) { return new llc.n3(cast(this.x), cast(this.y), cast(this.z), cast); }
		uc() { return this.Cast(llc.uc_t); }
		sc() { return this.Cast(llc.sc_t); }
		u0() { return this.Cast(llc.u0_t); }
		u1() { return this.Cast(llc.u1_t); }
		u2() { return this.Cast(llc.u2_t); }
		u3() { return this.Cast(llc.u3_t); }
		s0() { return this.Cast(llc.s0_t); }
		s1() { return this.Cast(llc.s1_t); }
		s2() { return this.Cast(llc.s2_t); }
		s3() { return this.Cast(llc.s3_t); }
		f2() { return this.Cast(llc.f2_t); }
		f3() { return this.Cast(llc.f3_t); }

		Volume() { return this.cast(this.cast(this.x * this.y) * this.z); }
		Clamp(minimum, maximum) { return new llc.n3(llc.clamped(this.x, minimum.x, maximum.x), llc.clamped(this.y, minimum.y, maximum.y), llc.clamped(this.z, minimum.z, maximum.z), this.cast); }
		Set(value) { this.x = this.y = this.z = this.cast(value); return this; }
		From(value) { this.x = this.y = this.z = this.cast(value); return this; }
		SetAxis(axisIndex, value) {
			switch (axisIndex) {
			case 0: this.x = this.cast(value); return 0;
			case 1: this.y = this.cast(value); return 1;
			case 2: this.z = this.cast(value); return 2;
			default: return -1;
			}
		}
		SetOthers(axisExcluded, value) {
			value = this.cast(value);
			switch (axisExcluded) {
			case 0: this.y = this.z = value; break;
			case 1: this.x = this.z = value; break;
			case 2: this.x = this.y = value; break;
			}
			return -1;
		}

		Scale(scalarOrVector) {
			if (scalarOrVector instanceof llc.n3) {
				this.x = this.cast(this.x * scalarOrVector.x);
				this.y = this.cast(this.y * scalarOrVector.y);
				this.z = this.cast(this.z * scalarOrVector.z);
				return this;
			}
			return this.operatorMultiplyAssign(scalarOrVector);
		}
		Normalize() { const squaredLength = this.LengthSquared(); return squaredLength ? this.operatorDivideAssign(Math.sqrt(Number(squaredLength))) : this; }
		Scaled(scalarOrVector) {
			return scalarOrVector instanceof llc.n3
				? new llc.n3(this.cast(this.x * scalarOrVector.x), this.cast(this.y * scalarOrVector.y), this.cast(this.z * scalarOrVector.z), this.cast)
				: this.operatorMultiply(scalarOrVector);
		}
		Normalized() { const squaredLength = this.LengthSquared(); return squaredLength ? this.operatorDivide(Math.sqrt(Number(squaredLength))) : new llc.n3(this.x, this.y, this.z, this.cast); }
		Dot(other) {
			const xProduct = this.cast(this.x * other.x);
			const yProduct = this.cast(this.y * other.y);
			const zProduct = this.cast(this.z * other.z);
			return Number(this.cast(this.cast(xProduct + yProduct) + zProduct));
		}
		LengthSquared() {
			const xProduct = this.cast(this.x * this.x);
			const yProduct = this.cast(this.y * this.y);
			const zProduct = this.cast(this.z * this.z);
			return this.cast(this.cast(xProduct + yProduct) + zProduct);
		}
		Length() { const squaredLength = this.LengthSquared(); return squaredLength ? Math.sqrt(Number(squaredLength)) : 0; }
		AngleWith(other) { const lengthsProduct = this.Length() * other.Length(); return lengthsProduct ? Math.acos(this.Dot(other) / lengthsProduct) : 0; }
		AddScaled(toScaleAndAdd, scale) {
			this.x = this.cast(this.x + this.cast(Number(toScaleAndAdd.x) * scale));
			this.y = this.cast(this.y + this.cast(Number(toScaleAndAdd.y) * scale));
			this.z = this.cast(this.z + this.cast(Number(toScaleAndAdd.z) * scale));
		}
		Reflect(direction) { return direction.operatorSubtract(this.operatorMultiply(2).operatorMultiply(this.Dot(direction))); }
		Cross(right) {
			const x = this.cast(this.cast(this.y * right.z) - this.cast(this.z * right.y));
			const y = this.cast(this.cast(this.z * right.x) - this.cast(this.x * right.z));
			const z = this.cast(this.cast(this.x * right.y) - this.cast(this.y * right.x));
			return new llc.n3(x, y, z, this.cast);
		}
		CrossFrom(vector1, vector2) {
			this.x = this.cast(this.cast(vector1.y * vector2.z) - this.cast(vector1.z * vector2.y));
			this.y = this.cast(this.cast(vector1.z * vector2.x) - this.cast(vector1.x * vector2.z));
			this.z = this.cast(this.cast(vector1.x * vector2.y) - this.cast(vector1.y * vector2.x));
			return this;
		}
		CrossAndNormalize(left, right) { return this.CrossFrom(left, right).Normalize(); }

		RotateX(theta) {
			const pairSinCos = llc.getSinCos(theta);
			const previousY = this.y;
			const rotatedZ = this.y * pairSinCos.Cos - this.z * pairSinCos.Sin;
			this.y = this.cast(previousY * pairSinCos.Sin + this.z * pairSinCos.Cos);
			this.z = this.cast(rotatedZ);
			return this;
		}
		RotateY(theta) {
			const pairSinCos = llc.getSinCos(theta);
			const previousX = this.x;
			const rotatedX = this.x * pairSinCos.Cos - this.z * pairSinCos.Sin;
			this.z = this.cast(previousX * pairSinCos.Sin + this.z * pairSinCos.Cos);
			this.x = this.cast(rotatedX);
			return this;
		}
		RotateZ(theta) {
			const pairSinCos = llc.getSinCos(theta);
			const previousX = this.x;
			const rotatedX = this.x * pairSinCos.Cos - this.y * pairSinCos.Sin;
			this.y = this.cast(previousX * pairSinCos.Sin + this.y * pairSinCos.Cos);
			this.x = this.cast(rotatedX);
			return this;
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
