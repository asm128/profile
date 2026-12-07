precision highp float;
precision highp int;
#ifdef LLC_RENDER_TARGET_READ_VERTEX
void main() { vec2 position = gl_VertexID == 0 ? vec2(-1.0,-1.0) : gl_VertexID == 1 ? vec2(3.0,-1.0) : vec2(-1.0,3.0); gl_Position = vec4(position,0.0,1.0); }
#else
uniform highp sampler2D sourceDepth;
layout(location=0) out uint depthValue;
uint ReadDepth(float value) {
	if(value >= 1.0) return 0xffffffffu;
	uint bits = floatBitsToUint(value), exponent = (bits >> 23u) & 255u, mantissa = (bits & 0x7fffffu) | 0x800000u;
	if(exponent >= 122u) return (mantissa << (exponent-122u))-1u;
	if(exponent < 99u) return 0u;
	uint shift = 122u-exponent;
	return (mantissa >> shift) - uint((mantissa & ((1u << shift)-1u)) == 0u);
}
void main() { depthValue = ReadDepth(texelFetch(sourceDepth,ivec2(gl_FragCoord.xy),0).r); }
#endif
