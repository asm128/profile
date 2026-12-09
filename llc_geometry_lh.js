(function (llc) {
	"use strict";
	llc.SGeometryQuads = class SGeometryQuads { constructor() { this.Triangles = new llc.array_pod(); this.Normals = new llc.array_pod(); this.TextureCoords = new llc.array_pod(); } };
	llc.SGeometryTriangles = class SGeometryTriangles { constructor() { this.Triangles = new llc.array_pod(); this.Normals = new llc.array_pod(); this.TextureCoords = new llc.array_pod(); } };
	const geometryCube = [
		[[0,0,0],[0,1,0],[1,0,0]],[[0,1,0],[1,1,0],[1,0,0]],[[0,1,0],[0,0,0],[0,0,1]],[[0,1,1],[0,1,0],[0,0,1]],
		[[0,0,1],[0,0,0],[1,0,0]],[[1,0,1],[0,0,1],[1,0,0]],[[0,1,1],[0,0,1],[1,0,1]],[[1,1,1],[0,1,1],[1,0,1]],
		[[1,1,0],[1,1,1],[1,0,1]],[[1,0,0],[1,1,0],[1,0,1]],[[0,1,1],[1,1,1],[1,1,0]],[[0,1,0],[0,1,1],[1,1,0]]
	];
	const texCoordCubeYUp = [
		[[0,1],[0,0],[1,1]],[[0,0],[1,0],[1,1]],[[1,0],[1,1],[0,1]],[[0,0],[1,0],[0,1]],
		[[0,0],[1,0],[1,1]],[[0,1],[0,0],[1,1]],[[1,0],[1,1],[0,1]],[[0,0],[1,0],[0,1]],
		[[0,0],[1,0],[1,1]],[[0,1],[0,0],[1,1]],[[1,1],[0,1],[0,0]],[[1,0],[1,1],[0,0]]
	];
	llc.geometryBuildCube = function geometryBuildCube(geometry,scale,translation) {
		const triangleOffset = geometry.Triangles.length;
		geometry.Triangles.resize(triangleOffset + 12); geometry.Normals.resize(triangleOffset + 6); geometry.TextureCoords.resize(triangleOffset + 12);
		for (let iTriangle = 0; iTriangle < 12; ++iTriangle) {
			const points = geometryCube[iTriangle], uv = texCoordCubeYUp[iTriangle];
			const newTriangle = geometry.Triangles[triangleOffset + iTriangle] = new llc.tri3(new llc.n3(...points[0]),new llc.n3(...points[1]),new llc.n3(...points[2]),llc.f2_t);
			newTriangle.A.operatorSubtractAssign(new llc.n3(.5,.5,.5)); newTriangle.B.operatorSubtractAssign(new llc.n3(.5,.5,.5)); newTriangle.C.operatorSubtractAssign(new llc.n3(.5,.5,.5)); newTriangle.Scale(scale);
			geometry.TextureCoords[triangleOffset + iTriangle] = new llc.tri2(new llc.n2(...uv[0]),new llc.n2(...uv[1]),new llc.n2(...uv[2]),llc.f2_t);
			const normal = newTriangle.A.operatorSubtract(newTriangle.B).Normalize().Cross(newTriangle.A.operatorSubtract(newTriangle.C).Normalize()); normal.Normalize(); geometry.Normals[Math.floor((triangleOffset + iTriangle) / 2)] = normal;
		}
		if (translation !== undefined) for (let iTri = triangleOffset; iTri < geometry.Triangles.length; ++iTri) geometry.Triangles[iTri].Translate(translation);
		return 0;
	};
	const geometryBuildGridBuffers = llc.geometryBuildGrid;
	llc.geometryBuildGrid = function geometryBuildGrid(geometry,gridSize,gridCenter,scale) {
		if (!(geometry instanceof llc.SGeometryQuads)) return geometryBuildGridBuffers(...arguments);
		const texCoordUnits = new llc.n2(1 / gridSize.x,1 / gridSize.y,llc.f2_t);
		for (let z = 0; z < gridSize.y; ++z) for (let x = 0; x < gridSize.x; ++x) {
			const coords = [new llc.n3(0,0,0,llc.f2_t),new llc.n3(0,0,1,llc.f2_t),new llc.n3(1,0,0,llc.f2_t),new llc.n3(1,0,1,llc.f2_t)], offset = new llc.n2(x * texCoordUnits.x,z * texCoordUnits.y,llc.f2_t);
			const texcoords = [new llc.n2(offset.x,offset.y,llc.f2_t),new llc.n2(offset.x,llc.f2_t(texCoordUnits.y + offset.y),llc.f2_t),new llc.n2(llc.f2_t(texCoordUnits.x + offset.x),offset.y,llc.f2_t),new llc.n2(llc.f2_t(texCoordUnits.x + offset.x),llc.f2_t(texCoordUnits.y + offset.y),llc.f2_t)];
			const triangleATex = new llc.tri2(texcoords[0],texcoords[1],texcoords[2],llc.f2_t), triangleBTex = new llc.tri2(texcoords[1],texcoords[3],texcoords[2],llc.f2_t);
			const triangleA = new llc.tri3(coords[0],coords[1],coords[2],llc.f2_t), triangleB = new llc.tri3(coords[1],coords[3],coords[2],llc.f2_t);
			triangleA.A.operatorAddAssign(new llc.n3(x,0,z,llc.f2_t)); triangleA.B.operatorAddAssign(new llc.n3(x,0,z,llc.f2_t)); triangleA.C.operatorAddAssign(new llc.n3(x,0,z,llc.f2_t));
			triangleB.A.operatorAddAssign(new llc.n3(x,0,z,llc.f2_t)); triangleB.B.operatorAddAssign(new llc.n3(x,0,z,llc.f2_t)); triangleB.C.operatorAddAssign(new llc.n3(x,0,z,llc.f2_t));
			triangleA.Scale(scale); triangleB.Scale(scale); triangleA.Translate(new llc.n3(gridCenter.x,0,gridCenter.y,llc.f2_t).operatorMultiply(-1)); triangleB.Translate(new llc.n3(gridCenter.x,0,gridCenter.y,llc.f2_t).operatorMultiply(-1));
			geometry.Triangles.push_back(triangleA); geometry.Triangles.push_back(triangleB); geometry.TextureCoords.push_back(triangleATex); geometry.TextureCoords.push_back(triangleBTex);
			const normal = triangleA.A.operatorSubtract(triangleA.B).Normalize().Cross(triangleB.A.operatorSubtract(triangleB.B).Normalize()); normal.Normalize(); geometry.Normals.push_back(normal);
		}
		return 0;
	};
	const geometryBuildSphereBuffers = llc.geometryBuildSphere;
	llc.geometryBuildSphere = function geometryBuildSphere(geometry,stacks,slices,radius,gridCenter) {
		if (!(geometry instanceof llc.SGeometryQuads)) return geometryBuildSphereBuffers(...arguments);
		radius = llc.f2_t(radius); const texCoordUnits = new llc.n2(1 / slices,1 / stacks,llc.f2_t);
		for (let z = 0; z < stacks; ++z) for (let x = 0; x < slices; ++x) {
			const texcoords = [new llc.n2(z * texCoordUnits.y,x * texCoordUnits.x,llc.f2_t),new llc.n2(z * texCoordUnits.y,(x+1) * texCoordUnits.x,llc.f2_t),new llc.n2((z+1) * texCoordUnits.y,x * texCoordUnits.x,llc.f2_t),new llc.n2((z+1) * texCoordUnits.y,(x+1) * texCoordUnits.x,llc.f2_t)];
			geometry.TextureCoords.push_back(new llc.tri2(texcoords[0],texcoords[2],texcoords[1],llc.f2_t)); geometry.TextureCoords.push_back(new llc.tri2(texcoords[1],texcoords[2],texcoords[3],llc.f2_t));
			const coords = [
				new llc.n3(Math.sin(llc.math_pi*x/slices)*Math.cos(llc.math_2pi*z/stacks),Math.cos(llc.math_pi*x/slices),Math.sin(llc.math_pi*x/slices)*Math.sin(llc.math_2pi*z/stacks)),
				new llc.n3(Math.sin(llc.math_pi*(x+1)/slices)*Math.cos(llc.math_2pi*z/stacks),Math.cos(llc.math_pi*(x+1)/slices),Math.sin(llc.math_pi*(x+1)/slices)*Math.sin(llc.math_2pi*z/stacks)),
				new llc.n3(Math.sin(llc.math_pi*x/slices)*Math.cos(llc.math_2pi*(z+1)/stacks),Math.cos(llc.math_pi*x/slices),Math.sin(llc.math_pi*x/slices)*Math.sin(llc.math_2pi*(z+1)/stacks)),
				new llc.n3(Math.sin(llc.math_pi*(x+1)/slices)*Math.cos(llc.math_2pi*(z+1)/stacks),Math.cos(llc.math_pi*(x+1)/slices),Math.sin(llc.math_pi*(x+1)/slices)*Math.sin(llc.math_2pi*(z+1)/stacks))
			];
			const triangleA = new llc.tri3(coords[0].f2().operatorMultiply(radius),coords[2].f2().operatorMultiply(radius),coords[1].f2().operatorMultiply(radius),llc.f2_t), triangleB = new llc.tri3(coords[1].f2().operatorMultiply(radius),coords[2].f2().operatorMultiply(radius),coords[3].f2().operatorMultiply(radius),llc.f2_t);
			triangleA.Translate(gridCenter.operatorMultiply(-1)); triangleB.Translate(gridCenter.operatorMultiply(-1)); geometry.Triangles.push_back(triangleA); geometry.Triangles.push_back(triangleB);
			const normal = coords[0].f2(); normal.operatorAddAssign(coords[1].f2()); normal.operatorAddAssign(coords[2].f2()); normal.operatorAddAssign(coords[3].f2()); normal.operatorDivideAssign(4); normal.Normalize(); geometry.Normals.push_back(normal);
		}
		return 0;
	};
	const geometryBuildFigure0Buffers = llc.geometryBuildFigure0;
	llc.geometryBuildFigure0 = function geometryBuildFigure0(geometry,stacks,slices,radius,gridCenter) {
		if (!(geometry instanceof llc.SGeometryQuads)) return geometryBuildFigure0Buffers(...arguments);
		radius = llc.f2_t(radius);
		for (let z = 0; z < stacks; ++z) for (let x = 0; x < slices; ++x) {
			const texcoords = [new llc.n2(0,0,llc.f2_t),new llc.n2(0,1,llc.f2_t),new llc.n2(1,0,llc.f2_t),new llc.n2(1,1,llc.f2_t)];
			const coords = [
				new llc.n3(Math.sin(llc.math_pi*z/stacks)*Math.cos(llc.math_2pi*x/slices),Math.sin(llc.math_pi*z/stacks)*Math.sin(llc.math_2pi*x/slices),Math.cos(llc.math_pi*x/slices)),
				new llc.n3(Math.sin(llc.math_pi*z/stacks)*Math.cos(llc.math_2pi*(x+1)/slices),Math.sin(llc.math_pi*z/stacks)*Math.sin(llc.math_2pi*(x+1)/slices),Math.cos(llc.math_pi*(x+1)/slices)),
				new llc.n3(Math.sin(llc.math_pi*(z+1)/stacks)*Math.cos(llc.math_2pi*x/slices),Math.sin(llc.math_pi*(z+1)/stacks)*Math.sin(llc.math_2pi*x/slices),Math.cos(llc.math_pi*x/slices)),
				new llc.n3(Math.sin(llc.math_pi*(z+1)/stacks)*Math.cos(llc.math_2pi*(x+1)/slices),Math.sin(llc.math_pi*(z+1)/stacks)*Math.sin(llc.math_2pi*(x+1)/slices),Math.cos(llc.math_pi*(x+1)/slices))
			];
			const triangleA = new llc.tri3(coords[0].f2().operatorMultiply(radius),coords[1].f2().operatorMultiply(radius),coords[2].f2().operatorMultiply(radius),llc.f2_t), triangleB = new llc.tri3(coords[1].f2().operatorMultiply(radius),coords[3].f2().operatorMultiply(radius),coords[2].f2().operatorMultiply(radius),llc.f2_t);
			const triangleATex = new llc.tri2(texcoords[0],texcoords[1],texcoords[2],llc.f2_t), triangleBTex = new llc.tri2(texcoords[1],texcoords[3],texcoords[2],llc.f2_t);
			triangleA.Translate(gridCenter.operatorMultiply(-1)); triangleB.Translate(gridCenter.operatorMultiply(-1)); geometry.Triangles.push_back(triangleA); geometry.Triangles.push_back(triangleB); geometry.Normals.push_back(triangleA.A.operatorSubtract(triangleA.B).Normalize().Cross(triangleB.A.operatorSubtract(triangleB.B).Normalize()).Normalize().f2()); geometry.TextureCoords.push_back(triangleATex); geometry.TextureCoords.push_back(triangleBTex);
		}
		return 0;
	};
	const geometryBuildHelixBuffers = llc.geometryBuildHelix;
	llc.geometryBuildHelix = function geometryBuildHelix(geometry,stacks,slices,radius,gridCenter,scale) {
		if (!(geometry instanceof llc.SGeometryQuads)) return geometryBuildHelixBuffers(...arguments);
		radius = llc.f2_t(radius); const texCoordUnits = new llc.n2(1 / slices,1 / stacks,llc.f2_t);
		for (let z = 0; z < stacks; ++z) for (let x = 0; x < slices; ++x) {
			const texcoords = [new llc.n2(x*texCoordUnits.x,z*texCoordUnits.y,llc.f2_t),new llc.n2(x*texCoordUnits.x,(z+1)*texCoordUnits.y,llc.f2_t),new llc.n2((x+1)*texCoordUnits.x,z*texCoordUnits.y,llc.f2_t),new llc.n2((x+1)*texCoordUnits.x,(z+1)*texCoordUnits.y,llc.f2_t)];
			const coords = [
				new llc.n3(Math.sin(llc.math_pi*z/stacks)*Math.sin(llc.math_2pi*x/slices),Math.sin(llc.math_pi*z/stacks)*Math.cos(llc.math_pi*x/slices),Math.cos(llc.math_2pi*x/slices)),
				new llc.n3(Math.sin(llc.math_pi*z/stacks)*Math.sin(llc.math_2pi*(x+1)/slices),Math.sin(llc.math_pi*z/stacks)*Math.cos(llc.math_pi*(x+1)/slices),Math.cos(llc.math_2pi*(x+1)/slices)),
				new llc.n3(Math.sin(llc.math_pi*(z+1)/stacks)*Math.sin(llc.math_2pi*x/slices),Math.sin(llc.math_pi*(z+1)/stacks)*Math.cos(llc.math_pi*x/slices),Math.cos(llc.math_2pi*x/slices)),
				new llc.n3(Math.sin(llc.math_pi*(z+1)/stacks)*Math.sin(llc.math_2pi*(x+1)/slices),Math.sin(llc.math_pi*(z+1)/stacks)*Math.cos(llc.math_pi*(x+1)/slices),Math.cos(llc.math_2pi*(x+1)/slices))
			];
			const triangleA = new llc.tri3(coords[0].f2().operatorMultiply(radius),coords[1].f2().operatorMultiply(radius),coords[2].f2().operatorMultiply(radius),llc.f2_t), triangleB = new llc.tri3(coords[1].f2().operatorMultiply(radius),coords[3].f2().operatorMultiply(radius),coords[2].f2().operatorMultiply(radius),llc.f2_t);
			const triangleATex = new llc.tri2(texcoords[0],texcoords[1],texcoords[2],llc.f2_t), triangleBTex = new llc.tri2(texcoords[1],texcoords[3],texcoords[2],llc.f2_t), triangleC = new llc.tri3(triangleA), triangleD = new llc.tri3(triangleB);
			triangleA.Translate(new llc.n3(0,0,-radius,llc.f2_t)); triangleB.Translate(new llc.n3(0,0,-radius,llc.f2_t)); triangleC.Translate(new llc.n3(0,0,-radius,llc.f2_t)); triangleD.Translate(new llc.n3(0,0,-radius,llc.f2_t)); triangleC.Scale(new llc.n3(-1,1,-1,llc.f2_t)); triangleD.Scale(new llc.n3(-1,1,-1,llc.f2_t));
			triangleA.Scale(scale); triangleB.Scale(scale); triangleC.Scale(scale); triangleD.Scale(scale); triangleA.Translate(gridCenter.operatorMultiply(-1)); triangleB.Translate(gridCenter.operatorMultiply(-1)); triangleC.Translate(gridCenter.operatorMultiply(-1)); triangleD.Translate(gridCenter.operatorMultiply(-1));
			const normal = triangleA.A.operatorSubtract(triangleA.B).Normalize().Cross(triangleB.A.operatorSubtract(triangleB.B).Normalize()).Normalize().f2();
			geometry.Triangles.push_back(triangleA); geometry.Triangles.push_back(triangleB); geometry.Triangles.push_back(triangleC); geometry.Triangles.push_back(triangleD); geometry.Normals.push_back(normal.f2()); normal.Scale(new llc.n3(-1,-1,0,llc.f2_t)); geometry.Normals.push_back(normal.f2()); geometry.TextureCoords.push_back(triangleATex); geometry.TextureCoords.push_back(triangleBTex); geometry.TextureCoords.push_back(new llc.tri2(triangleATex)); geometry.TextureCoords.push_back(new llc.tri2(triangleBTex));
		}
		return 0;
	};
	const geometryBuildTenderBuffers = llc.geometryBuildTender;
	llc.geometryBuildTender = function geometryBuildTender(geometry,stacks,slices,radius,gridCenter,scale) {
		if (!(geometry instanceof llc.SGeometryQuads)) return geometryBuildTenderBuffers(...arguments);
		radius = llc.f2_t(radius); const texCoordUnits = new llc.n2(1 / slices,1 / stacks,llc.f2_t);
		for (let z = 0; z < stacks; ++z) for (let x = 0; x < slices; ++x) {
			const texcoords = [new llc.n2(z*texCoordUnits.y,x*texCoordUnits.x,llc.f2_t),new llc.n2(z*texCoordUnits.y,(x+1)*texCoordUnits.x,llc.f2_t),new llc.n2((z+1)*texCoordUnits.y,x*texCoordUnits.x,llc.f2_t),new llc.n2((z+1)*texCoordUnits.y,(x+1)*texCoordUnits.x,llc.f2_t)];
			geometry.TextureCoords.push_back(new llc.tri2(texcoords[0],texcoords[2],texcoords[1],llc.f2_t)); geometry.TextureCoords.push_back(new llc.tri2(texcoords[1],texcoords[2],texcoords[3],llc.f2_t));
			const coords = [new llc.n3(radius,z,0),new llc.n3(radius,z,0),new llc.n3(radius,z+1,0),new llc.n3(radius,z+1,0)];
			coords[0].RotateY(llc.math_2pi/slices*x); coords[1].RotateY(llc.math_2pi/slices*(x+1)); coords[2].RotateY(llc.math_2pi/slices*x); coords[3].RotateY(llc.math_2pi/slices*(x+1)); coords[0].Normalize(); coords[1].Normalize(); coords[2].Normalize(); coords[3].Normalize();
			const triangleA = new llc.tri3(coords[0].f2(),coords[2].f2(),coords[1].f2(),llc.f2_t), triangleB = new llc.tri3(coords[1].f2(),coords[2].f2(),coords[3].f2(),llc.f2_t);
			triangleA.Scale(scale); triangleB.Scale(scale); triangleA.Translate(gridCenter.operatorMultiply(-1)); triangleB.Translate(gridCenter.operatorMultiply(-1)); geometry.Triangles.push_back(triangleA); geometry.Triangles.push_back(triangleB); geometry.Normals.push_back(triangleA.A.operatorSubtract(triangleA.B).Normalize().Cross(triangleB.A.operatorSubtract(triangleB.B).Normalize()).Normalize().f2());
		}
		return 0;
	};
	const geometryBuildCylinderBuffers = llc.geometryBuildCylinder;
	llc.geometryBuildCylinder = function geometryBuildCylinder(geometry,stacks,slices,radiusYMin,radiusYMax,gridCenter,scale) {
		if (!(geometry instanceof llc.SGeometryQuads)) return geometryBuildCylinderBuffers(...arguments);
		radiusYMin = llc.f2_t(radiusYMin); radiusYMax = llc.f2_t(radiusYMax); const texCoordUnits = new llc.n2(1 / slices,1 / stacks,llc.f2_t), radiusUnit = 1 / stacks;
		for (let y = 0; y < stacks; ++y) {
			const radius = llc.interpolate_linear(radiusYMin,radiusYMax,radiusUnit*y), radiusNext = llc.interpolate_linear(radiusYMin,radiusYMax,radiusUnit*(y+1));
			for (let z = 0; z < slices; ++z) {
				const texcoords = [new llc.n2(z*texCoordUnits.x,y*texCoordUnits.y,llc.f2_t),new llc.n2((z+1)*texCoordUnits.x,y*texCoordUnits.y,llc.f2_t),new llc.n2(z*texCoordUnits.x,(y+1)*texCoordUnits.y,llc.f2_t),new llc.n2((z+1)*texCoordUnits.x,(y+1)*texCoordUnits.y,llc.f2_t)];
				geometry.TextureCoords.push_back(new llc.tri2(texcoords[0],texcoords[2],texcoords[1],llc.f2_t)); geometry.TextureCoords.push_back(new llc.tri2(texcoords[1],texcoords[2],texcoords[3],llc.f2_t));
				const coords = [new llc.n3(radius,y,0),new llc.n3(radius,y,0),new llc.n3(radiusNext,y+1,0),new llc.n3(radiusNext,y+1,0)];
				coords[0].RotateY(llc.math_2pi/slices*z); coords[1].RotateY(llc.math_2pi/slices*(z+1)); coords[2].RotateY(llc.math_2pi/slices*z); coords[3].RotateY(llc.math_2pi/slices*(z+1));
				const triangleA = new llc.tri3(coords[0].f2(),coords[2].f2(),coords[1].f2(),llc.f2_t), triangleB = new llc.tri3(coords[1].f2(),coords[2].f2(),coords[3].f2(),llc.f2_t);
				triangleA.Scale(scale); triangleB.Scale(scale); triangleA.Translate(gridCenter.operatorMultiply(-1)); triangleB.Translate(gridCenter.operatorMultiply(-1)); geometry.Triangles.push_back(triangleA); geometry.Triangles.push_back(triangleB); geometry.Normals.push_back(triangleB.A.operatorSubtract(triangleB.B).Normalize().Cross(triangleA.A.operatorSubtract(triangleA.B).Normalize()).Normalize().f2());
			}
		}
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
