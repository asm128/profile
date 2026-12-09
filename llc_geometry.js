(function (llc) {
	"use strict";

	llc.SHAPE_TYPE = Object.freeze({Custom: 0, Rectangle: 1, Circle: 2, Ring: 3, Cube: 4, Sphere: 5, Cylinder: 6, Torus: 7});

	llc.SParamsBox = class SParamsBox {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(.5, .5, .5, llc.f2_t);
			this.HalfSizes = other ? new llc.n3(other.HalfSizes.x, other.HalfSizes.y, other.HalfSizes.z, llc.f2_t) : new llc.n3(.5, .5, .5, llc.f2_t);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.HalfSizes.operatorEquals(other.HalfSizes); }
	};

	llc.SParamsSphere = class SParamsSphere {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(0, 0, 0, llc.f2_t);
			this.CellCount = other ? new llc.n2(other.CellCount.x, other.CellCount.y, llc.u1_t) : new llc.n2(32, 32, llc.u1_t);
			this.Reverse = other ? Boolean(other.Reverse) : false;
			this.Circumference = llc.f2_t(other ? other.Circumference : 1);
			this.Radius = llc.f2_t(other ? other.Radius : .5);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.CellCount.operatorEquals(other.CellCount) && this.Reverse === other.Reverse && this.Circumference === other.Circumference && this.Radius === other.Radius; }
	};

	llc.SParamsDisc = class SParamsDisc {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(0, 0, 0, llc.f2_t);
			this.Slices = llc.u1_t(other ? other.Slices : 16);
			this.Circumference = llc.f2_t(other ? other.Circumference : 1);
			this.Radius = llc.f2_t(other ? other.Radius : .5);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.Slices === other.Slices && this.Circumference === other.Circumference && this.Radius === other.Radius; }
	};

	llc.SParamsCircle = class SParamsCircle extends llc.SParamsDisc {
		constructor(other) { super(other); this.Reverse = other && "Reverse" in other ? Boolean(other.Reverse) : false; }
		operatorEquals(other) { return super.operatorEquals(other) && this.Reverse === other.Reverse; }
	};

	llc.SParamsRingSide = class SParamsRingSide {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(0, 0, 0, llc.f2_t);
			this.Slices = llc.u1_t(other ? other.Slices : 16);
			this.Reverse = other ? Boolean(other.Reverse) : false;
			this.Circumference = llc.f2_t(other ? other.Circumference : 1);
			this.Radius = other ? new llc.minmax(other.Radius.Min, other.Radius.Max, llc.f2_t) : new llc.minmax(.45, .5, llc.f2_t);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.Slices === other.Slices && this.Reverse === other.Reverse && this.Circumference === other.Circumference && this.Radius.operatorEquals(other.Radius); }
	};

	llc.SParamsTorus = class SParamsTorus {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(0, 0, 0, llc.f2_t);
			this.CellCount = other ? new llc.n2(other.CellCount.x, other.CellCount.y, llc.u1_t) : new llc.n2(64, 12, llc.u1_t);
			this.Reverse = other ? Boolean(other.Reverse) : false;
			this.Circumference = llc.f2_t(other ? other.Circumference : 1);
			this.Radius = llc.f2_t(other ? other.Radius : .5);
			this.TubeRadius = llc.f2_t(other ? other.TubeRadius : .025);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.CellCount.operatorEquals(other.CellCount) && this.Reverse === other.Reverse && this.Circumference === other.Circumference && this.Radius === other.Radius && this.TubeRadius === other.TubeRadius && this.Orientation.operatorEquals(other.Orientation); }
	};

	llc.SParamsTube = class SParamsTube {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(0, 0, 0, llc.f2_t);
			this.CellCount = other ? new llc.n2(other.CellCount.x, other.CellCount.y, llc.u1_t) : new llc.n2(16, 1, llc.u1_t);
			this.Reverse = other ? Boolean(other.Reverse) : false;
			this.Circumference = llc.f2_t(other ? other.Circumference : 1);
			this.RadiusYMin = other ? new llc.minmax(other.RadiusYMin.Min, other.RadiusYMin.Max, llc.f2_t) : new llc.minmax(.45, .5, llc.f2_t);
			this.RadiusYMax = other ? new llc.minmax(other.RadiusYMax.Min, other.RadiusYMax.Max, llc.f2_t) : new llc.minmax(.45, .5, llc.f2_t);
			this.Height = llc.f2_t(other ? other.Height : 1);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.CellCount.operatorEquals(other.CellCount) && this.Reverse === other.Reverse && this.Circumference === other.Circumference && this.RadiusYMin.operatorEquals(other.RadiusYMin) && this.RadiusYMax.operatorEquals(other.RadiusYMax) && this.Height === other.Height; }
	};

	llc.SParamsCylinderWall = class SParamsCylinderWall {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(0, 0, 0, llc.f2_t);
			this.CellCount = other ? new llc.n2(other.CellCount.x, other.CellCount.y, llc.u1_t) : new llc.n2(16, 2, llc.u1_t);
			this.Reverse = other ? Boolean(other.Reverse) : false;
			this.Circumference = llc.f2_t(other ? other.Circumference : 1);
			this.Radius = other ? new llc.minmax(other.Radius.Min, other.Radius.Max, llc.f2_t) : new llc.minmax(.5, .5, llc.f2_t);
			this.Height = llc.f2_t(other ? other.Height : 1);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.CellCount.operatorEquals(other.CellCount) && this.Reverse === other.Reverse && this.Circumference === other.Circumference && this.Radius.operatorEquals(other.Radius) && this.Height === other.Height; }
	};

	llc.SParamsGrid = class SParamsGrid {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(.5, 0, .5, llc.f2_t);
			this.CellCount = other ? new llc.n2(other.CellCount.x, other.CellCount.y, llc.u1_t) : new llc.n2(9, 9, llc.u1_t);
			this.Reverse = other ? Boolean(other.Reverse) : false;
			this.Outward = other ? Boolean(other.Outward) : false;
			this.Size = other ? new llc.n2(other.Size.x, other.Size.y, llc.f2_t) : new llc.n2(1, 1, llc.f2_t);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.CellCount.operatorEquals(other.CellCount) && this.Reverse === other.Reverse && this.Outward === other.Outward && this.Size.operatorEquals(other.Size); }
	};

	llc.SParamsHelix = class SParamsHelix {
		constructor(other) {
			this.Origin = other ? new llc.n3(other.Origin.x, other.Origin.y, other.Origin.z, llc.f2_t) : new llc.n3(0, .5, 0, llc.f2_t);
			this.CellCount = other ? new llc.n2(other.CellCount.x, other.CellCount.y, llc.u1_t) : new llc.n2(9, 9, llc.u1_t);
			this.Radius = other ? new llc.minmax(other.Radius.Min, other.Radius.Max, llc.f2_t) : new llc.minmax(.5, .5, llc.f2_t);
			this.Length = llc.f2_t(other ? other.Length : 1);
			this.Orientation = other ? new llc.quat(other.Orientation.x, other.Orientation.y, other.Orientation.z, other.Orientation.w, llc.f2_t) : new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
		operatorEquals(other) { return this.Origin.operatorEquals(other.Origin) && this.CellCount.operatorEquals(other.CellCount) && this.Radius.operatorEquals(other.Radius) && this.Length === other.Length; }
	};

	function geometryBuildGridIndices(positionIndices, vertexOffset, cellCount, counterClockwise, outward) {
		const pitch = llc.u1_t(cellCount.x + 1);
		const indices = counterClockwise ? [1, 0, llc.u2_t(pitch + 1), pitch] : [0, 1, pitch, llc.u2_t(pitch + 1)];
		const indicesModes = [
			[indices[0], indices[2], indices[3], indices[0], indices[3], indices[1]],
			[indices[0], indices[2], indices[1], indices[1], indices[2], indices[3]],
		];
		const halfCount = new llc.n2(cellCount.x >> 1, cellCount.y >> 1, llc.u1_t);
		let vertexIndex = 0;
		for (let y = 0; y < cellCount.y; ++y) {
			for (let x = 0; x < cellCount.x; ++x, ++vertexIndex) {
				const reverseQuad = (x >= halfCount.x && y < halfCount.y) || (x < halfCount.x && y >= halfCount.y);
				const relativeIndices = indicesModes[((reverseQuad ? 1 : 0) + (outward ? 1 : 0)) % 2];
				for (let index = 0; index < 6; ++index)
					positionIndices.push(vertexOffset + vertexIndex + relativeIndices[index]);
			}
			++vertexIndex;
		}
		return 0;
	}

	llc.geometryBuildBox = function geometryBuildBox(geometry, params) {
		const offsetPositions = geometry.Positions.length;
		const offsetNormals = geometry.Normals.length;
		const offsetTextureCoords = geometry.TextureCoords.length;
		for (let index = 0; index < 24; ++index) {
			geometry.Positions.push(params.Orientation.RotateVector(llc.VOXEL_FACE_VERTICES[index].Scaled(params.HalfSizes.operatorMultiply(2)).operatorSubtract(params.Origin)));
			geometry.Normals.push(params.Orientation.RotateVector(llc.VOXEL_FACE_NORMALS[index]));
			geometry.TextureCoords.push(new llc.n2(llc.VOXEL_FACE_UV[index].x, llc.VOXEL_FACE_UV[index].y, llc.f2_t));
		}
		for (let index = 0; index < 36; ++index)
			geometry.PositionIndices.push(offsetPositions + llc.VOXEL_FACE_INDICES_16[index]);
		void offsetNormals;
		void offsetTextureCoords;
		return 0;
	};

	llc.geometryBuildGrid = function geometryBuildGrid(geometry, params) {
		const vertexOffset = geometry.Positions.length;
		const vertexCount = params.CellCount.operatorAdd(new llc.n2(1, 1, llc.u1_t));
		const cellUnits = new llc.n2(1 / params.CellCount.x, 1 / params.CellCount.y, llc.f3_t);
		vertexCount.for_each(function (coord) { geometry.TextureCoords.push(new llc.n2(coord.x, params.CellCount.y - coord.y, llc.u2_t).f2().InPlaceScale(cellUnits).f2()); });
		const normal = params.Orientation.RotateVector(new llc.n3(0, params.Reverse ? -1 : 1, 0, llc.f2_t));
		for (let index = 0; index < vertexCount.Area(); ++index)
			geometry.Normals.push(new llc.n3(normal.x, normal.y, normal.z, llc.f2_t));
		const scale = params.Size.f3().InPlaceScale(cellUnits);
		vertexCount.for_each(function (coord) {
			const position = new llc.n3(coord.x * scale.x, 0, coord.y * scale.y, llc.f3_t);
			geometry.Positions.push(params.Orientation.RotateVector(position.f2().operatorSubtract(params.Origin)));
		});
		return geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, params.Reverse, params.Outward);
	};

	llc.geometryBuildSphere = function geometryBuildSphere(geometry, params) {
		const vertexOffset = geometry.Positions.length;
		const vertexCount = params.CellCount.operatorAdd(new llc.n2(1, 1, llc.u1_t));
		const cellUnits = new llc.n2(1 / params.CellCount.x, 1 / params.CellCount.y, llc.f3_t);
		vertexCount.for_each(function (coord) { geometry.TextureCoords.push(new llc.n2(coord.x, params.CellCount.y - coord.y, llc.u2_t).f3().InPlaceScale(cellUnits).f2()); });
		const reverseScale = params.Reverse ? -1 : 1;
		const sliceScale = new llc.n2(llc.math_2pi * cellUnits.x * reverseScale * params.Circumference, llc.math_pi * cellUnits.y, llc.f3_t);
		const sliceOffset = 0;
		for (let y = 0; y < vertexCount.y; ++y) {
			const currentY = sliceScale.y * y;
			const currentRadius = Math.sin(currentY);
			for (let x = 0; x < vertexCount.x; ++x) {
				const currentX = sliceScale.x * x + sliceOffset;
				const coord = new llc.n3(currentRadius * Math.cos(currentX), -Math.cos(currentY), currentRadius * Math.sin(currentX), llc.f3_t);
				geometry.Normals.push(params.Orientation.RotateVector(coord.operatorMultiply(reverseScale).f2()));
				geometry.Positions.push(params.Orientation.RotateVector(coord.operatorMultiply(params.Radius).f2().operatorSubtract(params.Origin)));
			}
		}
		return geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, false, false);
	};

	llc.geometryBuildCircleSide = function geometryBuildCircleSide(geometry, params) {
		const vertexOffset = geometry.Positions.length;
		const vertexCount = llc.u2_t(params.Slices + 1);
		const cellUnits = 1 / params.Slices;
		const reverseScale = params.Reverse ? -1 : 1;
		const sliceScale = cellUnits * llc.math_2pi * params.Circumference * reverseScale;
		const sliceOffset = 0;
		geometry.Positions.push(params.Orientation.RotateVector(params.Origin.operatorNegative()));
		geometry.TextureCoords.push(new llc.n2(.5, .5, llc.f2_t));
		for (let index = 0; index < vertexCount; ++index) {
			const angle = sliceScale * index + sliceOffset;
			geometry.Positions.push(params.Orientation.RotateVector(new llc.n3(params.Radius, 0, 0, llc.f3_t).RotateY(angle).f2().operatorSubtract(params.Origin)));
			geometry.TextureCoords.push(new llc.n2(.5, .5, llc.f3_t).Rotate(angle).f2().operatorAdd(new llc.n2(.5, .5, llc.f2_t)));
		}
		const normal = params.Orientation.RotateVector(new llc.n3(0, 1, 0, llc.f2_t));
		for (let index = 0; index < vertexCount + 1; ++index)
			geometry.Normals.push(new llc.n3(normal.x, normal.y, normal.z, llc.f2_t));
		for (let index = 0; index < params.Slices + 1; ++index)
			geometry.PositionIndices.push(vertexOffset, vertexOffset + index + 1, vertexOffset + index);
		return 0;
	};

	llc.geometryBuildCylinderWall = function geometryBuildCylinderWall(geometry, params) {
		const vertexOffset = geometry.Positions.length;
		const vertexCount = params.CellCount.operatorAdd(new llc.n2(1, 1, llc.u1_t));
		const cellUnits = new llc.n2(1 / params.CellCount.x, 1 / params.CellCount.y, llc.f3_t);
		vertexCount.for_each(function (coord) { geometry.TextureCoords.push(new llc.n2(coord.x, params.CellCount.y - coord.y, llc.u2_t).f3().InPlaceScale(cellUnits).f2()); });
		const reverseScale = params.Reverse ? -1 : 1;
		const lengthScale = cellUnits.y * params.Height;
		const normalBase = new llc.n3(params.Height, -(params.Radius.Max - params.Radius.Min), 0, llc.f3_t).Normalize().operatorMultiply(reverseScale);
		const sliceScale = cellUnits.x * llc.math_2pi * params.Circumference * reverseScale;
		const sliceOffset = 0;
		vertexCount.for_each(function (coord) { geometry.Normals.push(params.Orientation.RotateVector(new llc.n3(normalBase.x, normalBase.y, normalBase.z, llc.f3_t).RotateY(sliceScale * coord.x + sliceOffset).f2())); });
		for (let y = 0; y < vertexCount.y; ++y) {
			const radius = llc.interpolate_linear(params.Radius.Min, params.Radius.Max, cellUnits.y * y);
			for (let x = 0; x < vertexCount.x; ++x)
				geometry.Positions.push(params.Orientation.RotateVector(new llc.n3(radius, y * lengthScale, 0, llc.f3_t).RotateY(sliceScale * x + sliceOffset).f2().operatorSubtract(params.Origin)));
		}
		return geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, false, false);
	};

	llc.geometryBuildTorus = function geometryBuildTorus(geometry, params) {
		const vertexOffset = geometry.Positions.length, normalOffset = geometry.Normals.length, textureOffset = geometry.TextureCoords.length;
		const wall = new llc.SParamsCylinderWall();
		wall.CellCount = new llc.n2(params.CellCount.y, params.CellCount.x, llc.u1_t);
		wall.Radius = new llc.minmax(params.TubeRadius, params.TubeRadius, llc.f2_t);
		wall.Reverse = params.Reverse;
		const result = llc.geometryBuildCylinderWall(geometry, wall);
		if(result < 0) return result;
		geometry.Positions.slice(vertexOffset).forEach((position, index) => {
			const texture = geometry.TextureCoords[textureOffset + index], along = 1 - texture.y;
			const angle = -llc.math_2pi * (along === 1 && params.Circumference === 1 ? 0 : along * params.Circumference);
			geometry.Positions[vertexOffset + index] = params.Orientation.RotateVector(new llc.n3(params.Radius + position.x, position.z, 0, llc.f3_t).RotateY(angle).f2().operatorSubtract(params.Origin));
			const normal = geometry.Normals[normalOffset + index];
			geometry.Normals[normalOffset + index] = params.Orientation.RotateVector(new llc.n3(normal.x, normal.z, 0, llc.f3_t).RotateY(angle).f2());
			geometry.TextureCoords[textureOffset + index] = new llc.n2(along, texture.x, llc.f2_t);
		});
		return 0;
	};

	llc.geometryBuildFigure0 = function geometryBuildFigure0(geometry, params) {
		const vertexOffset = geometry.Positions.length;
		const vertexCount = params.CellCount.operatorAdd(new llc.n2(1, 1, llc.u1_t));
		const cellUnits = new llc.n2(1 / params.CellCount.x, 1 / params.CellCount.y, llc.f3_t);
		vertexCount.for_each(function (coord) { geometry.TextureCoords.push(new llc.n2(coord.x, params.CellCount.y - coord.y, llc.u2_t).f2().InPlaceScale(cellUnits).f2()); });
		const sliceScale = new llc.n2(llc.math_2pi * cellUnits.x, llc.math_pi * cellUnits.y, llc.f3_t);
		for (let y = 0; y < vertexCount.y; ++y) {
			const radius = llc.interpolate_linear(params.Radius.Min, params.Radius.Max, cellUnits.y * y);
			for (let x = 0; x < vertexCount.x; ++x) {
				const position = new llc.n3(Math.sin(sliceScale.y * y) * Math.sin(sliceScale.x * x) * radius, Math.sin(sliceScale.y * y) * Math.sin(llc.math_pi * x / params.CellCount.x) * params.Length, Math.cos(sliceScale.x * x) * radius, llc.f3_t);
				geometry.Positions.push(params.Orientation.RotateVector(position.f2().operatorSubtract(params.Origin)));
			}
		}
		const indexOffset = geometry.PositionIndices.length;
		geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, false, false);
		for (let index = indexOffset; index < geometry.PositionIndices.length; index += 3) {
			const a = geometry.Positions[geometry.PositionIndices[index]];
			const b = geometry.Positions[geometry.PositionIndices[index + 1]];
			const c = geometry.Positions[geometry.PositionIndices[index + 2]];
			geometry.Normals.push(params.Orientation.RotateVector(a.operatorSubtract(b).Normalize().Cross(a.operatorSubtract(c).Normalize()).Normalize()));
		}
		return 0;
	};

	llc.geometryBuildHelixHalf = function geometryBuildHelixHalf(geometry, params) {
		const vertexOffset = geometry.Positions.length;
		const vertexCount = params.CellCount.operatorAdd(new llc.n2(1, 1, llc.u1_t));
		const cellUnits = new llc.n2(1 / params.CellCount.x, 1 / params.CellCount.y, llc.f3_t);
		vertexCount.for_each(function (coord) { geometry.TextureCoords.push(new llc.n2(coord.x, params.CellCount.y - coord.y, llc.u2_t).f2().InPlaceScale(cellUnits).f2()); });
		const sliceScale = new llc.n2(llc.math_2pi * cellUnits.x, llc.math_pi * cellUnits.y, llc.f3_t);
		for (let y = 0; y < vertexCount.y; ++y) {
			const radius = llc.interpolate_linear(params.Radius.Min, params.Radius.Max, cellUnits.y * y);
			for (let x = 0; x < vertexCount.x; ++x) {
				const position = new llc.n3(Math.sin(sliceScale.y * y) * Math.sin(sliceScale.x * x) * radius, Math.sin(sliceScale.y * y) * Math.cos(llc.math_pi * x / params.CellCount.x) * params.Length, Math.cos(sliceScale.x * x) * radius, llc.f3_t);
				geometry.Positions.push(params.Orientation.RotateVector(position.f2().operatorSubtract(params.Origin)));
			}
		}
		const indexOffset = geometry.PositionIndices.length;
		geometryBuildGridIndices(geometry.PositionIndices, vertexOffset, params.CellCount, false, false);
		for (let index = indexOffset; index < geometry.PositionIndices.length; index += 3) {
			const a = geometry.Positions[geometry.PositionIndices[index]];
			const b = geometry.Positions[geometry.PositionIndices[index + 1]];
			const c = geometry.Positions[geometry.PositionIndices[index + 2]];
			geometry.Normals.push(params.Orientation.RotateVector(a.operatorSubtract(b).Normalize().Cross(a.operatorSubtract(c).Normalize()).Normalize()));
		}
		return 0;
	};

	llc.geometryBuildHelix = function geometryBuildHelix(geometry, params) {
		const vertexOffset = geometry.Positions.length;
		const normalOffset = geometry.Normals.length;
		const indexOffset = geometry.PositionIndices.length;
		llc.geometryBuildHelixHalf(geometry, params);
		const vertexCount = geometry.Positions.length - vertexOffset;
		const normalCount = geometry.Normals.length - normalOffset;
		const indexCount = geometry.PositionIndices.length - indexOffset;
		for (let index = 0; index < vertexCount; ++index) {
			const texture = geometry.TextureCoords[vertexOffset + index];
			const position = geometry.Positions[vertexOffset + index];
			geometry.TextureCoords.push(new llc.n2(texture.x, texture.y, llc.f2_t));
			geometry.Positions.push(new llc.n3(position.x, position.y, position.z, llc.f2_t));
		}
		for (let index = 0; index < normalCount; ++index) {
			const normal = geometry.Normals[normalOffset + index];
			geometry.Normals.push(new llc.n3(normal.x, normal.y, normal.z, llc.f2_t));
		}
		for (let index = 0; index < indexCount; ++index)
			geometry.PositionIndices.push(geometry.PositionIndices[indexOffset + index] + vertexCount);
		for (let index = vertexOffset + vertexCount; index < geometry.Positions.length; ++index) {
			geometry.Positions[index].z = llc.f2_t(geometry.Positions[index].z * -1);
			geometry.Positions[index].y = llc.f2_t(geometry.Positions[index].y * -1);
		}
		for (let index = normalOffset + normalCount; index < geometry.Normals.length; ++index) {
			geometry.Normals[index].z = llc.f2_t(geometry.Normals[index].z * -1);
			geometry.Normals[index].y = llc.f2_t(geometry.Normals[index].y * -1);
		}
		return 0;
	};

	llc.geometryBuildRingSide = function geometryBuildRingSide(geometry, params) {
		const vertexOffset = geometry.Positions.length;
		const paramsGrid = new llc.SParamsGrid();
		paramsGrid.Origin = new llc.n3(0, 0, 0, llc.f2_t);
		paramsGrid.CellCount = new llc.n2(params.Slices, 1, llc.u1_t);
		paramsGrid.Reverse = params.Reverse;
		llc.geometryBuildGrid(geometry, paramsGrid);
		const vertexCount = geometry.Positions.length - vertexOffset;
		const sliceScale = llc.math_2pi * params.Circumference;
		for (let index = vertexOffset; index < vertexOffset + (vertexCount >> 1); ++index) {
			const position = geometry.Positions[index];
			const weight = position.x * sliceScale;
			const sinCos = new llc.SSinCos(Math.sin(weight), -Math.cos(weight));
			const relativePosOuter = new llc.n3(sinCos.Sin * params.Radius.Max, 0, sinCos.Cos * params.Radius.Max, llc.f3_t);
			const relativePosInner = new llc.n3(sinCos.Sin * params.Radius.Min, 0, sinCos.Cos * params.Radius.Min, llc.f3_t);
			geometry.Positions[index + params.Slices + 1] = params.Orientation.RotateVector(relativePosInner.f2().operatorMultiply(-1).operatorSubtract(params.Origin));
			geometry.Positions[index] = params.Orientation.RotateVector(relativePosOuter.f2().operatorMultiply(-1).operatorSubtract(params.Origin));
		}
		return 0;
	};

	llc.geometryBuildRingFlat = function geometryBuildRingFlat(geometry, params) {
		llc.geometryBuildRingSide(geometry, params);
		const paramsSide = new llc.SParamsRingSide(params);
		paramsSide.Reverse = true;
		llc.geometryBuildRingSide(geometry, paramsSide);
		return 0;
	};

	llc.geometryBuildDisc = function geometryBuildDisc(geometry, params) {
		const paramsSide = new llc.SParamsCircle(params);
		llc.geometryBuildCircleSide(geometry, params);
		paramsSide.Reverse = true;
		llc.geometryBuildCircleSide(geometry, paramsSide);
		return 0;
	};

	llc.geometryBuildRing = function geometryBuildRing(geometry, params) {
		const paramsSide = new llc.SParamsRingSide();
		paramsSide.Origin = new llc.n3(params.Origin.x, params.Origin.y, params.Origin.z, llc.f2_t);
		paramsSide.Slices = params.CellCount.x;
		paramsSide.Radius = new llc.minmax(params.RadiusYMin.Min, params.RadiusYMin.Max, llc.f2_t);
		paramsSide.Reverse = !params.Reverse;
		paramsSide.Circumference = params.Circumference;
		paramsSide.Orientation = new llc.quat(params.Orientation.x, params.Orientation.y, params.Orientation.z, params.Orientation.w, llc.f2_t);
		llc.geometryBuildRingSide(geometry, paramsSide);
		const paramsWall = new llc.SParamsCylinderWall();
		paramsWall.Origin = new llc.n3(params.Origin.x, params.Origin.y, params.Origin.z, llc.f2_t);
		paramsWall.CellCount = new llc.n2(params.CellCount.x, params.CellCount.y, llc.u1_t);
		paramsWall.Radius = new llc.minmax(params.RadiusYMin.Max, params.RadiusYMax.Max, llc.f2_t);
		paramsWall.Circumference = params.Circumference;
		paramsWall.Height = params.Height;
		paramsWall.Orientation = new llc.quat(params.Orientation.x, params.Orientation.y, params.Orientation.z, params.Orientation.w, llc.f2_t);
		paramsWall.Reverse = params.Reverse;
		llc.geometryBuildCylinderWall(geometry, paramsWall);
		paramsWall.Radius = new llc.minmax(params.RadiusYMin.Min, params.RadiusYMax.Min, llc.f2_t);
		paramsWall.Reverse = !paramsWall.Reverse;
		llc.geometryBuildCylinderWall(geometry, paramsWall);
		paramsSide.Origin.y = llc.f2_t(paramsSide.Origin.y - params.Height);
		paramsSide.Radius = new llc.minmax(params.RadiusYMax.Min, params.RadiusYMax.Max, llc.f2_t);
		paramsSide.Reverse = !paramsSide.Reverse;
		llc.geometryBuildRingSide(geometry, paramsSide);
		return 0;
	};

	llc.geometryBuildCylinder = function geometryBuildCylinder(geometry, params) {
		const cap = new llc.SParamsCircle();
		cap.Origin = new llc.n3(params.Origin.x, params.Origin.y, params.Origin.z, llc.f2_t);
		cap.Radius = params.Radius.Min;
		cap.Reverse = !params.Reverse;
		cap.Orientation = new llc.quat(params.Orientation.x, params.Orientation.y, params.Orientation.z, params.Orientation.w, llc.f2_t);
		llc.geometryBuildCircleSide(geometry, cap);
		llc.geometryBuildCylinderWall(geometry, params);
		cap.Reverse = !cap.Reverse;
		cap.Radius = params.Radius.Max;
		cap.Origin.y = llc.f2_t(cap.Origin.y - params.Height);
		llc.geometryBuildCircleSide(geometry, cap);
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
