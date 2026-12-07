// GPU cache lowering of the line3f2_t drawLine overload in llc_raster_lh.cpp.
uint lineDepth28(float value) {
	if(value==1.0) return 0xfffffffu;
	uint bits=floatBitsToUint(value),exponent=(bits>>23u)&255u,mantissa=(bits&0x7fffffu)|0x800000u;
	if(exponent>=122u) return (mantissa<<(exponent-122u))-1u;
	if(exponent<99u) return 0u;
	uint shift=122u-exponent;
	return (mantissa>>shift)-uint((mantissa&((1u<<shift)-1u))==0u);
}
#if defined(LLC_LINE_CURVE_VERTEX)
void main() { vec2 position=gl_VertexID==0 ? vec2(-1.0,-1.0) : gl_VertexID==1 ? vec2(3.0,-1.0) : vec2(-1.0,3.0); gl_Position=vec4(position,0.0,1.0); }
#elif defined(LLC_LINE_CURVE_PIXEL)
uniform vec3 LineA;
uniform vec3 LineB;
uniform uvec2 LineFactorUnit;
uniform int LineCurveMinimum;
uniform int LineCurveWidth;
uniform int LineCurveCount;
layout(location=0) out uint LineCurveValue;
void main() { int index=int(gl_FragCoord.y)*LineCurveWidth+int(gl_FragCoord.x); LineCurveValue=0u; if(index>=LineCurveCount) return; uvec2 factor=llc_f3_divide(llc_f3_from_f2(1.0),llc_f3_multiply(LineFactorUnit,llc_f3_from_u2(uint(index+LineCurveMinimum)))); LineCurveValue=floatBitsToUint(interpolate_linear(LineA.z,LineB.z,factor)); }
#elif defined(LLC_LINE_DEPTH_VERTEX)
uniform highp usampler2D LinePixels;
uniform ivec2 LineTargetMetrics;
uniform int LineCacheWidth;
flat out uint LineDepthValue;
flat out uint LinePixelOrdinal;
void main() {
	uint count=texelFetch(LinePixels,ivec2(0),0).r;
	gl_PointSize=1.0; gl_Position=vec4(2.0,2.0,2.0,1.0); LineDepthValue=0u; LinePixelOrdinal=uint(gl_VertexID);
	if(uint(gl_VertexID)>=count) return;
	int index=gl_VertexID+1;
	uvec4 encoded=texelFetch(LinePixels,ivec2(index%LineCacheWidth,index/LineCacheWidth),0);
	vec3 point=uintBitsToFloat(encoded.xyz);
	vec2 pixel=(vec2(ivec2(point.xy))+.5)/vec2(LineTargetMetrics);
	gl_Position=vec4(pixel.x*2.0-1.0,1.0-pixel.y*2.0,0.0,1.0); LineDepthValue=lineDepth28(point.z);
}
#elif defined(LLC_LINE_DEPTH_PIXEL)
flat in uint LineDepthValue;
flat in uint LinePixelOrdinal;
layout(location=0) out uint Depth;
layout(location=1) out uint Ordinal;
void main() { Depth=LineDepthValue; Ordinal=LinePixelOrdinal; }
#elif defined(LLC_LINE_CACHE_VERTEX)
void main() { vec2 position=gl_VertexID==0 ? vec2(-1.0,-1.0) : gl_VertexID==1 ? vec2(3.0,-1.0) : vec2(-1.0,3.0); gl_Position=vec4(position,0.0,1.0); }
#else
uniform vec3 LineA;
uniform vec3 LineB;
uniform ivec2 LineTargetMetrics;
uniform int LineCacheWidth;
uniform int LineCapacity;
uniform highp usampler2D LineDepth;
uniform highp usampler2D LineCurve;
uniform int LineCurveMinimum;
uniform int LineCurveWidth;
uniform highp usampler2D LineCount;
uniform bool LineCountReady;
layout(location=0) out uvec4 LinePixel;
void main() {
	int index=int(gl_FragCoord.y)*LineCacheWidth+int(gl_FragCoord.x),wanted=index-1;
	LinePixel=uvec4(0u); if(index>LineCapacity) return;
	if(LineCountReady){uvec4 count=texelFetch(LineCount,ivec2(0),0);if(index==0){LinePixel=count;return;}if(uint(wanted)>=count.r)return;}
	ivec2 a=ivec2(LineA.xy),b=ivec2(LineB.xy);
	int xDiff=abs(b.x-a.x),yDiff=-abs(b.y-a.y),sx=a.x<b.x ? 1 : -1,sy=a.y<b.y ? 1 : -1,error=xDiff+yDiff,count=0;
	bool yAxis=abs(yDiff)>xDiff;
	if(a.x>=0 && a.x<LineTargetMetrics.x && a.y>=0 && a.y<LineTargetMetrics.y && LineA.z>=0.0 && LineA.z<=1.0) {
		uint depth=texelFetch(LineDepth,ivec2(a.x,LineTargetMetrics.y-1-a.y),0).r;
		if(depth>lineDepth28(LineA.z)) { if(wanted==count) { LinePixel=uvec4(floatBitsToUint(LineA),1u); return; } ++count; }
	}
	while(true) {
		if(all(equal(a,b))) break;
		int e2=2*error;
		if(e2>=yDiff) {
			error+=yDiff; a.x+=sx;
			if(a.x>=0 && a.x<LineTargetMetrics.x && a.y>=0 && a.y<LineTargetMetrics.y) {
				int curveIndex=(yAxis ? a.y : a.x)-LineCurveMinimum; float finalZ=uintBitsToFloat(texelFetch(LineCurve,ivec2(curveIndex%LineCurveWidth,curveIndex/LineCurveWidth),0).r);
				if(finalZ<=0.0 || finalZ>=1.0) continue;
				uint depth=texelFetch(LineDepth,ivec2(a.x,LineTargetMetrics.y-1-a.y),0).r;
				if(depth<=lineDepth28(finalZ)) continue;
				if(wanted==count) { LinePixel=uvec4(floatBitsToUint(vec3(vec2(a),finalZ)),1u); return; } ++count;
			}
		}
		if(e2<=xDiff) {
			error+=xDiff; a.y+=sy;
			if(a.x>=0 && a.x<LineTargetMetrics.x && a.y>=0 && a.y<LineTargetMetrics.y) {
				int curveIndex=(yAxis ? a.y : a.x)-LineCurveMinimum; float finalZ=uintBitsToFloat(texelFetch(LineCurve,ivec2(curveIndex%LineCurveWidth,curveIndex/LineCurveWidth),0).r);
				if(finalZ<=0.0 || finalZ>=1.0) continue;
				uint depth=texelFetch(LineDepth,ivec2(a.x,LineTargetMetrics.y-1-a.y),0).r;
				if(depth<=lineDepth28(finalZ)) continue;
				if(wanted==count) { LinePixel=uvec4(floatBitsToUint(vec3(vec2(a),finalZ)),1u); return; } ++count;
			}
		}
	}
	if(index==0) { uvec2 unit=llc_f3_divide(llc_f3_from_f2(1.0),llc_f3_from_u2(uint(count))); LinePixel=uvec4(uint(count),unit,0u); }
}
#endif
