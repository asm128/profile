(function (llc) {
	"use strict";
	const getNodeTransform = function getNodeTransform(nodeManager, iNode, constants, nodeConstants) {
		const source = nodeManager.Transforms[iNode];
		nodeConstants.Material = new llc.SRenderMaterial(source.Material); nodeConstants.Model.Assign(source.Model); nodeConstants.MVP.Assign(source.MVP); nodeConstants.ModelInverse.Assign(source.ModelInverse); nodeConstants.ModelInverseTranspose.Assign(source.ModelInverseTranspose); nodeConstants.PaddingC = source.PaddingC;
		nodeConstants.Model = nodeManager.BaseTransforms[iNode].Model.operatorMultiply(nodeConstants.Model);
		nodeConstants.ModelInverse = nodeConstants.Model.GetInverse(); nodeConstants.ModelInverseTranspose = nodeConstants.ModelInverse.GetTranspose();
		nodeConstants.MVP = nodeConstants.Model.operatorMultiply(constants.View).operatorMultiply(constants.Perspective);
		nodeConstants.Model = nodeConstants.Model.GetTranspose(); nodeConstants.ModelInverse = nodeConstants.ModelInverse.GetTranspose(); nodeConstants.ModelInverseTranspose = nodeConstants.ModelInverseTranspose.GetTranspose(); nodeConstants.MVP = nodeConstants.MVP.GetTranspose();
		const size = nodeManager.BaseTransforms[iNode].NodeSize; nodeConstants.NodeSize = new llc.n3(size.x, size.y, size.z, llc.f2_t);
		return 0;
	};
	llc.d3dDrawEngineScene = function d3dDrawEngineScene(d3dScene, engineScene, targetMetrics, lightPos, cameraPosition, cameraTarget, nearFar, time) {
		const cameraFront = cameraTarget.operatorSubtract(cameraPosition).Normalize(), constants = d3dScene.ConstantBufferScene;
		constants.CameraPosition = new llc.n3(cameraPosition.x, cameraPosition.y, cameraPosition.z, llc.f2_t); constants.CameraFront = cameraFront; constants.LightPosition = new llc.n3(lightPos.x, lightPos.y, lightPos.z, llc.f2_t); constants.LightDirection = new llc.n3(0, -1, 0, llc.f2_t); constants.Time = llc.f2_t(time);
		constants.View.LookAt(cameraPosition, cameraTarget, new llc.n3(0, 1, 0, llc.f2_t));
		constants.Perspective.FieldOfView(.25 * llc.math_pi, targetMetrics.x / targetMetrics.y, nearFar.Min, nearFar.Max);
		constants.Screen.ViewportLH(targetMetrics); constants.VP = constants.View.operatorMultiply(constants.Perspective); constants.VPS = constants.VP.operatorMultiply(constants.Screen);
		const renderList = new llc.SRenderNodeList();
		if (engineScene.BuildRenderList(cameraPosition, cameraFront, renderList) < 0) return -1;
		const solid = renderList.Solid, alpha = renderList.Alpha;
		for (let iSolid = 0; iSolid < solid.length; ++iSolid) {
			const iNode = solid[iSolid], nodeConstants = new llc.SRenderNodeConstants(); getNodeTransform(engineScene.RenderNodes, iNode, constants, nodeConstants);
			const node = engineScene.RenderNodes.RenderNodes[iNode], mesh = engineScene.Graphics.Meshes.Elements[node.Mesh];
			let indexCount = 0;
			if (mesh.GeometryBuffers.length > 0) { const indices = engineScene.Graphics.Buffers.Elements[mesh.GeometryBuffers[0]]; indexCount = indices.Data.length / indices.Desc.Format.TotalBytes(); }
			const skin = engineScene.Graphics.Skins.Elements[node.Skin], slice = node.Slice < mesh.GeometrySlices.length ? mesh.GeometrySlices[node.Slice].Slice : new llc.range(0, Math.trunc(indexCount / 3), llc.u2_t);
			nodeConstants.Material = new llc.SRenderMaterial(skin.Material);
			if (d3dScene.Render(node.Mesh, slice, skin.Textures, node.Shader, skin.Material.Color.Diffuse.a !== 1, nodeConstants) < 0) return -1;
		}
		for (let iAlpha = 0; iAlpha < alpha.length; ++iAlpha) {
			const iNode = alpha[iAlpha], nodeConstants = new llc.SRenderNodeConstants(); getNodeTransform(engineScene.RenderNodes, iNode, constants, nodeConstants);
			const node = engineScene.RenderNodes.RenderNodes[iNode], mesh = engineScene.Graphics.Meshes.Elements[node.Mesh];
			let indexCount = 0;
			if (mesh.GeometryBuffers.length > 0) { const indices = engineScene.Graphics.Buffers.Elements[mesh.GeometryBuffers[0]]; indexCount = indices.Data.length / indices.Desc.Format.TotalBytes(); }
			const skin = engineScene.Graphics.Skins.Elements[node.Skin], slice = node.Slice < mesh.GeometrySlices.length ? mesh.GeometrySlices[node.Slice].Slice : new llc.range(0, Math.trunc(indexCount / 3), llc.u2_t);
			nodeConstants.Material = new llc.SRenderMaterial(skin.Material);
			if (d3dScene.Render(node.Mesh, slice, skin.Textures, node.Shader, skin.Material.Color.Diffuse.a !== 1, nodeConstants) < 0) return -1;
		}
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}));
