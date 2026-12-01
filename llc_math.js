const llcMath = (() => {
  class n3 extends Float32Array {
    static get [Symbol.species]() { return Float32Array; }
    constructor(x = 0, y = 0, z = 0) {
      super(3);
      if(ArrayBuffer.isView(x)) this.set(x);
      else n3.set(this, x, y, z);
    }

    static create() { return new n3(); }
    static fromValues(x, y, z) { return new n3(x, y, z); }
    static set(out, x, y, z) {
      out[0] = x;
      out[1] = y;
      out[2] = z;
      return out;
    }

    static copy(out, a) { return n3.set(out, a[0], a[1], a[2]); }
    static add(out, a, b) { return n3.set(out, a[0] + b[0], a[1] + b[1], a[2] + b[2]); }
    static subtract(out, a, b) { return n3.set(out, a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    static scale(out, a, s) { return n3.set(out, a[0] * s, a[1] * s, a[2] * s); }
    static scaleAndAdd(out, a, b, s) { return n3.set(out, a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s); }
    static dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    static squaredLength(a) { return n3.dot(a, a); }
    static length(a) { return Math.sqrt(n3.squaredLength(a)); }
    static normalize(out, a) {
      const square = n3.squaredLength(a);
      return n3.scale(out, a, square > 0 ? 1 / Math.sqrt(square) : square);
    }

    static cross(out, a, b) {
      const [x, y, z] = a, [bx, by, bz] = b;
      return n3.set(out, y * bz - z * by, z * bx - x * bz, x * by - y * bx);
    }

    static transformMat3(out, a, m) {
      const [x, y, z] = a;
      return n3.set(out, m[0] * x + m[3] * y + m[6] * z,
        m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z);
    }

    static transformMat4(out, a, m) {
      const [x, y, z] = a;
      const w = (m[3] * x + m[7] * y + m[11] * z + m[15]) || 1;
      return n3.set(out, (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
        (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
        (m[2] * x + m[6] * y + m[10] * z + m[14]) / w);
    }

    static transformQuat(out, a, q) {
      const [x, y, z] = a, [qx, qy, qz, qw] = q;
      const uvx = qy * z - qz * y, uvy = qz * x - qx * z, uvz = qx * y - qy * x;
      return n3.set(out, x + 2 * (qw * uvx + qy * uvz - qz * uvy),
        y + 2 * (qw * uvy + qz * uvx - qx * uvz),
        z + 2 * (qw * uvz + qx * uvy - qy * uvx));
    }
  }

  class quat extends Float32Array {
    static get [Symbol.species]() { return Float32Array; }
    constructor(x = 0, y = 0, z = 0, w = 1) {
      super(4);
      if(ArrayBuffer.isView(x)) this.set(x);
      else quat.set(this, x, y, z, w);
    }

    static create() { return new quat(); }
    static fromValues(x, y, z, w) { return new quat(x, y, z, w); }
    static set(out, x, y, z, w) {
      out[0] = x;
      out[1] = y;
      out[2] = z;
      out[3] = w;
      return out;
    }

    static copy(out, a) { return quat.set(out, a[0], a[1], a[2], a[3]); }
    static normalize(out, a) {
      const [x, y, z, w] = a;
      const square = x * x + y * y + z * z + w * w;
      const scale = square > 0 ? 1 / Math.sqrt(square) : square;
      return quat.set(out, x * scale, y * scale, z * scale, w * scale);
    }

    static setAxisAngle(out, axis, angle) {
      const halfAngle = angle * .5, s = Math.sin(halfAngle);
      return quat.set(out, axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(halfAngle));
    }

    static multiply(out, a, b) {
      const [x, y, z, w] = a, [bx, by, bz, bw] = b;
      return quat.set(out, x * bw + w * bx + y * bz - z * by,
        y * bw + w * by + z * bx - x * bz,
        z * bw + w * bz + x * by - y * bx, w * bw - x * bx - y * by - z * bz);
    }
  }

  // WebGL storage is column-major. Matrices act on column vectors.
  function multiply(out, a, b, width) {
    const left = out === a ? new Float32Array(a) : a;
    const right = out === b ? new Float32Array(b) : b;
    for(let column = 0; column < width; ++column) {
      const start = column * width;
      for(let row = 0; row < width; ++row) {
        let value = left[row] * right[start];
        for(let i = 1; i < width; ++i)
          value += left[i * width + row] * right[start + i];
        out[start + row] = value;
      }
    }
    return out;
  }

  function transpose(out, a, width) {
    for(let column = 0; column < width; ++column) {
      out[column * width + column] = a[column * width + column];
      for(let row = 0; row < column; ++row) {
        const first = column * width + row, second = row * width + column;
        const value = a[first];
        out[first] = a[second];
        out[second] = value;
      }
    }
    return out;
  }

  function minor3(a, row, column, values) {
    let index = 0;
    for(let c = 0; c < 4; ++c)
      for(let r = 0; r < 4; ++r)
        if(r !== row && c !== column) values[index++] = a[c * 4 + r];
    const [x0, y0, z0, x1, y1, z1, x2, y2, z2] = values;
    return x0 * (y1 * z2 - y2 * z1) - x1 * (y0 * z2 - y2 * z0) + x2 * (y0 * z1 - y1 * z0);
  }

  class m3a3 extends Float32Array {
    static get [Symbol.species]() { return Float32Array; }
    constructor(source) {
      super(9);
      if(source) this.set(source);
      else this[0] = this[4] = this[8] = 1;
    }

    static create() { return new m3a3(); }
    static multiply(out, a, b) { return multiply(out, a, b, 3); }
    static transpose(out, a) { return transpose(out, a, 3); }
    static fromMat4(out, a) {
      for(let column = 0; column < 3; ++column)
        for(let row = 0; row < 3; ++row)
          out[column * 3 + row] = a[column * 4 + row];
      return out;
    }
  }

  class m4 extends Float32Array {
    static get [Symbol.species]() { return Float32Array; }
    constructor(source) {
      super(16);
      if(source) this.set(source);
      else this[0] = this[5] = this[10] = this[15] = 1;
    }

    static create() { return new m4(); }
    static copy(out, a) { out.set(a); return out; }
    static multiply(out, a, b) { return multiply(out, a, b, 4); }
    static transpose(out, a) { return transpose(out, a, 4); }

    static invert(out, a) {
      const cofactors = new Float64Array(16), minor = new Float64Array(9);
      for(let column = 0; column < 4; ++column)
        for(let row = 0; row < 4; ++row)
          cofactors[row * 4 + column] = ((row + column) % 2 ? -1 : 1) * minor3(a, row, column, minor);
      const determinant = a[0] * cofactors[0] + a[4] * cofactors[1] + a[8] * cofactors[2] + a[12] * cofactors[3];
      if(!determinant) return null;
      for(let i = 0; i < 16; ++i) out[i] = cofactors[i] / determinant;
      return out;
    }

    static perspective(out, angle, aspect, near, far) {
      const scale = 1 / Math.tan(angle * .5), depth = 1 / (near - far);
      out.fill(0);
      out[0] = scale / aspect;
      out[5] = scale;
      out[10] = (far + near) * depth;
      out[11] = -1;
      out[14] = 2 * far * near * depth;
      return out;
    }

    static fromScaling(out, scale) {
      out.fill(0);
      out[0] = scale[0];
      out[5] = scale[1];
      out[10] = scale[2];
      out[15] = 1;
      return out;
    }

    static fromRotationTranslation(out, orientation, position) {
      const [x, y, z, w] = orientation;
      const x2 = x + x, y2 = y + y, z2 = z + z;
      const xx = x * x2, xy = x * y2, xz = x * z2;
      const yy = y * y2, yz = y * z2, zz = z * z2;
      const wx = w * x2, wy = w * y2, wz = w * z2;
      out[0] = 1 - (yy + zz);
      out[1] = xy + wz;
      out[2] = xz - wy;
      out[3] = 0;
      out[4] = xy - wz;
      out[5] = 1 - (xx + zz);
      out[6] = yz + wx;
      out[7] = 0;
      out[8] = xz + wy;
      out[9] = yz - wx;
      out[10] = 1 - (xx + yy);
      out[11] = 0;
      out[12] = position[0];
      out[13] = position[1];
      out[14] = position[2];
      out[15] = 1;
      return out;
    }
  }

  return {n3, quat, m3a3, m4};
})();
