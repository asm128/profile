#if defined(LLC_WEB_PRESENTATION)
precision mediump float;
#define uv worldUV
#define albedo texDiffuse
#define secondary texAuxiliary
#define textured true
#define color Diffuse
#define viewNormal worldNormal
#define sunDirection normalize(LightPosition.xyz - (vec4(0.0,0.0,0.0,1.0) * Model).xyz)
const float sunlightIntensity = 2.0;
#define effect 5
#define secondaryReady true
      vec3 preserveHighlightColor(vec3 lit) {
        return lit / max(1.0, max(lit.r, max(lit.g, lit.b)));
      }


void main() {
          vec3 day = textured ? texture(albedo, uv).rgb : color.rgb;
          if(effect == 6) {
            fragmentColor = vec4(day, 1.0);
            return;
          }
          float incidence = dot(normalize(viewNormal), sunDirection);
          vec3 litDay = preserveHighlightColor(day * max(0.025, sunlightIntensity * incidence));
          vec3 extra = texture(secondary, uv).rgb;
          if(effect == 5) {
            float opacity = textured && secondaryReady ? 1.0 - extra.r : 0.0;
            fragmentColor = vec4(litDay, opacity);
          }
          else {
            float night = 1.0 - smoothstep(-0.1, 0.05, incidence);
            fragmentColor = vec4(litDay + (secondaryReady ? extra * night : vec3(0.0)), 1.0);
          }

}
#else
vec4 shaderMain(PixelShaderInput inPS) {
	vec4 cloudColor = texture(texDiffuse, inPS.world.uv);
	vec4 cloudMask = texture(texAuxiliary, inPS.world.uv);
	vec3 lightDelta = LightPosition.xyz - inPS.world.position;
	float lightDistance = length(lightDelta);
	float diffuseFactor = max(0.0, dot(normalize(inPS.world.normal), normalize(lightDelta)));
	float attenuation = 1.0 + .001 * lightDistance + .001 * lightDistance * lightDistance;
	vec4 finalColor = cloudColor * (vec4(.05, .05, .07, 1.0) + diffuseFactor / attenuation);
	finalColor.a = (1.0 - cloudMask.r) * Diffuse.a;
	return saturate(finalColor);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}

#endif
