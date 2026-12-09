"use strict";

// Literal browser-side ownership of the current LLC binary primitives in
// llc_packed_int.h, llc_view_serialize.h and llc_apod_serialize.h.
const llcBinaryDirect = (() => {
  const WIDTH_FIELD = Object.freeze({1: 1, 2: 1, 4: 2, 8: 3});

  const createOutput = (initialCapacity = 0) => {
    if(!Number.isInteger(initialCapacity) || initialCapacity < 0) throw new RangeError("Invalid output capacity.");
    return {Data: new Uint8Array(initialCapacity), Offset: 0};
  };
  const outputView = output => output.Data.subarray(0, output.Offset);
  const asBytes = input => {
    if(input instanceof Uint8Array) return input;
    if(ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    if(input instanceof ArrayBuffer) return new Uint8Array(input);
    throw new TypeError("Binary input must be an ArrayBuffer or an ArrayBuffer view.");
  };
  const createInput = data => ({Data: asBytes(data), Offset: 0});
  const reserveOutput = (output, byteCount) => {
    const required = output.Offset + byteCount;
    if(required <= output.Data.length) return;
    const grown = new Uint8Array(Math.max(required, output.Data.length ? output.Data.length * 2 : 64));
    grown.set(outputView(output));
    output.Data = grown;
  };
  const appendByte = (output, value) => {
    reserveOutput(output, 1);
    output.Data[output.Offset++] = value;
    return 1;
  };
  const appendBytes = (output, input) => {
    const bytes = asBytes(input);
    reserveOutput(output, bytes.length);
    output.Data.set(bytes, output.Offset);
    output.Offset += bytes.length;
    return bytes.length;
  };

  const packedMaximum = byteWidth => {
    const widthField = WIDTH_FIELD[byteWidth];
    if(widthField === undefined) throw new RangeError("Unsupported packed integer width.");
    return (1n << BigInt(byteWidth * 8 - widthField)) - 1n;
  };
  const uintTailMask = byteWidth => {
    if(byteWidth === 1 || byteWidth === 2) return 0x7Fn;
    if(byteWidth === 4) return 0x3FFFFFn;
    if(byteWidth === 8) return 0x1FFFFFFFFFFFFFn;
    throw new RangeError("Unsupported packed integer width.");
  };
  const uintTailWidth = (value, byteWidth = 4) => {
    value = BigInt(value);
    if(value < 0n || value > packedMaximum(byteWidth)) throw new RangeError("packed_uint<> value exceeds its representable range.");
    const mask = uintTailMask(byteWidth);
    if(byteWidth === 1 || byteWidth === 2) return value > mask ? 1 : 0;
    if(byteWidth === 4) return value > (mask >> 0n) ? 3 : value > (mask >> 8n) ? 2 : value > (mask >> 16n) ? 1 : 0;
    return value > (mask >> 0n) ? 7 : value > (mask >> 8n) ? 6 : value > (mask >> 16n) ? 5
      : value > (mask >> 24n) ? 4 : value > (mask >> 32n) ? 3 : value > (mask >> 40n) ? 2
        : value > (mask >> 48n) ? 1 : 0;
  };
  const uintTailMultiplier = (value, byteWidth = 4) => {
    value = BigInt(value);
    const tailWidth = uintTailWidth(value, byteWidth);
    return Number((value >> BigInt(tailWidth * 8)) & 0xFFn);
  };
  const uintTailBase = (value, byteWidth = 4) => {
    value = BigInt(value);
    const tailWidth = uintTailWidth(value, byteWidth);
    return tailWidth ? value & ((1n << BigInt(tailWidth * 8)) - 1n) : value;
  };
  const savePacked = (output, value, byteWidth = 4) => {
    value = BigInt(value);
    const widthField = WIDTH_FIELD[byteWidth];
    const tailWidth = uintTailWidth(value, byteWidth);
    const multiplier = uintTailMultiplier(value, byteWidth);
    const tail = uintTailBase(value, byteWidth);
    appendByte(output, ((multiplier << widthField) | tailWidth) & 0xFF);
    if(tailWidth) {
      const tailBytes = new Uint8Array(8);
      new DataView(tailBytes.buffer).setBigUint64(0, tail, true);
      appendBytes(output, tailBytes.subarray(0, tailWidth));
    }
    return 1 + tailWidth;
  };
  const loadPacked = (input, byteWidth = 4) => {
    const widthField = WIDTH_FIELD[byteWidth];
    if(widthField === undefined) throw new RangeError("Unsupported packed integer width.");
    if(input.Offset >= input.Data.length) throw new RangeError("Invalid packed integer input.");
    const packedHead = input.Data[input.Offset];
    const tailWidth = packedHead & ((1 << widthField) - 1);
    if(input.Offset + 1 + tailWidth > input.Data.length) throw new RangeError("Invalid packed integer tail.");
    const multiplier = packedHead >>> widthField;
    const tailBytes = new Uint8Array(8);
    tailBytes.set(input.Data.subarray(input.Offset + 1, input.Offset + 1 + tailWidth));
    const tail = new DataView(tailBytes.buffer).getBigUint64(0, true);
    input.Offset += 1 + tailWidth;
    const value = (BigInt(multiplier) << BigInt(tailWidth * 8)) + tail;
    return byteWidth === 8 ? value : Number(value);
  };

  const savePOD = (output, input) => {
    return appendBytes(output, input);
  };
  const loadPOD = (input, byteCount) => {
    if(!Number.isInteger(byteCount) || byteCount < 0 || input.Offset + byteCount > input.Data.length) throw new RangeError("Invalid POD input.");
    const output = input.Data.subarray(input.Offset, input.Offset + byteCount);
    input.Offset += byteCount;
    return output;
  };
  const saveView = (output, elementCount, input) => {
    const counterWidth = savePacked(output, elementCount, 4);
    return counterWidth + savePOD(output, input);
  };
  const loadView = (input, elementSize) => {
    if(!Number.isInteger(elementSize) || elementSize <= 0) throw new RangeError("Invalid view element size.");
    const local = {Data: input.Data, Offset: input.Offset};
    const elementCount = loadPacked(local, 4);
    if(elementCount > Math.floor((local.Data.length - local.Offset) / elementSize)) throw new RangeError("Invalid view element count.");
    const data = loadPOD(local, elementSize * elementCount);
    input.Offset = local.Offset;
    return {ElementCount: elementCount, Data: data};
  };
  const saveArray = saveView;
  const loadArray = (input, elementSize) => {
    const loaded = loadView(input, elementSize);
    return {ElementCount: loaded.ElementCount, Data: loaded.Data.slice()};
  };
  const viewRead = (input, elementSize) => {
    const local = {Data: input.Data, Offset: input.Offset};
    const result = loadView(local, elementSize);
    return {ElementCount: result.ElementCount, Data: result.Data, BytesRead: local.Offset - input.Offset};
  };
  const viewPascal = (data, elementSize) => {
    if(!Number.isInteger(elementSize) || elementSize <= 0) throw new RangeError("Invalid Pascal view element size.");
    const input = createInput(data);
    const elementCount = loadU2(input);
    if(elementCount > Math.floor((input.Data.length - input.Offset) / elementSize)) throw new RangeError("Invalid Pascal view element count.");
    const output = loadPOD(input, elementCount * elementSize);
    return {ElementCount: elementCount, Data: output, BytesRead: input.Offset};
  };

  const scalarBytes = byteCount => new Uint8Array(byteCount);
  const saveU0 = (output, value) => appendByte(output, Number(value) & 0xFF);
  const saveS0 = saveU0;
  const saveU1 = (output, value) => { const bytes = scalarBytes(2); new DataView(bytes.buffer).setUint16(0, Number(value), true); return savePOD(output, bytes); };
  const saveS1 = (output, value) => { const bytes = scalarBytes(2); new DataView(bytes.buffer).setInt16(0, Number(value), true); return savePOD(output, bytes); };
  const saveU2 = (output, value) => { const bytes = scalarBytes(4); new DataView(bytes.buffer).setUint32(0, Number(value), true); return savePOD(output, bytes); };
  const saveS2 = (output, value) => { const bytes = scalarBytes(4); new DataView(bytes.buffer).setInt32(0, Number(value), true); return savePOD(output, bytes); };
  const saveU3 = (output, value) => { const bytes = scalarBytes(8); new DataView(bytes.buffer).setBigUint64(0, BigInt.asUintN(64, BigInt(value)), true); return savePOD(output, bytes); };
  const saveS3 = (output, value) => { const bytes = scalarBytes(8); new DataView(bytes.buffer).setBigInt64(0, BigInt.asIntN(64, BigInt(value)), true); return savePOD(output, bytes); };
  const saveF2 = (output, value) => { const bytes = scalarBytes(4); new DataView(bytes.buffer).setFloat32(0, value, true); return savePOD(output, bytes); };
  const saveF3 = (output, value) => { const bytes = scalarBytes(8); new DataView(bytes.buffer).setFloat64(0, value, true); return savePOD(output, bytes); };
  const saveBool = (output, value) => saveU0(output, value ? 1 : 0);
  const loadU0 = input => loadPOD(input, 1)[0];
  const loadS0 = input => (loadU0(input) << 24) >> 24;
  const loadScalar = (input, byteCount, method) => {
    const bytes = loadPOD(input, byteCount);
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)[method](0, true);
  };
  const loadU1 = input => loadScalar(input, 2, "getUint16");
  const loadS1 = input => loadScalar(input, 2, "getInt16");
  const loadU2 = input => loadScalar(input, 4, "getUint32");
  const loadS2 = input => loadScalar(input, 4, "getInt32");
  const loadU3 = input => loadScalar(input, 8, "getBigUint64");
  const loadS3 = input => loadScalar(input, 8, "getBigInt64");
  const loadF2 = input => loadScalar(input, 4, "getFloat32");
  const loadF3 = input => loadScalar(input, 8, "getFloat64");
  const loadBool = input => !!loadU0(input);

  const saveSlice = (output, slice, saveElement) => saveElement(output, slice.Begin) + saveElement(output, slice.End);
  const loadSlice = (input, loadElement) => ({Begin: loadElement(input), End: loadElement(input)});
  const saveLabel = (output, bytes) => { bytes = asBytes(bytes); return saveView(output, bytes.length, bytes); };
  const loadLabel = input => loadView(input, 1).Data.slice();
  const saveString = saveLabel;
  const loadString = loadLabel;
  const saveMap = (output, map, saveEntry) => {
    saveU2(output, map.length);
    let result = 0;
    map.every((entry, index) => 0 <= (result = saveEntry(output, index, entry)));
    return result < 0 ? result : 0;
  };
  const saveNestedViews = (output, views) => {
    const oldSize = output.Offset;
    views.forEach(view => saveView(output, view.ElementCount, view.Data));
    return output.Offset - oldSize;
  };

  return Object.freeze({createInput, createOutput, outputView, uintTailMask, uintTailWidth, uintTailMultiplier, uintTailBase, savePacked, loadPacked, savePOD, loadPOD,
    saveView, loadView, saveArray, loadArray, viewRead, viewPascal, saveU0, saveS0, saveU1, saveS1, saveU2, saveS2, saveU3, saveS3, saveF2, saveF3,
    saveBool, loadU0, loadS0, loadU1, loadS1, loadU2, loadS2, loadU3, loadS3, loadF2, loadF3, loadBool, saveSlice, loadSlice,
    saveLabel, loadLabel, saveString, loadString, saveMap, saveNestedViews});
})();
