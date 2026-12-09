vec4			shaderMain(PixelShaderInput inPS) {
	vec3				lightVecW				= normalize(LightPosition.xyz - inPS.world.position);
	float				diffuseFactor			= max(dot(lightVecW, normalize(inPS.world.normal)), 0.0);
	vec4				diffuse					= (diffuseFactor != 0.0) ? vec4((Diffuse * float(diffuseFactor)).rgb * max(.65, rand(inPS.world.uv)), Diffuse.a) : vec4(0.0, 0.0, 0.0, 1.0);
	return vec4(saturate(diffuse).xyz, diffuse.a);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
