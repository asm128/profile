(function (llc) {
	"use strict";
	llc.SEventView = class SEventView {
		constructor(type = 0, data = null, TypeArray = Uint8Array) {
			if (typeof type === "object") { this.TypeArray = type.TypeArray; this.Type = type.Type; this.Data = new llc.view(type.Data); }
			else { this.TypeArray = TypeArray; this.Type = new TypeArray([type])[0]; this.Data = new llc.view(data); }
		}
		Save(output) {
			if (llc.savePOD(output, new this.TypeArray([this.Type])) < 0) return -1;
			if (llc.saveView(output, this.Data) < 0) return -1;
			return 0;
		}
		Load(input) {
			const type = new this.TypeArray(1);
			if (llc.loadPOD(input, type) < 0) return -1;
			this.Type = type[0];
			if (llc.loadView(input, this.Data) < 0) return -1;
			return 0;
		}
	};
	llc.SEView = llc.SEventView;
	llc.SEvent = class SEvent {
		constructor(type = 0, data = null, TypeArray = Uint8Array) {
			if (typeof type === "object") { this.Type = type.Type; this.Data = Uint8Array.from(type.Data instanceof llc.view ? type.Data.begin() || [] : type.Data); this.TypeArray = type.TypeArray; }
			else { this.Type = new TypeArray([type])[0]; this.Data = data ? Uint8Array.from(data instanceof llc.view ? data.begin() || [] : data) : new Uint8Array(0); this.TypeArray = TypeArray; }
		}
		Assign(eventView) { this.Type = eventView.Type; this.Data = Uint8Array.from(eventView.Data instanceof llc.view ? eventView.Data.begin() || [] : eventView.Data); return this; }
		operatorSEventView() { return new llc.SEventView(this.Type, this.Data, this.TypeArray); }
		Save(output) {
			if (llc.savePOD(output, new this.TypeArray([this.Type])) < 0) return -1;
			if (llc.saveView(output, this.Data) < 0) return -1;
			return 0;
		}
		Load(input) {
			const type = new this.TypeArray(1);
			if (llc.loadPOD(input, type) < 0) return -1;
			this.Type = type[0];
			const view = new llc.view();
			if (llc.loadView(input, view) < 0) return -1;
			this.Data = Uint8Array.from(view.begin() || []);
			return 0;
		}
		ExtractChild(outputEvent) {
			const input = new llc.view(this.Data);
			if (outputEvent.Load(input) < 0) return -1;
			return 0;
		}
	};
	llc.eventWrapChild = function eventWrapChild(parentEvent, childEventType, eventData, TypeArray = Uint8Array) {
		const childEvent = new llc.SEventView(childEventType, eventData, TypeArray), output = Array.from(parentEvent.Data);
		const result = childEvent.Save(output); parentEvent.Data = Uint8Array.from(output); return result;
	};
	llc.eventEnqueueChild = function eventEnqueueChild(eventQueue, parentEventType, childEventType, eventData, ParentTypeArray = Uint8Array, ChildTypeArray = Uint8Array) {
		const parentEvent = new llc.SEvent(parentEventType, null, ParentTypeArray);
		const bytes = eventData instanceof llc.view ? eventData.cu8() : new llc.view(eventData).cu8();
		if (llc.eventWrapChild(parentEvent, childEventType, bytes, ChildTypeArray) < 0) return -1;
		return eventQueue.push(parentEvent) - 1;
	};
	llc.eventExtractAndHandle = function eventExtractAndHandle(parentEvent, handleChild, ChildTypeArray = Uint8Array) {
		const childEvent = new llc.SEventView(0, null, ChildTypeArray);
		if (parentEvent.ExtractChild(childEvent) < 0) return -1;
		return handleChild(childEvent);
	};
})(globalThis.llc || (globalThis.llc = {}));
