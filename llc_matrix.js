(function (llc) {
	"use strict";

	llc.MATRIX_MATH = Object.freeze({ROW_VECTOR: 0, COLUMN_VECTOR: 1});
	llc.MATRIX_LAYOUT = Object.freeze({ROW_MAJOR: 0, COLUMN_MAJOR: 1});

	llc.matrixIndex = function matrixIndex(width, layout, row, column) {
		return layout === llc.MATRIX_LAYOUT.ROW_MAJOR ? row * width + column : column * width + row;
	};

	const storage = function storage(cast, length) {
		if (cast === llc.f2_t) return new Float32Array(length);
		if (cast === llc.f3_t) return new Float64Array(length);
		if (cast === llc.u0_t || cast === llc.uc_t) return new Uint8Array(length);
		if (cast === llc.s0_t || cast === llc.sc_t) return new Int8Array(length);
		if (cast === llc.u1_t) return new Uint16Array(length);
		if (cast === llc.s1_t) return new Int16Array(length);
		if (cast === llc.u2_t) return new Uint32Array(length);
		if (cast === llc.s2_t) return new Int32Array(length);
		if (cast === llc.u3_t) return new BigUint64Array(length);
		if (cast === llc.s3_t) return new BigInt64Array(length);
		return new Array(length).fill(cast(0));
	};

	llc.m3 = class m3 {
		constructor(values = null, cast = llc.f3_t, math = llc.MATRIX_MATH.ROW_VECTOR, layout = llc.MATRIX_LAYOUT.ROW_MAJOR) {
			this.width = 3;
			this.cast = cast;
			this.math = math;
			this.layout = layout;
			this.Value = storage(cast, 9);
			if (values)
				for (let index = 0; index < 9; ++index)
					this.Value[index] = cast(values[index]);
		}
		get(row, column) { return this.Value[llc.matrixIndex(3, this.layout, row, column)]; }
		set(row, column, value) { this.Value[llc.matrixIndex(3, this.layout, row, column)] = this.cast(value); return this; }
	};

	const constructLike = function constructLike(matrix, output) {
		if (output) {
			output.Value.fill(output.cast(0));
			return output;
		}
		return new matrix.constructor(null, matrix.cast, matrix.math, matrix.layout);
	};

	llc.matrixEqual = function matrixEqual(width, left, right) {
		for (let row = 0; row < width; ++row)
			for (let column = 0; column < width; ++column)
				if (left.get(row, column) !== right.get(row, column))
					return false;
		return true;
	};

	llc.matrixAdd = function matrixAdd(width, left, right, output) {
		const result = constructLike(left, output);
		for (let row = 0; row < width; ++row)
			for (let column = 0; column < width; ++column)
				result.set(row, column, left.get(row, column) + right.get(row, column));
		return result;
	};

	llc.matrixSubtract = function matrixSubtract(width, left, right, output) {
		const result = constructLike(left, output);
		for (let row = 0; row < width; ++row)
			for (let column = 0; column < width; ++column)
				result.set(row, column, left.get(row, column) - right.get(row, column));
		return result;
	};

	llc.matrixScale = function matrixScale(width, matrix, scalar, output) {
		const result = constructLike(matrix, output);
		for (let row = 0; row < width; ++row)
			for (let column = 0; column < width; ++column)
				result.set(row, column, Number(matrix.get(row, column)) * scalar);
		return result;
	};

	const multiplicationTerm = function multiplicationTerm(matrix, left, right) {
		if (matrix.cast === llc.f2_t)
			return Math.fround(left * right);
		if (matrix.cast === llc.u3_t || matrix.cast === llc.s3_t)
			return Number(matrix.cast(left * right));
		if (matrix.cast === llc.u2_t || matrix.cast === llc.s2_t)
			return matrix.cast(left * right);
		return left * right;
	};

	llc.matrixMultiply = function matrixMultiply(width, left, right, output) {
		const result = constructLike(left, output);
		for (let row = 0; row < width; ++row) {
			for (let column = 0; column < width; ++column) {
				let value = 0;
				for (let index = 0; index < width; ++index)
					value += Number(multiplicationTerm(left, left.get(row, index), right.get(index, column)));
				result.set(row, column, value);
			}
		}
		return result;
	};

	llc.matrixIdentity = function matrixIdentity(width, MatrixClass, cast = llc.f3_t, math = llc.MATRIX_MATH.ROW_VECTOR, layout = llc.MATRIX_LAYOUT.ROW_MAJOR, output) {
		const result = output || new MatrixClass(null, cast, math, layout);
		result.Value.fill(cast(0));
		for (let index = 0; index < width; ++index)
			result.set(index, index, 1);
		return result;
	};

	llc.matrixTranspose = function matrixTranspose(width, matrix, output) {
		const result = constructLike(matrix, output);
		for (let row = 0; row < width; ++row)
			for (let column = 0; column < width; ++column)
				result.set(row, column, matrix.get(column, row));
		return result;
	};

	llc.matrixInterpolate = function matrixInterpolate(width, left, right, factor, output) {
		const result = constructLike(left, output);
		for (let row = 0; row < width; ++row)
			for (let column = 0; column < width; ++column) {
				const difference = left.cast(right.get(row, column) - left.get(row, column));
				const scaled = left.cast(Number(difference) * factor);
				result.set(row, column, left.get(row, column) + scaled);
			}
		return result;
	};

	const determinantScratch = new Float64Array(64);
	const determinantValues = new Float64Array(16);
	const matrixDeterminantValues = function matrixDeterminantValues(values, valuesOffset, width, scratch, scratchOffset) {
		if (width === 1)
			return values[valuesOffset];
		if (width === 2)
			return values[valuesOffset] * values[valuesOffset + 3] - values[valuesOffset + 1] * values[valuesOffset + 2];
		let determinant = 0;
		for (let excludedColumn = 0; excludedColumn < width; ++excludedColumn) {
			let index = 0;
			for (let row = 1; row < width; ++row)
				for (let column = 0; column < width; ++column)
					if (column !== excludedColumn)
						scratch[scratchOffset + index++] = values[valuesOffset + row * width + column];
			determinant += (excludedColumn % 2 ? -1 : 1) * values[valuesOffset + excludedColumn] * matrixDeterminantValues(scratch, scratchOffset, width - 1, scratch, scratchOffset + 16);
		}
		return determinant;
	};

	llc.matrixDeterminantValues = function matrixDeterminantValuesPublic(values, width) {
		return matrixDeterminantValues(values, 0, width, determinantScratch, 0);
	};

	llc.matrixDeterminant = function matrixDeterminant(width, matrix) {
		for (let row = 0; row < width; ++row)
			for (let column = 0; column < width; ++column)
				determinantValues[row * width + column] = Number(matrix.get(row, column));
		return matrixDeterminantValues(determinantValues, 0, width, determinantScratch, 0);
	};

	llc.matrixInverse = function matrixInverse(width, matrix, output) {
		const determinant = llc.matrixDeterminant(width, matrix);
		if (determinant === 0)
			return llc.matrixIdentity(width, matrix.constructor, matrix.cast, matrix.math, matrix.layout, output);
		const result = constructLike(matrix, output);
		for (let row = 0; row < width; ++row) {
			for (let column = 0; column < width; ++column) {
				let index = 0;
				for (let sourceRow = 0; sourceRow < width; ++sourceRow)
					for (let sourceColumn = 0; sourceColumn < width; ++sourceColumn)
						if (sourceRow !== row && sourceColumn !== column)
							determinantScratch[index++] = Number(matrix.get(sourceRow, sourceColumn));
				const cofactor = ((row + column) % 2 ? -1 : 1) * matrixDeterminantValues(determinantScratch, 0, width - 1, determinantScratch, 16);
				result.set(column, row, cofactor / determinant);
			}
		}
		return result;
	};
})(globalThis.llc || (globalThis.llc = {}));
