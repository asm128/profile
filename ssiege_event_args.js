(function (llc, ssg) {
	"use strict";
	ssg.SArgsEvent = class SArgsEvent {
		constructor(bytes) {
			this.IdSource = 0; this.IdTarget = 0; this.CoordSource = new llc.n3(0,0,0,llc.f2_t); this.CoordTarget = new llc.n3(0,0,0,llc.f2_t); this.Value = new ssg.SArgsEvent.UValue(); this.Id = 0;
			if (bytes) {
				const data = bytes instanceof llc.view ? bytes.begin() : bytes, input = new DataView(data.buffer, data.byteOffset, data.byteLength);
				this.IdSource = input.getUint32(0, true); this.IdTarget = input.getUint32(4, true);
				this.CoordSource = new llc.n3(input.getFloat32(8,true), input.getFloat32(12,true), input.getFloat32(16,true),llc.f2_t);
				this.CoordTarget = new llc.n3(input.getFloat32(20,true), input.getFloat32(24,true), input.getFloat32(28,true),llc.f2_t);
				this.Value.AsInt = input.getInt32(32,true); this.Id = input.getUint32(36,true);
			}
		}
	};
	ssg.SArgsEvent.UValue = class UValue {
		constructor() { this.Data = new DataView(new ArrayBuffer(4)); }
		get AsInt() { return this.Data.getInt32(0,true); }
		set AsInt(value) { this.Data.setInt32(0,llc.s2_t(value),true); }
		get AsFloat() { return this.Data.getFloat32(0,true); }
		set AsFloat(value) { this.Data.setFloat32(0,value,true); }
	};
	ssg.printArgsEvent = function printArgsEvent(eventArgs, output = false) {
		const source = eventArgs.CoordSource, target = eventArgs.CoordTarget;
		const text = "\nCoordSource  : {" + source.x.toFixed(6) + ", " + source.y.toFixed(6) + ", " + source.z.toFixed(6) + "}"
			+ "\nCoordTarget  : {" + target.x.toFixed(6) + ", " + target.y.toFixed(6) + ", " + target.z.toFixed(6) + "}"
			+ "\nIdSource     : " + llc.s2_t(eventArgs.IdSource) + "\nIdTarget     : " + llc.s2_t(eventArgs.IdTarget)
			+ "\nValue.AsInt  : " + eventArgs.Value.AsInt + "\nValue.AsFloat: " + eventArgs.Value.AsFloat.toFixed(6) + "\nId           : " + llc.s2_t(eventArgs.Id);
		if (Array.isArray(output)) { output.push(text); return 0; }
		if (output) console.info(text); else console.log(text);
		return 0;
	};
})(globalThis.llc || (globalThis.llc = {}), globalThis.ssg || (globalThis.ssg = {}));
