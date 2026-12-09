(function (llc) {
	"use strict";

	llc.get_value_camelcased = function get_value_camelcased(values, uncased, invalidValue) {
		const camelCased = llc.camelCase(uncased);
		return Object.prototype.hasOwnProperty.call(values, camelCased) ? values[camelCased] : invalidValue;
	};
})(globalThis.llc || (globalThis.llc = {}));
