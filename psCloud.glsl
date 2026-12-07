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
