(function (llc) {
	"use strict";

	llc.m3a3 = class m3a3 extends llc.m3 {
		constructor(values = null, cast = llc.f3_t, math = llc.MATRIX_MATH.ROW_VECTOR, layout = llc.MATRIX_LAYOUT.ROW_MAJOR) {
			super(values, cast, math, layout);
		}
		MathElement(row, column, value) {
			const targetRow = this.math === llc.MATRIX_MATH.ROW_VECTOR ? row : column;
			const targetColumn = this.math === llc.MATRIX_MATH.ROW_VECTOR ? column : row;
			if (arguments.length === 3) { this.set(targetRow, targetColumn, value); return this; }
			return this.get(targetRow, targetColumn);
		}
		Assign(other) { this.Value.set(other.Value); return this; }
		operatorEquals(other) { return llc.matrixEqual(3, this, other); }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		operatorAdd(other) { return llc.matrixAdd(3, this, other); }
		operatorSubtract(other) { return llc.matrixSubtract(3, this, other); }
		operatorMultiply(value) { return value instanceof llc.m3a3 ? llc.matrixMultiply(3, this, value) : llc.matrixScale(3, this, value); }
		operatorDivide(scalar) { return llc.matrixScale(3, this, 1.0 / scalar); }
		operatorAddAssign(other) { return this.Assign(this.operatorAdd(other)); }
		operatorSubtractAssign(other) { return this.Assign(this.operatorSubtract(other)); }
		operatorMultiplyAssign(value) { return this.Assign(this.operatorMultiply(value)); }
		operatorDivideAssign(value) { return this.Assign(this.operatorDivide(value)); }
		GetIdentity() { return llc.matrixIdentity(3, llc.m3a3, this.cast, this.math, this.layout); }
		GetTranspose() { return llc.matrixTranspose(3, this); }
		GetInverse() { return llc.matrixInverse(3, this); }
		GetDeterminant() { return llc.matrixDeterminant(3, this); }
		Identity() { return this.Assign(this.GetIdentity()); }
		Transpose(other) { return this.Assign(other.GetTranspose()); }
		Invert() { return this.Assign(this.GetInverse()); }
		LinearInterpolate(first, second, factor) { return this.Assign(llc.matrixInterpolate(3, first, second, factor)); }
		Transform(value) {
			if (this.math === llc.MATRIX_MATH.ROW_VECTOR)
				return new llc.n3(
					this.cast(value.x * this.get(0, 0) + value.y * this.get(1, 0) + value.z * this.get(2, 0)),
					this.cast(value.x * this.get(0, 1) + value.y * this.get(1, 1) + value.z * this.get(2, 1)),
					this.cast(value.x * this.get(0, 2) + value.y * this.get(1, 2) + value.z * this.get(2, 2)), this.cast);
			return new llc.n3(
				this.cast(this.get(0, 0) * value.x + this.get(0, 1) * value.y + this.get(0, 2) * value.z),
				this.cast(this.get(1, 0) * value.x + this.get(1, 1) * value.y + this.get(1, 2) * value.z),
				this.cast(this.get(2, 0) * value.x + this.get(2, 1) * value.y + this.get(2, 2) * value.z), this.cast);
		}
		TransformInverse(value) { return this.GetTranspose().Transform(value); }
		RotationX(angle) {
			this.Identity(); const pair = llc.getSinCos(angle);
			this.MathElement(1, 1, pair.Cos); this.MathElement(1, 2, pair.Sin);
			this.MathElement(2, 1, -pair.Sin); this.MathElement(2, 2, pair.Cos);
		}
		RotationY(angle) {
			this.Identity(); const pair = llc.getSinCos(angle);
			this.MathElement(0, 0, pair.Cos); this.MathElement(0, 2, -pair.Sin);
			this.MathElement(2, 0, pair.Sin); this.MathElement(2, 2, pair.Cos);
		}
		RotationZ(angle) {
			this.Identity(); const pair = llc.getSinCos(angle);
			this.MathElement(0, 0, pair.Cos); this.MathElement(0, 1, pair.Sin);
			this.MathElement(1, 0, -pair.Sin); this.MathElement(1, 1, pair.Cos);
		}
		Scale(scale, eraseContent) {
			if (eraseContent) this.Identity();
			this.MathElement(0, 0, this.MathElement(0, 0) * scale.x);
			this.MathElement(1, 1, this.MathElement(1, 1) * scale.y);
			this.MathElement(2, 2, this.MathElement(2, 2) * scale.z);
		}
		Rotation(angles) {
			const yaw = llc.getSinCos(angles.z), pitch = llc.getSinCos(angles.y), roll = llc.getSinCos(angles.x);
			this.MathElement(0, 0, pitch.Cos * yaw.Cos); this.MathElement(0, 1, pitch.Cos * yaw.Sin); this.MathElement(0, 2, -pitch.Sin);
			this.MathElement(1, 0, roll.Sin * pitch.Sin * yaw.Cos - roll.Cos * yaw.Sin); this.MathElement(1, 1, roll.Sin * pitch.Sin * yaw.Sin + roll.Cos * yaw.Cos); this.MathElement(1, 2, roll.Sin * pitch.Cos);
			this.MathElement(2, 0, roll.Cos * pitch.Sin * yaw.Cos + roll.Sin * yaw.Sin); this.MathElement(2, 1, roll.Cos * pitch.Sin * yaw.Sin - roll.Sin * yaw.Cos); this.MathElement(2, 2, roll.Cos * pitch.Cos);
		}
		RotationArbitraryAxis(sourceAxis, angle) {
			const pair = llc.getSinCos(angle); const axis = new llc.n3(sourceAxis.x, sourceAxis.y, sourceAxis.z, sourceAxis.cast);
			if (axis.LengthSquared() !== 1) axis.Normalize();
			const complement = 1 - pair.Cos;
			this.MathElement(0, 0, axis.x * axis.x * complement + pair.Cos); this.MathElement(0, 1, axis.x * axis.y * complement - axis.z * pair.Sin); this.MathElement(0, 2, axis.x * axis.z * complement + axis.y * pair.Sin);
			this.MathElement(1, 0, axis.y * axis.x * complement + axis.z * pair.Sin); this.MathElement(1, 1, axis.y * axis.y * complement + pair.Cos); this.MathElement(1, 2, axis.y * axis.z * complement - axis.x * pair.Sin);
			this.MathElement(2, 0, axis.z * axis.x * complement - axis.y * pair.Sin); this.MathElement(2, 1, axis.z * axis.y * complement + axis.x * pair.Sin); this.MathElement(2, 2, axis.z * axis.z * complement + pair.Cos);
		}
		SetOrientation(orientation) {
			const x2 = orientation.x + orientation.x, y2 = orientation.y + orientation.y, z2 = orientation.z + orientation.z;
			const xx = orientation.x * x2, xy = orientation.x * y2, xz = orientation.x * z2;
			const yy = orientation.y * y2, yz = orientation.y * z2, zz = orientation.z * z2;
			const wx = orientation.w * x2, wy = orientation.w * y2, wz = orientation.w * z2;
			this.MathElement(0, 0, 1 - yy - zz); this.MathElement(0, 1, xy + wz); this.MathElement(0, 2, xz - wy);
			this.MathElement(1, 0, xy - wz); this.MathElement(1, 1, 1 - xx - zz); this.MathElement(1, 2, yz + wx);
			this.MathElement(2, 0, xz + wy); this.MathElement(2, 1, yz - wx); this.MathElement(2, 2, 1 - xx - yy);
		}
		SetCoeffsAngularMass(ix, iy, iz, ixy, ixz, iyz) {
			this.set(0, 0, ix); this.set(0, 1, -ixy); this.set(1, 0, -ixy); this.set(0, 2, -ixz); this.set(2, 0, -ixz);
			this.set(1, 1, iy); this.set(1, 2, -iyz); this.set(2, 1, -iyz); this.set(2, 2, iz);
		}
		SetBlockAngularMass(halfSizes, mass) {
			const factor = mass / 3;
			this.SetCoeffsAngularMass(factor * (halfSizes.y * halfSizes.y + halfSizes.z * halfSizes.z), factor * (halfSizes.x * halfSizes.x + halfSizes.z * halfSizes.z), factor * (halfSizes.x * halfSizes.x + halfSizes.y * halfSizes.y), 0, 0, 0);
		}
	};

	llc.m4 = class m4 {
		constructor(values = null, cast = llc.f3_t, math = llc.MATRIX_MATH.ROW_VECTOR, layout = llc.MATRIX_LAYOUT.ROW_MAJOR) {
			this.width = 4; this.cast = cast; this.math = math; this.layout = layout;
			this.Value = cast === llc.f2_t ? new Float32Array(16) : cast === llc.f3_t ? new Float64Array(16) : new Array(16).fill(cast(0));
			if (values) for (let index = 0; index < 16; ++index) this.Value[index] = cast(values[index]);
		}
		get(row, column) { return this.Value[llc.matrixIndex(4, this.layout, row, column)]; }
		set(row, column, value) { this.Value[llc.matrixIndex(4, this.layout, row, column)] = this.cast(value); return this; }
		MathElement(row, column, value) {
			const targetRow = this.math === llc.MATRIX_MATH.ROW_VECTOR ? row : column;
			const targetColumn = this.math === llc.MATRIX_MATH.ROW_VECTOR ? column : row;
			if (arguments.length === 3) { this.set(targetRow, targetColumn, value); return this; }
			return this.get(targetRow, targetColumn);
		}
		Assign(other) { for (let index = 0; index < 16; ++index) this.Value[index] = other.Value[index]; return this; }
		operatorEquals(other) { return llc.matrixEqual(4, this, other); }
		operatorNotEquals(other) { return !this.operatorEquals(other); }
		operatorAdd(other) { return llc.matrixAdd(4, this, other); }
		operatorSubtract(other) { return llc.matrixSubtract(4, this, other); }
		operatorMultiply(value) { return value instanceof llc.m4 ? llc.matrixMultiply(4, this, value) : llc.matrixScale(4, this, value); }
		operatorDivide(scalar) { return llc.matrixScale(4, this, 1.0 / scalar); }
		operatorAddAssign(other) { return this.Assign(this.operatorAdd(other)); }
		operatorSubtractAssign(other) { return this.Assign(this.operatorSubtract(other)); }
		operatorMultiplyAssign(value) { return this.Assign(this.operatorMultiply(value)); }
		operatorDivideAssign(value) { return this.Assign(this.operatorDivide(value)); }
		GetIdentity() { return llc.matrixIdentity(4, llc.m4, this.cast, this.math, this.layout); }
		GetTranspose() { return llc.matrixTranspose(4, this); }
		GetInverse() { return llc.matrixInverse(4, this); }
		GetDeterminant() { return llc.matrixDeterminant(4, this); }
		GetTranslation() { return new llc.n3(this.MathElement(3, 0), this.MathElement(3, 1), this.MathElement(3, 2), this.cast); }
		Identity() { return this.Assign(this.GetIdentity()); }
		SetTranspose(other) { return this.Assign(other.GetTranspose()); }
		Transpose(other) { return this.Assign(other.GetTranspose()); }
		SetInverse(other) { return this.Assign(other.GetInverse()); }
		Invert() { return this.Assign(this.GetInverse()); }
		LinearInterpolate(first, second, factor) { return this.Assign(llc.matrixInterpolate(4, first, second, factor)); }
		InverseTranslate(value) { return value.operatorSubtract(this.GetTranslation()); }
		InverseTranslateInPlace(value) { return value.operatorSubtractAssign(this.GetTranslation()); }
		Transform(value) {
			let x, y, z, w;
			if (this.math === llc.MATRIX_MATH.ROW_VECTOR) {
				x = value.x * this.get(0, 0) + value.y * this.get(1, 0) + value.z * this.get(2, 0) + this.get(3, 0);
				y = value.x * this.get(0, 1) + value.y * this.get(1, 1) + value.z * this.get(2, 1) + this.get(3, 1);
				z = value.x * this.get(0, 2) + value.y * this.get(1, 2) + value.z * this.get(2, 2) + this.get(3, 2);
				w = value.x * this.get(0, 3) + value.y * this.get(1, 3) + value.z * this.get(2, 3) + this.get(3, 3);
			} else {
				x = this.get(0, 0) * value.x + this.get(0, 1) * value.y + this.get(0, 2) * value.z + this.get(0, 3);
				y = this.get(1, 0) * value.x + this.get(1, 1) * value.y + this.get(1, 2) * value.z + this.get(1, 3);
				z = this.get(2, 0) * value.x + this.get(2, 1) * value.y + this.get(2, 2) * value.z + this.get(2, 3);
				w = this.get(3, 0) * value.x + this.get(3, 1) * value.y + this.get(3, 2) * value.z + this.get(3, 3);
			}
			return new llc.n3(this.cast(x / w), this.cast(y / w), this.cast(z / w), this.cast);
		}
		TransformDirection(value) {
			if (this.math === llc.MATRIX_MATH.ROW_VECTOR)
				return new llc.n3(this.cast(value.x * this.get(0, 0) + value.y * this.get(1, 0) + value.z * this.get(2, 0)), this.cast(value.x * this.get(0, 1) + value.y * this.get(1, 1) + value.z * this.get(2, 1)), this.cast(value.x * this.get(0, 2) + value.y * this.get(1, 2) + value.z * this.get(2, 2)), this.cast);
			return new llc.n3(this.cast(this.get(0, 0) * value.x + this.get(0, 1) * value.y + this.get(0, 2) * value.z), this.cast(this.get(1, 0) * value.x + this.get(1, 1) * value.y + this.get(1, 2) * value.z), this.cast(this.get(2, 0) * value.x + this.get(2, 1) * value.y + this.get(2, 2) * value.z), this.cast);
		}
		TransformInverseDirection(value) { return this.GetTranspose().TransformDirection(value); }
		ViewportRH(metrics) { this.Identity(); this.MathElement(0, 0, metrics.x * .5); this.MathElement(1, 1, metrics.y * .5); this.MathElement(3, 0, metrics.x * .5); this.MathElement(3, 1, metrics.y * .5); }
		ViewportLH(metrics) { this.Identity(); this.MathElement(0, 0, metrics.x * .5); this.MathElement(1, 1, metrics.y * -.5); this.MathElement(3, 0, metrics.x * .5); this.MathElement(3, 1, metrics.y * .5); }
		RotationX(angle) { this.Identity(); const pair = llc.getSinCos(angle); this.MathElement(1, 1, pair.Cos); this.MathElement(1, 2, pair.Sin); this.MathElement(2, 1, -pair.Sin); this.MathElement(2, 2, pair.Cos); }
		RotationY(angle) { this.Identity(); const pair = llc.getSinCos(angle); this.MathElement(0, 0, pair.Cos); this.MathElement(0, 2, -pair.Sin); this.MathElement(2, 0, pair.Sin); this.MathElement(2, 2, pair.Cos); }
		RotationZ(angle) { this.Identity(); const pair = llc.getSinCos(angle); this.MathElement(0, 0, pair.Cos); this.MathElement(0, 1, pair.Sin); this.MathElement(1, 0, -pair.Sin); this.MathElement(1, 1, pair.Cos); }
		Scale(scale, eraseContent) { if (eraseContent) this.Identity(); this.MathElement(0, 0, this.MathElement(0, 0) * scale.x); this.MathElement(1, 1, this.MathElement(1, 1) * scale.y); this.MathElement(2, 2, this.MathElement(2, 2) * scale.z); }
		SetTranslation(translation, eraseContent) { if (eraseContent) this.Identity(); this.MathElement(3, 0, translation.x); this.MathElement(3, 1, translation.y); this.MathElement(3, 2, translation.z); }
		FieldOfView(angle, aspect, nearValue, farValue) {
			if (nearValue && typeof nearValue === "object") { farValue = nearValue.Max; nearValue = nearValue.Min; }
			this.Value.fill(this.cast(0)); const tangent = Math.tan(angle / 2);
			this.MathElement(0, 0, 1 / (aspect * tangent)); this.MathElement(1, 1, 1 / tangent); this.MathElement(2, 2, farValue / (farValue - nearValue)); this.MathElement(2, 3, 1); this.MathElement(3, 2, -(farValue * nearValue) / (farValue - nearValue));
		}
		LookAt(position, target, worldUp) { const front = target.operatorSubtract(position).Normalize(); const right = worldUp.Cross(front).Normalize(); const up = front.Cross(right).Normalize(); this.View3D(position, right, up, front); }
		View3D(position, right, up, front) {
			this.MathElement(0, 0, right.x); this.MathElement(0, 1, up.x); this.MathElement(0, 2, front.x); this.MathElement(0, 3, 0);
			this.MathElement(1, 0, right.y); this.MathElement(1, 1, up.y); this.MathElement(1, 2, front.y); this.MathElement(1, 3, 0);
			this.MathElement(2, 0, right.z); this.MathElement(2, 1, up.z); this.MathElement(2, 2, front.z); this.MathElement(2, 3, 0);
			this.MathElement(3, 0, -position.Dot(right)); this.MathElement(3, 1, -position.Dot(up)); this.MathElement(3, 2, -position.Dot(front)); this.MathElement(3, 3, 1);
		}
		Billboard(position, direction, worldUp) {
			const up = worldUp.operatorSubtract(direction.operatorMultiply(worldUp.Dot(direction))).Normalize(); const right = up.Cross(direction);
			this.MathElement(0, 0, right.x); this.MathElement(0, 1, right.y); this.MathElement(0, 2, right.z); this.MathElement(0, 3, 0);
			this.MathElement(1, 0, up.x); this.MathElement(1, 1, up.y); this.MathElement(1, 2, up.z); this.MathElement(1, 3, 0);
			this.MathElement(2, 0, direction.x); this.MathElement(2, 1, direction.y); this.MathElement(2, 2, direction.z); this.MathElement(2, 3, 0);
			this.MathElement(3, 0, position.x); this.MathElement(3, 1, position.y); this.MathElement(3, 2, position.z); this.MathElement(3, 3, 1);
		}
		CopyRotation(rotation) { this.Identity(); for (let row = 0; row < 3; ++row) for (let column = 0; column < 3; ++column) this.set(row, column, rotation.get(row, column)); }
		Rotation(angles) { const rotation = new llc.m3a3(null, this.cast, this.math, this.layout); rotation.Rotation(angles); this.CopyRotation(rotation); }
		RotationArbitraryAxis(axis, angle) { const rotation = new llc.m3a3(null, this.cast, this.math, this.layout); rotation.RotationArbitraryAxis(axis, angle); this.CopyRotation(rotation); }
		SetOrientation(orientation) { const rotation = new llc.m3a3(null, this.cast, this.math, this.layout); rotation.SetOrientation(orientation); this.CopyRotation(rotation); }
		FromRotationDir(direction, up = new llc.n3(0, 1, 0, llc.f2_t)) {
			const right = up.Cross(direction).Normalize(); const localUp = direction.Cross(right).Normalize(); this.Identity();
			this.MathElement(0, 0, right.x); this.MathElement(1, 0, localUp.x); this.MathElement(2, 0, direction.x);
			this.MathElement(0, 1, right.y); this.MathElement(1, 1, localUp.y); this.MathElement(2, 1, direction.y);
			this.MathElement(0, 2, right.z); this.MathElement(1, 2, localUp.z); this.MathElement(2, 2, direction.z); return this;
		}
	};

	llc.transform = function transform(triangle, matrix) { triangle.A = matrix.Transform(triangle.A); triangle.B = matrix.Transform(triangle.B); triangle.C = matrix.Transform(triangle.C); return triangle; };
	llc.transformDirection = function transformDirection(triangle, matrix) { triangle.A = matrix.TransformDirection(triangle.A); triangle.B = matrix.TransformDirection(triangle.B); triangle.C = matrix.TransformDirection(triangle.C); return triangle; };
})(globalThis.llc || (globalThis.llc = {}));
