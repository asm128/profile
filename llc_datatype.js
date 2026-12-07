(function (llc) {
	"use strict";

	llc.DATA_TYPE_IS_SIGNED = 0x80000000;
	llc.DATA_TYPE_IS_NORMALIZED = 0x40000000;
	llc.DATA_TYPE_IS_FLOAT = 0x20000000;
	llc.DATA_TYPE_IS_BIG_ENDIAN = 0x10000000;
	llc.DATA_TYPE_ELEMENT_COUNT_MASK = 0x0fffff00;
	llc.DATA_TYPE_HAS_INNER_PADDING = 0x80;
	llc.DATA_TYPE_BIT_COUNT_MASK = 0x7f;

	llc.GTYPEID_MAKE = function GTYPEID_MAKE(isSigned, isNorm, isFloat, isBigEndian, elementCount, elementPad, sizeInBits) {
		return llc.u2_t((isSigned ? 0 : llc.DATA_TYPE_IS_SIGNED)
			| (isNorm ? llc.DATA_TYPE_IS_NORMALIZED : 0)
			| (isFloat ? llc.DATA_TYPE_IS_FLOAT : 0)
			| (isBigEndian ? llc.DATA_TYPE_IS_BIG_ENDIAN : 0)
			| (((elementCount - 1) & 0xfffff) << 8)
			| (elementPad ? llc.DATA_TYPE_HAS_INNER_PADDING : 0)
			| ((sizeInBits - 1) & llc.DATA_TYPE_BIT_COUNT_MASK));
	};
	llc.GTYPEID_ISSIGNED = function GTYPEID_ISSIGNED(dataTypeID) { return 0 === (llc.DATA_TYPE_IS_SIGNED & dataTypeID); };
	llc.GTYPEID_ISNORMALIZED = function GTYPEID_ISNORMALIZED(dataTypeID) { return 0 !== (llc.DATA_TYPE_IS_NORMALIZED & dataTypeID); };
	llc.GTYPEID_ISFLOAT = function GTYPEID_ISFLOAT(dataTypeID) { return 0 !== (llc.DATA_TYPE_IS_FLOAT & dataTypeID); };
	llc.GTYPEID_ISBIGENDIAN = function GTYPEID_ISBIGENDIAN(dataTypeID) { return 0 !== (llc.DATA_TYPE_IS_BIG_ENDIAN & dataTypeID); };
	llc.GTYPEID_ELEMENTPAD = function GTYPEID_ELEMENTPAD(dataTypeID) { return 0 !== (llc.DATA_TYPE_HAS_INNER_PADDING & dataTypeID); };
	llc.GTYPEID_ELEMENTCOUNT = function GTYPEID_ELEMENTCOUNT(dataTypeID) { return llc.u2_t((llc.DATA_TYPE_ELEMENT_COUNT_MASK & dataTypeID) >>> 8) + 1; };
	llc.GTYPEID_ELEMENTSIZE = function GTYPEID_ELEMENTSIZE(dataTypeID) { return llc.u2_t(llc.DATA_TYPE_BIT_COUNT_MASK & dataTypeID) + 1; };
	llc.GTYPEID_ELEMENTBYTES = function GTYPEID_ELEMENTBYTES(dataTypeID) { const elementSize = llc.GTYPEID_ELEMENTSIZE(dataTypeID); return Math.trunc(elementSize / 8) + (elementSize % 8 ? 1 : 0); };
	llc.GTYPEID_TOTALBYTES = function GTYPEID_TOTALBYTES(dataTypeID) {
		const elementSize = llc.GTYPEID_ELEMENTSIZE(dataTypeID), elementCount = llc.GTYPEID_ELEMENTCOUNT(dataTypeID);
		return llc.GTYPEID_ELEMENTPAD(dataTypeID) ? llc.GTYPEID_ELEMENTBYTES(dataTypeID) * elementCount : Math.trunc(elementSize * elementCount / 8) + (elementSize * elementCount % 8 ? 1 : 0);
	};

	llc.SDataTypeID = class SDataTypeID {
		constructor(sizeInBits, elementCount, isFloat, isSigned, isNorm, elementPad, isBigEndian) {
			if (arguments.length === 1) {
				const typeID = llc.u2_t(sizeInBits);
				this.SizeInBits = llc.GTYPEID_ELEMENTSIZE(typeID) - 1;
				this.ElementPad = llc.GTYPEID_ELEMENTPAD(typeID) ? 1 : 0;
				this.ElementCount = llc.GTYPEID_ELEMENTCOUNT(typeID) - 1;
				this.IsBigEndian = llc.GTYPEID_ISBIGENDIAN(typeID) ? 1 : 0;
				this.IsFloat = llc.GTYPEID_ISFLOAT(typeID) ? 1 : 0;
				this.IsNorm = llc.GTYPEID_ISNORMALIZED(typeID) ? 1 : 0;
				this.IsSigned = llc.GTYPEID_ISSIGNED(typeID) ? 0 : 1;
				return;
			}
			sizeInBits = sizeInBits === undefined ? 1 : sizeInBits;
			elementCount = elementCount === undefined ? 1 : elementCount;
			isFloat = isFloat === undefined ? false : isFloat;
			isSigned = isSigned === undefined ? true : isSigned;
			isNorm = isNorm === undefined ? false : isNorm;
			elementPad = elementPad === undefined ? false : elementPad;
			isBigEndian = isBigEndian === undefined ? false : isBigEndian;
			this.SizeInBits = llc.u0_t(sizeInBits - 1);
			this.ElementPad = elementPad ? 1 : 0;
			this.ElementCount = llc.u2_t(elementCount - 1);
			this.IsBigEndian = isBigEndian ? 1 : 0;
			this.IsFloat = isFloat ? 1 : 0;
			this.IsNorm = isNorm ? 1 : 0;
			this.IsSigned = isSigned ? 0 : 1;
		}
		ElementBytes() { const elementBits = this.SizeInBits + 1; return Math.trunc(elementBits / 8) + (elementBits % 8 ? 1 : 0); }
		TotalBytes() { const elementBits = this.SizeInBits + 1, elementCount = this.ElementCount + 1; return this.ElementPad ? this.ElementBytes() * elementCount : Math.trunc(elementBits * elementCount / 8) + (elementBits * elementCount % 8 ? 1 : 0); }
		IsSTL() { return 0 === this.SizeInBits && 0 === this.ElementPad && 0 === this.IsSigned && Boolean(this.IsFloat) && Boolean(this.IsNorm) && 0 === this.IsBigEndian; }
		IsNonUniform() { return 0 === this.SizeInBits && 0 === this.ElementPad && 0 === this.IsSigned && 0 === this.IsFloat && 0 === this.IsNorm && 0 === this.IsBigEndian; }
		IsUniform() { return !this.IsNonUniform() && !this.IsSTL(); }
		operatorDATA_TYPE() { return llc.GTYPEID_MAKE(!this.IsSigned, this.IsNorm, this.IsFloat, this.IsBigEndian, this.ElementCount + 1, this.ElementPad, this.SizeInBits + 1); }
		operatorEquals(other) {
			if (other instanceof llc.SDataTypeID) return this.SizeInBits === other.SizeInBits && this.ElementPad === other.ElementPad && this.ElementCount === other.ElementCount && this.IsBigEndian === other.IsBigEndian && this.IsFloat === other.IsFloat && this.IsNorm === other.IsNorm && this.IsSigned === other.IsSigned;
			return this.SizeInBits + 1 === llc.GTYPEID_ELEMENTSIZE(other) && this.ElementPad === (llc.GTYPEID_ELEMENTPAD(other) ? 1 : 0) && this.ElementCount + 1 === llc.GTYPEID_ELEMENTCOUNT(other) && this.IsBigEndian === (llc.GTYPEID_ISBIGENDIAN(other) ? 1 : 0) && this.IsFloat === (llc.GTYPEID_ISFLOAT(other) ? 1 : 0) && this.IsNorm === (llc.GTYPEID_ISNORMALIZED(other) ? 1 : 0) && this.IsSigned === (llc.GTYPEID_ISSIGNED(other) ? 0 : 1);
		}
	};

	llc.GTYPEID_MAKE_INT = function GTYPEID_MAKE_INT(elementBits, elementCount) { return new llc.SDataTypeID(elementBits, elementCount).operatorDATA_TYPE(); };
	llc.GTYPEID_MAKE_UINT = function GTYPEID_MAKE_UINT(elementBits, elementCount) { return new llc.SDataTypeID(elementBits, elementCount, false, false).operatorDATA_TYPE(); };
	llc.GTYPEID_MAKE_FLOAT = function GTYPEID_MAKE_FLOAT(elementBits, elementCount) { return new llc.SDataTypeID(elementBits, elementCount, true).operatorDATA_TYPE(); };
	llc.GTYPEID_MAKE_INT_NORM = function GTYPEID_MAKE_INT_NORM(elementBits, elementCount) { return new llc.SDataTypeID(elementBits, elementCount, false, true, true).operatorDATA_TYPE(); };
	llc.GTYPEID_MAKE_NON_UNIFORM = function GTYPEID_MAKE_NON_UNIFORM(typeCode) { return new llc.SDataTypeID(1, typeCode, false, true, false).operatorDATA_TYPE(); };

	llc.DATA_TYPE_UINT8 = llc.GTYPEID_MAKE_UINT(8, 1);
	llc.DATA_TYPE_UINT16 = llc.GTYPEID_MAKE_UINT(16, 1);
	llc.DATA_TYPE_UINT32 = llc.GTYPEID_MAKE_UINT(32, 1);
	llc.DATA_TYPE_UINT64 = llc.GTYPEID_MAKE_UINT(64, 1);
	llc.DATA_TYPE_INT8 = llc.GTYPEID_MAKE_INT(8, 1);
	llc.DATA_TYPE_INT16 = llc.GTYPEID_MAKE_INT(16, 1);
	llc.DATA_TYPE_INT32 = llc.GTYPEID_MAKE_INT(32, 1);
	llc.DATA_TYPE_INT64 = llc.GTYPEID_MAKE_INT(64, 1);
	llc.DATA_TYPE_FLOAT32 = llc.GTYPEID_MAKE_FLOAT(32, 1);
	llc.DATA_TYPE_FLOAT32_2 = llc.GTYPEID_MAKE_FLOAT(32, 2);
	llc.DATA_TYPE_FLOAT32_3 = llc.GTYPEID_MAKE_FLOAT(32, 3);
	llc.DATA_TYPE_FLOAT64 = llc.GTYPEID_MAKE_FLOAT(64, 1);
	llc.DATA_TYPE_INT64_NORM_256 = llc.GTYPEID_MAKE_INT_NORM(64, 256);
	llc.DATA_TYPE_UNKNOWN = llc.GTYPEID_MAKE_NON_UNIFORM(1);
	llc.DATA_TYPE_SIZE_T = llc.GTYPEID_MAKE_UINT(64, 1);
	llc.DATA_TYPE_DATATYPE = llc.DATA_TYPE_UINT32;
	llc.DATA_TYPE_BOOL = llc.DATA_TYPE_UINT8;
})(globalThis.llc || (globalThis.llc = {}));
