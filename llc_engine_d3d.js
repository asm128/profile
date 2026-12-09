(function (llc) {
	"use strict";
	const shaderSourceURI = document.currentScript.src;

	llc.d3dCreateBuffersFromEngineMeshes = function d3dCreateBuffersFromEngineMeshes(device, engineMeshes, engineBuffers, indexBuffers, vertexBuffers) {
		vertexBuffers.Bounds = [];
		for (let iMesh = 0; iMesh < engineMeshes.size; ++iMesh) {
			const mesh = engineMeshes.Elements[iMesh];
			if (!mesh) continue;
			let engineBufferIndices = null;
			const engineBufferVertices = [], layoutOffsets = [];
			let vertexSize = 0;
			for (let iBuffer = 0; iBuffer < mesh.GeometryBuffers.length; ++iBuffer) {
				const buffer = engineBuffers.Elements[mesh.GeometryBuffers[iBuffer]];
				if (buffer.Desc.Usage === llc.BUFFER_USAGE.Index) { engineBufferIndices = buffer; continue; }
				engineBufferVertices.push(buffer); layoutOffsets.push(vertexSize); vertexSize += buffer.Desc.Format.TotalBytes();
			}
			const packed = [];
			const positions=engineBufferVertices[0],positionStride=positions.Desc.Format.TotalBytes(),positionData=new DataView(positions.Data.buffer,positions.Data.byteOffset,positions.Data.byteLength),minimum=new llc.n3(Infinity,Infinity,Infinity,llc.f2_t),maximum=new llc.n3(-Infinity,-Infinity,-Infinity,llc.f2_t);
			for (let iValue = 0, valueCount = engineBufferVertices[0].Data.length / engineBufferVertices[0].Desc.Format.TotalBytes(); iValue < valueCount; ++iValue) {
				const offset=iValue*positionStride,x=positionData.getFloat32(offset,true),y=positionData.getFloat32(offset+4,true),z=positionData.getFloat32(offset+8,true);
				minimum.x=llc.min(minimum.x,x);minimum.y=llc.min(minimum.y,y);minimum.z=llc.min(minimum.z,z);maximum.x=llc.max(maximum.x,x);maximum.y=llc.max(maximum.y,y);maximum.z=llc.max(maximum.z,z);
				for (let iBuffer = 0; iBuffer < engineBufferVertices.length; ++iBuffer) {
					const buffer = engineBufferVertices[iBuffer], size = buffer.Desc.Format.TotalBytes();
					packed.push.apply(packed, buffer.Data.slice(iValue * size, (iValue + 1) * size));
				}
			}
			vertexBuffers.Bounds[iMesh]={Center:minimum.operatorAdd(maximum).operatorMultiply(.5),Radius:maximum.operatorSubtract(minimum).Length()*.5};
			{
				const buffer = device.createBuffer(); if (!buffer) return -1;
				device.bindBuffer(device.ARRAY_BUFFER, buffer);
				device.bufferData(device.ARRAY_BUFFER, new Uint8Array(packed), device.STATIC_DRAW);
				if (device.getError() !== device.NO_ERROR) return -1;
				vertexBuffers.push(buffer);
			}
			{
				let indices = new Uint8Array(engineBufferIndices.Data);
				if (engineBufferIndices.Desc.Format.TotalBytes() === 1) indices = new Uint16Array(engineBufferIndices.Data);
				const buffer = device.createBuffer(); if (!buffer) return -1;
				device.bindBuffer(device.ELEMENT_ARRAY_BUFFER, buffer);
				device.bufferData(device.ELEMENT_ARRAY_BUFFER, indices, device.STATIC_DRAW);
				if (device.getError() !== device.NO_ERROR) return -1;
				indexBuffers.push(buffer);
			}
		}
		return 0;
	};

	llc.d3dCreateTexturesFromEngineSurfaces = function d3dCreateTexturesFromEngineSurfaces(device, engineSurfaces, shaderResourceViews) {
		for (let iSurface = 0; iSurface < engineSurfaces.size; ++iSurface) {
			const surface = engineSurfaces.Elements[iSurface];
			const texture = device.createTexture(); if (!texture) return -1;
			device.bindTexture(device.TEXTURE_2D, texture);
			const rgba = new Uint8Array(surface.Data.length);
			for (let iByte = 0; iByte < surface.Data.length; iByte += 4) { rgba[iByte] = surface.Data[iByte + 2]; rgba[iByte + 1] = surface.Data[iByte + 1]; rgba[iByte + 2] = surface.Data[iByte]; rgba[iByte + 3] = surface.Data[iByte + 3]; }
			device.texImage2D(device.TEXTURE_2D, 0, device.RGBA, surface.Desc.Dimensions.x, surface.Desc.Dimensions.y, 0, device.RGBA, device.UNSIGNED_BYTE, rgba);
			device.texParameteri(device.TEXTURE_2D, device.TEXTURE_MAX_LEVEL, 0);
			if (device.getError() !== device.NO_ERROR) return -1;
			shaderResourceViews.push(texture);
		}
		return 0;
	};

	llc.d3dCreatePixelShadersFromEngineShaders = function d3dCreatePixelShadersFromEngineShaders(device, engineShaders, pixelShaders, shaderDefines = "") {
		const shared = [], pixelShared = [], colors = [];
		if (llc.fileToMemory(new URL("ShaderShared.glsl", shaderSourceURI).href, shared) < 0 || llc.fileToMemory(new URL("PixelShaderShared.glsl", shaderSourceURI).href, pixelShared) < 0 || llc.fileToMemory(new URL("ShaderColors.glsl", shaderSourceURI).href, colors) < 0) return -1;
		const sharedText = shared.concat(pixelShared, colors).map(function (value) { return String.fromCharCode(value); }).join("");
		for (let iShader = 0; iShader < engineShaders.size; ++iShader) {
			const shaderName = engineShaders.Names[iShader], filePS = [], includeBytes = [];
			const sourceFunction = engineShaders.Elements[iShader];
			const sharedShader = engineShaders.Elements.indexOf(sourceFunction);
			if (sharedShader < iShader && engineShaders.Names[sharedShader] === shaderName) { pixelShaders.push(pixelShaders[sharedShader]); continue; }
			if (sourceFunction && sourceFunction.GLSLIncludes) for (const include of sourceFunction.GLSLIncludes) { const bytes = []; if (llc.fileToMemory(new URL(include,shaderSourceURI).href,bytes) < 0) return -1; includeBytes.push(...bytes); }
			if (llc.fileToMemory(new URL(shaderName + ".glsl", shaderSourceURI).href, filePS) < 0) return -1;
			const shader = device.createShader(device.FRAGMENT_SHADER); if (!shader) return -1;
			device.shaderSource(shader, "#version 300 es\nprecision highp float;\nprecision highp int;\n" + shaderDefines + sharedText + includeBytes.concat(filePS).map(function (value) { return String.fromCharCode(value); }).join(""));
			device.compileShader(shader);
			if (!device.getShaderParameter(shader, device.COMPILE_STATUS)) { console.error(shaderName + ": " + device.getShaderInfoLog(shader)); return -1; }
			pixelShaders.push(shader);
		}
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
