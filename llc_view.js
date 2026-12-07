(function (llc) {
	"use strict";
	llc.view = class view {
		constructor(elements = null, elementCount = elements ? elements.length : 0) {
			if (elements instanceof llc.view) { this.Data = elements.Data; this.Count = elements.Count; this.Offset = elements.Offset; return; }
			if (!elements && elementCount !== 0) throw new RangeError("Nonempty view requires storage");
			this.Data = elements; this.Count = llc.u2_t(elementCount); this.Offset = 0;
		}
		operatorIndex(index) {
			index = llc.u2_t(index);
			if (!this.Data || index >= this.Count) throw new RangeError("View index outside storage");
			return this.Data[this.Offset + index];
		}
		byte_count() { return llc.u2_t(this.Count * (this.Data && this.Data.BYTES_PER_ELEMENT ? this.Data.BYTES_PER_ELEMENT : 1)); }
		bit_count() { return BigInt(this.byte_count()) * 8n; }
		size() { return this.Count; }
		begin() { return this.Data ? this.Data.subarray(this.Offset, this.Offset + this.Count) : null; }
		cu8() {
			const bytes = this.Data ? new Uint8Array(this.Data.buffer, this.Data.byteOffset + this.Offset * this.Data.BYTES_PER_ELEMENT, this.byte_count()) : null;
			return new llc.view(bytes, this.byte_count());
		}
		bytes() { return this.cu8(); }
		slice(output, offset, count = 0xffffffff) {
			offset = llc.u2_t(offset); count = llc.u2_t(count);
			if (offset > this.Count) return -1;
			const newSize = this.Count - offset;
			if (count !== 0xffffffff && count > newSize) return -1;
			const data = this.Data, start = this.Offset + offset;
			output.Data = data; output.Offset = start; output.Count = llc.min(newSize, count);
			return output.size();
		}
		for_each(callback, offset = 0, stop = this.Count) {
			const start = offset;
			for (stop = llc.min(stop, this.Count); offset < stop; ++offset) if (callback(this.Data[this.Offset + offset]) < 0) return -1;
			return offset - start;
		}
		enumerate(callback, offset = 0, stop = this.Count) {
			const start = offset;
			for (stop = llc.min(stop, this.Count); offset < stop; ++offset) if (callback(offset, this.Data[this.Offset + offset]) < 0) return -1;
			return offset - start;
		}
	};
// llc_view.cpp: preserve its membership boundary and native removed-count result.
llc.TRIM_CHARACTERS=Uint8Array.from([32,9,8,10,13]);
llc.ltrim=function(output,original=output,characters=llc.TRIM_CHARACTERS){const bytes=Array.from(original.begin()||[]),match=bytes.findIndex(byte=>original.size()<llc.u2_t(characters.indexOf(byte))),count=match<0?original.size():match;original.slice(output,count);return count;};
llc.rtrim=function(output,original=output,characters=llc.TRIM_CHARACTERS){const bytes=Array.from(original.begin()||[]),index=llc.u2_t(bytes.findLastIndex(byte=>original.size()<llc.u2_t(characters.indexOf(byte)))),count=llc.u2_t(original.size()-index),length=llc.u2_t(original.size()-count+1);original.slice(output,0,length);return count;};
llc.trim=function(output,original=output,characters=llc.TRIM_CHARACTERS){const count=llc.ltrim(output,original,characters);return count+llc.rtrim(output,output,characters);};
})(globalThis.llc || (globalThis.llc = {}));
