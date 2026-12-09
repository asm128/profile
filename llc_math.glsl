// Binary64 shader lowering for the double operators consumed by llc_math.h.
// Words are ordered low/high; all rounding is nearest, ties to even.
uvec2 llc_f3_add_words(uvec2 a, uvec2 b) { uint low = a.x+b.x; return uvec2(low,a.y+b.y+uint(low<a.x)); }
uvec2 llc_f3_sub_words(uvec2 a, uvec2 b) { return uvec2(a.x-b.x,a.y-b.y-uint(a.x<b.x)); }
bool llc_f3_less_words(uvec2 a, uvec2 b) { return a.y<b.y || (a.y==b.y && a.x<b.x); }
bool llc_f3_zero_words(uvec2 value) { return (value.x|value.y)==0u; }
uvec2 llc_f3_product_words(uint a, uint b) {
	uint low=(a&65535u)*(b&65535u), first=(a>>16u)*(b&65535u)+(low>>16u), second=(a&65535u)*(b>>16u)+(first&65535u);
	return uvec2((second<<16u)|(low&65535u),(a>>16u)*(b>>16u)+(first>>16u)+(second>>16u));
}
uvec2 llc_f3_left(uvec2 value, int shift) {
	if(shift==0) return value;
	if(shift>=64) return uvec2(0u);
	if(shift>=32) return uvec2(0u,value.x<<uint(shift-32));
	return uvec2(value.x<<uint(shift),(value.y<<uint(shift))|(value.x>>uint(32-shift)));
}
uvec2 llc_f3_right_jam(uvec2 value, int shift) {
	if(shift==0) return value;
	if(shift>=64) return uvec2(uint(!llc_f3_zero_words(value)),0u);
	if(shift==32) return uvec2(value.y|uint(value.x!=0u),0u);
	if(shift>32) { int count=shift-32; return uvec2((value.y>>uint(count))|uint(value.x!=0u || (value.y<<uint(32-count))!=0u),0u); }
	return uvec2((value.x>>uint(shift))|(value.y<<uint(32-shift))|uint((value.x<<uint(32-shift))!=0u),value.y>>uint(shift));
}
bool llc_f3_is_nan(uvec2 value) { return (value.y&0x7ff00000u)==0x7ff00000u && ((value.y&0xfffffu)|value.x)!=0u; }
bool llc_f3_is_infinite(uvec2 value) { return (value.y&0x7fffffffu)==0x7ff00000u && value.x==0u; }
bool llc_f3_is_zero(uvec2 value) { return ((value.y&0x7fffffffu)|value.x)==0u; }
uvec2 llc_f3_nan() { return uvec2(0u,0x7ff80000u); }
uvec2 llc_f3_infinite(uint sign) { return uvec2(0u,sign|0x7ff00000u); }
void llc_f3_parts(uvec2 value, out uvec2 significand, out int exponent) {
	uint field=(value.y>>20u)&0x7ffu;
	significand=uvec2(value.x,value.y&0xfffffu); exponent=int(field)-1023;
	if(field!=0u) significand.y|=0x100000u;
	else { exponent=-1022; if(!llc_f3_zero_words(significand)) while((significand.y&0x100000u)==0u) { significand=llc_f3_left(significand,1); --exponent; } }
}
uvec2 llc_f3_round(uint sign, int exponent, uvec2 extended) {
	if(llc_f3_zero_words(extended)) return uvec2(0u,sign);
	if(exponent<-1022) { extended=llc_f3_right_jam(extended,-1022-exponent); exponent=-1022; }
	uint remainder=extended.x&7u;
	uvec2 significand=uvec2((extended.x>>3u)|(extended.y<<29u),extended.y>>3u);
	if(remainder>4u || (remainder==4u && (significand.x&1u)!=0u)) significand=llc_f3_add_words(significand,uvec2(1u,0u));
	if((significand.y&0x200000u)!=0u) { significand=uvec2((significand.x>>1u)|(significand.y<<31u),significand.y>>1u); ++exponent; }
	if(exponent>1023) return llc_f3_infinite(sign);
	uint field=exponent==-1022 && significand.y<0x100000u ? 0u : uint(exponent+1023);
	return uvec2(significand.x,sign|(field<<20u)|(significand.y&0xfffffu));
}
uvec2 llc_f3_from_f2(float value) {
	uint bits=floatBitsToUint(value), sign=bits&0x80000000u, field=(bits>>23u)&255u, fraction=bits&0x7fffffu;
	if(field==255u) return fraction==0u ? llc_f3_infinite(sign) : uvec2(fraction<<29u,sign|0x7ff00000u|(fraction>>3u));
	if(field==0u && fraction==0u) return uvec2(0u,sign);
	int exponent=int(field)-127;
	if(field==0u) { exponent=-126; while((fraction&0x800000u)==0u) { fraction<<=1u; --exponent; } fraction&=0x7fffffu; }
	return uvec2(fraction<<29u,sign|(uint(exponent+1023)<<20u)|(fraction>>3u));
}
uvec2 llc_f3_from_u2(uint value) {
	if(value==0u) return uvec2(0u);
	int exponent=31;
	while((value&0x80000000u)==0u) { value<<=1u; --exponent; }
	value&=0x7fffffffu;
	return uvec2(value<<21u,(uint(exponent+1023)<<20u)|(value>>11u));
}
float llc_f3_to_f2(uvec2 value) {
	uint sign=value.y&0x80000000u;
	if(llc_f3_is_nan(value)) return uintBitsToFloat(sign|0x7fc00000u);
	if(llc_f3_is_infinite(value)) return uintBitsToFloat(sign|0x7f800000u);
	if(llc_f3_is_zero(value)) return uintBitsToFloat(sign);
	uvec2 significand; int exponent; llc_f3_parts(value,significand,exponent);
	uvec2 extended=llc_f3_right_jam(significand,26);
	if(exponent<-126) { extended=llc_f3_right_jam(extended,-126-exponent); exponent=-126; }
	uint remainder=extended.x&7u, rounded=extended.x>>3u;
	if(remainder>4u || (remainder==4u && (rounded&1u)!=0u)) ++rounded;
	if(rounded>=0x1000000u) { rounded>>=1u; ++exponent; }
	if(exponent>127) return uintBitsToFloat(sign|0x7f800000u);
	uint field=exponent==-126 && rounded<0x800000u ? 0u : uint(exponent+127);
	return uintBitsToFloat(sign|(field<<23u)|(rounded&0x7fffffu));
}
uvec2 llc_f3_negate(uvec2 value) { return uvec2(value.x,value.y^0x80000000u); }
uvec2 llc_f3_add(uvec2 a, uvec2 b) {
	if(llc_f3_is_nan(a) || llc_f3_is_nan(b)) return llc_f3_nan();
	if(llc_f3_is_infinite(a)) return llc_f3_is_infinite(b) && ((a.y^b.y)&0x80000000u)!=0u ? llc_f3_nan() : a;
	if(llc_f3_is_infinite(b)) return b;
	if(llc_f3_is_zero(a)) return llc_f3_is_zero(b) ? uvec2(0u,(a.y&b.y)&0x80000000u) : b;
	if(llc_f3_is_zero(b)) return a;
	uvec2 first,second; int exponentA,exponentB; llc_f3_parts(a,first,exponentA); llc_f3_parts(b,second,exponentB);
	if(exponentA<exponentB || (exponentA==exponentB && llc_f3_less_words(first,second))) { uvec2 temporary=a; a=b; b=temporary; temporary=first; first=second; second=temporary; int temporaryExponent=exponentA; exponentA=exponentB; exponentB=temporaryExponent; }
	first=llc_f3_left(first,3); second=llc_f3_right_jam(llc_f3_left(second,3),exponentA-exponentB);
	uint sign=a.y&0x80000000u;
	uvec2 extended=((a.y^b.y)&0x80000000u)==0u ? llc_f3_add_words(first,second) : llc_f3_sub_words(first,second);
	if(llc_f3_zero_words(extended)) return uvec2(0u);
	if(extended.y>=0x1000000u) { extended=llc_f3_right_jam(extended,1); ++exponentA; }
	else while(extended.y<0x800000u) { extended=llc_f3_left(extended,1); --exponentA; }
	return llc_f3_round(sign,exponentA,extended);
}
uvec2 llc_f3_multiply(uvec2 a, uvec2 b) {
	uint sign=(a.y^b.y)&0x80000000u;
	if(llc_f3_is_nan(a) || llc_f3_is_nan(b)) return llc_f3_nan();
	if(llc_f3_is_infinite(a) || llc_f3_is_infinite(b)) return llc_f3_is_zero(a) || llc_f3_is_zero(b) ? llc_f3_nan() : llc_f3_infinite(sign);
	if(llc_f3_is_zero(a) || llc_f3_is_zero(b)) return uvec2(0u,sign);
	uvec2 first,second; int exponentA,exponentB; llc_f3_parts(a,first,exponentA); llc_f3_parts(b,second,exponentB);
	uvec2 product00=llc_f3_product_words(first.x,second.x), product01=llc_f3_product_words(first.x,second.y), product10=llc_f3_product_words(first.y,second.x), product11=llc_f3_product_words(first.y,second.y);
	uvec2 middle=llc_f3_add_words(uvec2(product00.y,0u),product01); middle=llc_f3_add_words(middle,product10);
	uvec2 upper=llc_f3_add_words(uvec2(middle.y,0u),product11);
	int shift=(upper.y&0x200u)!=0u ? 18 : 17, exponent=exponentA+exponentB+int(shift==18);
	uvec2 extended=uvec2((middle.x>>uint(shift))|(upper.x<<uint(32-shift)),(upper.x>>uint(shift))|(upper.y<<uint(32-shift)));
	extended.x|=uint(product00.x!=0u || (middle.x<<uint(32-shift))!=0u);
	return llc_f3_round(sign,exponent,extended);
}
uvec2 llc_f3_divide(uvec2 a, uvec2 b) {
	uint sign=(a.y^b.y)&0x80000000u;
	if(llc_f3_is_nan(a) || llc_f3_is_nan(b) || (llc_f3_is_zero(a) && llc_f3_is_zero(b)) || (llc_f3_is_infinite(a) && llc_f3_is_infinite(b))) return llc_f3_nan();
	if(llc_f3_is_infinite(a) || llc_f3_is_zero(b)) return llc_f3_infinite(sign);
	if(llc_f3_is_infinite(b) || llc_f3_is_zero(a)) return uvec2(0u,sign);
	uvec2 numerator,denominator; int exponentA,exponentB; llc_f3_parts(a,numerator,exponentA); llc_f3_parts(b,denominator,exponentB);
	int exponent=exponentA-exponentB;
	if(llc_f3_less_words(numerator,denominator)) { numerator=llc_f3_left(numerator,1); --exponent; }
	uvec2 extended=uvec2(0u);
	for(int bit=0;bit<56;++bit) { bool subtract=!llc_f3_less_words(numerator,denominator); extended=llc_f3_left(extended,1); extended.x|=uint(subtract); if(subtract) numerator=llc_f3_sub_words(numerator,denominator); numerator=llc_f3_left(numerator,1); }
	extended.x|=uint(!llc_f3_zero_words(numerator));
	return llc_f3_round(sign,exponent,extended);
}
float interpolate_linear(float a, float b, uvec2 factor) {
	uvec2 one=llc_f3_from_f2(1.0);
	return llc_f3_to_f2(llc_f3_add(llc_f3_multiply(llc_f3_from_f2(a),llc_f3_add(one,llc_f3_negate(factor))),llc_f3_multiply(llc_f3_from_f2(b),factor)));
}
