vec4			shaderMain(PixelShaderInput inPS) {
	vec4				materialcolor			= saturate(GPK_BROWN + (GPK_ORANGE * .5));
	vec3				lightVecW				= normalize(LightPosition.xyz - inPS.world.position);
	vec4				diffuse					= lightCalcDiffuse(materialcolor, normalize(inPS.world.normal), lightVecW);
	vec4				ambient					= materialcolor * LIGHT_FACTOR_AMBIENT;
	return vec4(saturate(ambient + diffuse).xyz, diffuse.a);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
