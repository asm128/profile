(function (llc) {
	"use strict";

	llc.updateEntityTransforms = function updateEntityTransforms(iEntity, entity, managedEntities, integrator, renderNodes) {
		const children = managedEntities.Children[iEntity];
		if (entity.RenderNode !== llc.EID_INVALID) {
			const transforms = renderNodes.Transforms[entity.RenderNode];
			const worldTransform = transforms.Model;
			if (entity.RigidBody === llc.EID_INVALID) worldTransform.Identity();
			else integrator.GetTransform(entity.RigidBody, worldTransform);
			if (entity.Parent !== llc.EID_INVALID) {
				const entityParent = managedEntities.Entities[entity.Parent];
				if (entityParent.RenderNode !== llc.EID_INVALID) worldTransform.Assign(worldTransform.operatorMultiply(renderNodes.Transforms[entityParent.RenderNode].Model));
				else if (entityParent.RigidBody !== llc.EID_INVALID) worldTransform.Assign(worldTransform.operatorMultiply(integrator.TransformsLocal[entityParent.RigidBody]));
			}
			transforms.ModelInverse = worldTransform.GetInverse();
			transforms.ModelInverseTranspose = transforms.ModelInverse.GetTranspose();
		}
		else if (entity.RigidBody !== llc.EID_INVALID) {
			const worldTransform = integrator.TransformsLocal[entity.RigidBody];
			integrator.GetTransform(entity.RigidBody, worldTransform);
			if (entity.Parent !== llc.EID_INVALID) {
				const entityParent = managedEntities.Entities[entity.Parent];
				if (entityParent.RenderNode !== llc.EID_INVALID) worldTransform.Assign(worldTransform.operatorMultiply(renderNodes.Transforms[entityParent.RenderNode].Model));
				else if (entityParent.RigidBody !== llc.EID_INVALID) worldTransform.Assign(worldTransform.operatorMultiply(integrator.TransformsLocal[entityParent.RigidBody]));
			}
		}
		if (children) for (let iChild = 0; iChild < children.length; ++iChild) {
			const iChildEntity = children[iChild];
			llc.updateEntityTransforms(iChildEntity, managedEntities.Entities[iChildEntity], managedEntities, integrator, renderNodes);
		}
		return 0;
	};

	llc.SEngine = class SEngine {
		constructor() {
			this.Scene = new llc.SEngineScene(); this.Entities = new llc.SVirtualEntityManager(); this.Integrator = new llc.SRigidBodyIntegrator();
			this.ParamsBox = new llc.linear_map_pod(); this.ParamsDisc = new llc.linear_map_pod(); this.ParamsCircleSide = new llc.linear_map_pod(); this.ParamsCylinderWall = new llc.linear_map_pod(); this.ParamsCylinder = new llc.linear_map_pod(); this.ParamsFigure0 = new llc.linear_map_pod(); this.ParamsGrid = new llc.linear_map_pod(); this.ParamsHelixHalf = new llc.linear_map_pod(); this.ParamsHelix = new llc.linear_map_pod(); this.ParamsSphere = new llc.linear_map_pod(); this.ParamsTube = new llc.linear_map_pod(); this.ParamsTorus = new llc.linear_map_pod(); this.ParamsRingSide = new llc.linear_map_pod(); this.ParamsRingFlat = new llc.linear_map_pod();
			this.Images = new llc.linear_map_pod(); this.PNGCache = new llc.SPNGData();
		}
		GetRigidBody(idEntity) { return this.Entities.Entities[idEntity].RigidBody; }
		GetRenderNode(idEntity) { return this.Entities.Entities[idEntity].RenderNode; }
		GetParentIndex(idEntity) { return this.Entities.Entities[idEntity].Parent; }
		GetChildCount(idEntity) { const children = this.Entities.Children[idEntity]; return children ? children.length : 0; }
		GetChildren(idEntity) { return this.Entities.Children[idEntity] || []; }
		GetBodyFlags(idEntity) { return this.Integrator.GetBodyFlags(this.GetRigidBody(idEntity)); }
		GetBodyFrame(idEntity) { return this.Integrator.GetBodyFrame(this.GetRigidBody(idEntity)); }
		GetBodyForces(idEntity) { return this.Integrator.GetBodyForces(this.GetRigidBody(idEntity)); }
		GetBodyMass(idEntity) { return this.Integrator.GetBodyMass(this.GetRigidBody(idEntity)); }
		GetBodyCenter(idEntity) { return this.Integrator.GetBodyCenter(this.GetRigidBody(idEntity)); }
		SetParent(idEntity, idParent) { return this.Entities.SetParent(idEntity, idParent); }
		Update(secondsLastFrame) {
			this.Integrator.Integrate(secondsLastFrame);
			for (let iEntity = 0; iEntity < this.Entities.size; ++iEntity) {
				const entity = this.Entities.Entities[iEntity];
				if (entity.Parent !== llc.EID_INVALID) continue;
				llc.updateEntityTransforms(iEntity, entity, this.Entities, this.Integrator, this.Scene.RenderNodes);
			}
			return 0;
		}
		Clone(iEntitySource, cloneSkin, cloneSurfaces, cloneShaders) {
			const entitySource = this.Entities.Entities[iEntitySource];
			const iEntityNew = this.Entities.Create();
			const entityNew = this.Entities.Entities[iEntityNew];
			entityNew.RenderNode = this.Scene.Clone(entitySource.RenderNode, cloneSkin, cloneSurfaces, cloneShaders);
			entityNew.RigidBody = entitySource.RigidBody < this.Integrator.Flags.length ? this.Integrator.Clone(entitySource.RigidBody) : llc.EID_INVALID;
			entityNew.Parent = entitySource.Parent;
			const childrenSource = this.Entities.Children[iEntitySource];
			if (childrenSource && childrenSource.length) {
				const childrenNew = this.Entities.Children[iEntityNew];
				for (let iChild = 0; iChild < childrenSource.length; ++iChild) {
					const entityChild = this.Clone(childrenSource[iChild], cloneSkin, cloneSurfaces, cloneShaders);
					this.Entities.Entities[entityChild].Parent = iEntityNew;
					childrenNew.push(entityChild);
				}
			}
			return iEntityNew;
		}
		SetNodeSize(iEntity, size) { this.Scene.RenderNodes.BaseTransforms[this.GetRenderNode(iEntity)].NodeSize = new llc.n3(size.x, size.y, size.z, llc.f2_t); return 0; }
		SetMeshScale(iEntity, scale, halfSizes) { this.Scene.RenderNodes.BaseTransforms[this.GetRenderNode(iEntity)].Model.Scale(scale, true); if (halfSizes) { this.SetHalfSizes(iEntity, scale.operatorMultiply(.5)); this.SetNodeSize(iEntity, scale); } return 0; }
		SetMeshPosition(iEntity, position) { this.Scene.RenderNodes.BaseTransforms[this.GetRenderNode(iEntity)].Model.SetTranslation(position, false); return 0; }
		SetColorDiffuse(iEntity, diffuse) { this.Scene.Graphics.Skins.Elements[this.Scene.RenderNodes.RenderNodes[this.GetRenderNode(iEntity)].Skin].Material.Color.Diffuse = new llc.SColorFloat(diffuse); return 0; }
		SetShader(iEntity, shader, name) { const iShader = this.Scene.RenderNodes.RenderNodes[this.GetRenderNode(iEntity)].Shader; this.Scene.Graphics.Shaders.Elements[iShader] = shader; this.Scene.Graphics.Shaders.Names[iShader] = name; return 0; }
		IsPhysicsActive(iEntity) { return this.Integrator.Active(this.GetRigidBody(iEntity)) ? 1 : 0; }
		GetMass(iEntity) { return this.Integrator.GetMass(this.GetRigidBody(iEntity)); }
		InvalidateTransform(iEntity) { this.Integrator.Flags[this.GetRigidBody(iEntity)].UpdatedTransform = false; return 0; }
		GetPosition(iEntity, position) { this.Integrator.GetPosition(this.GetRigidBody(iEntity), position); return 0; }
		GetVelocity(iEntity, velocity) { this.Integrator.GetVelocity(this.GetRigidBody(iEntity), velocity); return 0; }
		GetAcceleration(iEntity, acceleration) { this.Integrator.GetAcceleration(this.GetRigidBody(iEntity), acceleration); return 0; }
		GetRotation(iEntity, rotation) { this.Integrator.GetRotation(this.GetRigidBody(iEntity), rotation); return 0; }
		GetOrientation(iEntity, orientation) { this.Integrator.GetOrientation(this.GetRigidBody(iEntity), orientation); return 0; }
		SetPhysicsActive(iEntity, active) { this.Integrator.SetActive(this.GetRigidBody(iEntity), active); return 0; }
		SetCollides(iEntity, collides) { this.Integrator.SetCollides(this.GetRigidBody(iEntity), collides); return 0; }
		SetHalfSizes(iEntity, halfSizes) { this.Integrator.SetHalfSizes(this.GetRigidBody(iEntity), halfSizes); return 0; }
		SetMass(iEntity, mass) { this.Integrator.SetMass(this.GetRigidBody(iEntity), mass); return 0; }
		SetMassInverse(iEntity, inverseMass) { this.Integrator.SetMassInverse(this.GetRigidBody(iEntity), inverseMass); return 0; }
		SetPosition(iEntity, position) { this.Integrator.SetPosition(this.GetRigidBody(iEntity), position); return 0; }
		SetVelocity(iEntity, velocity) { this.Integrator.SetVelocity(this.GetRigidBody(iEntity), velocity); return 0; }
		SetAcceleration(iEntity, acceleration) { this.Integrator.SetAcceleration(this.GetRigidBody(iEntity), acceleration); return 0; }
		SetRotation(iEntity, rotation) { this.Integrator.SetRotation(this.GetRigidBody(iEntity), rotation); return 0; }
		SetOrientation(iEntity, orientation) { this.Integrator.SetOrientation(this.GetRigidBody(iEntity), orientation); return 0; }
		SetDampingLinear(iEntity, damping) { this.Integrator.Masses[this.GetRigidBody(iEntity)].LinearDamping = llc.f2_t(damping); return 0; }
		SetDampingAngular(iEntity, damping) { this.Integrator.Masses[this.GetRigidBody(iEntity)].AngularDamping = llc.f2_t(damping); return 0; }
		SetHidden(iEntity, hidden) { this.Scene.RenderNodes.Flags[this.GetRenderNode(iEntity)].NoDraw = Boolean(hidden); return 0; }
		ToggleHidden(iEntity) { const flags = this.Scene.RenderNodes.Flags[this.GetRenderNode(iEntity)]; flags.NoDraw = !flags.NoDraw; return 0; }
		CreateEntityFromGeometry(name, halfSizes, createSkin, params, recycleRenderNodeMap, funcGeometry) {
			const iEntity = this.Entities.Create();
			this.Entities.Names[iEntity] = name;
			const entity = this.Entities.Entities[iEntity];
			entity.RigidBody = this.Integrator.Create();
			this.Integrator.BoundingVolumes[entity.RigidBody].HalfSizes = new llc.n3(halfSizes.x, halfSizes.y, halfSizes.z, llc.f2_t);
			const reuse = recycleRenderNodeMap.find(function (value) { return typeof params === "object" ? params.operatorEquals(value) : params === value; }, 0);
			if (recycleRenderNodeMap.size > reuse && reuse >= 0) entity.RenderNode = this.Scene.Clone(recycleRenderNodeMap.Values[reuse], true, true, true);
			else {
				const geometry = new llc.SGeometryBuffers();
				const result = funcGeometry(geometry);
				if (result < 0) return -1;
				entity.RenderNode = this.Scene.CreateRenderNode(geometry, name, createSkin);
				recycleRenderNodeMap.push_back(typeof params === "object" ? new params.constructor(params) : params, entity.RenderNode);
			}
			return iEntity;
		}
		CreateLight(type) {
			const iEntity = this.Entities.Create();
			const entity = this.Entities.Entities[iEntity];
			entity.RenderNode = this.Scene.RenderNodes.Create();
			let indexLight = -1;
			switch (type) {
			case llc.LIGHT_TYPE.Directional: indexLight = this.Scene.RenderNodes.LightsDirectional.push(new llc.SLightDirectional()) - 1; break;
			case llc.LIGHT_TYPE.Point: indexLight = this.Scene.RenderNodes.LightsPoint.push(new llc.SLightPoint()) - 1; break;
			case llc.LIGHT_TYPE.Spot: indexLight = this.Scene.RenderNodes.LightsSpot.push(new llc.SLightSpot()) - 1; break;
			default: return -1;
			}
			this.Scene.RenderNodes.Lights[entity.RenderNode] = [new llc.SLight()];
			this.Scene.RenderNodes.Lights[entity.RenderNode][0].Type = type;
			this.Scene.RenderNodes.Lights[entity.RenderNode][0].Index = indexLight;
			this.Scene.RenderNodes.Transforms[entity.RenderNode] = new llc.SRenderNodeConstants();
			return iEntity;
		}
		CreateCamera() {
			const iEntity = this.Entities.Create();
			const entity = this.Entities.Entities[iEntity];
			entity.RenderNode = this.Scene.RenderNodes.Create();
			entity.RigidBody = this.Integrator.Create();
			const camera = new llc.SCamera();
			camera.Front = new llc.n3(1, 0, 0, llc.f2_t);
			camera.Up = new llc.n3(0, 1, 0, llc.f2_t);
			camera.Right = new llc.n3(0, 0, 1, llc.f2_t);
			camera.Angle = .25 * llc.math_pi;
			this.Scene.RenderNodes.Cameras[entity.RenderNode] = [camera];
			this.Scene.RenderNodes.Transforms[entity.RenderNode] = new llc.SRenderNodeConstants();
			const iSphere = this.CreateSphere(new llc.SParamsSphere(), "Camera reference");
			if (iSphere < 0) return iSphere;
			if (this.Entities.SetParent(iSphere, iEntity) < 0) return -1;
			return iEntity;
		}
		CreateImageFromFile(fileFolder, fileName) {
			const filePath = fileFolder + "/" + fileName;
			let index = this.Images.find(filePath);
			if (index !== -1) return this.Images.Values[index];
			index = this.Scene.Graphics.Surfaces.Create(filePath);
			const surface = this.Scene.Graphics.Surfaces.Elements[index];
			if (this.WebTextureSources) {
				surface.Source = this.WebTextureSources[fileName.toLowerCase()];
				if (!surface.Source) return -1;
				surface.Desc.Dimensions = new llc.n2(1, 1, llc.u1_t);
				surface.Desc.BitDepth = 8;
				surface.Desc.ColorType = llc.COLOR_TYPE.BGRA;
				surface.Data = new Uint8Array([255, 255, 255, 255]);
				return index;
			}
			if (llc.pngFileLoad(this.PNGCache, filePath, surface.Data) < 0) return -1;
			surface.Desc.Dimensions = new llc.n2(this.PNGCache.Header.Size.x, this.PNGCache.Header.Size.y, llc.u1_t);
			surface.Desc.BitDepth = this.PNGCache.Header.BitDepth;
			surface.Desc.ColorType = this.PNGCache.Header.ColorType;
			return index;
		}
		CreateBox(params, entityName) { return this.CreateEntityFromGeometry(entityName === undefined ? "Box" : entityName, params.HalfSizes, true, params, this.ParamsBox, function (geometry) { return llc.geometryBuildBox(geometry, params); }); }
		CreateCylinder(params, entityName) { const radius = llc.max(params.Radius.Min, params.Radius.Max); return this.CreateEntityFromGeometry(entityName === undefined ? "Cylinder" : entityName, new llc.n3(radius, params.Height * .5, radius, llc.f2_t), true, params, this.ParamsCylinder, function (geometry) { return llc.geometryBuildCylinder(geometry, params); }); }
		CreateSphere(params, entityName) { return this.CreateEntityFromGeometry(entityName === undefined ? "Sphere" : entityName, new llc.n3(params.Radius, params.Radius, params.Radius, llc.f2_t), true, params, this.ParamsSphere, function (geometry) { return llc.geometryBuildSphere(geometry, params); }); }
		CreateGrid(params, entityName) { return this.CreateEntityFromGeometry(entityName === undefined ? "Grid" : entityName, new llc.n3(params.Size.x * .5, 0, params.Size.y * .5, llc.f2_t), true, params, this.ParamsGrid, function (geometry) { return llc.geometryBuildGrid(geometry, params); }); }
		CreateHelixHalf(params, entityName) { const radius = llc.max(params.Radius.Min, params.Radius.Max); return this.CreateEntityFromGeometry(entityName === undefined ? "Helix half" : entityName, new llc.n3(radius, params.Length * .5, radius, llc.f2_t), true, params, this.ParamsHelix, function (geometry) { return llc.geometryBuildHelixHalf(geometry, params); }); }
		CreateHelix(params, entityName) { const radius = llc.max(params.Radius.Min, params.Radius.Max); return this.CreateEntityFromGeometry(entityName === undefined ? "Helix" : entityName, new llc.n3(radius, params.Length * .5, radius, llc.f2_t), true, params, this.ParamsHelix, function (geometry) { return llc.geometryBuildHelix(geometry, params); }); }
		CreateFigure0(params, entityName) { const radius = llc.max(params.Radius.Min, params.Radius.Max); return this.CreateEntityFromGeometry(entityName === undefined ? "Figure0" : entityName, new llc.n3(radius, params.Length * .5, radius, llc.f2_t), true, params, this.ParamsHelix, function (geometry) { return llc.geometryBuildHelix(geometry, params); }); }
		CreateCylinderWall(params, entityName) { const radius = llc.max(params.Radius.Min, params.Radius.Max); return this.CreateEntityFromGeometry(entityName === undefined ? "Cylinder Wall" : entityName, new llc.n3(radius, params.Height * .5, radius, llc.f2_t), true, params, this.ParamsCylinderWall, function (geometry) { return llc.geometryBuildCylinderWall(geometry, params); }); }
		CreateCircleSide(params, entityName) { const radius = params.Radius; return this.CreateEntityFromGeometry(entityName === undefined ? "Circle Side" : entityName, new llc.n3(radius, 0, radius, llc.f2_t), true, params, this.ParamsCircleSide, function (geometry) { return llc.geometryBuildCircleSide(geometry, params); }); }
		CreateDisc(params, entityName) { const radius = params.Radius; return this.CreateEntityFromGeometry(entityName === undefined ? "Disc" : entityName, new llc.n3(radius, 0, radius, llc.f2_t), true, params, this.ParamsDisc, function (geometry) { return llc.geometryBuildDisc(geometry, params); }); }
		CreateRingSide(params, entityName) { const radius = params.Radius.Max; return this.CreateEntityFromGeometry(entityName === undefined ? "Ring Side" : entityName, new llc.n3(radius, radius, radius, llc.f2_t), true, params, this.ParamsRingSide, function (geometry) { return llc.geometryBuildRingSide(geometry, params); }); }
		CreateRingFlat(params, entityName) { const radius = params.Radius.Max; return this.CreateEntityFromGeometry(entityName === undefined ? "Ring flat" : entityName, new llc.n3(radius, radius, radius, llc.f2_t), true, params, this.ParamsRingFlat, function (geometry) { return llc.geometryBuildRingFlat(geometry, params); }); }
		CreateTube(params, entityName) { const radius = llc.max(params.RadiusYMax.Max, params.RadiusYMin.Max); return this.CreateEntityFromGeometry(entityName === undefined ? "Tube" : entityName, new llc.n3(radius, radius, radius, llc.f2_t), true, params, this.ParamsTube, function (geometry) { return llc.geometryBuildRing(geometry, params); }); }
		CreateTorus(params, entityName) { const radius = params.Radius + params.TubeRadius; return this.CreateEntityFromGeometry(entityName === undefined ? "Torus" : entityName, new llc.n3(radius, params.TubeRadius, radius, llc.f2_t), true, params, this.ParamsTorus, function (geometry) { return llc.geometryBuildTorus(geometry, params); }); }
	};
})(globalThis.llc || (globalThis.llc = {}));
