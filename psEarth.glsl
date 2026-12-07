vec4 shaderMain(PixelShaderInput inPS) {
	vec3 lightVector = normalize(LightPosition.xyz - inPS.world.position);
	float lightFactor = dot(normalize(inPS.world.normal), lightVector);
	vec4 dayTexture = texture(texDiffuse, inPS.world.uv);
	vec4 nightTexture = texture(texAuxiliary, inPS.world.uv);
	vec4 dayColor = dayTexture * max(lightFactor, 0.0);
	vec4 finalColor = mix(dayColor, nightTexture, max(-lightFactor, 0.0));
	finalColor.a = Diffuse.a;
	return saturate(finalColor);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
