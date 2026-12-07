void main() {
#if defined(LLC_WEB_ENGINE_SCENE)
GalaxyHellPixel inputPixel=GalaxyHellPixel(gl_FragCoord,worldPosition,worldUV,normalize(worldNormal));
#else
if(galaxyFragmentClipped!=0)discard;GalaxyHellPixel inputPixel=GalaxyHellPixel(gl_FragCoord,galaxyWorldPosition.xyz/galaxyWorldPosition.w,galaxyUV.xy/galaxyUV.z,galaxyNormal);
#endif
if(!gl_FrontFacing)inputPixel.Normal=-inputPixel.Normal;fragmentColor=vec4(shadeGalaxyHell(inputPixel),1.0);
}
