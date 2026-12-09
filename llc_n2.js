(function (llc) {
	"use strict";

	llc.n2 = class n2 {
		constructor(x = 0, y = 0, cast = llc.f3_t) {
			this.cast = cast;
			this.x = cast(x);
			this.y = cast(y);
		}

		static from(value, cast = llc.f3_t) { return new llc.n2(value, value, cast); }
		operatorEquals(other) { return this.x === other.x && this.y === other.y; }
		operatorAdd(other) { return new llc.n2(this.cast(this.x + other.x), this.cast(this.y + other.y), this.cast); }
		operatorSubtract(other) { return new llc.n2(this.cast(this.x - other.x), this.cast(this.y - other.y), this.cast); }
		operatorMultiply(scalar) {
			const x = typeof this.x === "bigint" && typeof scalar === "bigint" ? this.x * scalar : Number(this.x) * Number(scalar);
			const y = typeof this.y === "bigint" && typeof scalar === "bigint" ? this.y * scalar : Number(this.y) * Number(scalar);
			return new llc.n2(this.cast(x), this.cast(y), this.cast);
		}
		operatorDivide(scalar) {
			const x = typeof this.x === "bigint" && typeof scalar === "bigint" ? this.x / scalar : Number(this.x) / Number(scalar);
			const y = typeof this.y === "bigint" && typeof scalar === "bigint" ? this.y / scalar : Number(this.y) / Number(scalar);
			return new llc.n2(this.cast(x), this.cast(y), this.cast);
		}
		operatorAddAssign(other) { this.x = this.cast(this.x + other.x); this.y = this.cast(this.y + other.y); return this; }
		operatorSubtractAssign(other) { this.x = this.cast(this.x - other.x); this.y = this.cast(this.y - other.y); return this; }
		operatorMultiplyAssign(scalar) { const result = this.operatorMultiply(scalar); this.x = result.x; this.y = result.y; return this; }
		operatorDivideAssign(scalar) { const result = this.operatorDivide(scalar); this.x = result.x; this.y = result.y; return this; }
		operatorNegative() { const negativeOne = typeof this.x === "bigint" ? -1n : -1; return new llc.n2(this.cast(this.x * negativeOne), this.cast(this.y * negativeOne), this.cast); }

		xx() { return new llc.n2(this.x, this.x, this.cast); }
		xy() { return new llc.n2(this.x, this.y, this.cast); }
		yx() { return new llc.n2(this.y, this.x, this.cast); }
		yy() { return new llc.n2(this.y, this.y, this.cast); }

		Cast(cast) { return new llc.n2(cast(this.x), cast(this.y), cast); }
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

		Set(value) { this.x = this.y = this.cast(value); return this; }
		From(value) { this.x = this.y = this.cast(value); return this; }
		SetAxis(axisIndex, value) {
			switch (axisIndex) {
			case 0: this.x = this.cast(value); return 0;
			case 1: this.y = this.cast(value); return 1;
			default: return -1;
			}
		}
		SetOther(axisExcluded, value) {
			switch (axisExcluded) {
			case 0: this.y = this.cast(value); return 0;
			case 1: this.x = this.cast(value); return 1;
			default: return -1;
			}
		}

		Index(width) { return llc.u2_t(this.y * width + this.x); }
		Area() { return this.cast(this.x * this.y); }
		Clamp(minimum, maximum) { return new llc.n2(llc.clamped(this.x, minimum.x, maximum.x), llc.clamped(this.y, minimum.y, maximum.y), this.cast); }
		GetScaled(scalarX, scalarY) {
			if (scalarX instanceof llc.n2)
				return new llc.n2(this.cast(this.x * scalarX.x), this.cast(this.y * scalarX.y), this.cast);
			if (scalarY === undefined)
				scalarY = scalarX;
			return new llc.n2(this.cast(this.x * scalarX), this.cast(this.y * scalarY), this.cast);
		}
		GetNormalized() {
			const squaredLength = this.LengthSquared();
			if (squaredLength) {
				const length = Math.sqrt(Number(squaredLength));
				return new llc.n2(this.cast(Number(this.x) / length), this.cast(Number(this.y) / length), this.cast);
			}
			return new llc.n2(this.x, this.y, this.cast);
		}
		Dot(other) {
			const xProduct = this.cast(this.x * other.x);
			const yProduct = this.cast(this.y * other.y);
			return Number(this.cast(xProduct + yProduct));
		}
		LengthSquared() {
			const xProduct = this.cast(this.x * this.x);
			const yProduct = this.cast(this.y * this.y);
			return this.cast(xProduct + yProduct);
		}
		Length() { const squaredLength = this.LengthSquared(); return squaredLength ? Math.sqrt(Number(squaredLength)) : 0; }
		AngleWith(other) { const lengthsProduct = this.Length() * other.Length(); return lengthsProduct ? Math.acos(this.Dot(other) / lengthsProduct) : 0; }
		AddScaled(vectorToScaleAndAdd, scale) {
			this.x = this.cast(this.x + this.cast(Number(vectorToScaleAndAdd.x) * Math.fround(scale)));
			this.y = this.cast(this.y + this.cast(Number(vectorToScaleAndAdd.y) * Math.fround(scale)));
		}
		Rotate(theta) {
			const pairSinCos = llc.getSinCos(theta);
			const previousX = this.x;
			const rotatedX = this.x * pairSinCos.Cos - this.y * pairSinCos.Sin;
			this.y = this.cast(previousX * pairSinCos.Sin + this.y * pairSinCos.Cos);
			this.x = this.cast(rotatedX);
			return this;
		}
		InPlaceScale(scalarX, scalarY) {
			if (scalarX instanceof llc.n2) {
				scalarY = scalarX.y;
				scalarX = scalarX.x;
			}
			if (scalarY === undefined)
				return this.operatorMultiplyAssign(scalarX);
			this.x = this.cast(this.x * scalarX);
			this.y = this.cast(this.y * scalarY);
			return this;
		}
		InPlaceNormalize() {
			const squaredLength = this.LengthSquared();
			return squaredLength ? this.operatorDivideAssign(Math.sqrt(Number(squaredLength))) : this;
		}
		InPlaceClamp(minimum, maximum) {
			this.x = this.cast(llc.clamped(this.x, minimum.x, maximum.x));
			this.y = this.cast(llc.clamped(this.y, minimum.y, maximum.y));
			return this;
		}

		for_each(funcForEach, xStart = 0) {
			const offset = new llc.n2(0, 0, this.cast);
			for (; offset.y < this.y; offset.y = this.cast(offset.y + 1))
				for (offset.x = this.cast(xStart); offset.x < this.x; offset.x = this.cast(offset.x + 1))
					funcForEach(offset);
			return this.cast(offset.x * offset.y);
		}
		enumerate(funcForEachX, funcForEachY) {
			let index = 0;
			const offset = new llc.n2(0, 0, this.cast);
			for (; offset.y < this.y; offset.y = this.cast(offset.y + 1)) {
				for (offset.x = this.cast(0); offset.x < this.x; offset.x = this.cast(offset.x + 1), ++index)
					funcForEachX(index, offset);
				if (funcForEachY)
					funcForEachY(index, offset);
			}
			return llc.u2_t(index);
		}
	};

	llc.in_range_n2 = function in_range_n2(valueToTest, rangeStart, rangeStop) {
		return llc.in_range(valueToTest.x, rangeStart.x, rangeStop.x)
			&& llc.in_range(valueToTest.y, rangeStart.y, rangeStop.y);
	};
})(globalThis.llc || (globalThis.llc = {}));
