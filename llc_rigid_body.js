(function (llc) {
	"use strict";

	llc.SBodyForces = class SBodyForces {
		constructor() {
			this.Velocity = new llc.n3(0, 0, 0, llc.f2_t);
			this.Acceleration = new llc.n3(0, 0, 0, llc.f2_t);
			this.Rotation = new llc.n3(0, 0, 0, llc.f2_t);
		}
	};

	llc.SBodyMass = class SBodyMass {
		constructor() {
			this.LinearDamping = llc.f2_t(1);
			this.AngularDamping = llc.f2_t(1);
			this.InverseMass = llc.f2_t(0);
			this.InverseAngularMassTensor = new llc.m3a3([1, 0, 0, 0, 1, 0, 0, 0, 1], llc.f2_t);
		}
		GetMass() { return this.InverseMass === 0 ? Number.MAX_VALUE : 1.0 / this.InverseMass; }
	};

	llc.SBodyCenter = class SBodyCenter {
		constructor() {
			this.Position = new llc.n3(0, 0, 0, llc.f2_t);
			this.Orientation = new llc.quat(0, 0, 0, 1, llc.f2_t);
		}
	};

	llc.BOUNDING_TYPE = Object.freeze({Sphere: 0, AABB: 1, Ray: 2, Cylinder: 3, Inward: 4});

	llc.SBodyFlags = class SBodyFlags {
		constructor() {
			this.BVType = 0;
			this.Collides = false;
			this.Active = false;
			this.Falling = false;
			this.UpdatedTransform = false;
			this.UpdatedTensorWorld = false;
		}
	};

	llc.SBodyFrame = class SBodyFrame {
		constructor() {
			this.InverseInertiaTensorWorld = new llc.m3a3([1, 0, 0, 0, 1, 0, 0, 0, 1], llc.f2_t);
			this.LastFrameAcceleration = new llc.n3(0, 0, 0, llc.f2_t);
			this.AccumulatedForce = new llc.n3(0, 0, 0, llc.f2_t);
			this.AccumulatedTorque = new llc.n3(0, 0, 0, llc.f2_t);
		}
		ClearAccumulators() {
			this.AccumulatedForce = new llc.n3(0, 0, 0, llc.f2_t);
			this.AccumulatedTorque = new llc.n3(0, 0, 0, llc.f2_t);
			return 0;
		}
	};

	llc.SBodyVolume = class SBodyVolume {
		constructor() { this.HalfSizes = new llc.n3(.5, .5, .5, llc.f2_t); }
	};

	llc.transformInertiaTensor = function transformInertiaTensor(iitWorld, iitBody, rotmat) {
		const t4 = llc.f2_t(rotmat.MathElement(0, 0) * iitBody.Value[0] + rotmat.MathElement(1, 0) * iitBody.Value[1] + rotmat.MathElement(2, 0) * iitBody.Value[2]);
		const t9 = llc.f2_t(rotmat.MathElement(0, 0) * iitBody.Value[3] + rotmat.MathElement(1, 0) * iitBody.Value[4] + rotmat.MathElement(2, 0) * iitBody.Value[5]);
		const t14 = llc.f2_t(rotmat.MathElement(0, 0) * iitBody.Value[6] + rotmat.MathElement(1, 0) * iitBody.Value[7] + rotmat.MathElement(2, 0) * iitBody.Value[8]);
		const t28 = llc.f2_t(rotmat.MathElement(0, 1) * iitBody.Value[0] + rotmat.MathElement(1, 1) * iitBody.Value[1] + rotmat.MathElement(2, 1) * iitBody.Value[2]);
		const t33 = llc.f2_t(rotmat.MathElement(0, 1) * iitBody.Value[3] + rotmat.MathElement(1, 1) * iitBody.Value[4] + rotmat.MathElement(2, 1) * iitBody.Value[5]);
		const t38 = llc.f2_t(rotmat.MathElement(0, 1) * iitBody.Value[6] + rotmat.MathElement(1, 1) * iitBody.Value[7] + rotmat.MathElement(2, 1) * iitBody.Value[8]);
		const t52 = llc.f2_t(rotmat.MathElement(0, 2) * iitBody.Value[0] + rotmat.MathElement(1, 2) * iitBody.Value[1] + rotmat.MathElement(2, 2) * iitBody.Value[2]);
		const t57 = llc.f2_t(rotmat.MathElement(0, 2) * iitBody.Value[3] + rotmat.MathElement(1, 2) * iitBody.Value[4] + rotmat.MathElement(2, 2) * iitBody.Value[5]);
		const t62 = llc.f2_t(rotmat.MathElement(0, 2) * iitBody.Value[6] + rotmat.MathElement(1, 2) * iitBody.Value[7] + rotmat.MathElement(2, 2) * iitBody.Value[8]);
		iitWorld.Value[0] = t4 * rotmat.MathElement(0, 0) + t9 * rotmat.MathElement(1, 0) + t14 * rotmat.MathElement(2, 0);
		iitWorld.Value[3] = t4 * rotmat.MathElement(0, 1) + t9 * rotmat.MathElement(1, 1) + t14 * rotmat.MathElement(2, 1);
		iitWorld.Value[6] = t4 * rotmat.MathElement(0, 2) + t9 * rotmat.MathElement(1, 2) + t14 * rotmat.MathElement(2, 2);
		iitWorld.Value[1] = t28 * rotmat.MathElement(0, 0) + t33 * rotmat.MathElement(1, 0) + t38 * rotmat.MathElement(2, 0);
		iitWorld.Value[4] = t28 * rotmat.MathElement(0, 1) + t33 * rotmat.MathElement(1, 1) + t38 * rotmat.MathElement(2, 1);
		iitWorld.Value[7] = t28 * rotmat.MathElement(0, 2) + t33 * rotmat.MathElement(1, 2) + t38 * rotmat.MathElement(2, 2);
		iitWorld.Value[2] = t52 * rotmat.MathElement(0, 0) + t57 * rotmat.MathElement(1, 0) + t62 * rotmat.MathElement(2, 0);
		iitWorld.Value[5] = t52 * rotmat.MathElement(0, 1) + t57 * rotmat.MathElement(1, 1) + t62 * rotmat.MathElement(2, 1);
		iitWorld.Value[8] = t52 * rotmat.MathElement(0, 2) + t57 * rotmat.MathElement(1, 2) + t62 * rotmat.MathElement(2, 2);
	};

	llc.updateTransform = function updateTransform(bodyTransform, transformLocal) {
		bodyTransform.Orientation.Normalize();
		transformLocal.SetOrientation(bodyTransform.Orientation);
		transformLocal.SetTranslation(bodyTransform.Position, false);
	};

	llc.integrateForces = function integrateForces(duration, bodyFrame, bodyForce, bodyMass) {
		bodyFrame.LastFrameAcceleration = new llc.n3(bodyForce.Acceleration.x, bodyForce.Acceleration.y, bodyForce.Acceleration.z, llc.f2_t);
		bodyFrame.LastFrameAcceleration.AddScaled(bodyFrame.AccumulatedForce, bodyMass.InverseMass);
		bodyForce.Velocity.AddScaled(bodyFrame.LastFrameAcceleration, llc.f2_t(duration));
		const angularAcceleration = bodyFrame.InverseInertiaTensorWorld.Transform(bodyFrame.AccumulatedTorque);
		bodyForce.Rotation.AddScaled(angularAcceleration, duration);
		bodyForce.Velocity.operatorMultiplyAssign(Math.pow(Number(bodyMass.LinearDamping), duration));
		bodyForce.Rotation.operatorMultiplyAssign(Math.pow(Number(bodyMass.AngularDamping), duration));
		bodyFrame.ClearAccumulators();
		return 0;
	};

	llc.integratePosition = function integratePosition(duration, durationHalfSquared, bodyFlags, bodyTransform, bodyForces) {
		bodyTransform.Position.AddScaled(bodyForces.Velocity, duration);
		bodyTransform.Position.AddScaled(bodyForces.Velocity, durationHalfSquared);
		bodyTransform.Orientation.AddScaled(bodyForces.Rotation, duration);
		bodyTransform.Orientation.Normalize();
		bodyFlags.UpdatedTransform = false;
		bodyFlags.UpdatedTensorWorld = false;
		return 0;
	};

	llc.SRigidBodyIntegrator = class SRigidBodyIntegrator {
		constructor() {
			this.Frames = [];
			this.Flags = [];
			this.Masses = [];
			this.Forces = [];
			this.Centers = [];
			this.BoundingVolumes = [];
			this.TransformsLocal = [];
		}
		ZeroCenters() { for (let index = 0; index < this.Centers.length; ++index) this.Centers[index] = new llc.SBodyCenter(); return this.Centers.length; }
		ZeroForces() { for (let index = 0; index < this.Forces.length; ++index) this.Forces[index] = new llc.SBodyForces(); return this.Forces.length; }
		ZeroFrames() { for (let index = 0; index < this.Frames.length; ++index) this.Frames[index] = new llc.SBodyFrame(); return this.Frames.length; }
		Reset() { this.ZeroForces(); this.ZeroCenters(); return this.ZeroFrames(); }
		Clear() {
			this.Frames.length = this.Flags.length = this.Forces.length = this.Masses.length = 0;
			this.Centers.length = this.BoundingVolumes.length = this.TransformsLocal.length = 0;
			return 0;
		}
		Clone(indexBody) {
			const sourceFrame = this.Frames[indexBody], frame = new llc.SBodyFrame();
			frame.InverseInertiaTensorWorld.Assign(sourceFrame.InverseInertiaTensorWorld);
			frame.LastFrameAcceleration = new llc.n3(sourceFrame.LastFrameAcceleration.x, sourceFrame.LastFrameAcceleration.y, sourceFrame.LastFrameAcceleration.z, llc.f2_t);
			frame.AccumulatedForce = new llc.n3(sourceFrame.AccumulatedForce.x, sourceFrame.AccumulatedForce.y, sourceFrame.AccumulatedForce.z, llc.f2_t);
			frame.AccumulatedTorque = new llc.n3(sourceFrame.AccumulatedTorque.x, sourceFrame.AccumulatedTorque.y, sourceFrame.AccumulatedTorque.z, llc.f2_t);
			const sourceFlags = this.Flags[indexBody], flags = new llc.SBodyFlags(); Object.assign(flags, sourceFlags);
			const sourceForces = this.Forces[indexBody], forces = new llc.SBodyForces();
			forces.Velocity = new llc.n3(sourceForces.Velocity.x, sourceForces.Velocity.y, sourceForces.Velocity.z, llc.f2_t);
			forces.Acceleration = new llc.n3(sourceForces.Acceleration.x, sourceForces.Acceleration.y, sourceForces.Acceleration.z, llc.f2_t);
			forces.Rotation = new llc.n3(sourceForces.Rotation.x, sourceForces.Rotation.y, sourceForces.Rotation.z, llc.f2_t);
			const sourceMass = this.Masses[indexBody], mass = new llc.SBodyMass();
			mass.LinearDamping = sourceMass.LinearDamping; mass.AngularDamping = sourceMass.AngularDamping; mass.InverseMass = sourceMass.InverseMass; mass.InverseAngularMassTensor.Assign(sourceMass.InverseAngularMassTensor);
			const sourceCenter = this.Centers[indexBody], center = new llc.SBodyCenter();
			center.Position = new llc.n3(sourceCenter.Position.x, sourceCenter.Position.y, sourceCenter.Position.z, llc.f2_t);
			center.Orientation = new llc.quat(sourceCenter.Orientation.x, sourceCenter.Orientation.y, sourceCenter.Orientation.z, sourceCenter.Orientation.w, llc.f2_t);
			const sourceVolume = this.BoundingVolumes[indexBody], volume = new llc.SBodyVolume(); volume.HalfSizes = new llc.n3(sourceVolume.HalfSizes.x, sourceVolume.HalfSizes.y, sourceVolume.HalfSizes.z, llc.f2_t);
			this.Frames.push(frame); this.Flags.push(flags); this.Forces.push(forces); this.Masses.push(mass); this.Centers.push(center); this.BoundingVolumes.push(volume);
			return this.TransformsLocal.push(new llc.m4(this.TransformsLocal[indexBody].Value, llc.f2_t)) - 1;
		}
		Create(bodyCount) {
			const indexFirstBody = this.Centers.length;
			const count = bodyCount === undefined ? 1 : bodyCount;
			for (let index = 0; index < count; ++index) {
				this.Frames.push(new llc.SBodyFrame()); this.Flags.push(new llc.SBodyFlags()); this.Forces.push(new llc.SBodyForces()); this.Masses.push(new llc.SBodyMass());
				this.Centers.push(new llc.SBodyCenter()); this.BoundingVolumes.push(new llc.SBodyVolume()); this.TransformsLocal.push(new llc.m4([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], llc.f2_t));
			}
			return indexFirstBody;
		}
		Delete(indexBody) {
			const last = this.Centers.length - 1;
			this.Frames[indexBody] = this.Frames[last]; this.Flags[indexBody] = this.Flags[last]; this.Forces[indexBody] = this.Forces[last]; this.Masses[indexBody] = this.Masses[last];
			this.Centers[indexBody] = this.Centers[last]; this.BoundingVolumes[indexBody] = this.BoundingVolumes[last]; this.TransformsLocal[indexBody] = this.TransformsLocal[last];
			this.Frames.pop(); this.Flags.pop(); this.Forces.pop(); this.Masses.pop(); this.Centers.pop(); this.BoundingVolumes.pop(); this.TransformsLocal.pop();
			return this.TransformsLocal.length;
		}
		GetTransform(indexBody, transform) {
			const bodyFlags = this.Flags[indexBody];
			const bodyTransformLocal = this.TransformsLocal[indexBody];
			if (bodyFlags.UpdatedTransform === false || bodyFlags.UpdatedTensorWorld === false) {
				if (bodyFlags.UpdatedTransform === false) {
					llc.updateTransform(this.Centers[indexBody], bodyTransformLocal);
					bodyFlags.UpdatedTransform = true;
					bodyFlags.UpdatedTensorWorld = false;
				}
				if (bodyFlags.UpdatedTensorWorld === false) {
					llc.transformInertiaTensor(this.Frames[indexBody].InverseInertiaTensorWorld, this.Masses[indexBody].InverseAngularMassTensor, bodyTransformLocal);
					bodyFlags.UpdatedTensorWorld = true;
				}
			}
			transform.Assign(bodyTransformLocal);
			return 0;
		}
		AddForceAtPoint(indexBody, force, point) {
			const bodyCenter = this.Centers[indexBody], bodyFlags = this.Flags[indexBody], bodyFrame = this.Frames[indexBody];
			bodyFrame.AccumulatedTorque.operatorAddAssign(point.operatorSubtract(bodyCenter.Position).Cross(force));
			bodyFrame.AccumulatedForce.operatorAddAssign(force);
			bodyFlags.Active = true;
		}
		Integrate(duration) {
			const durationHalfSquared = duration * duration * .5;
			const dummy = new llc.m4(null, llc.f2_t);
			for (let indexBody = 0; indexBody < this.Flags.length; ++indexBody) {
				const bodyFlags = this.Flags[indexBody];
				if (bodyFlags.Active === false) continue;
				this.GetTransform(indexBody, dummy);
				const bodyFrame = this.Frames[indexBody], bodyForces = this.Forces[indexBody], bodyMass = this.Masses[indexBody], bodyCenter = this.Centers[indexBody];
				llc.integrateForces(duration, bodyFrame, bodyForces, bodyMass);
				llc.integratePosition(duration, durationHalfSquared, bodyFlags, bodyCenter, bodyForces);
				if (bodyForces.Acceleration.LengthSquared() < .001 && bodyForces.Velocity.LengthSquared() < .001 && bodyForces.Rotation.LengthSquared() < .00000001) {
					bodyFlags.Active = false;
					this.Forces[indexBody] = new llc.SBodyForces();
				}
			}
			return 0;
		}
		GetBodyFlags(indexBody) { return this.Flags[indexBody]; }
		GetBodyFrame(indexBody) { return this.Frames[indexBody]; }
		GetBodyForces(indexBody) { return this.Forces[indexBody]; }
		GetBodyMass(indexBody) { return this.Masses[indexBody]; }
		GetBodyCenter(indexBody) { return this.Centers[indexBody]; }
		Active(indexBody) { return this.Flags[indexBody].Active; }
		Collides(indexBody) { return this.Flags[indexBody].Collides; }
		GetMass(indexBody) { return llc.f2_t(1.0 / this.Masses[indexBody].InverseMass); }
		GetPosition(indexBody, position) { const source = this.Centers[indexBody].Position; position.x = source.x; position.y = source.y; position.z = source.z; }
		GetOrientation(indexBody, orientation) { orientation.Assign(this.Centers[indexBody].Orientation); }
		GetRotation(indexBody, rotation) { const source = this.Forces[indexBody].Rotation; rotation.x = source.x; rotation.y = source.y; rotation.z = source.z; }
		GetAcceleration(indexBody, acceleration) { const source = this.Forces[indexBody].Acceleration; acceleration.x = source.x; acceleration.y = source.y; acceleration.z = source.z; }
		GetVelocity(indexBody, velocity) { const source = this.Forces[indexBody].Velocity; velocity.x = source.x; velocity.y = source.y; velocity.z = source.z; }
		SetActive(indexBody, active) { this.Flags[indexBody].Active = Boolean(active); }
		SetCollides(indexBody, collides) { this.Flags[indexBody].Collides = Boolean(collides); }
		SetHalfSizes(indexBody, halfSizes) { this.BoundingVolumes[indexBody].HalfSizes = new llc.n3(halfSizes.x, halfSizes.y, halfSizes.z, llc.f2_t); }
		SetMassInverse(indexBody, inverseMass) { this.Masses[indexBody].InverseMass = llc.f2_t(inverseMass); }
		SetMass(indexBody, mass) { this.Masses[indexBody].InverseMass = llc.f2_t(1.0 / mass); }
		AddForce(indexBody, force) { this.Frames[indexBody].AccumulatedForce.operatorAddAssign(force); }
		SetPosition(indexBody, newPosition) {
			const current = this.Centers[indexBody].Position;
			if (Object.is(newPosition.x, current.x) && Object.is(newPosition.y, current.y) && Object.is(newPosition.z, current.z)) return;
			this.Centers[indexBody].Position = new llc.n3(newPosition.x, newPosition.y, newPosition.z, llc.f2_t);
			this.Flags[indexBody].UpdatedTransform = this.Flags[indexBody].UpdatedTensorWorld = false;
		}
		SetOrientation(indexBody, newOrientation) {
			const current = this.Centers[indexBody].Orientation;
			if (Object.is(newOrientation.x, current.x) && Object.is(newOrientation.y, current.y) && Object.is(newOrientation.z, current.z) && Object.is(newOrientation.w, current.w)) return;
			this.Centers[indexBody].Orientation = new llc.quat(newOrientation.x, newOrientation.y, newOrientation.z, newOrientation.w, llc.f2_t);
			this.Flags[indexBody].UpdatedTransform = this.Flags[indexBody].UpdatedTensorWorld = false;
		}
		SetVelocity(indexBody, newVelocity) {
			const current = this.Forces[indexBody].Velocity;
			if (Object.is(newVelocity.x, current.x) && Object.is(newVelocity.y, current.y) && Object.is(newVelocity.z, current.z)) return;
			this.Forces[indexBody].Velocity = new llc.n3(newVelocity.x, newVelocity.y, newVelocity.z, llc.f2_t);
			this.Flags[indexBody].Active = true;
			if (newVelocity.y) this.Flags[indexBody].Falling = true;
		}
		SetAcceleration(indexBody, acceleration) {
			const current = this.Forces[indexBody].Acceleration;
			if (Object.is(acceleration.x, current.x) && Object.is(acceleration.y, current.y) && Object.is(acceleration.z, current.z)) return;
			this.Forces[indexBody].Acceleration = new llc.n3(acceleration.x, acceleration.y, acceleration.z, llc.f2_t);
			this.Flags[indexBody].Active = true;
		}
		SetRotation(indexBody, newRotation) {
			const current = this.Forces[indexBody].Rotation;
			if (Object.is(newRotation.x, current.x) && Object.is(newRotation.y, current.y) && Object.is(newRotation.z, current.z)) return;
			this.Forces[indexBody].Rotation = new llc.n3(newRotation.x, newRotation.y, newRotation.z, llc.f2_t);
			this.Flags[indexBody].Active = true;
			if (newRotation.z || newRotation.x) this.Flags[indexBody].Falling = true;
		}
	};
})(globalThis.llc || (globalThis.llc = {}));
