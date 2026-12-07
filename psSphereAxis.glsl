vec4			shaderMain(PixelShaderInput inPS) {
	vec2				relativeToCenter		= inPS.world.uv - vec2(.5, .5);
	relativeToCenter.x	*= 2.0;
	
	vec3				normal					= normalize(inPS.world.normal);
	vec4		surfacecolor				
		= (distance(vec2( 0.0, 0.0), relativeToCenter) < .05) ? vec4(1.0, 0.0, 0.0, 1.0)
		: (distance(vec2( 1.0, 0.0), relativeToCenter) < .05) ? vec4(1.0, 0.0, 0.0, 1.0)
		: (distance(vec2(-1.0, 0.0), relativeToCenter) < .05) ? vec4(1.0, 0.0, 0.0, 1.0)
		: (distance(vec2( 0.5, 0.0), relativeToCenter) < .05) ? vec4(1.0, 0.0, 0.0, 1.0)
		: (distance(vec2(-0.5, 0.0), relativeToCenter) < .05) ? vec4(1.0, 0.0, 0.0, 1.0)
		: (( 0.5 - relativeToCenter.y) <  .05) ? vec4(1.0, 0.0, 0.0, 1.0)
		: ((-0.5 - relativeToCenter.y) > -.05) ? vec4(1.0, 0.0, 0.0, 1.0)
		: vec4(1.0, 1.0, 1.0, 1.0);
	vec3				lightVecW				= normalize(LightPosition.xyz - inPS.world.position);
	vec4				specular				= lightCalcSpecular(vec4(1.0, 1.0, 1.0, 1.0), vec4(1.0, 1.0, 1.0, 1.0), CameraPositionAndAngle.xyz, LIGHT_FACTOR_SPECULAR_POWER, inPS.world.position, normal, lightVecW);
	vec4				diffuse					= lightCalcDiffuse(surfacecolor, normal, lightVecW);
	vec4				ambient					= surfacecolor * .1;
	
	return (0.0 == surfacecolor.g) ? vec4(1.0, 0.0, 0.0, Diffuse.a * surfacecolor.a) : vec4((ambient + diffuse + specular).rgb, Diffuse.a);
}
void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}
