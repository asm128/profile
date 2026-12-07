"use strict";

// Direct JavaScript translation of the current Galaxy Hell paths in llc_quat.h,
// llc_matrix.h, llc_orbit.h, llc_engine_orbit.cpp and llc_rigid_body.h/.cpp.
const galaxyHellPhysics = (() => {
  const {f32, math_2pi, n3f32, removeUnordered} = galaxyHellState;

  const matrixDeterminant = (values, width) => {
    if(1 === width)
      return values[0];
    if(2 === width)
      return values[0] * values[3] - values[1] * values[2];
    let determinant = 0;
    for(let excludedColumn = 0; excludedColumn < width; ++excludedColumn) {
      const minor = new Array(16).fill(0);
      let index = 0;
      for(let row = 1; row < width; ++row)
        for(let column = 0; column < width; ++column)
          if(column !== excludedColumn)
            minor[index++] = values[row * width + column];
      determinant += (excludedColumn % 2 ? -1 : 1) * values[excludedColumn] * matrixDeterminant(minor, width - 1);
    }
    return determinant;
  };

  class quatf32 {
    constructor(x = 0, y = 0, z = 0, w = 1) {
      this.x = f32(x); this.y = f32(y); this.z = f32(z); this.w = f32(w);
    }
    static copy(other) { return new quatf32(other.x, other.y, other.z, other.w); }
    Set(other) { this.x = f32(other.x); this.y = f32(other.y); this.z = f32(other.z); this.w = f32(other.w); return this; }
    LengthSquared() { return f32(f32(f32(f32(this.x * this.x) + f32(this.y * this.y)) + f32(this.z * this.z)) + f32(this.w * this.w)); }
    Normalize() {
      const sqLen = this.LengthSquared();
      if(sqLen) {
        const divisor = Math.sqrt(sqLen);
        this.x = f32(this.x / divisor); this.y = f32(this.y / divisor); this.z = f32(this.z / divisor); this.w = f32(this.w / divisor);
      }
      return this;
    }
    Conjugated() { return new quatf32(-this.x, -this.y, -this.z, this.w); }
    Multiplied(q) {
      return new quatf32(
        f32(f32(f32(f32(this.w*q.x)+f32(this.x*q.w))+f32(this.y*q.z))-f32(this.z*q.y)),
        f32(f32(f32(f32(this.w*q.y)+f32(this.y*q.w))+f32(this.z*q.x))-f32(this.x*q.z)),
        f32(f32(f32(f32(this.w*q.z)+f32(this.z*q.w))+f32(this.x*q.y))-f32(this.y*q.x)),
        f32(f32(f32(f32(this.w*q.w)-f32(this.x*q.x))-f32(this.y*q.y))-f32(this.z*q.z))
      );
    }
    MultipliedVector(v) {
      return new quatf32(
        f32(f32(f32(this.w*v.x)+f32(this.y*v.z))-f32(this.z*v.y)),
        f32(f32(f32(this.w*v.y)+f32(this.z*v.x))-f32(this.x*v.z)),
        f32(f32(f32(this.w*v.z)+f32(this.x*v.y))-f32(this.y*v.x)),
        f32(-f32(f32(f32(this.x*v.x)+f32(this.y*v.y))+f32(this.z*v.z)))
      );
    }
    AddScaled(vector, scale) {
      const q = new quatf32(f32(vector.x * scale), f32(vector.y * scale), f32(vector.z * scale), 0).Multiplied(this);
      this.w = f32(this.w + f32(q.w * .5));
      this.x = f32(this.x + f32(q.x * .5));
      this.y = f32(this.y + f32(q.y * .5));
      this.z = f32(this.z + f32(q.z * .5));
      return this;
    }
    RotateVector(v) {
      const r = this.MultipliedVector(v).Multiplied(this.Conjugated());
      return new n3f32(r.x, r.y, r.z);
    }
    MakeFromEuler(fPitch, fYaw, fRoll) {
      fPitch *= .5; fYaw *= .5; fRoll *= .5;
      const sinX = Math.sin(fPitch), cosX = Math.cos(fPitch);
      const sinY = Math.sin(fYaw), cosY = Math.cos(fYaw);
      const sinZ = Math.sin(fRoll), cosZ = Math.cos(fRoll);
      const cYcZ = cosY * cosZ, sYsZ = sinY * sinZ, cYsZ = cosY * sinZ, sYcZ = sinY * cosZ;
      this.w = f32(cosX * cYcZ + sinX * sYsZ);
      this.x = f32(sinX * cYcZ - cosX * sYsZ);
      this.y = f32(cosX * sYcZ + sinX * cYsZ);
      this.z = f32(cosX * cYsZ - sinX * sYcZ);
      return this.Normalize();
    }
    CreateFromAxisAngle(axis, angle) {
      const halfAngle = angle * .5;
      const s = Math.sin(halfAngle);
      this.x = f32(axis.x * s); this.y = f32(axis.y * s); this.z = f32(axis.z * s); this.w = f32(Math.cos(halfAngle));
      return this;
    }
    LookAt(sourcePoint, destPoint, up = new n3f32(0, 1, 0), front = new n3f32(1, 0, 0)) {
      const forwardVector = destPoint.Subtract(sourcePoint).Normalize();
      const dot = front.Dot(forwardVector);
      if(Math.abs(dot - -1) < .000001)
        return this.Set(new quatf32(up.x, up.y, up.z, -Math.PI).Normalize());
      if(Math.abs(dot - 1) < .000001)
        return this.Set(new quatf32(0, 0, 0, 1));
      const rotAngle = Math.acos(dot);
      const rotAxis = front.Cross(forwardVector).Normalize();
      return this.CreateFromAxisAngle(rotAxis, rotAngle);
    }
  }

  class m4f32 {
    constructor(values) {
      const source = values || [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
      this.m = new Float32Array(source);
    }
    static copy(other) { return new m4f32(other.m); }
    Identity() { this.m.set([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); return this; }
    Set(other) { this.m.set(other.m); return this; }
    SetOrientation(qo) {
      const x2 = qo.x + qo.x, y2 = qo.y + qo.y, z2 = qo.z + qo.z;
      const xx = qo.x * x2, xy = qo.x * y2, xz = qo.x * z2;
      const yy = qo.y * y2, yz = qo.y * z2, zz = qo.z * z2;
      const wx = qo.w * x2, wy = qo.w * y2, wz = qo.w * z2;
      this.m.set([
        f32(1 - (yy + zz)), f32(xy + wz), f32(xz - wy), 0,
        f32(xy - wz), f32(1 - (xx + zz)), f32(yz + wx), 0,
        f32(xz + wy), f32(yz - wx), f32(1 - (xx + yy)), 0,
        0, 0, 0, 1,
      ]);
      return this;
    }
    SetTranslation(value, eraseContent) {
      if(eraseContent)
        this.Identity();
      this.m[12] = f32(value.x); this.m[13] = f32(value.y); this.m[14] = f32(value.z);
      return this;
    }
    GetTranslation() { return new n3f32(this.m[12], this.m[13], this.m[14]); }
    ViewportLH(offscreenMetrics) {
      this.m.set([
        f32(offscreenMetrics.x * .5), 0, 0, 0,
        0, f32(-(offscreenMetrics.y * .5)), 0, 0,
        0, 0, 1, 0,
        f32(offscreenMetrics.x * .5), f32(offscreenMetrics.y * .5), 0, 1,
      ]);
      return this;
    }
    FieldOfView(fAngle, fAspect, zNear, zFar) {
      const fTan = Math.tan(fAngle / 2);
      this.m.set([
        f32(1 / (fAspect * fTan)), 0, 0, 0,
        0, f32(1 / fTan), 0, 0,
        0, 0, f32(zFar / (zFar - zNear)), 1,
        0, 0, f32((-(zFar * zNear)) / (zFar - zNear)), 0,
      ]);
      return this;
    }
    RotationX(angle) {
      const angleSin = Math.sin(angle), angleCos = Math.cos(angle);
      this.m.set([
        1, 0, 0, 0,
        0, f32(angleCos), f32(angleSin), 0,
        0, f32(-angleSin), f32(angleCos), 0,
        0, 0, 0, 1,
      ]);
      return this;
    }
    RotationY(angle) {
      const angleSin = Math.sin(angle), angleCos = Math.cos(angle);
      this.m.set([
        f32(angleCos), 0, f32(-angleSin), 0,
        0, 1, 0, 0,
        f32(angleSin), 0, f32(angleCos), 0,
        0, 0, 0, 1,
      ]);
      return this;
    }
    RotationZ(angle) {
      const angleSin = Math.sin(angle), angleCos = Math.cos(angle);
      this.m.set([
        f32(angleCos), f32(angleSin), 0, 0,
        f32(-angleSin), f32(angleCos), 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ]);
      return this;
    }
    Scale(x, y, z, eraseContent) {
      if(eraseContent) {
        this.m.set([
          f32(x), 0, 0, 0,
          0, f32(y), 0, 0,
          0, 0, f32(z), 0,
          0, 0, 0, 1,
        ]);
      }
      else {
        this.m[0] = f32(this.m[0] * x);
        this.m[5] = f32(this.m[5] * y);
        this.m[10] = f32(this.m[10] * z);
      }
      return this;
    }
    LookAt(vPosition, vTarget, vUp) {
      const F = vTarget.Subtract(vPosition).Normalize();
      const R = vUp.Cross(F).Normalize();
      const U = F.Cross(R).Normalize();
      this.m.set([
        R.x, U.x, F.x, 0,
        R.y, U.y, F.y, 0,
        R.z, U.z, F.z, 0,
        f32(-vPosition.Dot(R)), f32(-vPosition.Dot(U)), f32(-vPosition.Dot(F)), 1,
      ]);
      return this;
    }
    Multiplied(right) {
      const a = this.m, b = right.m;
      return new m4f32([
        f32(f32(a[0]*b[0])+f32(a[1]*b[4])+f32(a[2]*b[8])+f32(a[3]*b[12])), f32(f32(a[0]*b[1])+f32(a[1]*b[5])+f32(a[2]*b[9])+f32(a[3]*b[13])), f32(f32(a[0]*b[2])+f32(a[1]*b[6])+f32(a[2]*b[10])+f32(a[3]*b[14])), f32(f32(a[0]*b[3])+f32(a[1]*b[7])+f32(a[2]*b[11])+f32(a[3]*b[15])),
        f32(f32(a[4]*b[0])+f32(a[5]*b[4])+f32(a[6]*b[8])+f32(a[7]*b[12])), f32(f32(a[4]*b[1])+f32(a[5]*b[5])+f32(a[6]*b[9])+f32(a[7]*b[13])), f32(f32(a[4]*b[2])+f32(a[5]*b[6])+f32(a[6]*b[10])+f32(a[7]*b[14])), f32(f32(a[4]*b[3])+f32(a[5]*b[7])+f32(a[6]*b[11])+f32(a[7]*b[15])),
        f32(f32(a[8]*b[0])+f32(a[9]*b[4])+f32(a[10]*b[8])+f32(a[11]*b[12])), f32(f32(a[8]*b[1])+f32(a[9]*b[5])+f32(a[10]*b[9])+f32(a[11]*b[13])), f32(f32(a[8]*b[2])+f32(a[9]*b[6])+f32(a[10]*b[10])+f32(a[11]*b[14])), f32(f32(a[8]*b[3])+f32(a[9]*b[7])+f32(a[10]*b[11])+f32(a[11]*b[15])),
        f32(f32(a[12]*b[0])+f32(a[13]*b[4])+f32(a[14]*b[8])+f32(a[15]*b[12])), f32(f32(a[12]*b[1])+f32(a[13]*b[5])+f32(a[14]*b[9])+f32(a[15]*b[13])), f32(f32(a[12]*b[2])+f32(a[13]*b[6])+f32(a[14]*b[10])+f32(a[15]*b[14])), f32(f32(a[12]*b[3])+f32(a[13]*b[7])+f32(a[14]*b[11])+f32(a[15]*b[15])),
      ]);
    }
    MultiplyInPlace(right) { return this.Set(this.Multiplied(right)); }
    Transform(v) {
      const m = this.m;
      const w = f32(f32(f32(f32(v.x*m[3])+f32(v.y*m[7]))+f32(v.z*m[11]))+m[15]);
      return new n3f32(
        f32(f32(f32(f32(v.x*m[0])+f32(v.y*m[4]))+f32(v.z*m[8]))+m[12]) / w,
        f32(f32(f32(f32(v.x*m[1])+f32(v.y*m[5]))+f32(v.z*m[9]))+m[13]) / w,
        f32(f32(f32(f32(v.x*m[2])+f32(v.y*m[6]))+f32(v.z*m[10]))+m[14]) / w
      );
    }
    TransformDirection(vector) {
      const m = this.m;
      return new n3f32(
        f32(f32(f32(vector.x*m[0])+f32(vector.y*m[4]))+f32(vector.z*m[8])),
        f32(f32(f32(vector.x*m[1])+f32(vector.y*m[5]))+f32(vector.z*m[9])),
        f32(f32(f32(vector.x*m[2])+f32(vector.y*m[6]))+f32(vector.z*m[10]))
      );
    }
    GetTranspose() {
      const a = this.m;
      return new m4f32([a[0],a[4],a[8],a[12], a[1],a[5],a[9],a[13], a[2],a[6],a[10],a[14], a[3],a[7],a[11],a[15]]);
    }
    GetInverse() {
      const values = Array.from(this.m);
      const determinant = matrixDeterminant(values, 4);
      if(0 === determinant)
        return new m4f32();
      const result = new Array(16).fill(0);
      for(let row = 0; row < 4; ++row)
        for(let column = 0; column < 4; ++column) {
          const minor = new Array(16).fill(0);
          let index = 0;
          for(let sourceRow = 0; sourceRow < 4; ++sourceRow)
            for(let sourceColumn = 0; sourceColumn < 4; ++sourceColumn)
              if(sourceRow !== row && sourceColumn !== column)
                minor[index++] = values[sourceRow * 4 + sourceColumn];
          const cofactor = ((row + column) % 2 ? -1 : 1) * matrixDeterminant(minor, 3);
          result[column * 4 + row] = f32(cofactor / determinant);
        }
      return new m4f32(result);
    }
  }

  class m3f32 {
    constructor(values) {
      this.m = new Float32Array(values || [1,0,0, 0,1,0, 0,0,1]);
    }
    Transform(vector) {
      const m = this.m;
      return new n3f32(
        vector.x * m[0] + vector.y * m[3] + vector.z * m[6],
        vector.x * m[1] + vector.y * m[4] + vector.z * m[7],
        vector.x * m[2] + vector.y * m[5] + vector.z * m[8]
      );
    }
  }

  class SBodyForces {
    constructor() { this.Velocity = new n3f32(); this.Acceleration = new n3f32(); this.Rotation = new n3f32(); }
  }
  class SBodyMass {
    constructor() { this.LinearDamping = f32(1); this.AngularDamping = f32(1); this.InverseMass = f32(0); this.InverseAngularMassTensor = new m3f32(); }
  }
  class SBodyCenter {
    constructor() { this.Position = new n3f32(); this.Orientation = new quatf32(); }
  }
  class SBodyFlags {
    constructor() { this.BVType = 0; this.Collides = false; this.Active = false; this.Falling = false; this.UpdatedTransform = false; this.UpdatedTensorWorld = false; }
  }
  class SBodyFrame {
    constructor() { this.InverseInertiaTensorWorld = new m3f32(); this.LastFrameAcceleration = new n3f32(); this.AccumulatedForce = new n3f32(); this.AccumulatedTorque = new n3f32(); }
    ClearAccumulators() { this.AccumulatedForce = new n3f32(); this.AccumulatedTorque = new n3f32(); return 0; }
  }

  const updateTransform = (bodyTransform, transformLocal) => {
    bodyTransform.Orientation.Normalize();
    transformLocal.SetOrientation(bodyTransform.Orientation);
    transformLocal.SetTranslation(bodyTransform.Position, false);
  };

  const transformInertiaTensor = (iitWorld, iitBody, rotmat) => {
    const r = rotmat.m;
    const b = iitBody.m;
    const w = iitWorld.m;
    const t4  = f32(f32(f32(r[0]*b[0])+f32(r[4]*b[1]))+f32(r[8]*b[2]));
    const t9  = f32(f32(f32(r[0]*b[3])+f32(r[4]*b[4]))+f32(r[8]*b[5]));
    const t14 = f32(f32(f32(r[0]*b[6])+f32(r[4]*b[7]))+f32(r[8]*b[8]));
    const t28 = f32(f32(f32(r[1]*b[0])+f32(r[5]*b[1]))+f32(r[9]*b[2]));
    const t33 = f32(f32(f32(r[1]*b[3])+f32(r[5]*b[4]))+f32(r[9]*b[5]));
    const t38 = f32(f32(f32(r[1]*b[6])+f32(r[5]*b[7]))+f32(r[9]*b[8]));
    const t52 = f32(f32(f32(r[2]*b[0])+f32(r[6]*b[1]))+f32(r[10]*b[2]));
    const t57 = f32(f32(f32(r[2]*b[3])+f32(r[6]*b[4]))+f32(r[10]*b[5]));
    const t62 = f32(f32(f32(r[2]*b[6])+f32(r[6]*b[7]))+f32(r[10]*b[8]));
    w[0] = f32(f32(f32(t4*r[0])+f32(t9*r[4]))+f32(t14*r[8]));
    w[3] = f32(f32(f32(t4*r[1])+f32(t9*r[5]))+f32(t14*r[9]));
    w[6] = f32(f32(f32(t4*r[2])+f32(t9*r[6]))+f32(t14*r[10]));
    w[1] = f32(f32(f32(t28*r[0])+f32(t33*r[4]))+f32(t38*r[8]));
    w[4] = f32(f32(f32(t28*r[1])+f32(t33*r[5]))+f32(t38*r[9]));
    w[7] = f32(f32(f32(t28*r[2])+f32(t33*r[6]))+f32(t38*r[10]));
    w[2] = f32(f32(f32(t52*r[0])+f32(t57*r[4]))+f32(t62*r[8]));
    w[5] = f32(f32(f32(t52*r[1])+f32(t57*r[5]))+f32(t62*r[9]));
    w[8] = f32(f32(f32(t52*r[2])+f32(t57*r[6]))+f32(t62*r[10]));
  };

  const integrateForces = (duration, bodyFrame, bodyForce, bodyMass) => {
    bodyFrame.LastFrameAcceleration.Set(bodyForce.Acceleration);
    bodyFrame.LastFrameAcceleration.AddScaled(bodyFrame.AccumulatedForce, bodyMass.InverseMass);
    bodyForce.Velocity.AddScaled(bodyFrame.LastFrameAcceleration, f32(duration));
    const angularAcceleration = bodyFrame.InverseInertiaTensorWorld.Transform(bodyFrame.AccumulatedTorque);
    bodyForce.Rotation.AddScaled(angularAcceleration, duration);
    bodyForce.Velocity.Scale(Math.pow(bodyMass.LinearDamping, duration));
    bodyForce.Rotation.Scale(Math.pow(bodyMass.AngularDamping, duration));
    bodyFrame.ClearAccumulators();
    return 0;
  };

  const integratePosition = (duration, durationHalfSquared, bodyFlags, bodyTransform, bodyForces) => {
    bodyTransform.Position.AddScaled(bodyForces.Velocity, duration);
    bodyTransform.Position.AddScaled(bodyForces.Velocity, durationHalfSquared);
    bodyTransform.Orientation.AddScaled(bodyForces.Rotation, duration);
    bodyTransform.Orientation.Normalize();
    bodyFlags.UpdatedTransform = false;
    bodyFlags.UpdatedTensorWorld = false;
    return 0;
  };

  class SRigidBodyIntegrator {
    constructor() {
      this.Frames = []; this.Flags = []; this.Masses = []; this.Forces = []; this.Centers = []; this.BoundingVolumes = []; this.TransformsLocal = [];
      this.MatrixIdentity4 = new m4f32();
    }
    Clear() { this.Frames.length = this.Flags.length = this.Masses.length = this.Forces.length = this.Centers.length = this.BoundingVolumes.length = this.TransformsLocal.length = 0; return 0; }
    Create(bodyCount = 1) {
      const indexFirstBody = this.Centers.length;
      for(let iBody = 0; iBody < bodyCount; ++iBody) {
        this.Frames.push(new SBodyFrame()); this.Flags.push(new SBodyFlags()); this.Forces.push(new SBodyForces()); this.Masses.push(new SBodyMass()); this.Centers.push(new SBodyCenter()); this.BoundingVolumes.push({HalfSizes: new n3f32(.5,.5,.5)}); this.TransformsLocal.push(new m4f32());
      }
      return indexFirstBody;
    }
    SetActive(iBody, active) { this.Flags[iBody].Active = active; }
    GetTransform(iBody, transform) {
      const flags = this.Flags[iBody];
      const local = this.TransformsLocal[iBody];
      if(!flags.UpdatedTransform || !flags.UpdatedTensorWorld) {
        if(!flags.UpdatedTransform) {
          updateTransform(this.Centers[iBody], local);
          flags.UpdatedTransform = true;
          flags.UpdatedTensorWorld = false;
        }
        if(!flags.UpdatedTensorWorld) {
          transformInertiaTensor(this.Frames[iBody].InverseInertiaTensorWorld, this.Masses[iBody].InverseAngularMassTensor, local);
          flags.UpdatedTensorWorld = true;
        }
      }
      transform.Set(local);
      return 0;
    }
    Integrate(duration) {
      const durationHalfSquared = duration * duration * .5;
      const dummy = new m4f32();
      for(let iBody = 0; iBody < this.Flags.length; ++iBody) {
        const bodyFlags = this.Flags[iBody];
        if(!bodyFlags.Active)
          continue;
        this.GetTransform(iBody, dummy);
        const bodyFrame = this.Frames[iBody], bodyForces = this.Forces[iBody], bodyMass = this.Masses[iBody], bodyCenter = this.Centers[iBody];
        integrateForces(duration, bodyFrame, bodyForces, bodyMass);
        integratePosition(duration, durationHalfSquared, bodyFlags, bodyCenter, bodyForces);
        if(bodyForces.Acceleration.LengthSquared() < .001 && bodyForces.Velocity.LengthSquared() < .001 && bodyForces.Rotation.LengthSquared() < .00000001) {
          bodyFlags.Active = false;
          this.Forces[iBody] = new SBodyForces();
        }
      }
      return 0;
    }
  }

  const AXIS = Object.freeze({X_NEGATIVE: 0, X_POSITIVE: 1, Y_NEGATIVE: 2, Y_POSITIVE: 3, Z_NEGATIVE: 4, Z_POSITIVE: 5});

  const orientationFromEuler = (axis, axialTilt, orientation) => {
    const rotationValue = f32(math_2pi / 360 * axialTilt);
    switch(axis) {
    case AXIS.X_NEGATIVE: orientation.MakeFromEuler(-rotationValue, 0, 0); break;
    case AXIS.X_POSITIVE: orientation.MakeFromEuler( rotationValue, 0, 0); break;
    case AXIS.Y_NEGATIVE: orientation.MakeFromEuler(0, -rotationValue, 0); break;
    case AXIS.Y_POSITIVE: orientation.MakeFromEuler(0,  rotationValue, 0); break;
    case AXIS.Z_NEGATIVE: orientation.MakeFromEuler(0, 0, -rotationValue); break;
    case AXIS.Z_POSITIVE: orientation.MakeFromEuler(0, 0,  rotationValue); break;
    }
    orientation.Normalize();
    return 0;
  };

  const orbitRotation = (axis, rotationPeriod, rotationUnit, orientation, rotation) => {
    const rotationValue = f32(math_2pi / rotationPeriod * rotationUnit);
    switch(axis) {
    case AXIS.X_NEGATIVE: rotation.Set(new n3f32(-rotationValue, 0, 0)); break;
    case AXIS.X_POSITIVE: rotation.Set(new n3f32( rotationValue, 0, 0)); break;
    case AXIS.Y_NEGATIVE: rotation.Set(new n3f32(0, -rotationValue, 0)); break;
    case AXIS.Y_POSITIVE: rotation.Set(new n3f32(0,  rotationValue, 0)); break;
    case AXIS.Z_NEGATIVE: rotation.Set(new n3f32(0, 0, -rotationValue)); break;
    case AXIS.Z_POSITIVE: rotation.Set(new n3f32(0, 0,  rotationValue)); break;
    }
    rotation.Set(orientation.RotateVector(rotation));
    return 0;
  };

  const initOrbiterOrbit = (orbitCenter, orbitForces, orbitalInclination, rotationPeriod, rotationUnit) => {
    orbitCenter.Position = new n3f32(); orbitCenter.Orientation = new quatf32();
    orbitForces.Velocity = new n3f32(); orbitForces.Acceleration = new n3f32(); orbitForces.Rotation = new n3f32();
    orientationFromEuler(AXIS.X_POSITIVE, orbitalInclination, orbitCenter.Orientation);
    orbitRotation(AXIS.Y_NEGATIVE, rotationPeriod, rotationUnit, orbitCenter.Orientation, orbitForces.Rotation);
    return 0;
  };

  const initOrbitCenter = (center, axis, tilt, radius) => {
    center.Position = new n3f32(); center.Orientation = new quatf32();
    orientationFromEuler(axis, tilt, center.Orientation);
    if(axis === AXIS.X_NEGATIVE || axis === AXIS.X_POSITIVE) center.Position.x = f32(radius);
    if(axis === AXIS.Y_NEGATIVE || axis === AXIS.Y_POSITIVE) center.Position.y = f32(radius);
    if(axis === AXIS.Z_NEGATIVE || axis === AXIS.Z_POSITIVE) center.Position.z = f32(radius);
    return 0;
  };

  const createOrbiter = (bodies, orbitalInclinationAxis, obliquityToOrbitAxis, orbitalInclination, orbitalPeriod, orbitalUnit, axialTilt, distance, distanceScale, rotationPeriod, rotationUnit) => {
    const indexFirstBody = bodies.Create(2);
    initOrbiterOrbit(bodies.Centers[indexFirstBody], bodies.Forces[indexFirstBody], orbitalInclination, orbitalPeriod, orbitalUnit);
    const planetCenter = bodies.Centers[indexFirstBody + 1];
    const planetForces = bodies.Forces[indexFirstBody + 1];
    initOrbitCenter(planetCenter, orbitalInclinationAxis, axialTilt, distance * distanceScale);
    orbitRotation(obliquityToOrbitAxis, rotationPeriod, rotationUnit, planetCenter.Orientation, planetForces.Rotation);
    return indexFirstBody;
  };

  return {quatf32, m4f32, m3f32, SBodyForces, SBodyMass, SBodyCenter, SBodyFlags, SBodyFrame, SRigidBodyIntegrator, AXIS, orientationFromEuler, orbitRotation, createOrbiter, updateTransform, transformInertiaTensor, integrateForces, integratePosition};
})();
