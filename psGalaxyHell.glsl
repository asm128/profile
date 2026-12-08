void main() {
#if defined(LLC_WEB_ENGINE_SCENE)
GalaxyHellPixel inputPixel=GalaxyHellPixel(gl_FragCoord,worldPosition,worldUV,normalize(worldNormal));
#else
GalaxyHellPixel inputPixel=GalaxyHellPixel(gl_FragCoord,galaxyWorldPosition.xyz/galaxyWorldPosition.w,galaxyUV.xy/galaxyUV.z,galaxyNormal);
#endif
projectileDepth=0u;if(CannonballMode!=0){if(ProjectileDepthMode!=0){projectileDepth=projectileDepth28(gl_FragCoord.z);if(texelFetch(ProjectileDepthSnapshot,ivec2(gl_FragCoord.xy),0).r<=projectileDepth)discard;}fragmentColor=drawCannonball(inputPixel);return;}vec3 shaded=shadeGalaxyHell(inputPixel);
#if !defined(LLC_WEB_ENGINE_SCENE)
shaded=floor(saturate(shaded+EmissionaAndSpecularPower.xyz)*255.0)*(1.0/255.0);
#endif
fragmentColor=vec4(shaded,1.0);
}
