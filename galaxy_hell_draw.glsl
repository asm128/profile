#if defined(GALAXY_HELL_WEB_TRAIL_VERTEX)
layout(location=0) in vec3 shotPosition;
layout(location=1) in vec3 shotPrevious;
layout(location=2) in float shotBrightness;
uniform mat4 ShotProjection;
uniform vec2 ShotViewport;
uniform float ShotWidth;
out mediump vec2 trailUV;
flat out mediump float trailBrightness;
void main() {
    const vec2 corners[6]=vec2[6](vec2(-1,0),vec2(1,0),vec2(-1,1),vec2(1,0),vec2(1,1),vec2(-1,1));
    vec2 corner=corners[gl_VertexID];vec4 a=ShotProjection*vec4(shotPosition,1),b=ShotProjection*vec4(shotPrevious,1);
    if(a.z<0.0||a.z>a.w||b.z<0.0||b.z>b.w){gl_Position=vec4(2,2,2,1);trailUV=vec2(0);return;}
    vec2 delta=(b.xy/b.w-a.xy/a.w)*ShotViewport,side=length(delta)>0.0?normalize(vec2(-delta.y,delta.x)):vec2(1,0);
    vec4 point=mix(a,b,corner.y);
    float radius=ShotWidth*length(vec3(ShotProjection[0].x,ShotProjection[1].x,ShotProjection[2].x))*ShotViewport.x*0.5;
    // The source trail's bright core occupies 0.24 of its full halo radius.
    // Keep that core resolved; the previous minimum applied to the entire halo.
    point.xy+=side*corner.x*2.0/ShotViewport*max(radius,(ShotWidth>0.0?1.1/0.24:1.0)*point.w);
    gl_Position=vec4(point.xy,2.0*point.z-point.w,point.w);trailUV=vec2((corner.x+1.0)*.5,corner.y);
    trailBrightness=shotBrightness;
}
#elif defined(GALAXY_HELL_WEB_TRAIL_PIXEL)
precision mediump float;
in mediump vec2 trailUV;
flat in mediump float trailBrightness;
uniform vec4 ShotColor;
uniform float ShotIntensity;
uniform int ShotLine;
layout(location=0) out vec4 trailColor;
void main() {
    vec2 uv=trailUV;vec4 color=ShotColor;
    float across = abs(uv.x * 2.0 - 1.0);
    float core = 1.0 - smoothstep(0.06, 0.24, across);
    float halo = pow(max(0.0, 1.0 - across), 2.2);
    float ends = smoothstep(0.0, 0.05, uv.y) * (1.0 - smoothstep(0.94, 1.0, uv.y));
    float brightness=ShotLine!=0 ? trailBrightness*(1.0-uv.y) : 1.0-across*across*trailBrightness;
    trailColor=vec4(color.rgb, ends * max(core, halo * 0.45 * max(0.0,brightness*ShotIntensity)));
}
#elif defined(GALAXY_HELL_SHOTS_VERTEX)
void main() { vec2 position=gl_VertexID==0 ? vec2(-1.0,-1.0) : gl_VertexID==1 ? vec2(3.0,-1.0) : vec2(-1.0,3.0); gl_Position=vec4(position,0.0,1.0); }
#elif defined(GALAXY_HELL_SHOTS_PIXEL)
uniform highp sampler2D ShotSourceColor;
uniform highp usampler2D ShotSourceDepth;
uniform highp usampler2D ShotPixels;
uniform highp usampler2D ShotPixelMap;
uniform ivec2 ShotTargetMetrics;
uniform int ShotCacheWidth;
uniform int ShotLine;
uniform float ShotBrightness;
uniform float ShotIntensity;
uniform vec4 ShotColor;
layout(location=0) out vec4 ShotOutputColor;
layout(location=1) out uint ShotOutputDepth;
vec3 interpolate_linear(vec3 a,vec3 b,uvec2 factor) {
	uvec2 inverse=llc_f3_add(llc_f3_from_f2(1.0),llc_f3_negate(factor)); vec3 result;
	for(int channel=0;channel<3;++channel) { float first=llc_f3_to_f2(llc_f3_multiply(llc_f3_from_f2(a[channel]),inverse)),second=llc_f3_to_f2(llc_f3_multiply(llc_f3_from_f2(b[channel]),factor)); result[channel]=llc_f3_to_f2(llc_f3_add(llc_f3_from_f2(first),llc_f3_from_f2(second))); }
	return result;
}
uint shotPixelOrdinal(ivec2 pixel,uint count) {
	if(pixel.x<0 || pixel.x>=ShotTargetMetrics.x || pixel.y<0 || pixel.y>=ShotTargetMetrics.y) return count;
	uint index=texelFetch(ShotPixelMap,ivec2(pixel.x,ShotTargetMetrics.y-1-pixel.y),0).r;
	if(index>=count) return count;
	int at=int(index)+1;vec3 point=uintBitsToFloat(texelFetch(ShotPixels,ivec2(at%ShotCacheWidth,at/ShotCacheWidth),0).xyz);
	return all(equal(ivec2(point.xy),pixel)) ? index : count;
}
void main() {
	ivec2 target=ivec2(gl_FragCoord.xy),pixel=ivec2(target.x,ShotTargetMetrics.y-1-target.y);
	uvec4 color=uvec4(round(texelFetch(ShotSourceColor,target,0)*255.0)),header=texelFetch(ShotPixels,ivec2(0),0); uint depth=texelFetch(ShotSourceDepth,target,0).r,count=header.r;
	uvec2 one=llc_f3_from_f2(1.0),unit=header.gb,brightness=llc_f3_from_f2(ShotBrightness),intensity=llc_f3_from_f2(ShotIntensity);
	uvec3 order=uvec3(shotPixelOrdinal(pixel,count),shotPixelOrdinal(pixel+ivec2(1,0),count),shotPixelOrdinal(pixel+ivec2(0,1),count));uint temporary;
	if(order.x>order.y){temporary=order.x;order.x=order.y;order.y=temporary;}if(order.y>order.z){temporary=order.y;order.y=order.z;order.z=temporary;}if(order.x>order.y){temporary=order.x;order.x=order.y;order.y=temporary;}
	for(int candidate=0;candidate<3;++candidate) {
		uint index=order[candidate];if(index>=count) continue;
		int at=int(index)+1; vec3 point=uintBitsToFloat(texelFetch(ShotPixels,ivec2(at%ShotCacheWidth,at/ShotCacheWidth),0).xyz);
		if(point.z<0.0 || point.z>1.0 || point.x<0.0 || point.x>=float(ShotTargetMetrics.x) || point.y<0.0 || point.y>=float(ShotTargetMetrics.y)) continue;
		ivec2 base=ivec2(point.xy); if(all(equal(pixel,base))) color=uvec4(ShotColor*255.0);
		uint haloDepth=uint(point.z*4294967296.0);
		for(int y=-1;y<1;++y) for(int x=-1;x<1;++x) {
			int distance=x*x+y*y; if(distance>1) continue; ivec2 blend=base+ivec2(x,y); if(blend.x<0 || blend.x>=ShotTargetMetrics.x || blend.y<0 || blend.y>=ShotTargetMetrics.y || any(notEqual(blend,pixel))) continue;
			if(haloDepth>depth) continue; depth=haloDepth;
			uvec2 weighted=llc_f3_multiply(llc_f3_from_u2(uint(distance)),brightness),factor;
			if(ShotLine!=0) factor=llc_f3_multiply(llc_f3_multiply(weighted,unit),llc_f3_from_u2(count-1u-index));
			else factor=llc_f3_add(one,llc_f3_negate(weighted));
			factor=llc_f3_multiply(factor,intensity);
			vec3 value=interpolate_linear(vec3(color.rgb)*(1.0/255.0),ShotColor.rgb,factor); color.rgb=uvec3(clamp(value,0.0,1.0)*255.0);
		}
	}
	ShotOutputColor=vec4(color)*(1.0/255.0); ShotOutputDepth=depth;
}
#else
uniform int CannonballMode;
uniform highp usampler2D CannonballProducts;
uniform int ProjectileDepthMode;
uniform highp usampler2D ProjectileDepthSnapshot;
layout(location=1) out uint projectileDepth;
uint projectileDepth28(float value) {
	if(value==1.0) return 0xfffffffu;
	uint bits=floatBitsToUint(value),exponent=(bits>>23u)&255u,mantissa=(bits&0x7fffffu)|0x800000u;
	if(exponent>=122u) return (mantissa<<(exponent-122u))-1u;
	if(exponent<99u) return 0u;
	uint shift=122u-exponent; return (mantissa>>shift)-uint((mantissa&((1u<<shift)-1u))==0u);
}
#if defined(LLC_WEB_PROJECTILE_PRESENTATION)
precision mediump float;
uniform vec3 WebShotCamera;
vec4 drawCannonball(GalaxyHellPixel inputPixel) {
vec4 color=Diffuse;vec2 uv=inputPixel.UV;vec3 viewNormal=inputPixel.Normal;vec3 hullToEye=WebShotCamera-inputPixel.WorldPosition;vec3 sunDirection=normalize(LightDirectionAndSpotPower.xyz);float cannonballPulse=EmissionaAndSpecularPower.w;
        if(CannonballMode == 1) {
          vec3 normal = normalize(viewNormal);
          float facing = dot(normal, normalize(hullToEye));
          if(facing <= 0.0) discard;
          float incidence = max(0.0, dot(normal, sunDirection));
          // Chord length through a hollow sphere with inner radius 0.92.
          float outer = clamp(facing, 0.0, 1.0);
          float inner = sqrt(max(0.0, outer * outer - (1.0 - 0.92 * 0.92)));
          float shell = (outer - inner) * smoothstep(0.0, 0.12, outer);
          float core = outer * outer * outer;
          float glow = core * (0.82 + 0.12 * cannonballPulse) + shell * (0.35 + 0.20 * incidence);
          return vec4(color.rgb, min(1.0, glow));
        }

        float across = abs(uv.x * 2.0 - 1.0);
        float core = 1.0 - smoothstep(0.06, 0.24, across);
        float halo = pow(max(0.0, 1.0 - across), 2.2);
        float ends = smoothstep(0.0, 0.05, uv.y) * (1.0 - smoothstep(0.94, 1.0, uv.y));
        return vec4(color.rgb, ends * max(core, halo * 0.45));
      
}
#else
vec4 drawCannonball(GalaxyHellPixel inputPixel) {
	vec3 texel = floor(Diffuse.rgb * 255.0) * (1.0 / 255.0);
	vec3 ambient = EngineLightCount != 0u ? texel / (10.0 * float(EngineLightCount)) : vec3(0.0), accumulated = vec3(0.0);
	for(uint iLight = 0u; iLight < EngineLightCount; ++iLight) { SRenderLight light = EngineLightAt(iLight); vec3 offset = light.Position - inputPixel.WorldPosition; float distanceSquared = dot(offset,offset); if(distanceSquared > 100.0) continue; accumulated += ambient; if(dot(offset,inputPixel.Normal) <= 0.0) continue; accumulated += (texel * light.Diffuse.rgb) * max(0.0,1.0-distanceSquared*(1.0/100.0)); }
	vec3 shadedBytes = floor(saturate(texel*.2 + saturate(texel*dot(inputPixel.Normal,LightDirectionAndSpotPower.xyz)) + saturate(accumulated))*255.0);
	if(CannonballMode == 1) { float pulse = EmissionaAndSpecularPower.w; return vec4(floor(saturate((shadedBytes*(1.0/255.0))*(1.0-pulse) + Diffuse.rgb*pulse)*255.0)*(1.0/255.0),1.0); }
	uint row = uint(inputPixel.UV.y * (1286.0-.000001)) % 1286u;
	int alpha = int((row*2u) & 255u);
	ivec3 destination = ivec3(round(texelFetch(texAuxiliary,ivec2(gl_FragCoord.xy),0).rgb*255.0));
	uvec3 first = uvec3(texelFetch(CannonballProducts,ivec2(int(shadedBytes.r),alpha),0).r,texelFetch(CannonballProducts,ivec2(int(shadedBytes.g),alpha),0).r,texelFetch(CannonballProducts,ivec2(int(shadedBytes.b),alpha),0).r);
	uvec3 second = uvec3(texelFetch(CannonballProducts,ivec2(256+destination.r,alpha),0).r,texelFetch(CannonballProducts,ivec2(256+destination.g,alpha),0).r,texelFetch(CannonballProducts,ivec2(256+destination.b,alpha),0).r);
	return vec4(vec3(min(first+second,uvec3(255u)))*(1.0/255.0),float(alpha)/255.0);
}
#endif
#endif
