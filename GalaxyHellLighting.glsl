#if defined(LLC_WEB_ENGINE_SCENE)
// Preserved live-site hull response, in the engine scene's coordinate frame.
vec3 shadeGalaxyHell(GalaxyHellPixel inputPixel) {
    vec3 texel=texture(texDiffuse,inputPixel.UV).rgb,normal=normalize(inputPixel.Normal);
    vec3 sunDirection=LightDirectionAndSpotPower.xyz,hullToEye=CameraPositionAndAngle.xyz-inputPixel.WorldPosition;
    vec3 localPosition=(vec4(inputPixel.WorldPosition,1.0)*ModelInverse).xyz;
    vec3 toExhaust=(vec4(vec3(0.0,-1.1-0.38,0.0)-localPosition,0.0)*Model).xyz/(1.85*length((vec4(0.0,1.0,0.0,0.0)*Model).xyz));
    vec3 illumination=vec3(0.0);
    for(uint i=0u;i<EngineLightCount;++i){SRenderLight light=EngineLightAt(i);vec3 delta=light.Position-inputPixel.WorldPosition;float attenuation=1.0-dot(delta,delta)/(light.Range*light.Range);if(attenuation<0.0)continue;if(dot(delta,normal)>0.0)illumination+=texel*light.Diffuse.rgb*attenuation;}
    float incidence=max(0.0,dot(normal,sunDirection));
    float peak=max(texel.r,max(texel.g,texel.b));
    vec3 hull=min(vec3(1.0),texel*(0.06+2.0*incidence));
    hull=mix(hull,vec3(1.0),0.64*peak*incidence*incidence*incidence);
    vec3 eye=normalize(hullToEye);
    float alignment=clamp(dot(reflect(-sunDirection,normal),eye),0.0,1.0);
    float glint=incidence*pow(alignment,18.0)*step(0.0,dot(normal,eye));
    hull=mix(hull,vec3(1.0),glint);
    float distanceSquared=dot(toExhaust,toExhaust);
    if(distanceSquared<1.0){float distanceToJet=sqrt(distanceSquared);float facing=clamp((dot(normal,toExhaust)+0.28)/(distanceToJet+0.28),0.0,1.0);float falloff=1.0-distanceSquared;vec3 reflection=vec3(0.48)+0.52*texel;illumination+=vec3(1.0,0.26,0.07)*reflection*facing*falloff*falloff;}
    return clamp(hull+clamp(illumination,0.0,1.0),0.0,1.0);
}
#else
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

#endif
