vec3 shadeGalaxyHell(GalaxyHellPixel inputPixel) {
	ivec2 dimensions = textureSize(texDiffuse,0);
	uvec2 texel = uvec2(inputPixel.UV * (vec2(dimensions) - .000001)) % uvec2(dimensions);
	vec3 color = texelFetch(texDiffuse,ivec2(texel),0).rgb;
	vec3 accumulated = vec3(0.0);
	vec3 ambient = EngineLightCount != 0u ? color / (10.0 * float(EngineLightCount)) : vec3(0.0);
	for(uint iLight = 0u; iLight < EngineLightCount; ++iLight) { SRenderLight light = EngineLightAt(iLight); vec3 offset = light.Position - inputPixel.WorldPosition; float distanceSquared = dot(offset,offset); if(distanceSquared > light.Range * light.Range) continue; accumulated += ambient; if(dot(offset,inputPixel.Normal) <= 0.0) continue; accumulated += (color * light.Diffuse.rgb) * max(0.0,1.0 - distanceSquared / (light.Range * light.Range)); }
	vec3 shaded = saturate(color * .2 + saturate(color * dot(inputPixel.Normal,LightDirectionAndSpotPower.xyz)) + saturate(accumulated));
	return floor(shaded * 255.0) * (1.0 / 255.0);
}
