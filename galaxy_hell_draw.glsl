uniform int CannonballMode;
uniform highp usampler2D CannonballProducts;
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
